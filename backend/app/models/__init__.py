"""Import every model so Base.metadata knows all tables."""
from app.models.user import ApiKey, AuditLog, User  # noqa: F401
from app.models.consent import Consent, ConsentHistory, Purpose  # noqa: F401
from app.models.dsar import DsarForm, DsarNote, DsarRequest  # noqa: F401
from app.models.cookie import (  # noqa: F401
    CookieBannerConfig,
    CookieCategory,
    CookieConsentRecord,
    CookieDefinition,
    CookieDomain,
)
