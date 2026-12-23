"""Invitaciones a la organización (R2): crear, listar, cancelar, previsualizar y aceptar."""

import asyncio
import hashlib
import uuid
from datetime import UTC, datetime, timedelta

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError

from app.core.deps import get_current_profile
from app.core.security import AuthIdentity
from app.db.models import Membership, OrganizationInvitation, Profile, UserRole
from app.db.session import get_db
from app.main import app
from tests import test_api_member_admin as _members
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

AUTH = {"Authorization": "Bearer prueba"}
team = _members.team  # fixture compartido con test_api_member_admin


@pytest_asyncio.fixture
async def outsider(team, _session_factory, _app_session_factory, monkeypatch):
    """Persona sin membresía en el equipo; su correo viaja en el 'token' simulado."""
    profile_id, auth_id = uuid.uuid4(), uuid.uuid4()
    email = f"invitada-{profile_id}@t.cl"
    async with _session_factory() as session:
        session.add(Profile(id=profile_id, auth_user_id=auth_id, email=email))
        await session.commit()
    identity = {"email": email}
    monkeypatch.setattr(
        "app.api.invitations.extract_auth_identity",
        lambda _token: AuthIdentity(
            auth_user_id=auth_id, email=identity["email"], full_name=None
        ),
    )

    class Outsider:
        pass

    o = Outsider()
    o.profile_id, o.auth_id, o.email, o.identity = profile_id, auth_id, email, identity

    def act():
        app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
            auth_id
        )
        app.dependency_overrides[get_db] = _make_rls_db_override(
            auth_id, _app_session_factory
        )
        return AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test", headers=AUTH
        )

    o.act = act
    yield o
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)
    async with _session_factory() as session:
        await session.execute(
            text("DELETE FROM organization_invitations WHERE organization_id = :o"),
            {"o": team.org_id},
        )
        await session.execute(
            text("DELETE FROM memberships WHERE profile_id = :p"), {"p": profile_id}
        )
        await session.execute(
            text("DELETE FROM profiles WHERE id = :p"), {"p": profile_id}
        )
        await session.commit()


async def _invite(team, actor, email, role, **extra):
    async with team.act_as(actor) as c:
        return await c.post(
            "/organizations/invitations",
            headers=team.headers,
            json={"email": email, "role": role, **extra},
        )


def _code(resp):
    return resp.json()["detail"]["code"]


@pytest.mark.asyncio
async def test_propietario_invita_y_solo_se_guarda_la_huella(team, _session_factory):
    resp = await _invite(team, "owner", "  Nueva.Persona@Ejemplo.CL ", "editor")
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == "nueva.persona@ejemplo.cl"
    assert data["state"] == "pending" and data["role"] == "editor"
    expires = datetime.fromisoformat(data["expires_at"])
    assert (
        timedelta(days=6, hours=23) < expires - datetime.now(UTC) <= timedelta(days=7)
    )
    async with _session_factory() as session:
        inv = (
            await session.execute(
                select(OrganizationInvitation).where(
                    OrganizationInvitation.organization_id == team.org_id
                )
            )
        ).scalar_one()
        assert inv.token_hash == hashlib.sha256(data["code"].encode()).hexdigest()
        assert data["code"] not in str(
            (
                await session.execute(
                    text("SELECT row_to_json(i) FROM organization_invitations i")
                )
            ).all()
        )
    async with team.act_as("owner") as c:
        listed = (
            await c.get("/organizations/invitations", headers=team.headers)
        ).json()
    assert [i["email"] for i in listed] == ["nueva.persona@ejemplo.cl"]
    assert "code" not in listed[0]


@pytest.mark.asyncio
async def test_jerarquia_al_invitar(team):
    assert (await _invite(team, "admin", "a@ejemplo.cl", "editor")).status_code == 201
    assert (await _invite(team, "admin", "b@ejemplo.cl", "viewer")).status_code == 201
    resp = await _invite(team, "admin", "c@ejemplo.cl", "admin")
    assert resp.status_code == 403 and _code(resp) == "jerarquia_roles"
    assert (await _invite(team, "owner", "d@ejemplo.cl", "admin")).status_code == 201
    for actor in ("editor", "viewer"):
        assert (await _invite(team, actor, "e@ejemplo.cl", "viewer")).status_code == 403


