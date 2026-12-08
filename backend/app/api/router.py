"""Aggregate /api/v1 router."""
from fastapi import APIRouter, Depends

from app.api.deps import require_by_method
from app.api.endpoints import (
    api_keys,
    auth,
    consents,
    cookies_admin,
    cookies_public,
    dsar,
    dsar_public,
    integration,
    system,
    users,
)

api_router = APIRouter()
api_router.include_router(system.router, tags=["System"])
api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])
api_router.include_router(users.router, tags=["Users & audit"])
api_router.include_router(api_keys.router, prefix="/api-keys", tags=["API keys"])
api_router.include_router(consents.router, prefix="/consents", tags=["Consent management"])
api_router.include_router(dsar.router, prefix="/dsar", tags=["DSAR management"])
api_router.include_router(dsar_public.router, prefix="/dsar/public", tags=["DSAR public"])
# Public SDK routes first so /cookies/public/* never hits the authenticated router.
api_router.include_router(cookies_public.router, prefix="/cookies", tags=["Cookie public (SDK)"])
api_router.include_router(
    cookies_admin.router,
    prefix="/cookies",
    tags=["Cookie management"],
    dependencies=[Depends(require_by_method)],
)
api_router.include_router(integration.router, prefix="/integration", tags=["Integration (X-API-Key)"])
