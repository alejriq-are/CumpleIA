# Administración de personas (R1)

Alcance de la primera entrega: cambiar el rol de una persona y quitarla de la organización, con historial.
La invitación por enlace (R2) y la visualización de facultades inactivas (R3) quedan para entregas siguientes.

## Reglas
- El Propietario gestiona a todas las personas, salvo a sí mismo. El Administrador gestiona solo Editores y Lectores.
- Nadie cambia ni quita su propio rol. El rol de Propietario no se asigna ni se transfiere desde la app.
- La organización conserva siempre al menos un Propietario.
- Rol `viewer` se muestra como «Lector».
- Quitar a alguien retira su acceso; su cuenta y lo que registró se conservan. Las facultades de revisión o decisión por expediente no se revocan automáticamente (se mostrarán «Inactiva» en R3).

## Dónde se aplican
- API: `PATCH` y `DELETE /organizations/members/{profile_id}`, `GET /organizations/members/events` (requieren `manage_members`). Errores con `detail.code`: `autogestion_no_permitida`, `jerarquia_roles`, `ultimo_propietario`, `propiedad_no_transferible`, `sin_facultad_miembros`, `miembro_no_encontrado`.
- Base de datos (migración `a7c3e91f5b20`): políticas RLS de UPDATE/DELETE solo para owner/admin (reemplazan `tenant_isolation_modify`), disparador `membership_guard` que repite las reglas, y tabla de solo agregado `membership_events`. El superusuario de mantenimiento queda exento; la aplicación corre como `app_user`.
- Interfaz: Mi organización → «Personas y funciones» (selector de rol, «Quitar a…» con confirmación, «Historial de cambios de personas»).
- Pruebas: `backend/tests/test_api_member_admin.py` y tres pruebas en `frontend/e2e/connected-navigation.spec.ts`.