@pytest.mark.asyncio
async def test_nunca_se_invita_como_propietario(team):
    resp = await _invite(team, "owner", "o@ejemplo.cl", "owner")
    assert resp.status_code == 422 and _code(resp) == "rol_no_invitable"


@pytest.mark.asyncio
async def test_correo_invalido_y_ya_miembro(team):
    resp = await _invite(team, "owner", "sin-arroba", "viewer")
    assert resp.status_code == 422 and _code(resp) == "correo_invalido"
    resp = await _invite(team, "owner", f"EDITOR-{team.org_id}@t.cl", "viewer")
    assert resp.status_code == 409 and _code(resp) == "ya_es_miembro"


@pytest.mark.asyncio
async def test_nueva_invitacion_al_mismo_correo_reemplaza_a_la_anterior(team, outsider):
    first = (await _invite(team, "owner", outsider.email, "viewer")).json()
    second = (await _invite(team, "owner", outsider.email, "editor")).json()
    async with outsider.act() as c:
        old = await c.post("/invitations/accept", json={"code": first["code"]})
        assert old.status_code == 404 and _code(old) == "invitacion_no_valida"
        ok = await c.post("/invitations/accept", json={"code": second["code"]})
    assert ok.status_code == 200 and ok.json()["role"] == "editor"
    async with team.act_as("owner") as c:
        states = {
            i["id"]: i["state"]
            for i in (
                await c.get("/organizations/invitations", headers=team.headers)
            ).json()
        }
    assert states[first["id"]] == "cancelled" and states[second["id"]] == "accepted"


@pytest.mark.asyncio
async def test_cancelar_invalida_el_enlace_y_no_se_repite(team, outsider):
    inv = (await _invite(team, "owner", outsider.email, "viewer")).json()
    async with team.act_as("owner") as c:
        assert (
            await c.delete(
                f"/organizations/invitations/{inv['id']}", headers=team.headers
            )
        ).status_code == 204
        again = await c.delete(
            f"/organizations/invitations/{inv['id']}", headers=team.headers
        )
        assert again.status_code == 404 and _code(again) == "invitacion_no_encontrada"
    async with outsider.act() as c:
        resp = await c.post("/invitations/accept", json={"code": inv["code"]})
    assert resp.status_code == 404 and _code(resp) == "invitacion_no_valida"


@pytest.mark.asyncio
async def test_admin_no_cancela_invitaciones_de_administrador(team):
    inv = (await _invite(team, "owner", "adm@ejemplo.cl", "admin")).json()
    async with team.act_as("admin") as c:
        resp = await c.delete(
            f"/organizations/invitations/{inv['id']}", headers=team.headers
        )
    assert resp.status_code == 404
    # ...ni reemplazarla invitando al mismo correo como editor.
    resp = await _invite(team, "admin", "adm@ejemplo.cl", "editor")
    assert resp.status_code == 403 and _code(resp) == "jerarquia_roles"


@pytest.mark.asyncio
async def test_aceptar_crea_la_membresia_y_no_se_reutiliza(
    team, outsider, _session_factory
):
    inv = (await _invite(team, "owner", outsider.email.upper(), "viewer")).json()
    async with outsider.act() as c:
        ok = await c.post("/invitations/accept", json={"code": inv["code"]})
        assert ok.status_code == 200
        assert ok.json() == {"organization_id": str(team.org_id), "role": "viewer"}
        again = await c.post("/invitations/accept", json={"code": inv["code"]})
        assert again.status_code == 404 and _code(again) == "invitacion_no_valida"
    async with _session_factory() as session:
        role = (
            await session.execute(
                select(Membership.role).where(
                    Membership.organization_id == team.org_id,
                    Membership.profile_id == outsider.profile_id,
                )
            )
        ).scalar_one()
        assert role == UserRole.viewer
        row = (
            await session.execute(
                select(OrganizationInvitation).where(
                    OrganizationInvitation.id == inv["id"]
                )
            )
        ).scalar_one()
        assert (
            row.status == "accepted"
            and row.resolved_by_profile_id == outsider.profile_id
        )


