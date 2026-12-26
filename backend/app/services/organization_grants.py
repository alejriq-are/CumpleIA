"""Panel interno (F2b-2): personas registradas y habilitaciones para crear organización."""

import uuid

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
SELECT p.id, p.full_name, p.email, p.created_at,
       c.phone, c.company_name, c.rut, c.industry, c.size,
       c.commercial_opt_in, c.notice_accepted_at,
       COALESCE(a.counts, '{}'::jsonb) AS counts,
       g.id AS grant_id, g.status AS grant_status, g.payment_reference,
       g.granted_at, g.organization_id,
       profile_has_organization(p.id) AS has_organization,
       count(*) OVER () AS total_rows
FROM profiles p
LEFT JOIN profile_commercial_data c ON c.profile_id = p.id
LEFT JOIN LATERAL (
    SELECT jsonb_object_agg(x.answer, x.n) AS counts
    FROM (
        SELECT sa.answer, count(*) AS n
        FROM self_assessments s
        JOIN self_assessment_answers sa ON sa.assessment_id = s.id
        WHERE s.profile_id = p.id
        GROUP BY sa.answer
    ) x
) a ON true
LEFT JOIN LATERAL (
    SELECT * FROM organization_creation_grants og
    WHERE og.profile_id = p.id
    ORDER BY (og.status = 'vigente') DESC, og.granted_at DESC
    LIMIT 1
) g ON true
WHERE (CAST(:q AS text) IS NULL
       OR p.email ILIKE '%' || CAST(:q AS text) || '%'
       OR p.full_name ILIKE '%' || CAST(:q AS text) || '%'
       OR c.company_name ILIKE '%' || CAST(:q AS text) || '%')
ORDER BY p.created_at DESC, p.id
LIMIT :limit OFFSET :offset
"""


async def list_people(
    db: AsyncSession, q: str | None, limit: int, offset: int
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
                text(_LIST_SQL), {"q": q or None, "limit": limit, "offset": offset}
            )
        )
        .mappings()
        .all()
    )
    people = []
    for row in rows:
        counts = row["counts"] or {}
        answers = [a for a, n in counts.items() for _ in range(int(n))]
        index = svc.compute_index(answers, total_questions or 0)
        people.append(
            {
                **{k: row[k] for k in row.keys() if k not in ("counts", "total_rows")},
                "answered": index.answered,
                "total_questions": total_questions,
                "index_value": index.value,
                "index_provisional": (
                    index.provisional if total_questions is not None else None
                ),
            }
        )
    return (rows[0]["total_rows"] if rows else 0), people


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
