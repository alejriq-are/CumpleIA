"""Panel interno (F2b-2): personas registradas y habilitaciones, solo superadmin."""

import json
import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app.core.deps import get_current_profile
from app.db.models import Profile
from app.db.session import get_db
from app.main import app
from app.services.assessment_catalog import import_catalog
from scripts.import_autoevaluacion_catalogo import DEFAULT_FILE
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

COMMERCIAL = {
    "phone": "+56 9 1234 5678",
    "company_name": "Academia Horizonte SpA",
    "rut": "76.086.428-5",
    "industry": "Educación",
    "size": "pequeña",
    "accepts_notice": True,
    "commercial_opt_in": True,
}


class Person:
    def __init__(self, superadmin: bool):
        self.profile_id, self.auth_id = uuid.uuid4(), uuid.uuid4()
        self.superadmin = superadmin
        self.token = uuid.uuid4().hex
        self.email = f"adm-{self.token}@example.invalid"


@pytest.fixture(scope="module")
def official() -> dict:
    return json.loads(DEFAULT_FILE.read_text(encoding="utf-8"))


@pytest_asyncio.fixture
async def make_person(_session_factory, official):
    async with _session_factory() as db:
        await import_catalog(db, official)
        await db.commit()
    created: list[Person] = []

    async def _make(superadmin: bool = False) -> Person:
        person = Person(superadmin)
        async with _session_factory() as db:
            db.add(
                Profile(
                    id=person.profile_id,
                    auth_user_id=person.auth_id,
                    email=person.email,
                    full_name=f"Persona {person.token[:6]}",
                    is_superadmin=superadmin,
                )
            )
            await db.commit()
        created.append(person)
        return person

    yield _make
    async with _session_factory() as db:
        for p in created:
            orgs = (
                (
                    await db.execute(
                        text(
                            "SELECT organization_id FROM memberships WHERE profile_id = :p"
                        ),
                        {"p": p.profile_id},
                    )
                )
                .scalars()
                .all()
            )
            await db.execute(
                text(
                    "UPDATE organization_creation_grants SET organization_id = NULL "
                    "WHERE profile_id = :p"
                ),
                {"p": p.profile_id},
            )
            for org in orgs:
                for table in ("memberships", "subscriptions"):
                    await db.execute(
                        text(f"DELETE FROM {table} WHERE organization_id = :o"),
                        {"o": org},
                    )
                await db.execute(
                    text("DELETE FROM organizations WHERE id = :o"), {"o": org}
                )
            await db.execute(
                text(
                    "DELETE FROM organization_creation_grants "
                    "WHERE profile_id = :p OR granted_by = :p"
                ),
                {"p": p.profile_id},
            )
            for table in ("self_assessments", "profile_commercial_data"):
                await db.execute(
                    text(f"DELETE FROM {table} WHERE profile_id = :p"),
                    {"p": p.profile_id},
                )
            await db.execute(
                text("DELETE FROM profiles WHERE id = :p"), {"p": p.profile_id}
            )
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


async def _find(client, person):
    r = await client.get("/admin/personas", params={"q": person.token})
    assert r.status_code == 200, r.text
    return r.json()


async def test_solo_superadmin_entra_al_panel(make_person, act_as):
    person = await make_person()
    other = await make_person()
    client = act_as(person)
    assert (await client.get("/admin/personas")).status_code == 403
    r = await client.post(
        f"/admin/personas/{other.profile_id}/habilitaciones",
        json={"payment_reference": "TRF-1"},
    )
    assert r.status_code == 403
    r = await client.post(f"/admin/habilitaciones/{uuid.uuid4()}/revocar")
    assert r.status_code == 403
    async with act_as(person) as c:
        assert (
            await c.get("/admin/personas", params={"q": other.token})
        ).status_code == 403


