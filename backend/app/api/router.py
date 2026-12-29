from fastapi import APIRouter

from app.api.admin_autoevaluacion import router as admin_autoevaluacion_router
from app.api.admin_personas import router as admin_personas_router
from app.api.assessment_support import router as assessment_support_router
from app.api.autoevaluacion_completa import router as autoevaluacion_completa_router
from app.api.autoevaluacion_esencial import router as autoevaluacion_esencial_router
from app.api.base_fundamento_versions import router as base_fundamento_versions_router
from app.api.datos_comerciales import router as datos_comerciales_router
from app.api.eipd_admin import router as eipd_admin_router
from app.api.eipd_document_versions import router as eipd_versions_router
from app.api.health import router as health_router
from app.api.invitations import router as invitations_router
from app.api.licitud import router as licitud_router
from app.api.licitud_reviews import router as licitud_reviews_router
from app.api.me import router as me_router
from app.api.organizations import router as organizations_router
from app.api.rag import router as rag_router
from app.api.rat import router as rat_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(me_router)
api_router.include_router(organizations_router)
api_router.include_router(invitations_router)
api_router.include_router(rag_router)
api_router.include_router(rat_router)

api_router.include_router(licitud_router)
api_router.include_router(licitud_reviews_router)

api_router.include_router(eipd_admin_router)
api_router.include_router(assessment_support_router)

api_router.include_router(eipd_versions_router)
api_router.include_router(base_fundamento_versions_router)
api_router.include_router(datos_comerciales_router)
api_router.include_router(autoevaluacion_esencial_router)
api_router.include_router(autoevaluacion_completa_router)
api_router.include_router(admin_personas_router)
api_router.include_router(admin_autoevaluacion_router)
