import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Ban, Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { EmptyState, Field, PageHeader, Panel, Td, Th, fmtDate, inputCls } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage, Language } from '../contexts/LanguageContext';
import { API_BASE_URL, errorMessage } from '../services/api';
import { API_SCOPES, ApiKey, CHANNELS, User, adminApi, authApi } from '../services/communityApi';

type Tab = 'profile' | 'security' | 'users' | 'api';

const ProfileTab: React.FC = () => {
  const { t, setLanguage } = useLanguage();
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.full_name || '');
  const [locale, setLocale] = useState<string>(user?.preferred_locale || 'vi');
  const save = async () => {
    try {
      await authApi.updateMe({ full_name: name, preferred_locale: locale as any });
      setLanguage(locale as Language);
      await refreshUser();
      toast.success(t('pgc.common.saved'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <Panel title={t('pgc.settings.profile')}>
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4 max-w-2xl">
        <Field label={t('pgc.field.email')}><input disabled className={inputCls} value={user?.email || ''} /></Field>
        <Field label={t('pgc.settings.role')}><input disabled className={inputCls} value={t(`pgc.role.${user?.role}`)} /></Field>
        <Field label={t('pgc.settings.fullName')}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('pgc.settings.language')}>
          <select className={inputCls} value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="vi">Tiếng Việt</option><option value="en">English</option><option value="ko">한국어</option><option value="zh">中文</option>
          </select>
        </Field>
      </div>
      <div className="mt-4"><Button onClick={save}>{t('common.save')}</Button></div>
    </Panel>
  );
};

const SecurityTab: React.FC = () => {
  const { t } = useLanguage();
  const { refreshUser } = useAuth();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const save = async () => {
    if (next !== confirm) {
      toast.error(t('pgc.settings.passwordMismatch'));
      return;
    }
    try {
      await authApi.changePassword(cur, next);
      setCur(''); setNext(''); setConfirm('');
      await refreshUser();
      toast.success(t('pgc.settings.passwordChanged'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <Panel title={t('pgc.settings.changePassword')}>
      <div className="grid gap-4 max-w-md">
        <Field label={t('pgc.settings.currentPassword')}><input type="password" autoComplete="current-password" className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field label={t('pgc.settings.newPassword')} hint={t('pgc.settings.passwordRule')}><input type="password" autoComplete="new-password" className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <Field label={t('pgc.settings.confirmPassword')}><input type="password" autoComplete="new-password" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <div><Button onClick={save}>{t('pgc.settings.changePassword')}</Button></div>
      </div>
    </Panel>
  );
};

const UsersTab: React.FC = () => {
  const { t, language } = useLanguage();
  const { user: me, isAdmin } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', full_name: '', password: '', role: 'dpo' });
  const load = useCallback(() => { adminApi.users().then(setUsers).catch((e) => toast.error(errorMessage(e))); }, []);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); toast.success(t('pgc.common.saved')); load(); } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <Panel title={t('pgc.settings.users')} actions={isAdmin && <Button size="sm" icon={Plus} onClick={() => { setForm({ email: '', full_name: '', password: '', role: 'dpo' }); setOpen(true); }}>{t('pgc.settings.newUser')}</Button>}>
      <p className="text-xs text-neutral-500 mb-3">{t('pgc.settings.rolesHelp')}</p>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-neutral-200 dark:divide-gray-700">
          <thead><tr><Th>{t('pgc.field.email')}</Th><Th>{t('pgc.settings.fullName')}</Th><Th>{t('pgc.settings.role')}</Th><Th>{t('pgc.common.status')}</Th><Th>{t('pgc.settings.lastLogin')}</Th><Th /></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-gray-700">
            {users.map((u) => (
              <tr key={u.id}>
                <Td>{u.email}</Td>
                <Td>{u.full_name || '—'}</Td>
                <Td>
                  {isAdmin && u.id !== me?.id ? (
                    <select className={`${inputCls} w-auto`} value={u.role} onChange={(e) => act(() => adminApi.updateUser(u.id, { role: e.target.value }))}>
                      {['admin', 'dpo', 'viewer'].map((r) => <option key={r} value={r}>{t(`pgc.role.${r}`)}</option>)}
                    </select>
                  ) : t(`pgc.role.${u.role}`)}
                </Td>
                <Td><Badge size="small" variant={u.is_active ? 'success' : 'default'}>{u.is_active ? t('pgc.common.active') : t('pgc.common.inactive')}</Badge></Td>
                <Td>{fmtDate(u.last_login_at, language)}</Td>
                <Td className="whitespace-nowrap text-right">
                  {isAdmin && u.id !== me?.id && <>
                    <button className="p-1 text-neutral-500 hover:text-amber-600" title={u.is_active ? t('pgc.settings.disable') : t('pgc.settings.enable')}
                      onClick={() => act(() => adminApi.updateUser(u.id, { is_active: !u.is_active }))}><Ban className="h-4 w-4" /></button>
                    <button className="p-1 text-neutral-500 hover:text-primary-600" title={t('pgc.settings.resetPassword')}
                      onClick={() => { const p = window.prompt(t('pgc.settings.newPasswordPrompt')); if (p) act(() => adminApi.updateUser(u.id, { password: p })); }}><KeyRound className="h-4 w-4" /></button>
                    <button className="p-1 text-neutral-500 hover:text-red-600" title={t('common.delete')}
                      onClick={() => window.confirm(t('pgc.common.confirmDelete')) && act(() => adminApi.deleteUser(u.id))}><Trash2 className="h-4 w-4" /></button>
                  </>}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={t('pgc.settings.newUser')}
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
          <Button onClick={() => act(async () => { await adminApi.createUser({ ...form, full_name: form.full_name || undefined }); setOpen(false); })}>{t('common.save')}</Button></>}>
        <div className="grid gap-4">
          <Field label={t('pgc.field.email')} required><input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label={t('pgc.settings.fullName')}><input className={inputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label={t('pgc.settings.initialPassword')} required hint={t('pgc.settings.passwordRule')}><input type="password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label={t('pgc.settings.role')}>
            <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {['admin', 'dpo', 'viewer'].map((r) => <option key={r} value={r}>{t(`pgc.role.${r}`)}</option>)}
            </select>
          </Field>
        </div>
      </Modal>
    </Panel>
  );
};

const ApiKeysTab: React.FC = () => {
  const { t, language } = useLanguage();
  const { canEdit } = useAuth();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', channel: 'web', scopes: ['consent:read', 'consent:write'] });
  const [created, setCreated] = useState<ApiKey | null>(null);
  const load = useCallback(() => { adminApi.apiKeys().then(setKeys).catch((e) => toast.error(errorMessage(e))); }, []);
  useEffect(load, [load]);
  const base = API_BASE_URL || window.location.origin;

  const create = async () => {
    try {
      setCreated(await adminApi.createApiKey(form));
      setOpen(false);
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="space-y-4">
      <Panel title={t('pgc.settings.apiKeys')} actions={canEdit && <Button size="sm" icon={Plus} onClick={() => setOpen(true)}>{t('pgc.settings.newKey')}</Button>}>
        <p className="text-sm text-neutral-600 dark:text-gray-400 mb-3">{t('pgc.settings.apiKeysHelp')}</p>
        {created?.api_key && (
          <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
            <div className="font-semibold text-amber-800">{t('pgc.settings.keyOnce')}</div>
            <div className="mt-2 flex gap-2">
              <code className="flex-1 break-all rounded bg-white px-2 py-1 text-xs">{created.api_key}</code>
              <Button size="sm" variant="outline" icon={Copy} onClick={() => navigator.clipboard?.writeText(created.api_key || '').then(() => toast.success(t('pgc.common.copied')))}>{t('pgc.common.copy')}</Button>
            </div>
          </div>
        )}
        {keys.length === 0 ? <EmptyState text={t('pgc.common.noData')} /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-neutral-200 dark:divide-gray-700">
              <thead><tr><Th>{t('pgc.settings.keyName')}</Th><Th>{t('pgc.consent.channel')}</Th><Th>{t('pgc.settings.prefix')}</Th><Th>{t('pgc.settings.scopes')}</Th><Th>{t('pgc.settings.lastUsed')}</Th><Th>{t('pgc.common.status')}</Th><Th /></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-gray-700">
                {keys.map((k) => (
                  <tr key={k.id}>
                    <Td className="font-medium">{k.name}</Td>
                    <Td>{t(`pgc.channel.${k.channel}`)}</Td>
                    <Td><code className="text-xs">{k.prefix}…</code></Td>
                    <Td><div className="flex flex-wrap gap-1">{k.scopes.map((s) => <Badge key={s} size="small" variant="info">{s}</Badge>)}</div></Td>
                    <Td>{fmtDate(k.last_used_at, language)}</Td>
                    <Td><Badge size="small" variant={k.is_active ? 'success' : 'default'}>{k.is_active ? t('pgc.common.active') : t('pgc.settings.revoked')}</Badge></Td>
                    <Td className="text-right">{canEdit && k.is_active && (
                      <Button size="sm" variant="outline" onClick={async () => {
                        if (!window.confirm(t('pgc.settings.revokeConfirm'))) return;
                        try { await adminApi.revokeApiKey(k.id); load(); } catch (e) { toast.error(errorMessage(e)); }
                      }}>{t('pgc.settings.revoke')}</Button>
                    )}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title={t('pgc.settings.quickIntegration')}>
        <pre className="rounded-md bg-neutral-900 text-neutral-100 text-xs p-3 overflow-x-auto">{`# ${t('pgc.settings.curlRecord')}
curl -X POST ${base}/api/v1/integration/consents \\
  -H "X-API-Key: pgc_xxx" -H "Content-Type: application/json" \\
  -d '{"subject_ref":"CUS-001","choices":{"marketing":true,"analytics":false},"policy_version":"2026.1"}'

# ${t('pgc.settings.curlState')}
curl ${base}/api/v1/integration/consents/CUS-001 -H "X-API-Key: pgc_xxx"

# ${t('pgc.settings.curlDsar')}
curl -X POST ${base}/api/v1/integration/dsar/requests -H "X-API-Key: pgc_xxx" \\
  -H "Content-Type: application/json" \\
  -d '{"request_type":"DELETE_DATA","subject_name":"Nguyen Van A","subject_phone":"0900000000"}'`}</pre>
        <a className="mt-3 inline-block text-sm font-semibold text-primary-700 underline" href={`${base}/docs`} target="_blank" rel="noreferrer">{t('pgc.settings.openApiDocs')}</a>
      </Panel>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={t('pgc.settings.newKey')}
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button><Button onClick={create}>{t('common.save')}</Button></>}>
        <div className="grid gap-4">
          <Field label={t('pgc.settings.keyName')} required><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={t('pgc.consent.channel')}>
            <select className={inputCls} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              {CHANNELS.map((c) => <option key={c} value={c}>{t(`pgc.channel.${c}`)}</option>)}
            </select>
          </Field>
          <div>
            <div className="text-xs font-semibold mb-2">{t('pgc.settings.scopes')}</div>
            {API_SCOPES.map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm py-1">
                <input type="checkbox" checked={form.scopes.includes(s)} onChange={(e) => setForm({ ...form, scopes: e.target.checked ? [...form.scopes, s] : form.scopes.filter((x) => x !== s) })} />
                <code>{s}</code> <span className="text-neutral-500">— {t(`pgc.scope.${s.replace(':', '_')}`)}</span>
              </label>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};

const Settings: React.FC = () => {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'profile';
  return (
    <div>
      <PageHeader title={t('common.settings')} />
      <div className="flex flex-wrap gap-1 border-b border-neutral-200 dark:border-gray-700 mb-4">
        {(['profile', 'security', 'users', 'api'] as Tab[]).map((k) => (
          <button key={k} onClick={() => setParams({ tab: k })}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? 'border-primary-600 text-primary-700 dark:text-primary-300' : 'border-transparent text-neutral-500 hover:text-neutral-800'}`}>
            {t(`pgc.settings.tab.${k}`)}
          </button>
        ))}
      </div>
      {tab === 'profile' && <ProfileTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'api' && <ApiKeysTab />}
    </div>
  );
};

export default Settings;
