"""RAT R4-1: funciones de revisión y revisiones de versiones registradas del RAT."""

import uuid
from uuid import UUID, uuid4

import pytest
import pytest_asyncio
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, text
from sqlalchemy.exc import DBAPIError

from app.db.models import Membership, Treatment, TreatmentVersion, UserRole
from app.schemas.rat_reviews import RatReviewAuthority, RatReviewRegister
from app.services import rat_reviews as service
from tests.test_eipd_version_reviews import runtime

pytestmark = pytest.mark.asyncio(loop_scope="session")


@pytest_asyncio.fixture
async def caso(
    client_a,
    org_a_id,
    profile_b_id,
    auth_a_id,
    auth_b_id,
    _session_factory,
    _app_session_factory,
):
    """Una actividad con una versión registrada por A; B es administrador de la organización."""
    async with _session_factory() as db:
        db.add(
            Membership(
                organization_id=org_a_id, profile_id=profile_b_id, role=UserRole.admin
            )
        )
        await db.commit()
    headers = {"X-Organization-Id": str(org_a_id)}
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        creado = await client.post(
            "/rat/treatments", headers=headers, json={"name": "Actividad de prueba R4"}
        )
        tid = UUID(creado.json()["id"])
        preview = (
            await client.get(f"/rat/treatments/{tid}/versions/preview", headers=headers)
        ).json()
        registrada = await client.post(
            f"/rat/treatments/{tid}/versions",
            headers=headers,
            json={
                "request_id": str(uuid4()),
                "expected_source_hash": preview["source_hash"],
                "expected_latest_version": 0,
                "reason": "Estado base",
            },
        )
        assert registrada.status_code == 201, registrada.text
        version_id = UUID(registrada.json()["id"])
    try:
        yield dict(
            org=org_a_id,
            tid=tid,
            vid=version_id,
            b_auth=auth_b_id,
            a_auth=auth_a_id,
            factory=_app_session_factory,
            b=profile_b_id,
        )
    finally:
        async with _session_factory() as db:
            for table in (
                "treatment_decisions",
                "treatment_decision_authorities",
                "treatment_reviews",
                "treatment_review_authorities",
            ):
                await db.execute(
                    text(f"DELETE FROM {table} WHERE treatment_id=:t"), {"t": tid}
                )
            await db.execute(
                delete(TreatmentVersion).where(TreatmentVersion.treatment_id == tid)
            )
            await db.execute(delete(Treatment).where(Treatment.id == tid))
            await db.execute(
                delete(Membership).where(
                    Membership.organization_id == org_a_id,
                    Membership.profile_id == profile_b_id,
                )
            )
            await db.commit()


def _funcion(sujeto, secuencia=0, accion="grant"):
    return RatReviewAuthority(
        subject_id=sujeto,
        action=accion,
        expected_sequence=secuencia,
        reason="[FICTICIA] Función motivada",
        reference="SIMULADA-FUNCION",
    )


def _revision(authority, previa=None, **extra):
    return RatReviewRegister(
        **(
            dict(
                request_id=uuid4(),
                data_kind="ficticios",
                authority_id=authority,
                expected_previous_id=previa,
                outcome="favorable",
                reason="[FICTICIA] Conclusión",
                reference="SIMULADA-REVISION",
            )
            | extra
        )
    )


async def _otorgar(c, actor_auth, actor, sujeto, **kw):
    async with runtime(c["factory"], actor_auth) as db:
        return await service.designate(
            db, c["org"], c["tid"], actor, _funcion(sujeto, **kw)
        )


async def _revisar(c, auth, actor, body):
    async with runtime(c["factory"], auth) as db:
        return await service.record(db, c["org"], c["tid"], c["vid"], actor, body)


