import { apiRequest } from './api';

export interface CookieDomain {
  id: string;
  domain: string;
  display_name?: string | null;
  domain_key: string;
  allowed_origins: string[];
  default_locale: string;
  policy_url?: string | null;
  auto_block: boolean;
  gcm_enabled: boolean;
  consent_ttl_days: number;
  force_renew: boolean;
  share_scope: 'host_only' | 'subdomains';
  region_default?: string | null;
  respect_gpc: boolean;
  status: 'active' | 'paused' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface CookieCategory {
  id: string;
  domain_id: string;
  code: string;
  label_i18n: Record<string, string>;
  description_i18n: Record<string, string>;
  is_required: boolean;
  default_opt_in: boolean;
  sort_order: number;
  gcm_signal?: string | null;
}

export interface CookieDefinition {
  id: string;
  category_id: string;
  name: string;
  provider?: string | null;
  purpose_i18n: Record<string, string>;
  duration?: string | null;
  is_third_party: boolean;
  script_pattern?: string | null;
}

export interface CookieBannerConfig {
  id: string;
  domain_id: string;
  layout: string;
  position: string;
  theme: string;
  primary_color: string;
  text_color: string;
  background_color: string;
  title_i18n: Record<string, string>;
  body_i18n: Record<string, string>;
  btn_accept_i18n: Record<string, string>;
  btn_reject_i18n: Record<string, string>;
  btn_prefs_i18n: Record<string, string>;
  btn_save_i18n: Record<string, string>;
  show_reject_all: boolean;
  show_prefs_btn: boolean;
  show_floating_button: boolean;
  version: number;
  published_at?: string | null;
}

export interface CookieAnalytics {
  domain_id: string;
  total_records: number;
  accept_all: number;
  reject_all: number;
  custom: number;
  withdraw: number;
  update: number;
  accept_rate: number;
  reject_rate: number;
  by_locale: Record<string, number>;
  by_action: Record<string, number>;
}

export interface CookieConsentRecord {
  id: string;
  domain_id: string;
  visitor_id: string;
  subject_id_hash: string;
  banner_version: number;
  policy_version?: string | null;
  choices: Record<string, boolean>;
  action: string;
  locale?: string | null;
  ip_truncated?: string | null;
  user_agent?: string | null;
  origin?: string | null;
  proof_hash: string;
  created_at: string;
}

const BASE = '/api/v1/cookies';

export const cookieConsentService = {
  // ----- domains -----
  listDomains: () => apiRequest<CookieDomain[]>({ method: 'GET', url: `${BASE}/domains` }),
  createDomain: (payload: Partial<CookieDomain>) =>
    apiRequest<CookieDomain>({ method: 'POST', url: `${BASE}/domains`, data: payload }),
  getDomain: (id: string) => apiRequest<CookieDomain>({ method: 'GET', url: `${BASE}/domains/${id}` }),
  updateDomain: (id: string, payload: Partial<CookieDomain>) =>
    apiRequest<CookieDomain>({ method: 'PATCH', url: `${BASE}/domains/${id}`, data: payload }),
  deleteDomain: (id: string) => apiRequest<void>({ method: 'DELETE', url: `${BASE}/domains/${id}` }),
  seedDefaults: (id: string) =>
    apiRequest<CookieDomain>({ method: 'POST', url: `${BASE}/domains/${id}/seed-defaults` }),

  // ----- categories & cookies -----
  listCategories: (domainId: string) =>
    apiRequest<CookieCategory[]>({ method: 'GET', url: `${BASE}/domains/${domainId}/categories` }),
  createCategory: (domainId: string, payload: Partial<CookieCategory>) =>
    apiRequest<CookieCategory>({ method: 'POST', url: `${BASE}/domains/${domainId}/categories`, data: payload }),
  updateCategory: (catId: string, payload: Partial<CookieCategory>) =>
    apiRequest<CookieCategory>({ method: 'PATCH', url: `${BASE}/categories/${catId}`, data: payload }),
  deleteCategory: (catId: string) => apiRequest<void>({ method: 'DELETE', url: `${BASE}/categories/${catId}` }),

  listCookies: (catId: string) =>
    apiRequest<CookieDefinition[]>({ method: 'GET', url: `${BASE}/categories/${catId}/cookies` }),
  createCookie: (catId: string, payload: Partial<CookieDefinition>) =>
    apiRequest<CookieDefinition>({ method: 'POST', url: `${BASE}/categories/${catId}/cookies`, data: payload }),
  updateCookie: (cookieId: string, payload: Partial<CookieDefinition>) =>
    apiRequest<CookieDefinition>({ method: 'PATCH', url: `${BASE}/cookies/${cookieId}`, data: payload }),
  deleteCookie: (cookieId: string) => apiRequest<void>({ method: 'DELETE', url: `${BASE}/cookies/${cookieId}` }),

  // ----- banner -----
  getBanner: (domainId: string) =>
    apiRequest<CookieBannerConfig | null>({ method: 'GET', url: `${BASE}/domains/${domainId}/banner` }),
  upsertBanner: (domainId: string, payload: Partial<CookieBannerConfig>) =>
    apiRequest<CookieBannerConfig>({ method: 'PUT', url: `${BASE}/domains/${domainId}/banner`, data: payload }),

  // ----- analytics & records -----
  analytics: (domainId: string) =>
    apiRequest<CookieAnalytics>({ method: 'GET', url: `${BASE}/domains/${domainId}/analytics` }),
  records: (domainId: string, params: { skip?: number; limit?: number; action?: string; visitor_id?: string } = {}) =>
    apiRequest<{ total: number; items: CookieConsentRecord[] }>({
      method: 'GET',
      url: `${BASE}/domains/${domainId}/records`,
      params,
    }),

  // ----- embed snippet -----
  embedSnippet: (domainId: string, baseUrl?: string) =>
    apiRequest<{ domain_key: string; web_snippet?: string; amp_snippet?: string; snippet?: string; instructions_vi: string }>({
      method: 'GET',
      url: `${BASE}/domains/${domainId}/embed-snippet`,
      params: baseUrl ? { base_url: baseUrl } : undefined,
    }),

  // ----- v2: domain key rotation -----
  rotateKey: (domainId: string) =>
    apiRequest<CookieDomain>({ method: 'POST', url: `${BASE}/domains/${domainId}/rotate-key` }),

  // ----- v2: export -----
  exportRecordsUrl: (domainId: string, format: 'csv' | 'json' = 'csv') =>
    `${BASE}/domains/${domainId}/records/export?format=${format}`,
};

export default cookieConsentService;
