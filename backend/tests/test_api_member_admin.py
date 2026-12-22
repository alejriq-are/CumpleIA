"""Administración de miembros (R1): cambiar rol, quitar personas e historial.

Cada test crea su propia organización (con un Propietario, un Administrador, un
Editor y un Lector) como superusuario y actúa como cada persona con RLS real
(`app_user`). Así no se toca la organización A/B sembrada para toda la sesión.
"""

import uuid

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError

from app.core.deps import get_current_profile
from app.db.models import Membership, MembershipEvent, Organization, Profile, UserRole
from app.db.session import get_db
from app.main import app
from tests.conftest import _make_profile_override_from_db, _make_rls_db_override

ROLES = ("owner", "admin", "editor", "viewer")


@pytest_asyncio.fixture
async def team(_session_factory, _app_session_factory):
    """Organización nueva con una persona por rol. Devuelve un objeto con
    `org_id`, `profiles[rol]`, `auths[rol]` y `act_as(rol)` (contexto async)."""
    org_id = uuid.uuid4()
    profiles = {r: uuid.uuid4() for r in ROLES}
    auths = {r: uuid.uuid4() for r in ROLES}
    async with _session_factory() as session:
        session.add(Organization(id=org_id, name="Equipo R1"))
        for r in ROLES:
            session.add(
                Profile(
                    id=profiles[r], auth_user_id=auths[r], email=f"{r}-{org_id}@t.cl"
                )
            )
        await session.flush()
        for r in ROLES:
            session.add(
                Membership(
                    organization_id=org_id, profile_id=profiles[r], role=UserRole(r)
                )
            )
        await session.commit()

    class Team:
        pass

    t = Team()
    t.org_id, t.profiles, t.auths = org_id, profiles, auths
    t.headers = {"X-Organization-Id": str(org_id)}

    def act_as(role):
        app.dependency_overrides[get_current_profile] = _make_profile_override_from_db(
            auths[role]
        )
        app.dependency_overrides[get_db] = _make_rls_db_override(
            auths[role], _app_session_factory
        )
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    t.act_as = act_as
    yield t
    app.dependency_overrides.pop(get_current_profile, None)
    app.dependency_overrides.pop(get_db, None)
    async with _session_factory() as session:
        await session.execute(
            text("DELETE FROM membership_events WHERE organization_id = :o"),
            {"o": org_id},
        )
        await session.execute(
            text("DELETE FROM memberships WHERE organization_id = :o"), {"o": org_id}
        )
        await session.execute(
            text("DELETE FROM organizations WHERE id = :o"), {"o": org_id}
        )
        await session.execute(
            text("DELETE FROM profiles WHERE id = ANY(:ids)"),
            {"ids": list(profiles.values())},
        )
        await session.commit()


async def _role_of(_session_factory, team, role):
    async with _session_factory() as session:
        row = (
            await session.execute(
                select(Membership.role).where(
                    Membership.organization_id == team.org_id,
                    Membership.profile_id == team.profiles[role],
                )
            )
        ).scalar_one_or_none()
    return row


async def _patch(team, actor, target, new_role):
    async with team.act_as(actor) as c:
        return await c.patch(
            f"/organizations/members/{team.profiles[target]}",
            headers=team.headers,
            json={"role": new_role},
        )


async def _delete(team, actor, target):
    async with team.act_as(actor) as c:
        return await c.delete(
            f"/organizations/members/{team.profiles[target]}", headers=team.headers
        )


def _code(resp):
    return resp.json()["detail"]["code"]


