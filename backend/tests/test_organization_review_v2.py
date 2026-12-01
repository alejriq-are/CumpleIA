"""Revision de infancia V2 en API/DB reales: facultad expresa, separacion y favorable."""

from uuid import UUID, uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.db.models import Membership, UserRole
from app.schemas.child_review_v2 import ReviewCreateV2
from app.services import child_review_v2 as service
from tests import test_eipd_child_successors as cases
from tests.test_eipd_version_reviews import runtime

rat_m3 = cases.rat_m3
saved = cases.saved
explicit_review_policy = cases.explicit_review_policy
prepared = cases.prepared
pytestmark = pytest.mark.asyncio(loop_scope="session")


def base(state):
    return cases.url(state)


def designation(actor, revision=0, action="otorgar"):
    return dict(
        data_kind="ficticios",
        actor_id=str(actor),
        expected_revision=revision,
        action=action,
        faculty_reference="PRUEBA: designacion de revision",
        evidence_reference="PRUEBA: evidencia facultad de revision",
    )


def body(authority, outcome="requiere_cambios", request_id=None):
    return ReviewCreateV2(
        data_kind="ficticios",
        request_id=request_id or uuid4(),
        authority_id=authority,
        outcome=outcome,
        rationale="PRUEBA: revision documental ficticia",
        review_reference="PRUEBA-REVISION-V2",
    )


@pytest.fixture
async def second_member(prepared, profile_b_id, _session_factory):
    state, _ = prepared
    async with _session_factory() as db:
        db.add(
            Membership(
                organization_id=state[3], profile_id=profile_b_id, role=UserRole.admin
            )
        )
        await db.commit()
    yield profile_b_id
    async with _session_factory() as db:
        await db.execute(
            text(
                "DELETE FROM memberships WHERE organization_id=:org AND profile_id=:profile"
            ),
            {"org": state[3], "profile": profile_b_id},
        )
        await db.commit()


async def test_no_self_grant_and_no_implicit_authority(prepared, profile_a_id):
    state, row = prepared
    async with cases.client(state) as http:
        own = await http.post(
            base(state) + "/review-authorities", json=designation(profile_a_id)
        )
        assert own.status_code == 403, own.text
        current = (await http.get(base(state) + "/review-authorities")).json()
        assert current["authorities"] == [] and current["may_designate"] is True
        review_state = (
            await http.get(base(state) + f"/resolutions/{row['id']}/review-state")
        ).json()
        assert review_state["can_review"] is False
        assert review_state["authority_id"] is None


async def test_review_roundtrip_idempotency_and_revoke(
    prepared, second_member, auth_b_id, _app_session_factory
):
    state, row = prepared
    org, tid, aid, rid = state[3], state[0], UUID(state[1]["id"]), UUID(row["id"])
    async with cases.client(state) as http:
        granted = await http.post(
            base(state) + "/review-authorities", json=designation(second_member)
        )
        assert granted.status_code == 201, granted.text
        authority = UUID(granted.json()["id"])
        # Una revision negativa no exige documento completo.
        request = uuid4()
        async with runtime(_app_session_factory, auth_b_id) as db:
            first = await service.record(
                db,
                org,
                tid,
                aid,
                rid,
                second_member,
                body(authority, request_id=request),
            )
        assert first.outcome == "requiere_cambios" and first.actor_id == second_member
        # Misma solicitud y mismo contenido: no duplica.
        async with runtime(_app_session_factory, auth_b_id) as db:
            again = await service.record(
                db,
                org,
                tid,
                aid,
                rid,
                second_member,
                body(authority, request_id=request),
            )
        assert again.id == first.id
        # Misma solicitud con otro contenido: conflicto.
        with pytest.raises(HTTPException) as error:
            async with runtime(_app_session_factory, auth_b_id) as db:
                await service.record(
                    db,
                    org,
                    tid,
                    aid,
                    rid,
                    second_member,
                    body(authority, outcome="no_continuar", request_id=request),
                )
        assert error.value.status_code == 409
        # Favorable exige el documento de infancia completo; el de la fixture no lo es.
        with pytest.raises(HTTPException) as incomplete:
            async with runtime(_app_session_factory, auth_b_id) as db:
                await service.record(
                    db, org, tid, aid, rid, second_member, body(authority, "favorable")
                )
        assert incomplete.value.status_code == 422
        history = (
            await http.get(base(state) + f"/resolutions/{row['id']}/reviews-v2")
        ).json()
        assert [e["outcome"] for e in history] == ["requiere_cambios"]
        assert all(
            e["authorizes_action"] is False and e["can_confirm"] is False
            for e in history
        )
        # Revocar: nuevas revisiones se rechazan y el historial se conserva.
        revoked = await http.post(
            base(state) + "/review-authorities",
            json=designation(second_member, revision=1, action="revocar"),
        )
        assert revoked.status_code == 201, revoked.text
        with pytest.raises(HTTPException) as denied:
            async with runtime(_app_session_factory, auth_b_id) as db:
                await service.record(
                    db, org, tid, aid, rid, second_member, body(authority)
                )
        assert denied.value.status_code == 403
        assert (
            len(
                (
                    await http.get(base(state) + f"/resolutions/{row['id']}/reviews-v2")
                ).json()
            )
            == 1
        )
        # La V1 sigue legible y sin cambios.
        assert (
            await http.get(base(state) + f"/resolutions/{row['id']}/reviews")
        ).status_code == 200


async def test_member_without_faculty_and_author_cannot_review(
    prepared, second_member, auth_b_id, profile_a_id, _app_session_factory
):
    state, row = prepared
    org, tid, aid, rid = state[3], state[0], UUID(state[1]["id"]), UUID(row["id"])
    with pytest.raises(HTTPException) as denied:
        async with runtime(_app_session_factory, auth_b_id) as db:
            await service.record(db, org, tid, aid, rid, second_member, body(uuid4()))
    assert denied.value.status_code == 403
    async with cases.client(state) as http:
        # La autora de la resolucion no tiene facultad ni puede otorgarsela.
        state_out = (
            await http.get(base(state) + f"/resolutions/{row['id']}/review-state")
        ).json()
        assert state_out["can_review"] is False


async def test_writes_closed_outside_development(prepared, second_member, monkeypatch):
    state, _ = prepared
    monkeypatch.setattr(
        "app.services.organization_acceptance.get_settings",
        lambda: type(
            "S",
            (),
            {"environment": "production", "eipd_child_test_writes_enabled": True},
        )(),
    )
    async with cases.client(state) as http:
        response = await http.post(
            base(state) + "/review-authorities", json=designation(second_member)
        )
        assert response.status_code == 409, response.text


async def test_downgrade_guard_blocks_non_empty_history(
    prepared, second_member, _session_factory
):
    import importlib.util
    from pathlib import Path

    from alembic.migration import MigrationContext
    from alembic.operations import Operations

    state, _ = prepared
    async with cases.client(state) as http:
        assert (
            await http.post(
                base(state) + "/review-authorities", json=designation(second_member)
            )
        ).status_code == 201
    spec = importlib.util.spec_from_file_location(
        "child_review_v2_guard",
        Path(__file__).parents[1] / "alembic/versions/f81c5a3d9e47_child_review_v2.py",
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    async with _session_factory() as db:
        connection = await db.connection()

        def downgrade(sync):
            with Operations.context(MigrationContext.configure(sync)):
                module.downgrade()

        with pytest.raises(RuntimeError, match="historial de revision infancia"):
            await connection.run_sync(downgrade)
