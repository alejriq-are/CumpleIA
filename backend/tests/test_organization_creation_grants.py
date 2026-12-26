"""Habilitación para crear organización (F2b-1): API, política de la base y registro de eventos."""

import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select, text
from sqlalchemy.exc import DBAPIError

from app.core.deps import get_current_profile
from app.db.models import Membership, Organization, Profile
from app.db.session import get_db
from app.main import app
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

MENSAJE = "Tu cuenta aún no está habilitada para crear una organización."


class Person:
    def __init__(self, profile_id, auth_id, superadmin):
        self.profile_id, self.auth_id, self.superadmin = profile_id, auth_id, superadmin


@pytest_asyncio.fixture
async def make_person(_session_factory, _app_session_factory):
    created: list[Person] = []

    async def _make(superadmin: bool = False) -> Person:
        person = Person(uuid.uuid4(), uuid.uuid4(), superadmin)
        async with _session_factory() as db:
            db.add(
                Profile(
                    id=person.profile_id,
                    auth_user_id=person.auth_id,
                    email=f"hab-{person.profile_id}@example.invalid",
                    is_superadmin=superadmin,
                )
            )
            await db.commit()
        created.append(person)
        return person

    yield _make
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)
    async with _session_factory() as db:
        for person in created:
            org_ids = (
                await db.scalars(
                    select(Membership.organization_id).where(
                        Membership.profile_id == person.profile_id
                    )
                )
            ).all()
            await db.execute(
                delete(Membership).where(Membership.profile_id == person.profile_id)
            )
            if org_ids:
                await db.execute(
                    delete(Organization).where(Organization.id.in_(org_ids))
                )
            await db.execute(delete(Profile).where(Profile.id == person.profile_id))
        await db.commit()


@pytest.fixture
def act_as(_app_session_factory):
    def _act(person: Person) -> AsyncClient:
        app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
            person.auth_id
        )
        app.dependency_overrides[get_db] = _make_rls_db_override(
            person.auth_id, _app_session_factory
        )
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    yield _act
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)


async def grants_of(session_factory, profile_id):
    async with session_factory() as db:
        return (
            await db.execute(
                text(
                    "SELECT status, organization_id, consumed_at FROM "
                    "organization_creation_grants WHERE profile_id = :p ORDER BY granted_at"
                ),
                {"p": profile_id},
            )
        ).all()


async def events_of(session_factory, profile_id):
    async with session_factory() as db:
        return (
            await db.execute(
                text(
                    "SELECT e.from_status, e.to_status, e.actor_profile_id "
                    "FROM organization_creation_grant_events e "
                    "JOIN organization_creation_grants g ON g.id = e.grant_id "
                    "WHERE g.profile_id = :p ORDER BY e.created_at, e.to_status"
                ),
                {"p": profile_id},
            )
        ).all()


async def app_session(app_session_factory, auth_id):
    db = app_session_factory()
    session = await db.__aenter__()
    await session.execute(
        text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
        {"s": str(auth_id)},
    )
    return db, session


# --- API ---------------------------------------------------------------------------------------


async def test_sin_habilitacion_no_se_crea_la_organizacion(
    make_person, act_as, _session_factory
):
    person = await make_person()
    async with act_as(person) as client:
        r = await client.post("/organizations", json={"name": "Sin habilitación SpA"})
    assert r.status_code == 403 and r.json()["detail"] == MENSAJE
    async with _session_factory() as db:
        assert (
            await db.scalar(
                select(Organization.id).where(
                    Organization.name == "Sin habilitación SpA"
                )
            )
            is None
        )