@pytest.mark.asyncio
async def test_propietario_cambia_rol_de_admin_y_queda_en_historial(
    team, _session_factory
):
    resp = await _patch(team, "owner", "admin", "editor")
    assert resp.status_code == 200
    assert resp.json()["role"] == "editor"
    assert await _role_of(_session_factory, team, "admin") == UserRole.editor
    async with team.act_as("owner") as c:
        events = (
            await c.get("/organizations/members/events", headers=team.headers)
        ).json()
    assert len(events) == 1
    assert events[0]["action"] == "role_changed"
    assert events[0]["role_before"] == "admin" and events[0]["role_after"] == "editor"
    assert events[0]["actor_profile_id"] == str(team.profiles["owner"])
    assert events[0]["target_profile_id"] == str(team.profiles["admin"])


@pytest.mark.asyncio
async def test_propietario_puede_ascender_a_admin(team, _session_factory):
    resp = await _patch(team, "owner", "viewer", "admin")
    assert resp.status_code == 200
    assert await _role_of(_session_factory, team, "viewer") == UserRole.admin


@pytest.mark.asyncio
async def test_mismo_rol_no_genera_evento(team):
    resp = await _patch(team, "owner", "editor", "editor")
    assert resp.status_code == 200
    async with team.act_as("owner") as c:
        events = (
            await c.get("/organizations/members/events", headers=team.headers)
        ).json()
    assert events == []


@pytest.mark.asyncio
async def test_admin_gestiona_editor_y_lector(team, _session_factory):
    assert (await _patch(team, "admin", "editor", "viewer")).status_code == 200
    assert (await _patch(team, "admin", "viewer", "editor")).status_code == 200
    assert (await _delete(team, "admin", "editor")).status_code == 204
    assert await _role_of(_session_factory, team, "editor") is None


@pytest.mark.asyncio
async def test_admin_no_toca_propietario_ni_otro_admin(team, _session_factory):
    resp = await _patch(team, "admin", "owner", "viewer")
    assert resp.status_code == 403 and _code(resp) == "jerarquia_roles"
    assert (await _delete(team, "admin", "owner")).status_code == 403
    assert await _role_of(_session_factory, team, "owner") == UserRole.owner


@pytest.mark.asyncio
async def test_admin_no_asciende_a_admin(team, _session_factory):
    resp = await _patch(team, "admin", "editor", "admin")
    assert resp.status_code == 403 and _code(resp) == "jerarquia_roles"
    assert await _role_of(_session_factory, team, "editor") == UserRole.editor


@pytest.mark.asyncio
@pytest.mark.parametrize("actor", ["editor", "viewer"])
async def test_editor_y_lector_no_administran(team, actor, _session_factory):
    assert (
        await _patch(team, actor, "viewer" if actor == "editor" else "editor", "admin")
    ).status_code == 403
    assert (await _delete(team, actor, "admin")).status_code == 403
    async with team.act_as(actor) as c:
        assert (
            await c.get("/organizations/members/events", headers=team.headers)
        ).status_code == 403
    assert await _role_of(_session_factory, team, "admin") == UserRole.admin


@pytest.mark.asyncio
@pytest.mark.parametrize("actor", ["owner", "admin"])
async def test_nadie_cambia_ni_quita_su_propio_rol(team, actor, _session_factory):
    resp = await _patch(team, actor, actor, "viewer")
    assert resp.status_code == 403 and _code(resp) == "autogestion_no_permitida"
    resp = await _delete(team, actor, actor)
    assert resp.status_code == 403 and _code(resp) == "autogestion_no_permitida"
    assert await _role_of(_session_factory, team, actor) == UserRole(actor)


@pytest.mark.asyncio
async def test_no_se_asigna_propietario_por_esta_via(team, _session_factory):
    resp = await _patch(team, "owner", "admin", "owner")
    assert resp.status_code == 409 and _code(resp) == "propiedad_no_transferible"
    assert await _role_of(_session_factory, team, "admin") == UserRole.admin


