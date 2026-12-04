"""Invitaciones a la organizacion (R2): enlace de un solo uso con huella del codigo.

- `organization_invitations`: guarda solo el hash (sha256) del codigo; el codigo se muestra
  una vez a quien invita. Vence a los 7 dias. Estados: pending, accepted, cancelled.
- RLS: solo owner/admin leen, crean y cancelan; el admin solo gestiona invitaciones de
  editor/viewer. Sin DELETE para la aplicacion.
- `invitation_preview` y `accept_organization_invitation` (SECURITY DEFINER): quien acepta
  aun no es miembro, asi que RLS no le deja ver la invitacion. La aceptacion exige que el
  correo de la sesion coincida con el invitado, es atomica y no repite el uso.
"""

import sqlalchemy as sa

from alembic import op

revision = "b3d5f7a91c46"
down_revision = "a7c3e91f5b20"
branch_labels = None
depends_on = None

GUARD = """
CREATE FUNCTION public.invitation_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.organization_id IS DISTINCT FROM OLD.organization_id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.token_hash IS DISTINCT FROM OLD.token_hash
       OR NEW.created_by_profile_id IS DISTINCT FROM OLD.created_by_profile_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
        RAISE EXCEPTION 'invitacion_inmutable' USING ERRCODE = 'P0001';
    END IF;
    IF OLD.status <> 'pending' THEN
        RAISE EXCEPTION 'invitacion_ya_resuelta' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
END
$$
"""

ACCEPT = """
CREATE FUNCTION public.accept_organization_invitation(p_token_hash text, p_email text)
RETURNS TABLE (organization_id uuid, role user_role)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_profile uuid;
    v_inv organization_invitations%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT id INTO v_profile FROM profiles WHERE auth_user_id = v_uid;
    IF v_profile IS NULL THEN
        RAISE EXCEPTION 'sin_sesion' USING ERRCODE = 'P0001';
    END IF;
    SELECT * INTO v_inv FROM organization_invitations
    WHERE token_hash = p_token_hash AND status = 'pending' AND expires_at > now()
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'invitacion_no_valida' USING ERRCODE = 'P0001';
    END IF;
    IF lower(btrim(coalesce(p_email, ''))) <> v_inv.email THEN
        RAISE EXCEPTION 'correo_no_coincide' USING ERRCODE = 'P0001';
    END IF;
    IF EXISTS (
        SELECT 1 FROM memberships m
        WHERE m.organization_id = v_inv.organization_id AND m.profile_id = v_profile
    ) THEN
        RAISE EXCEPTION 'ya_es_miembro' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO memberships (organization_id, profile_id, role)
    VALUES (v_inv.organization_id, v_profile, v_inv.role);
    UPDATE organization_invitations
    SET status = 'accepted', resolved_at = clock_timestamp(), resolved_by_profile_id = v_profile
    WHERE id = v_inv.id;
    RETURN QUERY SELECT v_inv.organization_id, v_inv.role;
END
$$
"""

PREVIEW = """
CREATE FUNCTION public.invitation_preview(p_token_hash text)
RETURNS TABLE (organization_name text, role user_role, invited_email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT o.name, i.role, i.email
    FROM organization_invitations i JOIN organizations o ON o.id = i.organization_id
    WHERE i.token_hash = p_token_hash AND i.status = 'pending' AND i.expires_at > now()
$$
"""