async def test_revision_con_funcion_vigente_de_otra_persona(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    primera = await _revisar(c, c["b_auth"], c["b"], _revision(funcion["id"]))
    assert primera["sequence"] == 1 and primera["previous_id"] is None
    assert primera["outcome"] == "favorable"
    segunda = await _revisar(
        c,
        c["b_auth"],
        c["b"],
        _revision(funcion["id"], previa=primera["id"], outcome="requiere_cambios"),
    )
    assert segunda["sequence"] == 2 and segunda["previous_id"] == primera["id"]
    async with runtime(c["factory"], c["b_auth"]) as db:
        estado = await service.state(db, c["org"], c["tid"], c["vid"], c["b"])
    assert estado["can_review"] and len(estado["reviews"]) == 2


async def test_sin_funcion_no_se_revisa_y_nadie_se_la_otorga_a_si_mismo(
    caso, profile_a_id
):
    c = caso
    with pytest.raises(HTTPException) as sin_funcion:
        await _revisar(c, c["b_auth"], c["b"], _revision(uuid4()))
    assert sin_funcion.value.status_code == 403
    with pytest.raises(HTTPException) as propia:
        await _otorgar(c, c["a_auth"], profile_a_id, profile_a_id)
    assert propia.value.status_code == 403


async def test_no_se_revisa_una_version_registrada_por_uno_mismo(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["b_auth"], c["b"], profile_a_id)
    with pytest.raises(HTTPException) as propia:
        await _revisar(c, c["a_auth"], profile_a_id, _revision(funcion["id"]))
    assert propia.value.status_code == 403
    assert "registrada por ti" in propia.value.detail


async def test_solicitud_repetida_es_idempotente_y_no_admite_otro_contenido(
    caso, profile_a_id
):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    cuerpo = _revision(funcion["id"])
    primera = await _revisar(c, c["b_auth"], c["b"], cuerpo)
    repetida = await _revisar(c, c["b_auth"], c["b"], cuerpo)
    assert repetida["id"] == primera["id"]
    distinta = cuerpo.model_copy(update={"outcome": "desfavorable"})
    with pytest.raises(HTTPException) as conflicto:
        await _revisar(c, c["b_auth"], c["b"], distinta)
    assert conflicto.value.status_code == 409


async def test_revocar_la_funcion_impide_revisar_y_la_secuencia_es_estricta(
    caso, profile_a_id
):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    with pytest.raises(HTTPException) as obsoleta:
        await _otorgar(c, c["a_auth"], profile_a_id, c["b"], secuencia=0)
    assert obsoleta.value.status_code == 409
    await _otorgar(c, c["a_auth"], profile_a_id, c["b"], secuencia=1, accion="revoke")
    with pytest.raises(HTTPException) as revocada:
        await _revisar(c, c["b_auth"], c["b"], _revision(funcion["id"]))
    assert revocada.value.status_code == 403


async def test_registros_son_inmutables_en_la_base(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    revision = await _revisar(c, c["b_auth"], c["b"], _revision(funcion["id"]))
    async with runtime(c["factory"], c["b_auth"]) as db:
        with pytest.raises(DBAPIError):
            await db.execute(
                text("UPDATE treatment_reviews SET reason='x' WHERE id=:i"),
                {"i": revision["id"]},
            )
    async with runtime(c["factory"], c["a_auth"]) as db:
        with pytest.raises(DBAPIError):
            await db.execute(
                text("DELETE FROM treatment_review_authorities WHERE id=:i"),
                {"i": funcion["id"]},
            )


async def test_http_historial_y_estado_de_revision(
    caso, client_a, org_a_id, profile_a_id
):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    await _revisar(c, c["b_auth"], c["b"], _revision(funcion["id"]))
    headers = {"X-Organization-Id": str(org_a_id)}
    base = f"/rat/treatments/{c['tid']}"
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        historial = await client.get(f"{base}/review-authorities", headers=headers)
        assert historial.status_code == 200 and len(historial.json()) == 1
        revisiones = await client.get(
            f"{base}/versions/{c['vid']}/reviews", headers=headers
        )
        assert revisiones.status_code == 200 and len(revisiones.json()) == 1
        estado = await client.get(
            f"{base}/versions/{c['vid']}/review-state", headers=headers
        )
        assert estado.status_code == 200
        # A registró la versión: no puede revisarla y el estado lo explica.
        assert estado.json()["can_review"] is False
        assert estado.json()["blocked_reason"]
        faltante = await client.get(
            f"{base}/versions/{uuid.uuid4()}/reviews", headers=headers
        )
        assert faltante.status_code == 404
