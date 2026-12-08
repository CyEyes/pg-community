/** Typed client for the PrivaGuard Community API (consent, DSAR, users, API keys). */
import api from './api';

export type Locale = 'vi' | 'en' | 'ko' | 'zh';
export type I18nMap = Partial<Record<Locale, string>>;
export type Role = 'admin' | 'dpo' | 'viewer';

export interface User {
  id: string;
  email: string;
  full_name?: string | null;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  preferred_locale?: Locale | null;
  last_login_at?: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface Edition {
  product: string;
  edition: string;
  version: string;
  features: string[];
  enterprise_features: string[];
  locales: Locale[];
  default_locale: Locale;
  upgrade: { email: string; url: string; vendor: string };
}

export interface Purpose {
  id: string;
  code: string;
  name_i18n: I18nMap;
  description_i18n: I18nMap;
  legal_basis: string;
  data_categories: string[];
  is_sensitive: boolean;
  retention_days?: number | null;
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Consent {
  id: string;
  subject_ref: string;
  subject_name?: string | null;
  subject_email?: string | null;
  subject_phone?: string | null;
  purpose_id: string;
  purpose_code?: string | null;
  purpose_version: number;
  status: 'granted' | 'denied' | 'withdrawn' | 'expired';
  channel: string;
  source_system?: string | null;
  policy_version?: string | null;
  locale?: string | null;
  granted_at?: string | null;
  withdrawn_at?: string | null;
  expires_at?: string | null;
  extra: Record<string, unknown>;
  proof_hash: string;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConsentHistory {
  id: string;
  action: string;
  from_status?: string | null;
  to_status?: string | null;
  channel?: string | null;
  actor?: string | null;
  reason?: string | null;
  proof_hash?: string | null;
  created_at: string;
}

export interface ConsentStats {
  total: number;
  by_status: Record<string, number>;
  by_channel: Record<string, number>;
  by_purpose: Record<string, number>;
  subjects: number;
  expiring_30d: number;
}

export interface FormField {
  key: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'date' | 'checkbox' | 'number';
  label_i18n: I18nMap;
  placeholder_i18n?: I18nMap;
  required: boolean;
  options: { value: string; label_i18n: I18nMap }[];
  max_length?: number | null;
}

export interface DsarForm {
  id: string;
  name: string;
  slug: string;
  public_key: string;
  title_i18n: I18nMap;
  description_i18n: I18nMap;
  success_message_i18n: I18nMap;
  request_types: string[];
  fields: FormField[];
  sla_hours: number;
  primary_color: string;
  logo_url?: string | null;
  allowed_origins: string[];
  default_locale: Locale;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DsarNote {
  id: string;
  note_type: 'internal' | 'external' | 'system';
  content: string;
  author_id?: string | null;
  author_name?: string | null;
  created_at: string;
}

export interface DsarRequest {
  id: string;
  ticket_no: string;
  form_id?: string | null;
  request_type: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'NEEDS_INFO' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  subject_name: string;
  subject_email?: string | null;
  subject_phone?: string | null;
  subject_ref?: string | null;
  description?: string | null;
  form_data: Record<string, unknown>;
  intake_channel: string;
  locale?: string | null;
  verification_status: 'unverified' | 'verified' | 'failed';
  assignee_id?: string | null;
  due_at?: string | null;
  resolved_at?: string | null;
  resolution_note?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  is_overdue: boolean;
  notes?: DsarNote[];
}

export interface DsarStats {
  total: number;
  open: number;
  overdue: number;
  due_soon: number;
  by_status: Record<string, number>;
  by_type: Record<string, number>;
  by_channel: Record<string, number>;
}

export interface ApiKey {
  id: string;
  name: string;
  channel: string;
  prefix: string;
  scopes: string[];
  is_active: boolean;
  last_used_at?: string | null;
  created_at: string;
  revoked_at?: string | null;
  api_key?: string;
}

export interface Page<T> {
  total: number;
  items: T[];
}

export const CHANNELS = ['web', 'mobile_app', 'call_center', 'in_person', 'email', 'sms', 'paper', 'api', 'other'];
export const LEGAL_BASES = ['consent', 'contract', 'legal_obligation', 'vital_interest', 'public_task', 'legitimate_interest'];
export const CONSENT_STATUSES = ['granted', 'denied', 'withdrawn', 'expired'];
export const REQUEST_TYPES = [
  'ACCESS_DATA', 'RECTIFY_DATA', 'DELETE_DATA', 'RESTRICT_PROCESSING', 'DATA_PORTABILITY',
  'OBJECT_PROCESSING', 'WITHDRAW_CONSENT', 'AUTO_DECISION_OBJECTION', 'OTHER',
];
export const DSAR_STATUSES = ['PENDING', 'IN_PROGRESS', 'NEEDS_INFO', 'COMPLETED', 'REJECTED', 'CANCELLED'];
export const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
export const INTAKE_CHANNELS = ['web_form', 'embed', 'mobile_app', 'call_center', 'email', 'in_person', 'postal', 'api', 'other'];
export const FIELD_TYPES = ['text', 'email', 'tel', 'textarea', 'select', 'date', 'checkbox', 'number'];
export const API_SCOPES = ['consent:read', 'consent:write', 'dsar:submit', 'dsar:read'];
export const TRANSITIONS: Record<string, string[]> = {
  PENDING: ['IN_PROGRESS', 'NEEDS_INFO', 'REJECTED', 'CANCELLED'],
  IN_PROGRESS: ['NEEDS_INFO', 'COMPLETED', 'REJECTED', 'CANCELLED'],
  NEEDS_INFO: ['IN_PROGRESS', 'REJECTED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

const V1 = '/api/v1';
const clean = (p: Record<string, any>) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v !== undefined && v !== null));

export const authApi = {
  login: (email: string, password: string) => api.post<TokenResponse>(`${V1}/auth/login`, { email, password }),
  me: () => api.get<User>(`${V1}/auth/me`),
  updateMe: (data: Partial<Pick<User, 'full_name' | 'preferred_locale'>>) => api.patch<User>(`${V1}/auth/me`, data),
  changePassword: (current_password: string, new_password: string) =>
    api.post<void>(`${V1}/auth/change-password`, { current_password, new_password }),
  logout: () => api.post<void>(`${V1}/auth/logout`),
};

export const systemApi = {
  edition: () => api.get<Edition>(`${V1}/edition`),
  dashboard: () => api.get<{ consents: ConsentStats; dsar: DsarStats; cookies: { domains: number; records: number; by_action: Record<string, number> } }>(`${V1}/dashboard/summary`),
};

export const consentApi = {
  purposes: (active?: boolean) => api.get<Purpose[]>(`${V1}/consents/purposes`, { params: clean({ active }) }),
  createPurpose: (data: Partial<Purpose>) => api.post<Purpose>(`${V1}/consents/purposes`, data),
  updatePurpose: (id: string, data: Partial<Purpose>) => api.patch<Purpose>(`${V1}/consents/purposes/${id}`, data),
  deletePurpose: (id: string) => api.delete<void>(`${V1}/consents/purposes/${id}`),
  list: (params: Record<string, any>) => api.get<Page<Consent>>(`${V1}/consents`, { params: clean(params) }),
  stats: () => api.get<ConsentStats>(`${V1}/consents/stats`),
  create: (data: Record<string, any>) => api.post<Consent>(`${V1}/consents`, data),
  update: (id: string, data: Record<string, any>) => api.patch<Consent>(`${V1}/consents/${id}`, data),
  withdraw: (id: string, reason?: string) => api.post<Consent>(`${V1}/consents/${id}/withdraw`, { reason }),
  remove: (id: string) => api.delete<void>(`${V1}/consents/${id}`),
  history: (id: string) => api.get<ConsentHistory[]>(`${V1}/consents/${id}/history`),
  exportUrl: (params: Record<string, any>) => `${V1}/consents/export?${new URLSearchParams(clean(params)).toString()}`,
};

export const dsarApi = {
  forms: () => api.get<DsarForm[]>(`${V1}/dsar/forms`),
  createForm: (data: Partial<DsarForm>) => api.post<DsarForm>(`${V1}/dsar/forms`, data),
  updateForm: (id: string, data: Partial<DsarForm>) => api.patch<DsarForm>(`${V1}/dsar/forms/${id}`, data),
  deleteForm: (id: string) => api.delete<void>(`${V1}/dsar/forms/${id}`),
  rotateFormKey: (id: string) => api.post<DsarForm>(`${V1}/dsar/forms/${id}/rotate-key`),
  embed: (id: string, baseUrl?: string) =>
    api.get<{ form_key: string; public_url: string; embed_snippet: string; api_endpoint: string }>(
      `${V1}/dsar/forms/${id}/embed-snippet`, { params: clean({ base_url: baseUrl }) }),
  list: (params: Record<string, any>) => api.get<Page<DsarRequest>>(`${V1}/dsar/requests`, { params: clean(params) }),
  stats: () => api.get<DsarStats>(`${V1}/dsar/requests/stats`),
  get: (id: string) => api.get<DsarRequest>(`${V1}/dsar/requests/${id}`),
  create: (data: Record<string, any>) => api.post<DsarRequest>(`${V1}/dsar/requests`, data),
  update: (id: string, data: Record<string, any>) => api.patch<DsarRequest>(`${V1}/dsar/requests/${id}`, data),
  addNote: (id: string, content: string, note_type: 'internal' | 'external') =>
    api.post<DsarNote>(`${V1}/dsar/requests/${id}/notes`, { content, note_type }),
  remove: (id: string) => api.delete<void>(`${V1}/dsar/requests/${id}`),
  exportUrl: (params: Record<string, any>) => `${V1}/dsar/requests/export?${new URLSearchParams(clean(params)).toString()}`,
};

export const adminApi = {
  users: () => api.get<User[]>(`${V1}/users`),
  createUser: (data: Record<string, any>) => api.post<User>(`${V1}/users`, data),
  updateUser: (id: string, data: Record<string, any>) => api.patch<User>(`${V1}/users/${id}`, data),
  deleteUser: (id: string) => api.delete<void>(`${V1}/users/${id}`),
  apiKeys: () => api.get<ApiKey[]>(`${V1}/api-keys`),
  createApiKey: (data: { name: string; channel: string; scopes: string[] }) => api.post<ApiKey>(`${V1}/api-keys`, data),
  revokeApiKey: (id: string) => api.post<ApiKey>(`${V1}/api-keys/${id}/revoke`),
};

/** Pick the best text from an {lang: text} map. */
export function pickI18n(map: I18nMap | undefined | null, lang: string): string {
  if (!map) return '';
  const m = map as Record<string, string>;
  return m[lang] || m.vi || m.en || Object.values(m).find(Boolean) || '';
}