async def test_con_habilitacion_se_crea_y_se_consume_una_sola_vez(
    make_person, act_as, give_creation_grant, _session_factory
):
    person = await make_person()
    await give_creation_grant(person.profile_id, "TRF-1234")
    async with act_as(person) as client:
        r = await client.post("/organizations", json={"name": "Habilitada SpA"})
        assert r.status_code == 201 and r.json()["role"] == "owner"
        org_id = uuid.UUID(r.json()["id"])
        second = await client.post("/organizations", json={"name": "Segunda SpA"})
    assert second.status_code == 403 and second.json()["detail"] == MENSAJE
    ((status, organization_id, consumed_at),) = await grants_of(
        _session_factory, person.profile_id
    )
    assert (
        status == "consumida" and organization_id == org_id and consumed_at is not None
    )
    events = await events_of(_session_factory, person.profile_id)
    assert [(e[0], e[1]) for e in events] == [
        (None, "vigente"),
        ("vigente", "consumida"),
    ]
    assert events[1][2] == person.profile_id


async def test_habilitacion_revocada_no_habilita(
    make_person, act_as, give_creation_grant, _session_factory
):
    person = await make_person()
    await give_creation_grant(person.profile_id)
    async with _session_factory() as db:
        await db.execute(
            text(
                "UPDATE organization_creation_grants SET status = 'revocada', "
                "revoked_at = now() WHERE profile_id = :p"
            ),
            {"p": person.profile_id},
        )
        await db.commit()
    async with act_as(person) as client:
        r = await client.post("/organizations", json={"name": "Revocada SpA"})
    assert r.status_code == 403


async def test_superadmin_crea_sin_habilitacion_y_no_consume_nada(
    make_person, act_as, _session_factory
):
    admin = await make_person(superadmin=True)
    async with act_as(admin) as client:
        r = await client.post("/organizations", json={"name": "Superadmin QA SpA"})
    assert r.status_code == 201
    assert await grants_of(_session_factory, admin.profile_id) == []


# --- Política de la base (cualquier camino directo) --------------------------------------------


async def test_la_base_rechaza_crear_organizacion_sin_habilitacion(
    make_person, _app_session_factory
):
    person = await make_person()
    cm, db = await app_session(_app_session_factory, person.auth_id)
    try:
        with pytest.raises(DBAPIError, match="row-level security"):
            await db.execute(
                text("INSERT INTO organizations (id, name) VALUES (:i, 'Directa SpA')"),
                {"i": uuid.uuid4()},
            )
        await db.rollback()
    finally:
        await cm.__aexit__(None, None, None)


async def test_la_base_permite_con_habilitacion_pero_no_consumir_en_organizacion_ajena(
    make_person, give_creation_grant, _app_session_factory, org_b_id
):
    person = await make_person()
    await give_creation_grant(person.profile_id)
    cm, db = await app_session(_app_session_factory, person.auth_id)
    try:
        await db.execute(
            text("INSERT INTO organizations (id, name) VALUES (:i, 'Directa OK SpA')"),
            {"i": uuid.uuid4()},
        )
        with pytest.raises(DBAPIError, match="Solo el propietario"):
            await db.execute(
                text("SELECT consume_organization_creation_grant(:o)"), {"o": org_b_id}
            )
        await db.rollback()
    finally:
        await cm.__aexit__(None, None, None)


async def test_la_aplicacion_no_otorga_ni_modifica_habilitaciones(
    make_person, give_creation_grant, _app_session_factory, _session_factory
):
    person = await make_person()
    await give_creation_grant(person.profile_id)
    cm, db = await app_session(_app_session_factory, person.auth_id)
    try:
        with pytest.raises(DBAPIError, match="row-level security"):
            await db.execute(
                text(
                    "INSERT INTO organization_creation_grants "
                    "(profile_id, payment_reference, granted_by) VALUES (:p, 'AUTO-1', :p)"
                ),
                {"p": person.profile_id},
            )
        await db.rollback()
        await db.execute(
            text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
            {"s": str(person.auth_id)},
        )
        own = await db.scalar(text("SELECT count(*) FROM organization_creation_grants"))
        changed = await db.execute(
            text(
                "UPDATE organization_creation_grants SET status = 'revocada', revoked_at = now()"
            )
        )
        assert own == 1 and changed.rowcount == 0
        with pytest.raises(DBAPIError):
            await db.execute(text("DELETE FROM organization_creation_grants"))
        await db.rollback()
    finally:
        await cm.__aexit__(None, None, None)
    assert [g[0] for g in await grants_of(_session_factory, person.profile_id)] == [
        "vigente"
    ]