@pytest.mark.asyncio
async def test_propietario_unico_no_puede_ser_degradado_ni_quitado_por_otro_propietario(
    team, _session_factory, _app_session_factory
):
    # Un segundo propietario creado por mantenimiento; luego él intenta degradar al primero
    # y después queda solo: el último propietario no se puede quitar.
    second = uuid.uuid4()
    async with _session_factory() as session:
        session.add(
            Profile(id=second, auth_user_id=uuid.uuid4(), email=f"o2-{second}@t.cl")
        )
        await session.flush()
        session.add(
            Membership(
                organization_id=team.org_id, profile_id=second, role=UserRole.owner
            )
        )
        await session.commit()
    try:
        # Con dos propietarios, el primero puede degradar al segundo...
        async with team.act_as("owner") as c:
            resp = await c.patch(
                f"/organizations/members/{second}",
                headers=team.headers,
                json={"role": "admin"},
            )
        assert resp.status_code == 200
        # ...y como ahora es el único, nadie puede dejar la organización sin propietario.
        async with _app_session_factory() as session:
            await session.execute(
                text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
                {"s": str(team.auths["owner"])},
            )
            with pytest.raises(DBAPIError) as exc:
                await session.execute(
                    text(
                        "UPDATE memberships SET role='viewer' "
                        "WHERE organization_id=:o AND profile_id=:p"
                    ),
                    {"o": team.org_id, "p": team.profiles["owner"]},
                )
                await session.commit()
            assert "ultimo_propietario" in str(exc.value)
    finally:
        async with _session_factory() as session:
            await session.execute(
                text("DELETE FROM membership_events WHERE target_profile_id = :p"),
                {"p": second},
            )
            await session.execute(
                text("DELETE FROM memberships WHERE profile_id = :p"), {"p": second}
            )
            await session.execute(
                text("DELETE FROM profiles WHERE id = :p"), {"p": second}
            )
            await session.commit()


@pytest.mark.asyncio
async def test_quitar_a_alguien_registra_baja_y_lo_saca_de_la_lista(
    team, _session_factory
):
    resp = await _delete(team, "owner", "editor")
    assert resp.status_code == 204
    assert await _role_of(_session_factory, team, "editor") is None
    async with team.act_as("owner") as c:
        members = (await c.get("/organizations/members", headers=team.headers)).json()
        events = (
            await c.get("/organizations/members/events", headers=team.headers)
        ).json()
    assert str(team.profiles["editor"]) not in [m["profile_id"] for m in members]
    assert events[0]["action"] == "removed"
    assert events[0]["role_before"] == "editor" and events[0]["role_after"] is None
    # Su cuenta (perfil) sigue existiendo: solo se retiró de la organización.
    async with _session_factory() as session:
        assert await session.get(Profile, team.profiles["editor"]) is not None


@pytest.mark.asyncio
async def test_persona_ya_quitada_pierde_acceso(team):
    assert (await _delete(team, "owner", "viewer")).status_code == 204
    async with team.act_as("viewer") as c:
        resp = await c.get("/organizations/members", headers=team.headers)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_miembro_inexistente_da_404(team):
    async with team.act_as("owner") as c:
        resp = await c.delete(
            f"/organizations/members/{uuid.uuid4()}", headers=team.headers
        )
    assert resp.status_code == 404 and _code(resp) == "miembro_no_encontrado"


@pytest.mark.asyncio
async def test_no_cruza_organizaciones(team, client_b, org_a_id):
    # Una persona de otra organización no puede administrar este equipo.
    async with AsyncClient(
        transport=ASGITransport(app=client_b), base_url="http://test"
    ) as c:
        resp = await c.patch(
            f"/organizations/members/{team.profiles['viewer']}",
            headers=team.headers,
            json={"role": "admin"},
        )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_base_rechaza_cambios_directos_de_un_miembro_sin_facultad(
    team, _app_session_factory, _session_factory
):
    """Segunda barrera: aunque se salte la API, RLS/disparador lo impiden."""
    async with _app_session_factory() as session:
        await session.execute(
            text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
            {"s": str(team.auths["editor"])},
        )
        result = await session.execute(
            text(
                "UPDATE memberships SET role='admin' "
                "WHERE organization_id=:o AND profile_id=:p"
            ),
            {"o": team.org_id, "p": team.profiles["editor"]},
        )
        assert result.rowcount == 0  # RLS: un editor no ve filas modificables
        await session.rollback()
    assert await _role_of(_session_factory, team, "editor") == UserRole.editor


