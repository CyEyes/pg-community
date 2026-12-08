# Integration: OpenAPI, DSAR widget, cookie banner

**English** · [Tiếng Việt](integration.vi.md) · [← README](../README.md)

## API groups

| Group | Authentication | Prefix |
|---|---|---|
| DPO Portal | `Authorization: Bearer <JWT>` from `POST /api/v1/auth/login` | `/api/v1/{auth,users,api-keys,consents,dsar,cookies,dashboard}` |
| Channel integration | `X-API-Key: pgc_…` | `/api/v1/integration/*` |
| Public | none | `/api/v1/dsar/public/*`, `/api/v1/cookies/public/*`, `/api/v1/edition` |

The full specification is served at `/openapi.json` (browse it at `/docs`). Generate a client for any language with [OpenAPI Generator](https://openapi-generator.tech).

Errors are returned as `{"detail": "<localised message>", "code": "<stable code>"}`, e.g. `apikey.missing_scope`, `dsar.invalid_transition`. The language follows `Accept-Language` or `?lang=vi|en|ko|zh`.

## Channel API keys

Create one key per channel in **Settings → API keys** (website, mobile app, call center, branch counter, CRM…). The key is shown once. Scopes:

| Scope | Allows |
|---|---|
| `consent:read` | Read purposes and a subject's consent state |
| `consent:write` | Record and withdraw consent |
| `dsar:submit` | Open DSAR tickets |
| `dsar:read` | Read a ticket's status by ticket number (`GET /integration/dsar/requests/{ticket_no}`) |

## Consent and DSAR via API

```bash
API=https://privacy.example.com/api/v1
KEY=pgc_xxxxxxxxxxxxxxxx

# Localised purposes to show the data subject
curl "$API/integration/purposes?lang=en" -H "X-API-Key: $KEY"

# Record the subject's choices (channel defaults to the key's channel)
curl -X POST "$API/integration/consents" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","subject_email":"a@example.com",
       "choices":{"marketing":true,"analytics":false},"policy_version":"2026.1"}'

# Current state per purpose code
curl "$API/integration/consents/CUS-001" -H "X-API-Key: $KEY"

# Withdraw (omit purpose_codes to withdraw everything)
curl -X POST "$API/integration/consents/withdraw" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"subject_ref":"CUS-001","purpose_codes":["marketing"],"reason":"App settings"}'

# Open a DSAR ticket from a call center / counter / app
curl -X POST "$API/integration/dsar/requests" -H "X-API-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"request_type":"DELETE_DATA","subject_name":"Jane Doe","subject_phone":"0900000000","intake_channel":"call_center"}'
```

## DSAR form

Design and publish forms in **DSAR forms**, then copy the snippet from the *Publish & embed* tab. Three ways to collect requests:

- **Hosted page:** `https://privacy.example.com/dsar/<slug>`
- **Widget** on your site (the site's origin must be in the form's *Allowed origins*):

  ```html
  <div id="pg-dsar"></div>
  <script async src="https://privacy.example.com/sdk/privaguard-dsar.js"
          data-pg-form-key="<form-key>" data-pg-target="#pg-dsar"
          data-pg-api="https://privacy.example.com" data-pg-lang="en" data-pg-track="1"></script>
  ```

- **API:** `POST /api/v1/dsar/public/forms/<form-key>/submit`, or `/integration/dsar/requests` with an API key.

Subjects receive a request ID and a tracking code to follow progress (`data-pg-track="1"` adds the tracking box to the widget).

## Cookie banner

Add the domain, categories and banner in **Cookie Consent**, then copy the snippet from the *Embed* tab into `<head>`:

```html
<script async src="https://privacy.example.com/sdk/privaguard-cookie.js"
        data-pg-domain-key="<domain-key>" data-pg-api="https://privacy.example.com"></script>

<!-- Runs only after the visitor accepts the "analytics" category -->
<script type="text/plain" data-pg-category="analytics"
        src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
```

Mark third-party scripts with `type="text/plain"` and `data-pg-category`; the SDK activates them after consent. Google Consent Mode v2 signals and GPC are handled automatically. Mobile apps (iOS, Android, React Native, Flutter) use the REST endpoints under `/api/v1/cookies/public/` — see `/docs`.