async def test_lista_muestra_datos_comerciales_avance_e_indice(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    async with act_as(person) as c:
        catalog = (await c.get("/autoevaluacion/esencial/catalogo")).json()
        ids = [q["id"] for s in catalog["sections"] for q in s["questions"]][:3]
        r = await c.put("/me/datos-comerciales", json=COMMERCIAL)
        assert r.status_code == 200, r.text
        for qid, answer in zip(ids, ("yes", "partial", "no"), strict=True):
            r = await c.put(
                f"/autoevaluacion/esencial/respuestas/{qid}", json={"answer": answer}
            )
            assert r.status_code == 200, r.text
    async with act_as(admin) as c:
        body = await _find(c, person)
    assert body["total"] == 1
    item = body["items"][0]
    assert item["email"] == person.email
    assert item["company_name"] == "Academia Horizonte SpA"
    assert item["rut"] == "76086428-5"
    assert item["phone"] == "+56912345678"
    assert item["commercial_opt_in"] is True
    assert item["answered"] == 3 and item["total_questions"] == 38
    assert item["index_value"] == 50.0 and item["index_provisional"] is True
    assert item["grant_status"] is None and item["has_organization"] is False


async def test_persona_sin_datos_ni_respuestas_aparece_vacia(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    async with act_as(admin) as c:
        item = (await _find(c, person))["items"][0]
    assert item["company_name"] is None and item["commercial_opt_in"] is None
    assert item["answered"] == 0 and item["index_value"] is None


async def test_busqueda_y_paginacion(make_person, act_as):
    admin = await make_person(superadmin=True)
    await make_person()
    async with act_as(admin) as c:
        todas = (await c.get("/admin/personas", params={"limit": 1})).json()
        assert todas["total"] >= 2 and len(todas["items"]) == 1
        vacia = (
            await c.get(
                "/admin/personas", params={"q": "no-existe-" + uuid.uuid4().hex}
            )
        ).json()
        assert vacia == {"total": 0, "items": []}
        assert (await c.get("/admin/personas", params={"limit": 0})).status_code == 422
        assert (
            await c.get("/admin/personas", params={"limit": 500})
        ).status_code == 422


async def test_habilitar_registra_quien_y_deja_a_la_persona_crear_organizacion(
    make_person, act_as
):
    admin = await make_person(superadmin=True)
    person = await make_person()
    async with act_as(admin) as c:
        r = await c.post(
            f"/admin/personas/{person.profile_id}/habilitaciones",
            json={"payment_reference": "  TRF-2026-0001  ", "notes": " pago marzo "},
        )
        assert r.status_code == 201, r.text
        grant = r.json()
        assert grant["status"] == "vigente"
        assert grant["payment_reference"] == "TRF-2026-0001"
        assert grant["notes"] == "pago marzo"
        assert grant["granted_by"] == str(admin.profile_id)
        item = (await _find(c, person))["items"][0]
        assert item["grant_status"] == "vigente"
        assert item["grant_id"] == grant["id"]
        assert item["payment_reference"] == "TRF-2026-0001"
    async with act_as(person) as c:
        r = await c.post("/organizations", json={"name": f"Org {person.token[:6]}"})
        assert r.status_code == 201, r.text
        org_id = r.json()["id"]
    async with act_as(admin) as c:
        item = (await _find(c, person))["items"][0]
        assert item["grant_status"] == "consumida"
        assert item["has_organization"] is True
        assert item["organization_id"] == org_id


async def test_validaciones_y_conflictos_al_habilitar(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    url = f"/admin/personas/{person.profile_id}/habilitaciones"
    async with act_as(admin) as c:
        for body in (
            {},
            {"payment_reference": "  "},
            {"payment_reference": "ab"},
            {"payment_reference": "x" * 201},
            {"payment_reference": "TRF-1", "notes": "n" * 1001},
        ):
            assert (await c.post(url, json=body)).status_code == 422, body
        r = await c.post(
            f"/admin/personas/{uuid.uuid4()}/habilitaciones",
            json={"payment_reference": "TRF-1"},
        )
        assert r.status_code == 404
        assert (
            await c.post(url, json={"payment_reference": "TRF-1"})
        ).status_code == 201
        r = await c.post(url, json={"payment_reference": "TRF-2"})
        assert r.status_code == 409
        assert "vigente" in r.json()["detail"]


async def test_revocar_deja_evento_y_permite_volver_a_habilitar(
    make_person, act_as, _session_factory
):
    admin = await make_person(superadmin=True)
    person = await make_person()
    url = f"/admin/personas/{person.profile_id}/habilitaciones"
    async with act_as(admin) as c:
        grant = (await c.post(url, json={"payment_reference": "TRF-1"})).json()
        r = await c.post(f"/admin/habilitaciones/{grant['id']}/revocar")
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["status"] == "revocada"
        assert body["revoked_by"] == str(admin.profile_id)
        assert body["revoked_at"] is not None
        assert (
            await c.post(f"/admin/habilitaciones/{grant['id']}/revocar")
        ).status_code == 409
        assert (
            await c.post(f"/admin/habilitaciones/{uuid.uuid4()}/revocar")
        ).status_code == 404
        item = (await _find(c, person))["items"][0]
        assert item["grant_status"] == "revocada"
        assert (
            await c.post(url, json={"payment_reference": "TRF-2"})
        ).status_code == 201
        item = (await _find(c, person))["items"][0]
        assert item["grant_status"] == "vigente"
        assert item["payment_reference"] == "TRF-2"
    async with act_as(person) as c:
        pass
    async with _session_factory() as db:
        events = (
            await db.execute(
                text(
                    "SELECT e.from_status, e.to_status, e.actor_profile_id "
                    "FROM organization_creation_grant_events e "
                    "JOIN organization_creation_grants g ON g.id = e.grant_id "
                    "WHERE g.profile_id = :p ORDER BY e.created_at"
                ),
                {"p": person.profile_id},
            )
        ).all()
    assert [(e[0], e[1]) for e in events] == [
        (None, "vigente"),
        ("vigente", "revocada"),
        (None, "vigente"),
    ]
    assert all(e[2] == admin.profile_id for e in events)


async def test_revocada_no_deja_crear_organizacion(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    async with act_as(admin) as c:
        grant = (
            await c.post(
                f"/admin/personas/{person.profile_id}/habilitaciones",
                json={"payment_reference": "TRF-1"},
            )
        ).json()
        await c.post(f"/admin/habilitaciones/{grant['id']}/revocar")
    async with act_as(person) as c:
        r = await c.post("/organizations", json={"name": "Org revocada"})
        assert r.status_code == 403


async def test_consumida_no_se_revoca(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    async with act_as(admin) as c:
        grant = (
            await c.post(
                f"/admin/personas/{person.profile_id}/habilitaciones",
                json={"payment_reference": "TRF-1"},
            )
        ).json()
    async with act_as(person) as c:
        r = await c.post("/organizations", json={"name": f"Org {person.token[:6]}"})
        assert r.status_code == 201
    async with act_as(admin) as c:
        r = await c.post(f"/admin/habilitaciones/{grant['id']}/revocar")
        assert r.status_code == 409
        assert "consumida" in r.json()["detail"]


async def test_la_persona_sigue_sin_ver_datos_ajenos(
    make_person, act_as, _app_session_factory
):
    """La lectura de superadmin no abre las tablas a personas comunes."""
    person = await make_person()
    other = await make_person()
    async with act_as(other) as c:
        assert (
            await c.put("/me/datos-comerciales", json=COMMERCIAL)
        ).status_code == 200
    async with _app_session_factory() as db:
        await db.execute(
            text("SELECT set_config('request.jwt.claim.sub', :s, false)"),
            {"s": str(person.auth_id)},
        )
        assert (
            await db.scalar(text("SELECT count(*) FROM profile_commercial_data")) == 0
        )
        await db.rollback()


# --- Panel interno 2: filtros y organizaciones ------------------------------------------------


async def _ids(client, person, **params):
    r = await client.get("/admin/personas", params={"q": person.token, **params})
    assert r.status_code == 200, r.text
    return [i["id"] for i in r.json()["items"]]


async def test_filtros_de_personas(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    pid = str(person.profile_id)
    async with act_as(person) as c:
        catalog = (await c.get("/autoevaluacion/esencial/catalogo")).json()
        ids = [q["id"] for s in catalog["sections"] for q in s["questions"]]
        await c.put("/me/datos-comerciales", json=COMMERCIAL)
        await c.put(
            f"/autoevaluacion/esencial/respuestas/{ids[0]}", json={"answer": "yes"}
        )
    async with act_as(admin) as c:
        assert pid in await _ids(c, person, habilitacion="sin_habilitar")
        assert pid not in await _ids(c, person, habilitacion="vigente")
        assert pid in await _ids(c, person, organizacion="sin")
        assert pid not in await _ids(c, person, organizacion="con")
        assert pid in await _ids(c, person, tamano="pequeña")
        assert pid not in await _ids(c, person, tamano="grande")
        assert pid in await _ids(c, person, rubro="educaci")
        assert pid not in await _ids(c, person, rubro="minería")
        assert pid in await _ids(c, person, autoevaluacion="en_curso")
        assert pid not in await _ids(c, person, autoevaluacion="sin_empezar")
        assert pid not in await _ids(c, person, autoevaluacion="completa")
        assert pid in await _ids(c, person, contacto_comercial="si")
        assert pid not in await _ids(c, person, contacto_comercial="no")
        assert pid in await _ids(c, person, desde="2020-01-01", hasta="2099-01-01")
        assert pid not in await _ids(c, person, desde="2099-01-01")
        assert pid not in await _ids(c, person, hasta="2020-01-01")
        assert (
            await c.get("/admin/personas", params={"habilitacion": "otra"})
        ).status_code == 422
        r = await c.get("/admin/personas", params={"orden": "mayor_indice"})
        assert r.status_code == 200
        values = [i["index_value"] for i in r.json()["items"]]
        known = [v for v in values if v is not None]
        assert known == sorted(known, reverse=True)
        assert values[: len(known)] == known  # los sin índice quedan al final


async def test_filtro_habilitacion_y_organizacion_tras_crear(make_person, act_as):
    admin = await make_person(superadmin=True)
    person = await make_person()
    pid = str(person.profile_id)
    async with act_as(admin) as c:
        await c.post(
            f"/admin/personas/{person.profile_id}/habilitaciones",
            json={"payment_reference": "TRF-F1"},
        )
        assert pid in await _ids(c, person, habilitacion="vigente")
    async with act_as(person) as c:
        assert (
            await c.post("/organizations", json={"name": f"Org {person.token[:6]}"})
        ).status_code == 201
    async with act_as(admin) as c:
        assert pid in await _ids(c, person, habilitacion="consumida")
        assert pid in await _ids(c, person, organizacion="con")
        assert pid not in await _ids(c, person, organizacion="sin")


async def test_organizaciones_lista_suscripcion_propietaria_y_pago(make_person, act_as):
    admin = await make_person(superadmin=True)
    owner = await make_person()
    name = f"Org {owner.token[:8]}"
    async with act_as(admin) as c:
        await c.post(
            f"/admin/personas/{owner.profile_id}/habilitaciones",
            json={"payment_reference": "TRF-ORG-1"},
        )
    async with act_as(owner) as c:
        r = await c.post("/organizations", json={"name": name})
        assert r.status_code == 201, r.text
        org_id = r.json()["id"]
    async with act_as(admin) as c:
        r = await c.get("/admin/organizaciones", params={"q": name})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["total"] == 1
        item = body["items"][0]
        assert item["id"] == org_id and item["name"] == name
        assert item["owner_email"] == owner.email
        assert item["people_count"] == 1
        assert item["payment_reference"] == "TRF-ORG-1"
        assert item["subscription_status"] == "active"
        assert item["commitment_type"] in (
            "monthly",
            "annual_commitment_monthly_billing",
        )
        by_owner = await c.get("/admin/organizaciones", params={"q": owner.email})
        assert by_owner.json()["total"] == 1
        for params in (
            {"estado": "active"},
            {"compromiso": item["commitment_type"]},
            {"desde": "2020-01-01", "hasta": "2099-01-01"},
        ):
            r = await c.get("/admin/organizaciones", params={"q": name, **params})
            assert r.json()["total"] == 1, params
        for params in (
            {"estado": "cancelled"},
            {"desde": "2099-01-01"},
            {"tamano": "grande"},
        ):
            r = await c.get("/admin/organizaciones", params={"q": name, **params})
            assert r.json()["total"] == 0, params
        assert (
            await c.get("/admin/organizaciones", params={"estado": "x"})
        ).status_code == 422


async def test_organizaciones_solo_superadmin(make_person, act_as):
    person = await make_person()
    async with act_as(person) as c:
        assert (await c.get("/admin/organizaciones")).status_code == 403


async def test_historial_de_habilitaciones_muestra_quien_y_cuando(make_person, act_as):
    admin = await make_person(superadmin=True)
    other_admin = await make_person(superadmin=True)
    person = await make_person()
    url = f"/admin/personas/{person.profile_id}/habilitaciones"
    async with act_as(admin) as c:
        assert (await c.get(url)).json() == {"items": []}
        first = (
            await c.post(url, json={"payment_reference": "TRF-H1", "notes": "primera"})
        ).json()
    async with act_as(other_admin) as c:
        assert (
            await c.post(f"/admin/habilitaciones/{first['id']}/revocar")
        ).status_code == 200
        second = (await c.post(url, json={"payment_reference": "TRF-H2"})).json()
    async with act_as(person) as c:
        r = await c.post("/organizations", json={"name": f"Org {person.token[:6]}"})
        assert r.status_code == 201, r.text
    async with act_as(admin) as c:
        r = await c.get(url)
        assert r.status_code == 200, r.text
        items = r.json()["items"]
        assert [i["payment_reference"] for i in items] == ["TRF-H2", "TRF-H1"]
        latest, old = items
        assert latest["status"] == "consumida" and latest["id"] == second["id"]
        assert latest["organization_name"] == f"Org {person.token[:6]}"
        assert latest["granted_by_email"] == other_admin.email
        assert [(e["from_status"], e["to_status"]) for e in latest["events"]] == [
            (None, "vigente"),
            ("vigente", "consumida"),
        ]
        assert old["status"] == "revocada" and old["notes"] == "primera"
        assert old["granted_by_email"] == admin.email
        assert old["revoked_by_email"] == other_admin.email
        assert [(e["from_status"], e["to_status"]) for e in old["events"]] == [
            (None, "vigente"),
            ("vigente", "revocada"),
        ]
        assert old["events"][1]["actor_email"] == other_admin.email
        assert (
            await c.get(f"/admin/personas/{uuid.uuid4()}/habilitaciones")
        ).status_code == 404


async def test_historial_solo_superadmin(make_person, act_as):
    person = await make_person()
    other = await make_person()
    async with act_as(person) as c:
        r = await c.get(f"/admin/personas/{other.profile_id}/habilitaciones")
        assert r.status_code == 403
