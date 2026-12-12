// PrivaGuard DPO portal — Cookie Consent Management page.
// Legal mapping (Bộ Quy định nội bộ Đ.16, Đ.17, Đ.18, Đ.19; Luật 91/2025/QH15; NĐ 356/2025 Đ.11 — replaced NĐ 13/2023)
// — see changenotes/2026-05-10-cookie-consent-brd.md

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cookie,
  Copy,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { useLanguage } from '../contexts/LanguageContext';
import PlatformGuide from '../components/cookie/PlatformGuide';
import cookieConsentService, {
  type CookieAnalytics,
  type CookieBannerConfig,
  type CookieCategory,
  type CookieConsentRecord,
  type CookieDomain,
} from '../services/cookieConsentService';
import { safeHref } from '../utils/safeUrl';
import AuthDownloadLink from '../components/common/AuthDownloadLink';

type TabKey = 'overview' | 'categories' | 'banner' | 'analytics' | 'records' | 'embed';

const STATUS_TONE: Record<CookieDomain['status'], string> = {
  active: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300',
  paused: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
  archived: 'bg-slate-100 dark:bg-gray-700 text-slate-600 dark:text-gray-300',
};

const formatDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('vi-VN') : '—';

const formatPct = (n: number) => `${(n * 100).toFixed(1)}%`;

