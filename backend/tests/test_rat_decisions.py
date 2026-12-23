"""RAT R4-2: funciones de decisión y decisiones sobre versiones registradas del RAT."""

from uuid import uuid4

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.schemas.rat_decisions import RatDecisionAuthority, RatDecisionRegister
from app.services import rat_decisions as service
from app.services import rat_reviews
from tests import test_rat_reviews as reviews_cases
from tests.test_eipd_version_reviews import runtime
from tests.test_rat_reviews import _otorgar as otorgar_revision
from tests.test_rat_reviews import _revisar, _revision

caso = reviews_cases.caso
pytestmark = pytest.mark.asyncio(loop_scope="session")


def _funcion(sujeto, secuencia=0, accion="grant", compat=None):
    return RatDecisionAuthority(
        subject_id=sujeto,
        action=accion,
        expected_sequence=secuencia,
        reason="[FICTICIA] Función motivada",
        reference="SIMULADA-FUNCION",
        compatibility_reason=compat,
    )


def _decision(authority, review=None, previa=None, **extra):
    return RatDecisionRegister(
        **(
            dict(
                request_id=uuid4(),
                data_kind="ficticios",
                expected_authority_id=authority,
                expected_review_id=review,
                expected_decision_id=previa,
                outcome="acepta",
                reason="[FICTICIA] Decisión",
                reference="SIMULADA-ACTA",
            )
            | extra
        )
    )


async def _otorgar(c, auth, actor, sujeto, **kw):
    async with runtime(c["factory"], auth) as db:
        return await service.designate(
            db, c["org"], c["tid"], actor, _funcion(sujeto, **kw)
        )


async def _decidir(c, auth, actor, body):
    async with runtime(c["factory"], auth) as db:
        return await service.record(db, c["org"], c["tid"], c["vid"], actor, body)


async def _estado(c, auth, actor):
    async with runtime(c["factory"], auth) as db:
        return await service.state(db, c["org"], c["tid"], c["vid"], actor)


async def _revision_favorable(c, profile_a_id):
    """B recibe la función de revisión y revisa la versión de A con resultado favorable."""
    funcion = await otorgar_revision(c, c["a_auth"], profile_a_id, c["b"])
    return await _revisar(c, c["b_auth"], c["b"], _revision(funcion["id"]))


async def test_acepta_con_revision_favorable_y_compatibilidad_documentada(
    caso, profile_a_id
):
    c = caso
    revision = await _revision_favorable(c, profile_a_id)
    sin_compat = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    # B también revisó esta versión: su función debe documentar la compatibilidad.
    with pytest.raises(HTTPException) as bloqueada:
        await _decidir(
            c, c["b_auth"], c["b"], _decision(sin_compat["id"], revision["id"])
        )
    assert bloqueada.value.status_code == 403
    assert "compatibilidad" in bloqueada.value.detail
    con_compat = await _otorgar(
        c,
        c["a_auth"],
        profile_a_id,
        c["b"],
        secuencia=1,
        compat="[FICTICIA] Equipo mínimo",
    )
    decision = await _decidir(
        c, c["b_auth"], c["b"], _decision(con_compat["id"], revision["id"])
    )
    assert decision["sequence"] == 1 and decision["outcome"] == "acepta"
    estado = await _estado(c, c["b_auth"], c["b"])
    assert len(estado["decisions"]) == 1 and estado["can_decide"]


