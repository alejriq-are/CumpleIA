"""Panel interno (F2b-2): personas registradas y habilitaciones para crear organización."""

import uuid
from datetime import date

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Profile
from app.db.organization_creation_grants import OrganizationCreationGrant
from app.services import self_assessment as svc


class PersonNotFound(LookupError):
    pass


class GrantNotFound(LookupError):
    pass


class GrantConflict(RuntimeError):
    """Ya hay una habilitación vigente, o la habilitación ya no se puede revocar."""


_LIST_SQL = """
WITH base AS (
    SELECT p.id, p.full_name, p.email, p.created_at,
           c.phone, c.company_name, c.rut, c.industry, c.size,
           c.commercial_opt_in, c.notice_accepted_at,
           COALESCE(a.yes_n, 0) AS yes_n, COALESCE(a.partial_n, 0) AS partial_n,
           COALESCE(a.no_n, 0) AS no_n, COALESCE(a.na_n, 0) AS na_n,
           g.id AS grant_id, g.status AS grant_status, g.payment_reference,
           g.granted_at, g.organization_id,
           profile_has_organization(p.id) AS has_organization
    FROM profiles p
    LEFT JOIN profile_commercial_data c ON c.profile_id = p.id
    LEFT JOIN LATERAL (
        SELECT count(*) FILTER (WHERE sa.answer = 'yes') AS yes_n,
               count(*) FILTER (WHERE sa.answer = 'partial') AS partial_n,
               count(*) FILTER (WHERE sa.answer = 'no') AS no_n,
               count(*) FILTER (WHERE sa.answer = 'na') AS na_n
        FROM self_assessments s
        JOIN self_assessment_answers sa ON sa.assessment_id = s.id
        WHERE s.profile_id = p.id
    ) a ON true
    LEFT JOIN LATERAL (
        SELECT * FROM organization_creation_grants og
        WHERE og.profile_id = p.id
        ORDER BY (og.status = 'vigente') DESC, og.granted_at DESC
        LIMIT 1
    ) g ON true
), shaped AS (
    SELECT *, (yes_n + partial_n + no_n + na_n) AS answered,
           CASE WHEN yes_n + partial_n + no_n > 0
                THEN round((yes_n + 0.5 * partial_n)::numeric
                           / (yes_n + partial_n + no_n) * 100, 1)
           END AS sort_index
    FROM base
)
SELECT *, count(*) OVER () AS total_rows
FROM shaped
WHERE (CAST(:q AS text) IS NULL
       OR email ILIKE '%' || CAST(:q AS text) || '%'
       OR full_name ILIKE '%' || CAST(:q AS text) || '%'
       OR company_name ILIKE '%' || CAST(:q AS text) || '%')
  AND (CAST(:grant AS text) IS NULL
       OR (CAST(:grant AS text) = 'sin_habilitar' AND grant_id IS NULL)
       OR grant_status = CAST(:grant AS text))
  AND (CAST(:org AS text) IS NULL
       OR (CAST(:org AS text) = 'con' AND has_organization)
       OR (CAST(:org AS text) = 'sin' AND NOT has_organization))
  AND (CAST(:size AS text) IS NULL OR size = CAST(:size AS text))
  AND (CAST(:industry AS text) IS NULL
       OR industry ILIKE '%' || CAST(:industry AS text) || '%')
  AND (CAST(:progress AS text) IS NULL
       OR (CAST(:progress AS text) = 'sin_empezar' AND answered = 0)
       OR (CAST(:progress AS text) = 'en_curso'
           AND answered > 0 AND answered < CAST(:total AS int))
       OR (CAST(:progress AS text) = 'completa'
           AND answered > 0 AND answered >= CAST(:total AS int)))
  AND (CAST(:contact AS text) IS NULL
       OR (CAST(:contact AS text) = 'si' AND commercial_opt_in IS TRUE)
       OR (CAST(:contact AS text) = 'no' AND commercial_opt_in IS NOT TRUE))
  AND (CAST(:since AS date) IS NULL
       OR (created_at AT TIME ZONE 'America/Santiago')::date >= CAST(:since AS date))
  AND (CAST(:until AS date) IS NULL
       OR (created_at AT TIME ZONE 'America/Santiago')::date <= CAST(:until AS date))
ORDER BY
  CASE WHEN CAST(:sort AS text) = 'mayor_indice' THEN sort_index END DESC NULLS LAST,
  created_at DESC, id
LIMIT :limit OFFSET :offset
"""