@pytest.mark.asyncio
async def test_historial_no_se_puede_modificar(
    team, _session_factory, _app_session_factory
):
    await _patch(team, "owner", "viewer", "editor")
    async with _app_session_factory() as session:
        await session.execute(
            text("SELECT set_config('request.jwt.claim.sub', :s, true)"),
            {"s": str(team.auths["owner"])},
        )
        with pytest.raises(DBAPIError):
            await session.execute(
                text(
                    "UPDATE membership_events SET action='removed' WHERE organization_id=:o"
                ),
                {"o": team.org_id},
            )
        await session.rollback()
    async with _session_factory() as session:
        count = (
            await session.execute(
                select(MembershipEvent).where(
                    MembershipEvent.organization_id == team.org_id
                )
            )
        ).all()
    assert len(count) == 1


# --- Cargo y área (P1) ----------------------------------------------------


async def _details(team, actor, target, body):
    async with team.act_as(actor) as c:
        return await c.patch(
            f"/organizations/members/{team.profiles[target]}/details",
            headers=team.headers,
            json=body,
        )


@pytest.mark.asyncio
async def test_propietario_edita_cargo_y_area_de_otros_y_propios(team):
    resp = await _details(
        team, "owner", "editor", {"job_title": "  Jefa  de TI ", "area": "Tecnología"}
    )
    assert resp.status_code == 200
    assert resp.json()["job_title"] == "Jefa de TI"  # espacios normalizados
    assert resp.json()["area"] == "Tecnología"
    own = await _details(team, "owner", "owner", {"job_title": "Gerente general"})
    assert own.status_code == 200
    async with team.act_as("owner") as c:
        people = (await c.get("/organizations/members", headers=team.headers)).json()
    editor = next(p for p in people if p["profile_id"] == str(team.profiles["editor"]))
    assert editor["job_title"] == "Jefa de TI" and editor["area"] == "Tecnología"
    # El rol no cambia; los cambios de datos quedan como `details_changed`, sin cambio de rol.
    assert editor["role"] == "editor"
    async with team.act_as("owner") as c:
        events = (
            await c.get("/organizations/members/events", headers=team.headers)
        ).json()
    assert [e["action"] for e in events] == ["details_changed", "details_changed"]
    assert all(e["role_before"] == e["role_after"] for e in events)


@pytest.mark.asyncio
async def test_campo_omitido_no_se_toca_y_vacio_lo_borra(team):
    await _details(team, "owner", "viewer", {"job_title": "Analista", "area": "TI"})
    resp = await _details(team, "owner", "viewer", {"area": ""})
    assert resp.json()["job_title"] == "Analista"
    assert resp.json()["area"] is None
    resp = await _details(team, "owner", "viewer", {"job_title": None})
    assert resp.json()["job_title"] is None


@pytest.mark.asyncio
async def test_admin_edita_lo_suyo_y_a_editor_lector_pero_no_a_owner_ni_pares(team):
    assert (
        await _details(team, "admin", "admin", {"area": "Legal"})
    ).status_code == 200
    assert (
        await _details(team, "admin", "editor", {"area": "Legal"})
    ).status_code == 200
    assert (
        await _details(team, "admin", "viewer", {"area": "Legal"})
    ).status_code == 200
    blocked = await _details(team, "admin", "owner", {"area": "Legal"})
    assert blocked.status_code == 403 and _code(blocked) == "jerarquia_roles"


