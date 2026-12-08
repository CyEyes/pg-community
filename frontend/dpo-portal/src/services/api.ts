/**
 * PrivaGuard Community — HTTP client.
 *
 * Same calling convention as the Enterprise DPO portal (api.get/post/... resolve
 * to the response body, apiRequest(config) for service modules), without the
 * gateway/telemetry interceptors. A 401 triggers one refresh-token exchange;
 * if that fails the session is cleared and the user is sent to /login.
 */
import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';

export const API_BASE_URL = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');

const TOKEN_KEY = 'authToken';
const REFRESH_KEY = 'refreshToken';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (access: string, refresh?: string) => {
    localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const client = axios.create({ baseURL: API_BASE_URL, timeout: 30000, headers: { 'Content-Type': 'application/json' } });

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['Accept-Language'] = localStorage.getItem('language') || 'vi';
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return null;
  try {
    const res = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, { refresh_token: refresh });
    tokenStore.set(res.data.access_token, res.data.refresh_token);
    return res.data.access_token;
  } catch {
    return null;
  }
}

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retried?: boolean };
    const isAuthCall = (original?.url || '').includes('/api/v1/auth/login') || (original?.url || '').includes('/auth/refresh');
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing = refreshing || refreshAccessToken().finally(() => { refreshing = null; });
      const token = await refreshing;
      if (token) {
        original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` };
        return client.request(original);
      }
      tokenStore.clear();
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

/** Human-readable message from an API error (backend sends localised `detail`). */
export function errorMessage(err: unknown, fallback = 'Error'): string {
  const e = err as AxiosError<any>;
  const detail = e?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d: any) => `${(d.loc || []).slice(1).join('.')}: ${String(d.msg || '').replace(/^Value error, /, '')}`)
      .join('; ');
  }
  return e?.message || fallback;
}

const unwrap = <T,>(p: Promise<AxiosResponse<T>>) => p.then((r) => r.data);

const api = {
  get: <T = any>(url: string, config?: AxiosRequestConfig) => unwrap<T>(client.get<T>(url, config)),
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => unwrap<T>(client.post<T>(url, data, config)),
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => unwrap<T>(client.put<T>(url, data, config)),
  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) => unwrap<T>(client.patch<T>(url, data, config)),
  delete: <T = any>(url: string, config?: AxiosRequestConfig) => unwrap<T>(client.delete<T>(url, config)),
  raw: <T = any>(config: AxiosRequestConfig) => client.request<T>(config),
};

export const apiRequest = <T = any>(config: AxiosRequestConfig): Promise<T> => unwrap<T>(client.request<T>(config));

export default api;