async def test_cada_persona_ve_solo_sus_habilitaciones_y_el_superadmin_todas(
    make_person, give_creation_grant, _app_session_factory
):
    a, b, admin = await make_person(), await make_person(), await make_person(True)
    await give_creation_grant(a.profile_id)
    await give_creation_grant(b.profile_id)
    counts = {}
    for name, person in (("a", a), ("admin", admin)):
        cm, db = await app_session(_app_session_factory, person.auth_id)
        try:
            counts[name] = await db.scalar(
                text(
                    "SELECT count(*) FROM organization_creation_grants "
                    "WHERE profile_id IN (:a, :b)"
                ),
                {"a": a.profile_id, "b": b.profile_id},
            )
            if name == "a":
                events = await db.scalar(
                    text("SELECT count(*) FROM organization_creation_grant_events")
                )
                assert events == 0  # el registro es solo para superadmin
        finally:
            await cm.__aexit__(None, None, None)
    assert counts == {"a": 1, "admin": 2}


# --- Integridad en la base ---------------------------------------------------------------------


async def test_reglas_de_integridad_de_la_habilitacion(
    make_person, give_creation_grant, _session_factory
):
    person = await make_person()
    await give_creation_grant(person.profile_id)
    async with _session_factory() as db:
        with pytest.raises(DBAPIError):  # una sola vigente por persona
            await db.execute(
                text(
                    "INSERT INTO organization_creation_grants "
                    "(profile_id, payment_reference, granted_by) VALUES (:p, 'TRF-2', :p)"
                ),
                {"p": person.profile_id},
            )
        await db.rollback()
        with pytest.raises(DBAPIError):  # referencia de pago muy corta
            await db.execute(
                text(
                    "INSERT INTO organization_creation_grants "
                    "(profile_id, payment_reference, granted_by, status) "
                    "VALUES (:p, 'x', :p, 'revocada')"
                ),
                {"p": person.profile_id},
            )
        await db.rollback()
        with pytest.raises(DBAPIError, match="no se modifican"):
            await db.execute(
                text(
                    "UPDATE organization_creation_grants SET payment_reference = 'OTRA-REF', "
                    "status = 'revocada', revoked_at = now() WHERE profile_id = :p"
                ),
                {"p": person.profile_id},
            )
        await db.rollback()
        await db.execute(
            text(
                "UPDATE organization_creation_grants SET status = 'revocada', "
                "revoked_at = now() WHERE profile_id = :p"
            ),
            {"p": person.profile_id},
        )
        with pytest.raises(DBAPIError, match="no permitida"):  # estado final
            await db.execute(
                text(
                    "UPDATE organization_creation_grants SET status = 'vigente' "
                    "WHERE profile_id = :p"
                ),
                {"p": person.profile_id},
            )
        await db.rollback()


async def test_eventos_de_solo_agregado_y_borrar_la_organizacion_conserva_el_historial(
    make_person, act_as, give_creation_grant, _session_factory
):
    person = await make_person()
    await give_creation_grant(person.profile_id)
    async with act_as(person) as client:
        org_id = uuid.UUID(
            (
                await client.post("/organizations", json={"name": "Historial SpA"})
            ).json()["id"]
        )
    async with _session_factory() as db:
        with pytest.raises(DBAPIError, match="solo agregado"):
            await db.execute(
                text("UPDATE organization_creation_grant_events SET to_status = 'x'")
            )
        await db.rollback()
        await db.execute(delete(Membership).where(Membership.organization_id == org_id))
        await db.execute(delete(Organization).where(Organization.id == org_id))
        await db.commit()
    ((status, organization_id, _),) = await grants_of(
        _session_factory, person.profile_id
    )
    assert status == "consumida" and organization_id is None
    assert len(await events_of(_session_factory, person.profile_id)) == 2