GRANT_FILTERS = ("sin_habilitar", "vigente", "consumida", "revocada")
ORG_FILTERS = ("con", "sin")
SIZES = ("micro", "pequeña", "mediana", "grande")
PROGRESS_FILTERS = ("sin_empezar", "en_curso", "completa")
SORTS = ("recientes", "mayor_indice")


async def list_people(
    db: AsyncSession,
    q: str | None,
    limit: int,
    offset: int,
    *,
    grant: str | None = None,
    organization: str | None = None,
    size: str | None = None,
    industry: str | None = None,
    progress: str | None = None,
    contact: str | None = None,
    since: date | None = None,
    until: date | None = None,
    sort: str = "recientes",
) -> tuple[int, list[dict]]:
    """Personas con datos comerciales, avance de la autoevaluación y estado de habilitación."""
    try:
        version = await svc.current_catalog_version(db)
        total_questions: int | None = sum(
            len(s["questions"]) for s in await svc.general_questions(db, version.id)
        )
    except svc.EssentialUnavailable:
        total_questions = None
    rows = (
        (
            await db.execute(
                text(_LIST_SQL),
                {
                    "q": q or None,
                    "grant": grant,
                    "org": organization,
                    "size": size,
                    "industry": industry or None,
                    "progress": progress,
                    "total": total_questions or 0,
                    "contact": contact,
                    "since": since,
                    "until": until,
                    "sort": sort,
                    "limit": limit,
                    "offset": offset,
                },
            )
        )
        .mappings()
        .all()
    )
    people = []
    for row in rows:
        answers = (
            ["yes"] * row["yes_n"]
            + ["partial"] * row["partial_n"]
            + ["no"] * row["no_n"]
            + ["na"] * row["na_n"]
        )
        index = svc.compute_index(answers, total_questions or 0)
        drop = {"yes_n", "partial_n", "no_n", "na_n", "sort_index", "total_rows"}
        people.append(
            {
                **{k: row[k] for k in row.keys() if k not in drop},
                "answered": index.answered,
                "total_questions": total_questions,
                "index_value": index.value,
                "index_provisional": (
                    index.provisional if total_questions is not None else None
                ),
            }
        )
    return (rows[0]["total_rows"] if rows else 0), people


_ORGS_SQL = """
WITH base AS (
    SELECT o.id, o.name, o.rut, o.industry, o.size, o.created_at,
           s.status::text AS subscription_status,
           s.commitment_type::text AS commitment_type,
           s.grace_until,
           ow.owner_id, ow.owner_name, ow.owner_email,
           (SELECT count(*) FROM memberships m WHERE m.organization_id = o.id) AS people_count,
           pg.payment_reference
    FROM organizations o
    LEFT JOIN subscriptions s ON s.organization_id = o.id
    LEFT JOIN LATERAL (
        SELECT p.id AS owner_id, p.full_name AS owner_name, p.email AS owner_email
        FROM memberships m JOIN profiles p ON p.id = m.profile_id
        WHERE m.organization_id = o.id AND m.role = 'owner'
        ORDER BY m.created_at LIMIT 1
    ) ow ON true
    LEFT JOIN LATERAL (
        SELECT g.payment_reference FROM organization_creation_grants g
        WHERE g.organization_id = o.id ORDER BY g.granted_at DESC LIMIT 1
    ) pg ON true
)
SELECT *, count(*) OVER () AS total_rows
FROM base
WHERE (CAST(:q AS text) IS NULL
       OR name ILIKE '%' || CAST(:q AS text) || '%'
       OR rut ILIKE '%' || CAST(:q AS text) || '%'
       OR owner_email ILIKE '%' || CAST(:q AS text) || '%'
       OR owner_name ILIKE '%' || CAST(:q AS text) || '%')
  AND (CAST(:status AS text) IS NULL OR subscription_status = CAST(:status AS text))
  AND (CAST(:commitment AS text) IS NULL OR commitment_type = CAST(:commitment AS text))
  AND (CAST(:size AS text) IS NULL OR size = CAST(:size AS text))
  AND (CAST(:since AS date) IS NULL
       OR (created_at AT TIME ZONE 'America/Santiago')::date >= CAST(:since AS date))
  AND (CAST(:until AS date) IS NULL
       OR (created_at AT TIME ZONE 'America/Santiago')::date <= CAST(:until AS date))
ORDER BY created_at DESC, id
LIMIT :limit OFFSET :offset
"""

SUBSCRIPTION_STATUSES = ("active", "grace", "suspended", "cancelled")
COMMITMENTS = ("monthly", "annual_commitment_monthly_billing")