async def test_no_se_acepta_sin_revision_favorable(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    with pytest.raises(HTTPException) as sin_revision:
        await _decidir(c, c["b_auth"], c["b"], _decision(funcion["id"]))
    assert sin_revision.value.status_code == 422
    # Pedir cambios sí es posible aunque aún no haya revisión.
    pide = await _decidir(
        c, c["b_auth"], c["b"], _decision(funcion["id"], outcome="requiere_cambios")
    )
    assert pide["outcome"] == "requiere_cambios" and pide["review_id"] is None


async def test_revision_desfavorable_impide_aceptar(caso, profile_a_id):
    c = caso
    funcion_rev = await otorgar_revision(c, c["a_auth"], profile_a_id, c["b"])
    revision = await _revisar(
        c, c["b_auth"], c["b"], _revision(funcion_rev["id"], outcome="desfavorable")
    )
    funcion = await _otorgar(
        c, c["a_auth"], profile_a_id, c["b"], compat="[FICTICIA] Ok"
    )
    with pytest.raises(HTTPException) as no_acepta:
        await _decidir(c, c["b_auth"], c["b"], _decision(funcion["id"], revision["id"]))
    assert no_acepta.value.status_code == 422
    rechaza = await _decidir(
        c,
        c["b_auth"],
        c["b"],
        _decision(funcion["id"], revision["id"], outcome="rechaza"),
    )
    assert rechaza["outcome"] == "rechaza"


async def test_quien_registro_la_version_no_decide_y_nadie_se_otorga_la_funcion(
    caso, profile_a_id
):
    c = caso
    with pytest.raises(HTTPException) as propia:
        await _otorgar(c, c["a_auth"], profile_a_id, profile_a_id)
    assert propia.value.status_code == 403
    funcion = await _otorgar(c, c["b_auth"], c["b"], profile_a_id)
    with pytest.raises(HTTPException) as autor:
        await _decidir(
            c,
            c["a_auth"],
            profile_a_id,
            _decision(funcion["id"], outcome="requiere_cambios"),
        )
    assert autor.value.status_code == 403
    assert "registrada por ti" in autor.value.detail


async def test_revision_posterior_obsoleta_la_decision_y_la_solicitud_es_idempotente(
    caso, profile_a_id
):
    c = caso
    revision = await _revision_favorable(c, profile_a_id)
    funcion = await _otorgar(
        c, c["a_auth"], profile_a_id, c["b"], compat="[FICTICIA] Ok"
    )
    cuerpo = _decision(funcion["id"], revision["id"])
    primera = await _decidir(c, c["b_auth"], c["b"], cuerpo)
    repetida = await _decidir(c, c["b_auth"], c["b"], cuerpo)
    assert repetida["id"] == primera["id"]
    with pytest.raises(HTTPException) as otro:
        await _decidir(
            c, c["b_auth"], c["b"], cuerpo.model_copy(update={"outcome": "rechaza"})
        )
    assert otro.value.status_code == 409
    # Una decisión nueva debe apuntar a la anterior y a la revisión vigente.
    with pytest.raises(HTTPException) as vieja:
        await _decidir(
            c,
            c["b_auth"],
            c["b"],
            _decision(funcion["id"], revision["id"], outcome="rechaza"),
        )
    assert vieja.value.status_code == 409
    segunda = await _decidir(
        c,
        c["b_auth"],
        c["b"],
        _decision(
            funcion["id"], revision["id"], previa=primera["id"], outcome="rechaza"
        ),
    )
    assert segunda["sequence"] == 2


async def test_revocar_la_funcion_impide_decidir(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    await _otorgar(c, c["a_auth"], profile_a_id, c["b"], secuencia=1, accion="revoke")
    with pytest.raises(HTTPException) as revocada:
        await _decidir(
            c,
            c["b_auth"],
            c["b"],
            _decision(funcion["id"], outcome="requiere_cambios"),
        )
    # La función ya no es la vigente: se rechaza y se pide consultar el historial.
    assert revocada.value.status_code == 409


async def test_decisiones_son_inmutables_en_la_base(caso, profile_a_id):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    decision = await _decidir(
        c, c["b_auth"], c["b"], _decision(funcion["id"], outcome="requiere_cambios")
    )
    async with runtime(c["factory"], c["b_auth"]) as db:
        with pytest.raises(DBAPIError):
            await db.execute(
                text("UPDATE treatment_decisions SET reason='x' WHERE id=:i"),
                {"i": decision["id"]},
            )
    async with runtime(c["factory"], c["a_auth"]) as db:
        with pytest.raises(DBAPIError):
            await db.execute(
                text("DELETE FROM treatment_decision_authorities WHERE id=:i"),
                {"i": funcion["id"]},
            )


async def test_http_historial_y_estado_de_decision(
    caso, client_a, org_a_id, profile_a_id
):
    c = caso
    funcion = await _otorgar(c, c["a_auth"], profile_a_id, c["b"])
    await _decidir(
        c, c["b_auth"], c["b"], _decision(funcion["id"], outcome="requiere_cambios")
    )
    headers = {"X-Organization-Id": str(org_a_id)}
    base = f"/rat/treatments/{c['tid']}"
    async with AsyncClient(
        transport=ASGITransport(app=client_a), base_url="http://test"
    ) as client:
        historial = await client.get(f"{base}/decision-authorities", headers=headers)
        assert historial.status_code == 200 and len(historial.json()) == 1
        estado = await client.get(
            f"{base}/versions/{c['vid']}/decision-state", headers=headers
        )
        assert estado.status_code == 200
        assert len(estado.json()["decisions"]) == 1
        # A registró la versión: no puede decidir y el estado lo explica.
        assert estado.json()["can_decide"] is False


async def test_las_funciones_de_revision_no_dan_funcion_de_decision(caso, profile_a_id):
    c = caso
    await otorgar_revision(c, c["a_auth"], profile_a_id, c["b"])
    estado = await _estado(c, c["b_auth"], c["b"])
    assert estado["can_decide"] is False
    assert rat_reviews  # ambos servicios comparten el bloqueo por actividad