@pytest.mark.asyncio
async def test_editor_y_lector_no_editan_cargo_ni_area(team):
    for actor in ("editor", "viewer"):
        resp = await _details(team, actor, "viewer", {"area": "X"})
        assert resp.status_code == 403


@pytest.mark.asyncio
async def test_cargo_demasiado_largo_se_rechaza(team):
    resp = await _details(team, "owner", "editor", {"job_title": "x" * 121})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_directorio_lo_ven_todos_los_roles_y_no_expone_correo(team):
    await _details(team, "owner", "editor", {"job_title": "Jefa", "area": "TI"})
    for actor in ROLES:
        async with team.act_as(actor) as c:
            resp = await c.get("/organizations/members/directory", headers=team.headers)
        assert resp.status_code == 200, actor
        people = resp.json()
        assert len(people) == 4
        assert all("email" not in p for p in people)
        editor = next(
            p for p in people if p["profile_id"] == str(team.profiles["editor"])
        )
        assert editor["job_title"] == "Jefa" and editor["area"] == "TI"
        assert editor["role"] == "editor"


@pytest.mark.asyncio
async def test_nombre_para_mostrar_prevalece_y_se_borra_volviendo_al_del_perfil(team):
    async with team.act_as("owner") as c:
        before = (await c.get("/organizations/members", headers=team.headers)).json()
    assert all(p["full_name"] is None and p["display_name"] is None for p in before)
    resp = await _details(team, "owner", "editor", {"display_name": "  Ana   Pérez "})
    assert resp.status_code == 200
    assert resp.json()["display_name"] == "Ana Pérez"
    assert resp.json()["full_name"] == "Ana Pérez"
    for actor in ROLES:  # el directorio (todos los roles) usa el nombre efectivo
        async with team.act_as(actor) as c:
            people = (
                await c.get("/organizations/members/directory", headers=team.headers)
            ).json()
        editor = next(
            p for p in people if p["profile_id"] == str(team.profiles["editor"])
        )
        assert editor["full_name"] == "Ana Pérez", actor
    cleared = await _details(team, "owner", "editor", {"display_name": ""})
    assert (
        cleared.json()["display_name"] is None and cleared.json()["full_name"] is None
    )


@pytest.mark.asyncio
async def test_nombre_para_mostrar_respeta_la_jerarquia_y_el_largo(team):
    blocked = await _details(team, "admin", "owner", {"display_name": "X"})
    assert blocked.status_code == 403 and _code(blocked) == "jerarquia_roles"
    for actor in ("editor", "viewer"):
        assert (
            await _details(team, actor, "viewer", {"display_name": "X"})
        ).status_code == 403
    assert (
        await _details(team, "owner", "editor", {"display_name": "x" * 121})
    ).status_code == 422


@pytest.mark.asyncio
async def test_cada_persona_actualiza_su_propio_nombre_y_no_el_de_otros(team):
    async with team.act_as("viewer") as c:
        resp = await c.patch("/me", json={"full_name": "  Luis   Soto "})
    assert resp.status_code == 200 and resp.json()["full_name"] == "Luis Soto"
    async with team.act_as("viewer") as c:
        me = (await c.get("/me")).json()
    assert me["full_name"] == "Luis Soto"
    async with team.act_as("owner") as c:
        people = (await c.get("/organizations/members", headers=team.headers)).json()
    viewer = next(p for p in people if p["profile_id"] == str(team.profiles["viewer"]))
    other = next(p for p in people if p["profile_id"] == str(team.profiles["editor"]))
    assert viewer["full_name"] == "Luis Soto" and other["full_name"] is None
    async with team.act_as("viewer") as c:
        assert (await c.patch("/me", json={"full_name": "x" * 121})).status_code == 422
        cleared = await c.patch("/me", json={"full_name": ""})
    assert cleared.status_code == 200 and cleared.json()["full_name"] is None


# --- Historial de datos de personas (P3) -----------------------------------