async def list_organizations(
    db: AsyncSession,
    q: str | None,
    limit: int,
    offset: int,
    *,
    status: str | None = None,
    commitment: str | None = None,
    size: str | None = None,
    since: date | None = None,
    until: date | None = None,
) -> tuple[int, list[dict]]:
    """Todas las organizaciones (incluidas las de prueba) con suscripción, propietaria y personas."""
    rows = (
        (
            await db.execute(
                text(_ORGS_SQL),
                {
                    "q": q or None,
                    "status": status,
                    "commitment": commitment,
                    "size": size,
                    "since": since,
                    "until": until,
                    "limit": limit,
                    "offset": offset,
                },
            )
        )
        .mappings()
        .all()
    )
    items = [{k: r[k] for k in r.keys() if k != "total_rows"} for r in rows]
    return (rows[0]["total_rows"] if rows else 0), items


_HISTORY_GRANTS_SQL = """
SELECT g.id, g.status, g.payment_reference, g.notes, g.granted_at, g.consumed_at,
       g.revoked_at, g.organization_id, o.name AS organization_name,
       gb.id AS granted_by_id, gb.full_name AS granted_by_name, gb.email AS granted_by_email,
       rb.id AS revoked_by_id, rb.full_name AS revoked_by_name, rb.email AS revoked_by_email
FROM organization_creation_grants g
JOIN profiles gb ON gb.id = g.granted_by
LEFT JOIN profiles rb ON rb.id = g.revoked_by
LEFT JOIN organizations o ON o.id = g.organization_id
WHERE g.profile_id = :p
ORDER BY g.granted_at DESC, g.id
"""

_HISTORY_EVENTS_SQL = """
SELECT e.grant_id, e.from_status, e.to_status, e.created_at,
       e.actor_profile_id, a.full_name AS actor_name, a.email AS actor_email
FROM organization_creation_grant_events e
JOIN organization_creation_grants g ON g.id = e.grant_id
LEFT JOIN profiles a ON a.id = e.actor_profile_id
WHERE g.profile_id = :p
ORDER BY e.created_at, e.id
"""


async def grant_history(db: AsyncSession, profile_id: uuid.UUID) -> list[dict]:
    """Habilitaciones de una persona (la más reciente primero), cada una con sus eventos."""
    if await db.get(Profile, profile_id) is None:
        raise PersonNotFound
    grants = (
        (await db.execute(text(_HISTORY_GRANTS_SQL), {"p": profile_id}))
        .mappings()
        .all()
    )
    events = (
        (await db.execute(text(_HISTORY_EVENTS_SQL), {"p": profile_id}))
        .mappings()
        .all()
    )
    by_grant: dict[uuid.UUID, list[dict]] = {}
    for e in events:
        by_grant.setdefault(e["grant_id"], []).append(
            {k: e[k] for k in e.keys() if k != "grant_id"}
        )
    return [{**dict(g), "events": by_grant.get(g["id"], [])} for g in grants]


async def grant(
    db: AsyncSession,
    *,
    profile_id: uuid.UUID,
    granted_by: uuid.UUID,
    payment_reference: str,
    notes: str | None,
) -> OrganizationCreationGrant:
    if await db.get(Profile, profile_id) is None:
        raise PersonNotFound
    existing = await db.execute(
        text(
            "SELECT 1 FROM organization_creation_grants "
            "WHERE profile_id = :p AND status = 'vigente'"
        ),
        {"p": profile_id},
    )
    if existing.first() is not None:
        raise GrantConflict("La persona ya tiene una habilitación vigente.")
    row = OrganizationCreationGrant(
        profile_id=profile_id,
        granted_by=granted_by,
        payment_reference=payment_reference,
        notes=notes,
    )
    db.add(row)
    await db.flush()
    await db.refresh(row)
    return row


async def revoke(
    db: AsyncSession, *, grant_id: uuid.UUID, revoked_by: uuid.UUID
) -> OrganizationCreationGrant:
    row = await db.get(OrganizationCreationGrant, grant_id)
    if row is None:
        raise GrantNotFound
    if row.status != "vigente":
        raise GrantConflict(
            f"La habilitación ya está {row.status}; no se puede revocar."
        )
    await db.execute(
        text(
            "UPDATE organization_creation_grants SET status = 'revocada', "
            "revoked_by = :by, revoked_at = now() WHERE id = :id"
        ),
        {"by": revoked_by, "id": grant_id},
    )
    await db.refresh(row)
    return row