const CookieConsentPage: React.FC = () => {
  const { t } = useLanguage();
  const [domains, setDomains] = useState<CookieDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CookieDomain | null>(null);
  const [tab, setTab] = useState<TabKey>('overview');
  const [showCreate, setShowCreate] = useState(false);

  const loadDomains = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cookieConsentService.listDomains();
      setDomains(data || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load domains');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDomains();
  }, []);

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Cookie className="w-6 h-6 text-amber-500 dark:text-amber-400" />
            {t('cookies.title') || 'Quản lý đồng thuận Cookie'}
          </h1>
          <p className="text-slate-600 dark:text-gray-300 text-sm max-w-3xl mt-1">
            {t('cookies.subtitle') ||
              'Thu thập và quản lý tập trung đồng thuận cookie cho các website. Hỗ trợ banner đa ngôn ngữ, đồng ý theo từng mục đích (Đ.17), ghi nhận bằng chứng (Đ.18, Đ.19) và Google Consent Mode v2.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadDomains}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            {t('common.refresh') || 'Làm mới'}
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm"
          >
            <Plus className="w-4 h-4" />
            {t('cookies.add_domain') || 'Thêm trang web'}
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-4 py-3 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          <aside className="col-span-12 lg:col-span-4 xl:col-span-3 bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl overflow-hidden">
            <header className="px-4 py-3 border-b border-slate-100 text-sm font-medium text-slate-500 dark:text-gray-400 uppercase">
              {t('cookies.domains') || 'Trang web'} ({domains.length})
            </header>
            <ul className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
              {domains.length === 0 && (
                <li className="px-4 py-8 text-center text-slate-500 dark:text-gray-400 text-sm">
                  {t('cookies.no_domains') || 'Chưa có trang web nào. Bấm "Thêm trang web" để bắt đầu.'}
                </li>
              )}
              {domains.map((d) => {
                const active = selected?.id === d.id;
                return (
                  <li
                    key={d.id}
                    onClick={() => {
                      setSelected(d);
                      setTab('overview');
                    }}
                    className={`px-4 py-3 cursor-pointer transition ${
                      active ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{d.display_name || d.domain}</div>
                        <div className="text-xs text-slate-500 dark:text-gray-400 truncate">{d.domain}</div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${STATUS_TONE[d.status]}`}>
                        {d.status}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          <main className="col-span-12 lg:col-span-8 xl:col-span-9">
            {!selected ? (
              <div className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl p-12 text-center text-slate-500 dark:text-gray-400">
                <Globe className="w-10 h-10 mx-auto text-slate-300" />
                <p className="mt-3">
                  {t('cookies.select_domain') ||
                    'Chọn một trang web ở danh sách bên trái để xem cấu hình.'}
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl">
                <DomainHeader domain={selected} onChanged={(d) => {
                  setSelected(d);
                  setDomains((arr) => arr.map((x) => (x.id === d.id ? d : x)));
                }} onDeleted={() => {
                  setDomains((arr) => arr.filter((x) => x.id !== selected.id));
                  setSelected(null);
                }} />
                <nav className="border-t border-slate-100 px-4 flex gap-1 overflow-x-auto">
                  {([
                    ['overview', t('cookies.tab_overview') || 'Tổng quan'],
                    ['categories', t('cookies.tab_categories') || 'Mục đích & cookie'],
                    ['banner', t('cookies.tab_banner') || 'Tuỳ biến banner'],
                    ['analytics', t('cookies.tab_analytics') || 'Thống kê'],
                    ['records', t('cookies.tab_records') || 'Bằng chứng'],
                    ['embed', t('cookies.tab_embed') || 'Mã nhúng'],
                  ] as Array<[TabKey, string]>).map(([key, label]) => (
                    <button
                      key={key}
                      className={`px-4 py-3 text-sm border-b-2 ${
                        tab === key
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-medium'
                          : 'border-transparent text-slate-600 dark:text-gray-300 hover:text-slate-900'
                      }`}
                      onClick={() => setTab(key)}
                    >
                      {label}
                    </button>
                  ))}
                </nav>
                <section className="p-4">
                  {tab === 'overview' && <OverviewTab domain={selected} />}
                  {tab === 'categories' && <CategoriesTab domain={selected} />}
                  {tab === 'banner' && <BannerTab domain={selected} />}
                  {tab === 'analytics' && <AnalyticsTab domain={selected} />}
                  {tab === 'records' && <RecordsTab domain={selected} />}
                  {tab === 'embed' && <EmbedTab domain={selected} />}
                </section>
              </div>
            )}
          </main>
        </div>
      )}

      {showCreate && (
        <CreateDomainModal
          onClose={() => setShowCreate(false)}
          onCreated={(d) => {
            setDomains((arr) => [d, ...arr]);
            setSelected(d);
            setShowCreate(false);
          }}
        />
      )}
    </div>
  );
};

// --------------------------------------------------------------------------
// Sub-components
// --------------------------------------------------------------------------

const DomainHeader: React.FC<{
  domain: CookieDomain;
  onChanged: (d: CookieDomain) => void;
  onDeleted: () => void;
}> = ({ domain, onChanged, onDeleted }) => {
  const [busy, setBusy] = useState(false);
  const toggleStatus = async () => {
    const next = domain.status === 'active' ? 'paused' : 'active';
    setBusy(true);
    try {
      const res = await cookieConsentService.updateDomain(domain.id, { status: next });
      onChanged(res);
      toast.success(`Trang ${res.status === 'active' ? 'đã kích hoạt' : 'tạm dừng'}`);
    } catch (e: any) {
      toast.error(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Xoá trang web "${domain.domain}"? Hành động này sẽ xoá cả bằng chứng đã ghi nhận.`)) return;
    setBusy(true);
    try {
      await cookieConsentService.deleteDomain(domain.id);
      toast.success('Đã xoá');
      onDeleted();
    } catch (e: any) {
      toast.error(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <header className="px-5 py-4 flex items-center justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">{domain.display_name || domain.domain}</h2>
        <div className="text-sm text-slate-500 dark:text-gray-400 flex items-center gap-3 mt-1">
          <span>{domain.domain}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_TONE[domain.status]}`}>
            {domain.status}
          </span>
          {domain.gcm_enabled && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
              Google Consent Mode v2
            </span>
          )}
          {!domain.auto_block && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
              Auto-block off
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={toggleStatus}
          disabled={busy}
          className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm disabled:opacity-60"
        >
          {domain.status === 'active' ? 'Tạm dừng' : 'Kích hoạt'}
        </button>
        <button
          onClick={remove}
          disabled={busy}
          className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 hover:bg-red-50 text-sm disabled:opacity-60"
        >
          <Trash2 className="w-4 h-4 inline -mt-0.5 mr-1" />
          Xoá
        </button>
      </div>
    </header>
  );
};

const OverviewTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => (
  <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
    <Item label="Domain key (cho SDK)">
      <code className="break-all bg-slate-100 dark:bg-gray-700 px-2 py-1 rounded">{domain.domain_key}</code>
    </Item>
    <Item label="Locale mặc định">{domain.default_locale}</Item>
    <Item label="Allowed origins">
      {domain.allowed_origins?.length ? domain.allowed_origins.join(', ') : '— (chấp nhận mọi origin)'}
    </Item>
    <Item label="Policy URL">
      {domain.policy_url && !safeHref(domain.policy_url) ? (
        <span className="break-all">{domain.policy_url}</span>
      ) : domain.policy_url ? (
        <a className="text-blue-600 dark:text-blue-400 underline break-all" href={safeHref(domain.policy_url)} target="_blank" rel="noreferrer">
          {domain.policy_url}
        </a>
      ) : (
        '—'
      )}
    </Item>
    <Item label="Auto-block scripts">{domain.auto_block ? 'Bật' : 'Tắt'}</Item>
    <Item label="Tạo lúc">{formatDate(domain.created_at)}</Item>
  </dl>
);

const Item: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <dt className="text-xs uppercase text-slate-500 dark:text-gray-400 tracking-wide">{label}</dt>
    <dd className="mt-1">{children}</dd>
  </div>
);

const CategoriesTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => {
  const [cats, setCats] = useState<CookieCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setCats(await cookieConsentService.listCategories(domain.id));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [domain.id]);

  const seedDefaults = async () => {
    await cookieConsentService.seedDefaults(domain.id);
    await load();
    toast.success('Đã seed các mục đích mặc định');
  };

  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-slate-400" />;

  return (
    <div className="space-y-3">
      {cats.length === 0 && (
        <button onClick={seedDefaults} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm">
          Seed 4 mục đích mặc định (Necessary, Functional, Analytics, Advertising)
        </button>
      )}
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase text-slate-500 dark:text-gray-400">
          <tr>
            <th className="py-2">Code</th>
            <th>Tên (VI)</th>
            <th>Bắt buộc</th>
            <th>Default</th>
            <th>GCM signal</th>
          </tr>
        </thead>
        <tbody>
          {cats.map((c) => (
            <tr key={c.id} className="border-t border-slate-100">
              <td className="py-2 font-mono">{c.code}</td>
              <td>{c.label_i18n?.vi || c.label_i18n?.en || '—'}</td>
              <td>{c.is_required ? '✓' : ''}</td>
              <td>{c.default_opt_in ? 'opt-in' : 'opt-out'}</td>
              <td className="font-mono text-xs">{c.gcm_signal || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-500 dark:text-gray-400 mt-2">
        Mỗi danh mục cookie tương ứng một <strong>mục đích xử lý</strong> riêng (Bộ Quy định Đ.17). Cookie thuộc
        nhóm "Bắt buộc" không thể tắt; các nhóm khác mặc định <em>opt-out</em> theo yêu cầu về sự đồng ý của Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, NĐ 356/2025/NĐ-CP và GDPR Recital 32.
      </p>
    </div>
  );
};

const BannerTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => {
  const { t } = useLanguage();
  const [banner, setBanner] = useState<CookieBannerConfig | null>(null);
  const [draft, setDraft] = useState<Partial<CookieBannerConfig>>({});
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const b = await cookieConsentService.getBanner(domain.id);
    setBanner(b);
    setDraft(b || {});
  };
  useEffect(() => {
    load();
  }, [domain.id]);

  const save = async () => {
    setBusy(true);
    try {
      const res = await cookieConsentService.upsertBanner(domain.id, draft);
      setBanner(res);
      setDraft(res);
      toast.success(`Đã lưu (phiên bản ${res.version})`);
    } catch (e: any) {
      toast.error(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const updateText = (key: keyof CookieBannerConfig, locale: string, value: string) => {
    setDraft((d) => ({
      ...d,
      [key]: { ...((d as any)[key] || {}), [locale]: value },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Layout">
          <select
            value={draft.layout || 'modal'}
            onChange={(e) => setDraft({ ...draft, layout: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="modal">{t('cookies.enum.layout.modal')}</option>
            <option value="bar">{t('cookies.enum.layout.bar')}</option>
            <option value="popup">{t('cookies.enum.layout.popup')}</option>
            <option value="sidebar">{t('cookies.enum.layout.sidebar')}</option>
          </select>
        </Field>
        <Field label="Position">
          <select
            value={draft.position || 'bottom'}
            onChange={(e) => setDraft({ ...draft, position: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="bottom">{t('cookies.enum.position.bottom')}</option>
            <option value="top">{t('cookies.enum.position.top')}</option>
            <option value="center">{t('cookies.enum.position.center')}</option>
            <option value="bottom-left">{t('cookies.enum.position.bottom-left')}</option>
            <option value="bottom-right">{t('cookies.enum.position.bottom-right')}</option>
          </select>
        </Field>
        <Field label="Theme">
          <select
            value={draft.theme || 'light'}
            onChange={(e) => setDraft({ ...draft, theme: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="light">{t('cookies.enum.theme.light')}</option>
            <option value="dark">{t('cookies.enum.theme.dark')}</option>
            <option value="custom">{t('cookies.enum.theme.custom')}</option>
          </select>
        </Field>
        <Field label="Primary color">
          <input
            type="color"
            value={draft.primary_color || '#1f6feb'}
            onChange={(e) => setDraft({ ...draft, primary_color: e.target.value })}
            className="w-full border border-slate-300 rounded-lg h-10"
          />
        </Field>
        <Field label="Background color">
          <input
            type="color"
            value={draft.background_color || '#ffffff'}
            onChange={(e) => setDraft({ ...draft, background_color: e.target.value })}
            className="w-full border border-slate-300 rounded-lg h-10"
          />
        </Field>
        <Field label="Text color">
          <input
            type="color"
            value={draft.text_color || '#0f172a'}
            onChange={(e) => setDraft({ ...draft, text_color: e.target.value })}
            className="w-full border border-slate-300 rounded-lg h-10"
          />
        </Field>
      </div>

      <fieldset className="border border-slate-200 dark:border-gray-700 rounded-lg p-4">
        <legend className="text-sm font-medium px-2 text-slate-700 dark:text-gray-200">Văn bản banner (đa ngôn ngữ)</legend>
        {(['title_i18n', 'body_i18n', 'btn_accept_i18n', 'btn_reject_i18n', 'btn_prefs_i18n', 'btn_save_i18n'] as Array<keyof CookieBannerConfig>).map((key) => (
          <div key={key} className="grid grid-cols-1 md:grid-cols-4 gap-2 py-2 border-t first:border-t-0 border-slate-100">
            <div className="text-xs uppercase text-slate-500 dark:text-gray-400 self-center">{String(key).replace('_i18n','')}</div>
            {['vi', 'en', 'ko', 'zh'].map((loc) => (
              <input
                key={loc}
                placeholder={loc.toUpperCase()}
                value={(draft as any)[key]?.[loc] || ''}
                onChange={(e) => updateText(key, loc, e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1 text-sm"
              />
            ))}
          </div>
        ))}
      </fieldset>

      <div className="flex flex-wrap gap-4 text-sm">
        <Toggle
          label='Hiện nút "Từ chối tất cả" (EDPB/CNIL)'
          checked={draft.show_reject_all !== false}
          onChange={(v) => setDraft({ ...draft, show_reject_all: v })}
        />
        <Toggle
          label='Hiện nút "Tuỳ chọn"'
          checked={draft.show_prefs_btn !== false}
          onChange={(v) => setDraft({ ...draft, show_prefs_btn: v })}
        />
        <Toggle
          label="Hiện nút 🍪 mở lại"
          checked={draft.show_floating_button !== false}
          onChange={(v) => setDraft({ ...draft, show_floating_button: v })}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-gray-400">
          {banner ? `Phiên bản hiện tại: ${banner.version}${banner.published_at ? ` (${formatDate(banner.published_at)})` : ''}` : 'Chưa có banner'}
        </span>
        <button
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Lưu & tăng phiên bản
        </button>
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="text-xs uppercase text-slate-500 dark:text-gray-400 tracking-wide">{label}</label>
    <div className="mt-1">{children}</div>
  </div>
);

const Toggle: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="inline-flex items-center gap-2">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

const AnalyticsTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => {
  const [data, setData] = useState<CookieAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    cookieConsentService
      .analytics(domain.id)
      .then(setData)
      .finally(() => setLoading(false));
  }, [domain.id]);
  if (loading) return <Loader2 className="w-6 h-6 animate-spin text-slate-400" />;
  if (!data) return <div className="text-sm text-slate-500 dark:text-gray-400">Chưa có dữ liệu.</div>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Tổng số bản ghi" value={data.total_records} />
        <Stat label="Accept all" value={data.accept_all} accent="emerald" />
        <Stat label="Reject all" value={data.reject_all} accent="red" />
        <Stat label="Custom" value={data.custom} accent="blue" />
        <Stat label="Withdraw" value={data.withdraw} accent="amber" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-slate-200 dark:border-gray-700 rounded-lg p-4">
          <h3 className="font-medium mb-2">Tỉ lệ</h3>
          <p>Accept rate: <strong>{formatPct(data.accept_rate)}</strong></p>
          <p>Reject rate: <strong>{formatPct(data.reject_rate)}</strong></p>
        </div>
        <div className="border border-slate-200 dark:border-gray-700 rounded-lg p-4">
          <h3 className="font-medium mb-2">Theo locale</h3>
          {Object.entries(data.by_locale).length === 0 && <p className="text-sm text-slate-500 dark:text-gray-400">—</p>}
          {Object.entries(data.by_locale).map(([loc, n]) => (
            <p key={loc}>
              <span className="font-mono">{loc}</span>: {n}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: number; accent?: 'emerald' | 'red' | 'blue' | 'amber' }> = ({
  label,
  value,
  accent,
}) => (
  <div
    className={`rounded-lg border p-3 ${
      accent === 'emerald' ? 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-900/20' :
      accent === 'red' ? 'border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20' :
      accent === 'blue' ? 'border-blue-200 dark:border-blue-800/50 bg-blue-50 dark:bg-blue-900/20' :
      accent === 'amber' ? 'border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20' :
      'border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800'
    }`}
  >
    <div className="text-xs text-slate-500 dark:text-gray-400">{label}</div>
    <div className="text-2xl font-semibold">{value}</div>
  </div>
);

const RecordsTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => {
  const { t } = useLanguage();
  // Nhãn hành động theo ngôn ngữ; giá trị lạ hiện nguyên mã.
  const actionLabel = (a: string): string => {
    const key = `cookies.enum.action.${a}`;
    const label = t(key);
    return label && label !== key ? label : a;
  };
  const [items, setItems] = useState<CookieConsentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<string>('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await cookieConsentService.records(domain.id, {
        limit: 100,
        action: actionFilter || undefined,
      });
      setItems(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain.id, actionFilter]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-500 dark:text-gray-400">Tổng: <strong>{total}</strong></span>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-2 py-1"
        >
          <option value="">{t('cookies.records.allActions')}</option>
          <option value="accept_all">{actionLabel('accept_all')}</option>
          <option value="reject_all">{actionLabel('reject_all')}</option>
          <option value="custom">{actionLabel('custom')}</option>
          <option value="withdraw">{actionLabel('withdraw')}</option>
          <option value="update">{actionLabel('update')}</option>
        </select>
      </div>
      {loading ? (
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-slate-500 dark:text-gray-400 uppercase">
              <tr>
                <th className="py-2">Thời gian</th>
                <th>Visitor</th>
                <th>Action</th>
                <th>Choices</th>
                <th>Locale</th>
                <th>Banner v.</th>
                <th>Proof hash</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 align-top">
                  <td className="py-1 whitespace-nowrap">{formatDate(r.created_at)}</td>
                  <td className="font-mono">{r.visitor_id?.slice(0, 12)}…</td>
                  <td><span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-gray-700">{actionLabel(r.action)}</span></td>
                  <td>
                    {Object.entries(r.choices || {}).map(([k, v]) => (
                      <span key={k} className={`mr-1 px-1 rounded text-[10px] ${v ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}`}>
                        {k}:{v ? '✓' : '✗'}
                      </span>
                    ))}
                  </td>
                  <td>{r.locale || '—'}</td>
                  <td>{r.banner_version}</td>
                  <td className="font-mono">{r.proof_hash?.slice(0, 12)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const EmbedTab: React.FC<{ domain: CookieDomain }> = ({ domain }) => {
  const [webSnippet, setWebSnippet] = useState<string>('');
  const [ampSnippet, setAmpSnippet] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  useEffect(() => {
    cookieConsentService.embedSnippet(domain.id, window.location.origin).then((res) => {
      setWebSnippet(res.web_snippet || res.snippet || '');
      setAmpSnippet(res.amp_snippet || '');
      setInstructions(res.instructions_vi || '');
    });
  }, [domain.id]);
  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã copy ${label}`);
  };
  return (
    <div className="space-y-4 text-sm">
      <p className="text-slate-600 dark:text-gray-300 whitespace-pre-line">{instructions}</p>

      <div>
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-medium">Web (JavaScript)</h3>
          <button onClick={() => copy(webSnippet, 'web snippet')} className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
            <Copy className="w-3 h-3" /> Copy
          </button>
        </div>
        <div className="bg-slate-900 text-slate-50 rounded-lg p-3 font-mono text-xs overflow-auto whitespace-pre">
          {webSnippet}
        </div>
      </div>

      {ampSnippet && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-medium">AMP (&lt;amp-consent&gt;)</h3>
            <button onClick={() => copy(ampSnippet, 'AMP snippet')} className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
          <div className="bg-slate-900 text-slate-50 rounded-lg p-3 font-mono text-xs overflow-auto whitespace-pre">
            {ampSnippet}
          </div>
        </div>
      )}

      <div className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg p-4 text-xs">
        <h3 className="font-medium mb-1">Auto-blocking:</h3>
        <p>Đối với scripts của bên thứ ba (analytics, ads), thay <code>type="text/javascript"</code> thành:</p>
        <pre className="bg-white dark:bg-gray-800 border rounded p-2 mt-1 overflow-auto">{`<script type="text/plain" data-pg-category="analytics" src="..."></script>`}</pre>
        <p className="mt-2">SDK sẽ chỉ kích hoạt khi visitor đã đồng ý mục đích tương ứng.</p>
      </div>

      <PlatformGuide domainKey={domain.domain_key} />

      <div className="flex gap-2 pt-2">
        <AuthDownloadLink
          href={`/api/v1/cookies/domains/${domain.id}/records/export?format=csv`}
          target="_blank"
          rel="noreferrer"
          className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm inline-flex items-center gap-2"
        >
          Export CSV
        </AuthDownloadLink>
        <AuthDownloadLink
          href={`/api/v1/cookies/domains/${domain.id}/records/export?format=json`}
          target="_blank"
          rel="noreferrer"
          className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm inline-flex items-center gap-2"
        >
          Export NDJSON
        </AuthDownloadLink>
        <button
          onClick={async () => {
            if (!window.confirm('Xoay khoá API (domain_key)? Mã nhúng cũ trên website sẽ ngừng hoạt động và phải được thay thế.')) return;
            try {
              await cookieConsentService.rotateKey(domain.id);
              toast.success('Đã xoay khoá. Refresh trang để xem khoá mới.');
              window.location.reload();
            } catch (e: any) {
              toast.error(e?.message || 'Failed');
            }
          }}
          className="px-3 py-2 rounded-lg border border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 text-sm"
        >
          Xoay khoá API
        </button>
      </div>
    </div>
  );
};

const CreateDomainModal: React.FC<{ onClose: () => void; onCreated: (d: CookieDomain) => void }> = ({
  onClose,
  onCreated,
}) => {
  const [form, setForm] = useState({
    domain: '',
    display_name: '',
    default_locale: 'vi',
    policy_url: '',
    auto_block: true,
    gcm_enabled: false,
    allowed_origins: '',
  });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await cookieConsentService.createDomain({
        domain: form.domain,
        display_name: form.display_name || undefined,
        default_locale: form.default_locale,
        policy_url: form.policy_url || undefined,
        auto_block: form.auto_block,
        gcm_enabled: form.gcm_enabled,
        allowed_origins: form.allowed_origins
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      } as any);
      toast.success('Đã tạo trang web');
      onCreated(res);
    } catch (e: any) {
      toast.error(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-3"
      >
        <header className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Thêm trang web
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </header>
        <Field label="Domain (vd: example.com)">
          <input
            required
            value={form.domain}
            onChange={(e) => setForm({ ...form, domain: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Tên hiển thị">
          <input
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Locale mặc định">
          <select
            value={form.default_locale}
            onChange={(e) => setForm({ ...form, default_locale: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
            <option value="ko">한국어</option>
            <option value="zh">中文</option>
          </select>
        </Field>
        <Field label="Allowed origins (cách nhau bởi dấu phẩy, để trống = chấp nhận mọi origin)">
          <input
            placeholder="https://example.com, https://www.example.com"
            value={form.allowed_origins}
            onChange={(e) => setForm({ ...form, allowed_origins: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Privacy policy URL">
          <input
            type="url"
            value={form.policy_url}
            onChange={(e) => setForm({ ...form, policy_url: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </Field>
        <div className="flex flex-wrap gap-3 text-sm pt-2">
          <Toggle label="Auto-block scripts" checked={form.auto_block} onChange={(v) => setForm({ ...form, auto_block: v })} />
          <Toggle label="Bật Google Consent Mode v2" checked={form.gcm_enabled} onChange={(v) => setForm({ ...form, gcm_enabled: v })} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
            Huỷ
          </button>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm">
            {busy ? <Loader2 className="w-4 h-4 animate-spin inline" /> : 'Tạo'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CookieConsentPage;
