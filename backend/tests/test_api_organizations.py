"""Tests de PATCH /organizations (edición de datos de la organización).

Hasta esta tarea no existía ningún flujo de edición — los datos de
identificación (nombre, RUT, rubro, tamaño) solo se podían fijar al crear la
organización (`POST /organizations`, ya cubierto en test_provisioning.py) o
vía el seed de desarrollo. Usa el mismo patrón `client_a`/RLS real que
test_api_diagnostico.py.

`org_a_id` es un fixture de sesión (`_seed_test_data` en conftest.py, session
-scoped): este archivo restaura los datos originales en el teardown para no
interferir con otros tests que corran después en la misma sesión de pytest.
"""

import uuid
from decimal import Decimal

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete

from app.core.deps import get_current_profile
from app.db.models import Membership, Organization, Profile, UserRole
from app.db.session import get_db
from app.main import app
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

_EXTENDED = (
    "annual_sales_uf",
    "address",
    "commune",
    "region",
    "legal_representative_name",
    "legal_representative_email",
    "dpo_name",
    "dpo_email",
)
_VIEWER_PROFILE_ID = uuid.uuid4()
_VIEWER_AUTH_ID = uuid.uuid4()


@pytest_asyncio.fixture(autouse=True)
async def _restaurar_organizacion_a(_session_factory, org_a_id):
    """PATCH muta la fila real de la organización semilla de test (session
    -scoped) — sin este restore, un test posterior que dependa del nombre
    original ("Organización A (test)") se rompería según el orden de
    ejecución."""
    async with _session_factory() as session:
        original = await session.get(Organization, org_a_id)
        nombre_original = original.name
        rut_original = original.rut
        industry_original = original.industry
        size_original = original.size
        extended_original = {name: getattr(original, name) for name in _EXTENDED}

    yield

    async with _session_factory() as session:
        organizacion = await session.get(Organization, org_a_id)
        organizacion.name = nombre_original
        organizacion.rut = rut_original
        organizacion.industry = industry_original
        organizacion.size = size_original
        for name, value in extended_original.items():
            setattr(organizacion, name, value)
        await session.commit()


@pytest_asyncio.fixture
async def viewer_client_org_a(_session_factory, _app_session_factory, org_a_id):
    """Cliente autenticado con rol `viewer` en la organización A — no tiene
    `Permission.manage_organization` (solo `view_content`)."""
    async with _session_factory() as session:
        session.add(
            Profile(
                id=_VIEWER_PROFILE_ID,
                auth_user_id=_VIEWER_AUTH_ID,
                email="viewer_org_test@cumpleia.cl",
            )
        )
        await session.flush()
        session.add(
            Membership(
                organization_id=org_a_id,
                profile_id=_VIEWER_PROFILE_ID,
                role=UserRole.viewer,
            )
        )
        await session.commit()

    app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
        _VIEWER_AUTH_ID
    )
    app.dependency_overrides[get_db] = _make_rls_db_override(
        _VIEWER_AUTH_ID, _app_session_factory
    )
    yield app
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)

    async with _session_factory() as session:
        await session.execute(
            delete(Membership).where(Membership.profile_id == _VIEWER_PROFILE_ID)
        )
        await session.execute(delete(Profile).where(Profile.id == _VIEWER_PROFILE_ID))
        await session.commit()


