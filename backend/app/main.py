"""PrivaGuard Community — API entrypoint."""
from __future__ import annotations

import html
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.router import api_router
from app.core.config import EDITION, VERSION, settings
from app.core.i18n import AppError, app_error_handler
from app.db.init_db import init
from app.db.session import SessionLocal

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("pg_community")

# Endpoints called from customers' websites and apps: any origin, no credentials.
# Per-domain / per-form `allowed_origins` is enforced inside the handlers.
PUBLIC_PREFIXES = (
    f"{settings.API_V1_STR}/cookies/public/",
    f"{settings.API_V1_STR}/dsar/public/",
    f"{settings.API_V1_STR}/edition",
    "/sdk/",
)

DESCRIPTION = """
**PrivaGuard Community Edition** — source-available (PolyForm Noncommercial 1.0.0) consent, DSAR and cookie consent
management by [CyEyes](https://cyeyes.io).

* **DPO API** (`Authorization: Bearer <token>` from `POST /api/v1/auth/login`):
  purposes, consents, DSAR forms and tickets, cookie domains and banners.
* **Integration API** (`X-API-Key: pgc_...`, created under *Settings → API keys*):
  record and read consents and open DSAR tickets from any channel — website,
  mobile app, call centre, branch or CRM.
* **Public API** (no auth): cookie banner SDK and the DSAR request form.

All error messages are localised: pass `Accept-Language: vi|en|ko|zh` or `?lang=`.

Need RoPA, DPIA, workflows, AI assistant, SSO or support? Contact
**xinchao@cyeyes.io** to upgrade to PrivaGuard Enterprise.
"""


@asynccontextmanager
async def lifespan(_: FastAPI):
    db = SessionLocal()
    try:
        init(db)
    finally:
        db.close()
    logger.info("PrivaGuard %s %s started", EDITION, VERSION)
    yield


app = FastAPI(
    title="PrivaGuard Community API",
    description=DESCRIPTION,
    version=VERSION,
    lifespan=lifespan,
    contact={"name": "CyEyes", "email": "xinchao@cyeyes.io", "url": "https://cyeyes.io"},
    license_info={"name": "PolyForm-Noncommercial-1.0.0", "url": "https://polyformproject.org/licenses/noncommercial/1.0.0"},
)
app.add_exception_handler(AppError, app_error_handler)


class PublicCORSMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if not request.url.path.startswith(PUBLIC_PREFIXES):
            return await call_next(request)
        if request.method == "OPTIONS":
            response = Response(status_code=204)
        else:
            response = await call_next(request)
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Accept-Language"
        response.headers["Access-Control-Max-Age"] = "600"
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        if not request.url.path.startswith(("/sdk/", "/dsar/")):
            response.headers.setdefault("X-Frame-Options", "DENY")
        return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(PublicCORSMiddleware)
app.add_middleware(SecurityHeadersMiddleware)

_static = os.path.join(os.path.dirname(__file__), "static")
app.mount("/sdk", StaticFiles(directory=os.path.join(_static, "sdk")), name="sdk")
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/health", tags=["System"], summary="Liveness probe")
def health():
    return {"status": "healthy", "edition": EDITION, "version": VERSION}


@app.get("/dsar/{slug}", response_class=HTMLResponse, include_in_schema=False)
def hosted_dsar_page(slug: str, lang: str = ""):
    """Hosted request page: a thin shell around the embeddable widget."""
    safe_slug = html.escape(slug[:64])
    safe_lang = html.escape(lang[:5])
    return f"""<!doctype html>
<html lang="{safe_lang or settings.DEFAULT_LOCALE}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PrivaGuard — Data subject request</title>
<style>body{{margin:0;background:#f1f5f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}}
main{{max-width:720px;margin:32px auto;padding:0 16px}}</style></head>
<body><main><div id="pg-dsar"></div></main>
<script src="/sdk/privaguard-dsar.js" data-pg-form-key="{safe_slug}" data-pg-target="#pg-dsar"
 data-pg-lang="{safe_lang}" data-pg-track="1"></script></body></html>"""
