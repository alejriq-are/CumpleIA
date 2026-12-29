"""F7b: próxima revisión de la base de licitud, por serie (actividad + finalidad)."""

from uuid import uuid4

import pytest
from sqlalchemy import update

from app.db.models import Membership, Treatment, UserRole
from tests import test_eipd_child_successors as cases

rat_m3 = cases.rat_m3
saved = cases.saved
pytestmark = pytest.mark.asyncio(loop_scope="session")


def _path(state) -> str:
    return f"/licitud/treatments/{state[0]}/assessments/{state[1]['id']}/next-review"


async def test_sin_fecha_por_defecto_y_la_lista_esta_vacia(saved):
    async with cases.client(saved) as http:
        got = await http.get(_path(saved))
        assert got.status_code == 200, got.text
        body = got.json()
        assert body["assessment_id"] == saved[1]["id"]
        assert body["next_review_at"] is None and body["set_by_id"] is None
        assert body["purpose_text"]
        assert (await http.get("/licitud/next-reviews")).json() == []


async def test_fijar_leer_listar_y_borrar_la_fecha(saved):
    async with cases.client(saved) as http:
        put = await http.put(_path(saved), json={"next_review_at": "2027-06-30"})
        assert put.status_code == 200, put.text
        body = put.json()
        assert body["next_review_at"] == "2027-06-30"
        assert body["set_by_id"] and body["set_at"]
        assert (await http.get(_path(saved))).json()["next_review_at"] == "2027-06-30"

        items = (await http.get("/licitud/next-reviews")).json()
        assert len(items) == 1
        item = items[0]
        assert item["next_review_at"] == "2027-06-30"
        assert item["treatment_id"] == str(saved[0]) and item["treatment_name"]
        assert item["assessment_id"] == saved[1]["id"]
        assert item["assessment_version"] >= 1 and item["assessment_status"]
        assert item["purpose_text"] == body["purpose_text"]

        cleared = await http.put(_path(saved), json={"next_review_at": None})
        assert cleared.status_code == 200
        assert cleared.json()["next_review_at"] is None
        assert (await http.get("/licitud/next-reviews")).json() == []


async def test_no_modifica_la_version_del_expediente(saved):
    async with cases.client(saved) as http:
        base = f"/licitud/treatments/{saved[0]}/assessments/{saved[1]['id']}"
        before = (await http.get(base)).json()
        await http.put(_path(saved), json={"next_review_at": "2027-07-01"})
        assert (await http.get(base)).json() == before
        await http.put(_path(saved), json={"next_review_at": None})


@pytest.mark.parametrize(
    "payload",
    [{"next_review_at": "1999-12-31"}, {"next_review_at": "2101-01-01"}]
    + [{"next_review_at": "no-es-fecha"}, {"otra": 1}],
)
async def test_fechas_invalidas_se_rechazan(saved, payload):
    async with cases.client(saved) as http:
        assert (await http.put(_path(saved), json=payload)).status_code == 422
        assert (await http.get(_path(saved))).json()["next_review_at"] is None


async def test_evaluacion_inexistente_o_de_otra_organizacion(saved, org_b_id):
    async with cases.client(saved) as http:
        missing = f"/licitud/treatments/{saved[0]}/assessments/{uuid4()}/next-review"
        assert (await http.get(missing)).status_code == 404
        assert (
            await http.put(missing, json={"next_review_at": "2027-06-30"})
        ).status_code == 404
        foreign = {"X-Organization-Id": str(org_b_id)}
        assert (await http.get(_path(saved), headers=foreign)).status_code in (403, 404)
        assert (
            await http.put(
                _path(saved), json={"next_review_at": "2027-06-30"}, headers=foreign
            )
        ).status_code in (403, 404)
        assert (
            await http.get("/licitud/next-reviews", headers=foreign)
        ).status_code in (
            200,
            403,
            404,
        )
        got = await http.get("/licitud/next-reviews", headers=foreign)
        if got.status_code == 200:
            assert got.json() == []


async def test_lector_consulta_pero_no_fija(saved, profile_a_id, _session_factory):
    async def role(value):
        async with _session_factory() as db:
            await db.execute(
                update(Membership)
                .where(
                    Membership.profile_id == profile_a_id,
                    Membership.organization_id == saved[3],
                )
                .values(role=value)
            )
            await db.commit()

    async with cases.client(saved) as http:
        assert (
            await http.put(_path(saved), json={"next_review_at": "2027-06-30"})
        ).status_code == 200
    await role(UserRole.viewer)
    try:
        async with cases.client(saved) as http:
            assert (await http.get(_path(saved))).status_code == 200
            assert (await http.get("/licitud/next-reviews")).status_code == 200
            denied = await http.put(_path(saved), json={"next_review_at": None})
            assert denied.status_code == 403
            assert (await http.get(_path(saved))).json()[
                "next_review_at"
            ] == "2027-06-30"
    finally:
        await role(UserRole.owner)
    async with cases.client(saved) as http:
        await http.put(_path(saved), json={"next_review_at": None})


async def test_las_actividades_archivadas_no_aparecen(saved, _session_factory):
    async with cases.client(saved) as http:
        await http.put(_path(saved), json={"next_review_at": "2027-06-30"})
        assert len((await http.get("/licitud/next-reviews")).json()) == 1
    async with _session_factory() as db:
        previous = (
            await db.execute(
                Treatment.__table__.select().where(Treatment.id == saved[0])
            )
        ).one()
        await db.execute(
            update(Treatment).where(Treatment.id == saved[0]).values(status="archivado")
        )
        await db.commit()
    try:
        async with cases.client(saved) as http:
            assert (await http.get("/licitud/next-reviews")).json() == []
    finally:
        async with _session_factory() as db:
            await db.execute(
                update(Treatment)
                .where(Treatment.id == saved[0])
                .values(status=previous.status)
            )
            await db.commit()
        async with cases.client(saved) as http:
            await http.put(_path(saved), json={"next_review_at": None})