def upgrade():
    op.execute(
        """
        CREATE FUNCTION auth_owner_org_ids()
        RETURNS SETOF uuid
        LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
            SELECT m.organization_id
            FROM memberships m
            JOIN profiles p ON p.id = m.profile_id
            WHERE p.auth_user_id = auth.uid() AND m.role = 'owner'
        $$
        """
    )
    op.execute("GRANT EXECUTE ON FUNCTION auth_owner_org_ids() TO app_user")
    op.execute(
        sa.text(
            """
CREATE TABLE organization_invitations (
    id UUID DEFAULT gen_random_uuid() NOT NULL,
    organization_id UUID NOT NULL,
    email TEXT NOT NULL,
    role user_role NOT NULL,
    token_hash TEXT NOT NULL,
    created_by_profile_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT clock_timestamp() NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by_profile_id UUID,
    CONSTRAINT pk_organization_invitations PRIMARY KEY (id),
    CONSTRAINT uq_organization_invitations_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_org_invitations_org FOREIGN KEY (organization_id)
        REFERENCES organizations (id) ON DELETE CASCADE,
    CONSTRAINT fk_org_invitations_creator FOREIGN KEY (created_by_profile_id)
        REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT fk_org_invitations_resolver FOREIGN KEY (resolved_by_profile_id)
        REFERENCES profiles (id) ON DELETE RESTRICT,
    CONSTRAINT ck_org_invitations_email CHECK (email = lower(btrim(email)) AND position('@' IN email) > 1),
    CONSTRAINT ck_org_invitations_role CHECK (role IN ('admin', 'editor', 'viewer')),
    CONSTRAINT ck_org_invitations_hash CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT ck_org_invitations_status CHECK (status IN ('pending', 'accepted', 'cancelled')),
    CONSTRAINT ck_org_invitations_expiry CHECK (expires_at > created_at),
    CONSTRAINT ck_org_invitations_resolution CHECK (
        (status = 'pending' AND resolved_at IS NULL AND resolved_by_profile_id IS NULL)
        OR (status <> 'pending' AND resolved_at IS NOT NULL AND resolved_by_profile_id IS NOT NULL)
    )
)
"""
        )
    )
    op.execute(
        "CREATE UNIQUE INDEX uq_org_invitations_pending_email ON organization_invitations "
        "(organization_id, email) WHERE status = 'pending'"
    )
    op.create_index(
        "ix_org_invitations_org_created",
        "organization_invitations",
        ["organization_id", "created_at"],
    )
    op.execute("ALTER TABLE organization_invitations ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON organization_invitations FROM PUBLIC")
    op.execute("GRANT SELECT, INSERT, UPDATE ON organization_invitations TO app_user")
    op.execute("REVOKE DELETE, TRUNCATE ON organization_invitations FROM app_user")
    op.execute(
        "CREATE POLICY invitations_manager_read ON organization_invitations "
        "FOR SELECT TO app_user "
        "USING (organization_id IN (SELECT auth_manager_org_ids()))"
    )
    op.execute(
        "CREATE POLICY invitations_manager_insert ON organization_invitations "
        "FOR INSERT TO app_user WITH CHECK ("
        "organization_id IN (SELECT auth_manager_org_ids()) "
        "AND status = 'pending' "
        "AND created_by_profile_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()) "
        "AND (role IN ('editor', 'viewer') OR organization_id IN (SELECT auth_owner_org_ids())))"
    )
    op.execute(
        "CREATE POLICY invitations_manager_cancel ON organization_invitations "
        "FOR UPDATE TO app_user "
        "USING (organization_id IN (SELECT auth_manager_org_ids()) AND status = 'pending' "
        "AND (role IN ('editor', 'viewer') OR organization_id IN (SELECT auth_owner_org_ids()))) "
        "WITH CHECK (status = 'cancelled' "
        "AND resolved_by_profile_id IN (SELECT id FROM profiles WHERE auth_user_id = auth.uid()))"
    )
    op.execute(sa.text(GUARD))
    op.execute(
        "CREATE TRIGGER invitation_guard BEFORE UPDATE ON organization_invitations "
        "FOR EACH ROW EXECUTE FUNCTION public.invitation_guard()"
    )
    op.execute(sa.text(ACCEPT))
    op.execute(sa.text(PREVIEW))
    for fn in (
        "accept_organization_invitation(text, text)",
        "invitation_preview(text)",
    ):
        op.execute(f"REVOKE ALL ON FUNCTION public.{fn} FROM PUBLIC")
        op.execute(f"GRANT EXECUTE ON FUNCTION public.{fn} TO app_user")


def downgrade():
    if op.get_bind().scalar(sa.text("SELECT count(*) FROM organization_invitations")):
        raise RuntimeError("Downgrade bloqueado: hay invitaciones registradas")
    op.execute("DROP FUNCTION public.invitation_preview(text)")
    op.execute("DROP FUNCTION public.accept_organization_invitation(text, text)")
    op.execute("DROP TABLE organization_invitations")
    op.execute("DROP FUNCTION public.invitation_guard()")
    op.execute("DROP FUNCTION auth_owner_org_ids()")