async def _events(team, actor="owner"):
    async with team.act_as(actor) as c:
        return (
            await c.get("/organizations/members/events", headers=team.headers)
        ).json()


@pytest.mark.asyncio
async def test_cambios_de_cargo_area_y_nombre_quedan_en_el_historial(team):
    resp = await _details(
        team,
        "admin",
        "editor",
        {"job_title": "Jefa", "area": "TI", "display_name": "Ana Pérez"},
    )
    assert resp.status_code == 200
    events = await _events(team)
    assert len(events) == 1
    ev = events[0]
    assert ev["action"] == "details_changed"
    assert ev["actor_profile_id"] == str(team.profiles["admin"])
    assert ev["target_profile_id"] == str(team.profiles["editor"])
    assert ev["role_before"] == "editor" and ev["role_after"] == "editor"
    assert ev["details"] == {
        "job_title": {"before": None, "after": "Jefa"},
        "area": {"before": None, "after": "TI"},
        "display_name": {"before": None, "after": "Ana Pérez"},
    }
    # Segundo cambio: solo el campo modificado, con su valor anterior.
    await _details(team, "owner", "editor", {"area": "Legal", "job_title": "Jefa"})
    latest = (await _events(team))[0]
    assert latest["details"] == {"area": {"before": "TI", "after": "Legal"}}
    # Borrar un valor también se registra.
    await _details(team, "owner", "editor", {"job_title": ""})
    latest = (await _events(team))[0]
    assert latest["details"] == {"job_title": {"before": "Jefa", "after": None}}


@pytest.mark.asyncio
async def test_sin_cambio_efectivo_no_genera_evento(team):
    await _details(team, "owner", "viewer", {"job_title": "Analista"})
    before = len(await _events(team))
    await _details(team, "owner", "viewer", {"job_title": "  Analista "})
    await _details(team, "owner", "viewer", {"area": ""})
    await _details(team, "owner", "viewer", {})
    assert len(await _events(team)) == before


@pytest.mark.asyncio
async def test_base_exige_detalle_en_eventos_details_changed(team, _session_factory):
    async with _session_factory() as session:
        with pytest.raises(DBAPIError):
            await session.execute(
                text(
                    "INSERT INTO membership_events (organization_id, actor_profile_id, "
                    "target_profile_id, action, role_before, role_after) "
                    "VALUES (:o, :a, :t, 'details_changed', 'editor', 'editor')"
                ),
                {
                    "o": team.org_id,
                    "a": team.profiles["owner"],
                    "t": team.profiles["editor"],
                },
            )
        await session.rollback()


@pytest.mark.asyncio
async def test_historial_entrega_nombres_con_correo_de_respaldo(team):
    await _details(team, "owner", "editor", {"display_name": "Ana Pérez"})
    await _patch(team, "owner", "viewer", "editor")
    events = await _events(team)
    by_target = {e["target_profile_id"]: e for e in events}
    editor_ev = by_target[str(team.profiles["editor"])]
    # El nombre de la organización prevalece; el correo sigue disponible.
    assert editor_ev["target_name"] == "Ana Pérez"
    assert editor_ev["target_email"]
    assert editor_ev["actor_email"]
    assert "actor_name" in editor_ev
    viewer_ev = by_target[str(team.profiles["viewer"])]
    assert viewer_ev["actor_profile_id"] == str(team.profiles["owner"])


@pytest.mark.asyncio
async def test_historial_conserva_nombre_de_quien_ya_no_pertenece(team):
    await _details(team, "owner", "viewer", {"display_name": "Luis Soto"})
    resp = await _delete(team, "owner", "viewer")
    assert resp.status_code == 204
    removed = next(e for e in await _events(team) if e["action"] == "removed")
    assert removed["target_email"]
    # Sin membresía ya no hay nombre de organización: queda el de la cuenta (o nada).
    assert removed["target_name"] != "Luis Soto"