@pytest.mark.asyncio
async def test_owner_puede_actualizar_datos_de_organizacion(client_a, org_a_id):
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        resp = await client.patch(
            "/organizations",
            headers={"X-Organization-Id": str(org_a_id)},
            json={
                "name": "Comercial Los Alerces SpA",
                "rut": "76.111.222-3",
                "industry": "Retail",
                "size": "pequeña",
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["id"] == str(org_a_id)
    assert data["name"] == "Comercial Los Alerces SpA"
    assert data["rut"] == "76.111.222-3"
    assert data["industry"] == "Retail"
    assert data["size"] == "pequeña"

    # Persistido de verdad, no solo devuelto en la respuesta.
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        organizaciones = (
            await client.get(
                "/me/organizations",
                headers={"X-Organization-Id": str(org_a_id)},
            )
        ).json()
    propia = next(o for o in organizaciones if o["id"] == str(org_a_id))
    assert propia["name"] == "Comercial Los Alerces SpA"
    assert propia["rut"] == "76.111.222-3"


async def _patch(app_under_test, org_id, body):
    async with AsyncClient(
        transport=ASGITransport(app=app_under_test), base_url="http://test"
    ) as client:
        return await client.patch(
            "/organizations", headers={"X-Organization-Id": str(org_id)}, json=body
        )


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("uf", "tamano"),
    [
        ("0", "micro"),
        ("2400", "micro"),
        ("2400.01", "pequeña"),
        ("25000", "pequeña"),
        ("25000.01", "mediana"),
        ("100000", "mediana"),
        ("100000.01", "grande"),
        ("250000", "grande"),
    ],
)
async def test_tamano_se_clasifica_por_ingresos_anuales_en_uf(
    client_a, org_a_id, uf, tamano
):
    """Ley N.º 20.416 (tabla provista por la persona responsable): los límites
    superiores son inclusivos."""
    resp = await _patch(client_a, org_a_id, {"name": "Org", "annual_sales_uf": uf})
    assert resp.status_code == 200
    data = resp.json()
    assert data["size"] == tamano
    assert Decimal(data["annual_sales_uf"]) == Decimal(uf)


@pytest.mark.asyncio
async def test_los_ingresos_mandan_sobre_el_tamano_enviado(client_a, org_a_id):
    resp = await _patch(
        client_a,
        org_a_id,
        {"name": "Org", "annual_sales_uf": "30000", "size": "micro"},
    )
    assert resp.json()["size"] == "mediana"


@pytest.mark.asyncio
async def test_sin_ingresos_el_tamano_registrado_no_se_borra(client_a, org_a_id):
    """Organizaciones anteriores a la clasificación por UF conservan su tamaño."""
    assert (
        await _patch(client_a, org_a_id, {"name": "Org", "size": "pequeña"})
    ).json()["size"] == "pequeña"
    resp = await _patch(client_a, org_a_id, {"name": "Org Renombrada"})
    assert resp.json()["size"] == "pequeña"
    assert resp.json()["annual_sales_uf"] is None


@pytest.mark.asyncio
async def test_datos_ampliados_se_guardan_y_se_leen(client_a, org_a_id):
    body = {
        "name": "Org",
        "address": "Av. Providencia 1234",
        "commune": "Providencia",
        "region": "Región Metropolitana",
        "legal_representative_name": "Ana Pérez",
        "legal_representative_email": "ana@ejemplo.cl",
        "dpo_name": "Luis Soto",
        "dpo_email": "dpo@ejemplo.cl",
    }
    resp = await _patch(client_a, org_a_id, body)
    assert resp.status_code == 200
    for key, value in body.items():
        assert resp.json()[key] == value

    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        organizaciones = (await client.get("/me/organizations", headers={})).json()
    propia = next(o for o in organizaciones if o["id"] == str(org_a_id))
    for key, value in body.items():
        assert propia[key] == value


@pytest.mark.asyncio
async def test_campos_vacios_se_guardan_como_sin_dato(client_a, org_a_id):
    resp = await _patch(
        client_a,
        org_a_id,
        {"name": "Org", "address": "   ", "dpo_name": "", "dpo_email": " "},
    )
    assert resp.status_code == 200
    assert resp.json()["address"] is None
    assert resp.json()["dpo_name"] is None
    assert resp.json()["dpo_email"] is None


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "body",
    [
        {"legal_representative_email": "no-es-un-correo"},
        {"dpo_email": "a@b"},
        {"annual_sales_uf": "-1"},
        {"annual_sales_uf": "abc"},
    ],
)
async def test_datos_invalidos_se_rechazan(client_a, org_a_id, body):
    resp = await _patch(client_a, org_a_id, {"name": "Org", **body})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_viewer_no_puede_guardar_datos_ampliados(viewer_client_org_a, org_a_id):
    resp = await _patch(
        viewer_client_org_a, org_a_id, {"name": "Org", "dpo_name": "Intento"}
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_actualizar_organizacion_refresca_updated_at(
    _session_factory, client_a, org_a_id
):
    """`Organization.updated_at` tiene `onupdate=func.now()` (app/db/models.py)
    desde que existe este endpoint — antes de él la fila nunca se actualizaba
    después de crearse, así que nada ejercitaba ese `onupdate`."""
    async with _session_factory() as session:
        antes = (await session.get(Organization, org_a_id)).updated_at

    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        resp = await client.patch(
            "/organizations",
            headers={"X-Organization-Id": str(org_a_id)},
            json={"name": "Organización A (test) actualizada"},
        )
    assert resp.status_code == 200

    async with _session_factory() as session:
        despues = (await session.get(Organization, org_a_id)).updated_at

    assert despues > antes


@pytest.mark.asyncio
async def test_viewer_no_puede_actualizar_organizacion(viewer_client_org_a, org_a_id):
    async with AsyncClient(
        transport=ASGITransport(app=viewer_client_org_a), base_url="http://test"
    ) as client:
        resp = await client.patch(
            "/organizations",
            headers={"X-Organization-Id": str(org_a_id)},
            json={"name": "Intento no autorizado"},
        )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_actualizar_organizacion_de_otra_org_devuelve_403(client_b, org_a_id):
    """`client_b` no tiene membresía en `org_a_id` — RLS/permiso deben
    bloquearlo antes de tocar la fila de otra organización."""
    async with AsyncClient(
        transport=ASGITransport(app=client_b), base_url="http://test"
    ) as client:
        resp = await client.patch(
            "/organizations",
            headers={"X-Organization-Id": str(org_a_id)},
            json={"name": "Intento cruzado"},
        )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_owner_lista_personas_de_su_organizacion(client_a, org_a_id):
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        resp = await client.get(
            "/organizations/members", headers={"X-Organization-Id": str(org_a_id)}
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data and all(
        set(m)
        == {
            "profile_id",
            "email",
            "full_name",
            "role",
            "created_at",
            "job_title",
            "area",
            "display_name",
        }
        for m in data
    )
    assert any(m["role"] == "owner" for m in data)


@pytest.mark.asyncio
async def test_viewer_no_puede_listar_personas(viewer_client_org_a, org_a_id):
    async with AsyncClient(
        transport=ASGITransport(app=viewer_client_org_a), base_url="http://test"
    ) as client:
        resp = await client.get(
            "/organizations/members", headers={"X-Organization-Id": str(org_a_id)}
        )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_listar_personas_de_otra_org_devuelve_403(client_b, org_a_id):
    async with AsyncClient(
        transport=ASGITransport(app=client_b), base_url="http://test"
    ) as client:
        resp = await client.get(
            "/organizations/members", headers={"X-Organization-Id": str(org_a_id)}
        )
    assert resp.status_code == 403