@pytest.mark.asyncio
async def test_correo_distinto_no_acepta_y_la_invitacion_sigue_pendiente(
    team, outsider
):
    inv = (await _invite(team, "owner", "otra.persona@ejemplo.cl", "editor")).json()
    async with outsider.act() as c:
        resp = await c.post("/invitations/accept", json={"code": inv["code"]})
        assert resp.status_code == 403 and _code(resp) == "correo_no_coincide"
        pre = (await c.post("/invitations/preview", json={"code": inv["code"]})).json()
    assert pre["email_matches"] is False
    assert pre["invited_email_hint"] == "o***@ejemplo.cl"
    async with team.act_as("owner") as c:
        listed = (
            await c.get("/organizations/invitations", headers=team.headers)
        ).json()
    assert listed[0]["state"] == "pending"


@pytest.mark.asyncio
async def test_preview_muestra_organizacion_y_rol(team, outsider):
    inv = (await _invite(team, "owner", outsider.email, "editor")).json()
    async with outsider.act() as c:
        pre = await c.post("/invitations/preview", json={"code": inv["code"]})
    assert pre.status_code == 200
    assert pre.json()["organization_name"] == "Equipo R1"
    assert pre.json()["role"] == "editor" and pre.json()["email_matches"] is True


@pytest.mark.asyncio
async def test_codigos_invalidos_responden_lo_mismo(team, outsider):
    async with outsider.act() as c:
        for code in ("corto", "x" * 43, "con espacios " * 4):
            resp = await c.post("/invitations/accept", json={"code": code})
            assert resp.status_code == 404 and _code(resp) == "invitacion_no_valida"


@pytest.mark.asyncio
async def test_invitacion_caducada_no_se_acepta(team, outsider, _session_factory):
    code = "caducada-" + uuid.uuid4().hex + "abcdef"
    past = datetime.now(UTC) - timedelta(days=8)
    async with _session_factory() as session:
        session.add(
            OrganizationInvitation(
                organization_id=team.org_id,
                email=outsider.email,
                role=UserRole.viewer,
                token_hash=hashlib.sha256(code.encode()).hexdigest(),
                created_by_profile_id=team.profiles["owner"],
                created_at=past,
                expires_at=past + timedelta(days=7),
            )
        )
        await session.commit()
    async with outsider.act() as c:
        resp = await c.post("/invitations/accept", json={"code": code})
    assert resp.status_code == 404 and _code(resp) == "invitacion_no_valida"
    async with team.act_as("owner") as c:
        listed = (
            await c.get("/organizations/invitations", headers=team.headers)
        ).json()
    assert listed[0]["state"] == "expired"


@pytest.mark.asyncio
async def test_quien_ya_es_miembro_no_consume_la_invitacion(
    team, outsider, _session_factory
):
    inv = (await _invite(team, "owner", outsider.email, "viewer")).json()
    async with _session_factory() as session:
        session.add(
            Membership(
                organization_id=team.org_id,
                profile_id=outsider.profile_id,
                role=UserRole.editor,
            )
        )
        await session.commit()
    async with outsider.act() as c:
        resp = await c.post("/invitations/accept", json={"code": inv["code"]})
    assert resp.status_code == 409 and _code(resp) == "ya_es_miembro"


@pytest.mark.asyncio
async def test_dos_aceptaciones_simultaneas_solo_una_entra(team, outsider):
    inv = (await _invite(team, "owner", outsider.email, "viewer")).json()
    async with outsider.act() as c1, outsider.act() as c2:
        results = await asyncio.gather(
            c1.post("/invitations/accept", json={"code": inv["code"]}),
            c2.post("/invitations/accept", json={"code": inv["code"]}),
        )
    assert sorted(r.status_code for r in results)[0] == 200
    assert sorted(r.status_code for r in results)[1] in (404, 409)


@pytest.mark.asyncio
async def test_la_base_impide_aceptar_o_borrar_directamente(
    team, outsider, _app_session_factory
):
    inv = (await _invite(team, "owner", outsider.email, "viewer")).json()
    statements = [
        ("DELETE FROM organization_invitations WHERE id = :i", {"i": inv["id"]}),
        (
            "UPDATE organization_invitations SET status='accepted', resolved_at=now(), "
            "resolved_by_profile_id=:p WHERE id=:i",
            {"p": team.profiles["owner"], "i": inv["id"]},
        ),
        (
            "UPDATE organization_invitations SET role='admin' WHERE id=:i",
            {"i": inv["id"]},
        ),
    ]
    for sql, params in statements:
        async with _app_session_factory() as session:
            await session.execute(
                text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
                {"s": str(team.auths["owner"])},
            )
            try:
                result = await session.execute(text(sql), params)
                assert result.rowcount == 0, sql  # RLS: la fila no es modificable
            except DBAPIError:
                pass  # bloqueado por permisos o disparador
            await session.rollback()


@pytest.mark.asyncio
async def test_quien_no_pertenece_al_equipo_no_ve_ni_cancela(team, outsider):
    inv = (await _invite(team, "owner", "x@ejemplo.cl", "viewer")).json()
    async with outsider.act() as c:
        assert (
            await c.get("/organizations/invitations", headers=team.headers)
        ).status_code == 403
        resp = await c.delete(
            f"/organizations/invitations/{inv['id']}", headers=team.headers
        )
        assert resp.status_code == 403


@pytest.mark.asyncio
async def test_cargo_y_area_de_la_invitacion_pasan_a_la_membresia_al_aceptar(
    team, outsider, _session_factory
):
    resp = await _invite(
        team,
        "owner",
        outsider.email,
        "editor",
        job_title="  Jefa   de TI ",
        area="Tecnología",
    )
    assert resp.status_code == 201
    inv = resp.json()
    assert inv["job_title"] == "Jefa de TI" and inv["area"] == "Tecnología"
    async with team.act_as("owner") as c:
        listed = (
            await c.get("/organizations/invitations", headers=team.headers)
        ).json()
    assert listed[0]["job_title"] == "Jefa de TI" and listed[0]["area"] == "Tecnología"
    async with outsider.act() as c:
        ok = await c.post("/invitations/accept", json={"code": inv["code"]})
        assert ok.status_code == 200
    async with _session_factory() as session:
        member = (
            await session.execute(
                select(Membership).where(
                    Membership.organization_id == team.org_id,
                    Membership.profile_id == outsider.profile_id,
                )
            )
        ).scalar_one()
    assert member.job_title == "Jefa de TI" and member.area == "Tecnología"


@pytest.mark.asyncio
async def test_invitacion_sin_cargo_ni_area_y_validaciones(
    team, outsider, _session_factory
):
    resp = await _invite(
        team, "owner", outsider.email, "viewer", job_title="", area=None
    )
    assert resp.status_code == 201
    assert resp.json()["job_title"] is None and resp.json()["area"] is None
    too_long = await _invite(team, "owner", outsider.email, "viewer", area="x" * 121)
    assert too_long.status_code == 422
    async with outsider.act() as c:
        ok = await c.post("/invitations/accept", json={"code": resp.json()["code"]})
        assert ok.status_code == 200
    async with _session_factory() as session:
        member = (
            await session.execute(
                select(Membership).where(
                    Membership.organization_id == team.org_id,
                    Membership.profile_id == outsider.profile_id,
                )
            )
        ).scalar_one()
    assert member.job_title is None and member.area is None


class _FakeOrig(Exception):
    def __init__(self, sqlstate):
        super().__init__(f"fallo simulado {sqlstate}")
        self.sqlstate = sqlstate


def _failing_commit(monkeypatch, exc_type, sqlstate):
    from sqlalchemy.ext.asyncio import AsyncSession

    original = AsyncSession.commit
    state = {"fail": True}

    async def commit(self):
        if state["fail"]:
            state["fail"] = False
            raise exc_type("INSERT", {}, _FakeOrig(sqlstate))
        return await original(self)

    monkeypatch.setattr(AsyncSession, "commit", commit)


@pytest.mark.asyncio
async def test_error_tecnico_al_invitar_no_se_disfraza_de_jerarquia(team, monkeypatch):
    _failing_commit(monkeypatch, DBAPIError, "08006")
    with pytest.raises(DBAPIError):
        await _invite(team, "owner", "tec@ejemplo.cl", "viewer")


@pytest.mark.asyncio
async def test_invitacion_paralela_responde_409_sin_culpar_al_rol(team, monkeypatch):
    from sqlalchemy.exc import IntegrityError

    _failing_commit(monkeypatch, IntegrityError, "23505")
    resp = await _invite(team, "owner", "par@ejemplo.cl", "viewer")
    assert resp.status_code == 409 and _code(resp) == "invitacion_en_curso"


@pytest.mark.asyncio
async def test_error_de_privilegios_al_invitar_es_jerarquia(team, monkeypatch):
    _failing_commit(monkeypatch, DBAPIError, "42501")
    resp = await _invite(team, "admin", "priv@ejemplo.cl", "viewer")
    assert resp.status_code == 403 and _code(resp) == "jerarquia_roles"
