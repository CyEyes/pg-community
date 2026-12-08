import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, History, Plus, RotateCcw, Search, Trash2, Pencil, Ban } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { EmptyState, Field, PageHeader, Panel, Td, Th, fmtDate, inputCls, STATUS_TONE } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { errorMessage } from '../services/api';
import {
  CHANNELS,
  CONSENT_STATUSES,
  Consent,
  ConsentHistory,
  LEGAL_BASES,
  Purpose,
  consentApi,
  pickI18n,
} from '../services/communityApi';
import { downloadWithAuth } from '../utils/authDownload';

const LANGS = ['vi', 'en', 'ko', 'zh'] as const;
const PAGE = 20;

// ---------------------------------------------------------------- purposes tab
const emptyPurpose = {
  code: '',
  name_i18n: { vi: '', en: '', ko: '', zh: '' } as Record<string, string>,
  description_i18n: { vi: '', en: '', ko: '', zh: '' } as Record<string, string>,
  legal_basis: 'consent',
  data_categories: '',
  retention_days: '' as string | number,
  is_sensitive: false,
  is_active: true,
};

const PurposeEditor: React.FC<{ purpose: Purpose | null; open: boolean; onClose: () => void; onSaved: () => void }> = ({ purpose, open, onClose, onSaved }) => {
  const { t } = useLanguage();
  const [form, setForm] = useState({ ...emptyPurpose });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      purpose
        ? {
            code: purpose.code,
            name_i18n: { ...emptyPurpose.name_i18n, ...purpose.name_i18n },
            description_i18n: { ...emptyPurpose.description_i18n, ...purpose.description_i18n },
            legal_basis: purpose.legal_basis,
            data_categories: purpose.data_categories.join(', '),
            retention_days: purpose.retention_days ?? '',
            is_sensitive: purpose.is_sensitive,
            is_active: purpose.is_active,
          }
        : { ...emptyPurpose, name_i18n: { ...emptyPurpose.name_i18n }, description_i18n: { ...emptyPurpose.description_i18n } }
    );
  }, [open, purpose]);

  const save = async () => {
    setBusy(true);
    const payload: any = {
      name_i18n: form.name_i18n,
      description_i18n: form.description_i18n,
      legal_basis: form.legal_basis,
      data_categories: String(form.data_categories).split(',').map((s) => s.trim()).filter(Boolean),
      retention_days: form.retention_days === '' ? null : Number(form.retention_days),
      is_sensitive: form.is_sensitive,
      is_active: form.is_active,
    };
    try {
      if (purpose) await consentApi.updatePurpose(purpose.id, payload);
      else await consentApi.createPurpose({ ...payload, code: form.code });
      toast.success(t('pgc.common.saved'));
      onSaved();
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} size="large" title={purpose ? t('pgc.purpose.edit') : t('pgc.purpose.new')}
      footer={<><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button loading={busy} onClick={save}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <Field label={t('pgc.purpose.code')} required hint={t('pgc.purpose.codeHint')}>
          <input className={inputCls} value={form.code} disabled={!!purpose} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        </Field>
        <Field label={t('pgc.purpose.legalBasis')}>
          <select className={inputCls} value={form.legal_basis} onChange={(e) => setForm({ ...form, legal_basis: e.target.value })}>
            {LEGAL_BASES.map((b) => <option key={b} value={b}>{t(`pgc.legalBasis.${b}`)}</option>)}
          </select>
        </Field>
        {LANGS.map((l) => (
          <Field key={`n-${l}`} label={`${t('pgc.purpose.name')} (${l.toUpperCase()})`} required={l === 'vi'}>
            <input className={inputCls} value={form.name_i18n[l] || ''} onChange={(e) => setForm({ ...form, name_i18n: { ...form.name_i18n, [l]: e.target.value } })} />
          </Field>
        ))}
        {LANGS.map((l) => (
          <Field key={`d-${l}`} label={`${t('pgc.purpose.description')} (${l.toUpperCase()})`}>
            <textarea rows={2} className={inputCls} value={form.description_i18n[l] || ''} onChange={(e) => setForm({ ...form, description_i18n: { ...form.description_i18n, [l]: e.target.value } })} />
          </Field>
        ))}
        <Field label={t('pgc.purpose.dataCategories')} hint={t('pgc.purpose.dataCategoriesHint')}>
          <input className={inputCls} value={form.data_categories} onChange={(e) => setForm({ ...form, data_categories: e.target.value })} />
        </Field>
        <Field label={t('pgc.purpose.retentionDays')}>
          <input type="number" min={1} className={inputCls} value={form.retention_days} onChange={(e) => setForm({ ...form, retention_days: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_sensitive} onChange={(e) => setForm({ ...form, is_sensitive: e.target.checked })} /> {t('pgc.purpose.sensitive')}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> {t('pgc.common.active')}</label>
      </div>
    </Modal>
  );
};

const PurposesTab: React.FC<{ purposes: Purpose[]; reload: () => void }> = ({ purposes, reload }) => {
  const { t, language } = useLanguage();
  const { canEdit } = useAuth();
  const [editing, setEditing] = useState<Purpose | null>(null);
  const [open, setOpen] = useState(false);

  const remove = async (p: Purpose) => {
    if (!window.confirm(t('pgc.common.confirmDelete'))) return;
    try {
      await consentApi.deletePurpose(p.id);
      toast.success(t('pgc.common.deleted'));
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Panel title={t('pgc.purpose.title')} actions={canEdit && <Button size="sm" icon={Plus} onClick={() => { setEditing(null); setOpen(true); }}>{t('pgc.purpose.new')}</Button>}>
      {purposes.length === 0 ? <EmptyState text={t('pgc.common.noData')} /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200 dark:divide-gray-700">
            <thead><tr><Th>{t('pgc.purpose.code')}</Th><Th>{t('pgc.purpose.name')}</Th><Th>{t('pgc.purpose.legalBasis')}</Th><Th>{t('pgc.purpose.retentionDays')}</Th><Th>{t('pgc.common.version')}</Th><Th>{t('pgc.common.status')}</Th><Th /></tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-gray-700">
              {purposes.map((p) => (
                <tr key={p.id}>
                  <Td><code className="text-xs">{p.code}</code></Td>
                  <Td><div className="font-medium">{pickI18n(p.name_i18n, language)}</div><div className="text-xs text-neutral-500">{pickI18n(p.description_i18n, language)}</div></Td>
                  <Td>{t(`pgc.legalBasis.${p.legal_basis}`)}</Td>
                  <Td>{p.retention_days ?? '—'}</Td>
                  <Td>v{p.version}</Td>
                  <Td><Badge variant={p.is_active ? 'success' : 'default'} size="small">{p.is_active ? t('pgc.common.active') : t('pgc.common.inactive')}</Badge></Td>
                  <Td className="whitespace-nowrap text-right">
                    {canEdit && <>
                      <button className="p-1 text-neutral-500 hover:text-primary-600" title={t('common.edit')} onClick={() => { setEditing(p); setOpen(true); }}><Pencil className="h-4 w-4" /></button>
                      <button className="p-1 text-neutral-500 hover:text-red-600" title={t('common.delete')} onClick={() => remove(p)}><Trash2 className="h-4 w-4" /></button>
                    </>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PurposeEditor purpose={editing} open={open} onClose={() => setOpen(false)} onSaved={reload} />
    </Panel>
  );
};

// ---------------------------------------------------------------- consents tab
const NewConsentModal: React.FC<{ open: boolean; purposes: Purpose[]; onClose: () => void; onSaved: () => void }> = ({ open, purposes, onClose, onSaved }) => {
  const { t, language } = useLanguage();
  const [form, setForm] = useState({ subject_ref: '', subject_name: '', subject_email: '', subject_phone: '', purpose_id: '', status: 'granted', channel: 'in_person', policy_version: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setForm((f) => ({ ...f, subject_ref: '', subject_name: '', subject_email: '', subject_phone: '', purpose_id: purposes.find((p) => p.is_active)?.id || '' }));
  }, [open, purposes]);

  const save = async () => {
    setBusy(true);
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
      await consentApi.create(payload);
      toast.success(t('pgc.common.saved'));
      onSaved();
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title={t('pgc.consent.new')} size="large"
      footer={<><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button loading={busy} onClick={save}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <Field label={t('pgc.consent.subjectRef')} required hint={t('pgc.consent.subjectRefHint')}><input className={inputCls} value={form.subject_ref} onChange={(e) => setForm({ ...form, subject_ref: e.target.value })} /></Field>
        <Field label={t('pgc.consent.subjectName')}><input className={inputCls} value={form.subject_name} onChange={(e) => setForm({ ...form, subject_name: e.target.value })} /></Field>
        <Field label={t('pgc.field.email')}><input type="email" className={inputCls} value={form.subject_email} onChange={(e) => setForm({ ...form, subject_email: e.target.value })} /></Field>
        <Field label={t('pgc.field.phone')}><input className={inputCls} value={form.subject_phone} onChange={(e) => setForm({ ...form, subject_phone: e.target.value })} /></Field>
        <Field label={t('pgc.consent.purpose')} required>
          <select className={inputCls} value={form.purpose_id} onChange={(e) => setForm({ ...form, purpose_id: e.target.value })}>
            {purposes.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{pickI18n(p.name_i18n, language)} ({p.code})</option>)}
          </select>
        </Field>
        <Field label={t('pgc.consent.decision')}>
          <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="granted">{t('pgc.consent.status.granted')}</option>
            <option value="denied">{t('pgc.consent.status.denied')}</option>
          </select>
        </Field>
        <Field label={t('pgc.consent.channel')}>
          <select className={inputCls} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
            {CHANNELS.map((c) => <option key={c} value={c}>{t(`pgc.channel.${c}`)}</option>)}
          </select>
        </Field>
        <Field label={t('pgc.consent.policyVersion')}><input className={inputCls} value={form.policy_version} onChange={(e) => setForm({ ...form, policy_version: e.target.value })} /></Field>
      </div>
    </Modal>
  );
};

const HistoryModal: React.FC<{ consent: Consent | null; onClose: () => void }> = ({ consent, onClose }) => {
  const { t, language } = useLanguage();
  const [rows, setRows] = useState<ConsentHistory[]>([]);
  useEffect(() => {
    if (consent) consentApi.history(consent.id).then(setRows).catch(() => setRows([]));
  }, [consent]);
  return (
    <Modal isOpen={!!consent} onClose={onClose} title={t('pgc.consent.history')} size="large">
      {consent && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-neutral-500">{t('pgc.consent.subjectRef')}</dt><dd className="font-medium">{consent.subject_ref}</dd>
            <dt className="text-neutral-500">{t('pgc.consent.purpose')}</dt><dd>{consent.purpose_code} (v{consent.purpose_version})</dd>
            <dt className="text-neutral-500">{t('pgc.consent.proofHash')}</dt><dd><code className="text-xs break-all">{consent.proof_hash}</code></dd>
          </dl>
          <ol className="relative border-l border-neutral-200 dark:border-gray-700 ml-2">
            {rows.map((h) => (
              <li key={h.id} className="mb-4 ml-4">
                <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-primary-500" />
                <div className="text-sm font-medium">{t(`pgc.consent.action.${h.action}`)} {h.to_status && <Badge size="small" variant={STATUS_TONE[h.to_status]}>{t(`pgc.consent.status.${h.to_status}`)}</Badge>}</div>
                <div className="text-xs text-neutral-500">{fmtDate(h.created_at, language)} · {h.actor} · {h.channel ? t(`pgc.channel.${h.channel}`) : ''}</div>
                {h.reason && <div className="text-xs mt-1">{h.reason}</div>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Modal>
  );
};

const ConsentsTab: React.FC<{ purposes: Purpose[] }> = ({ purposes }) => {
  const { t, language } = useLanguage();
  const { canEdit } = useAuth();
  const [filters, setFilters] = useState({ search: '', status: '', channel: '', purpose_code: '' });
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ total: number; items: Consent[] }>({ total: 0, items: [] });
  const [creating, setCreating] = useState(false);
  const [history, setHistory] = useState<Consent | null>(null);

  const load = useCallback(() => {
    consentApi.list({ ...filters, skip: page * PAGE, limit: PAGE }).then(setData).catch((e) => toast.error(errorMessage(e)));
  }, [filters, page]);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      toast.success(t('pgc.common.saved'));
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const pages = Math.max(1, Math.ceil(data.total / PAGE));
  return (
    <Panel
      title={`${t('pgc.consent.records')} (${data.total})`}
      actions={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" icon={Download} onClick={() => downloadWithAuth(consentApi.exportUrl(filters), { filename: 'consents.csv' }).catch((e) => toast.error(errorMessage(e)))}>{t('pgc.common.exportCsv')}</Button>
          {canEdit && <Button size="sm" icon={Plus} onClick={() => setCreating(true)}>{t('pgc.consent.new')}</Button>}
        </div>
      }
    >
      <div className="grid grid-cols-1 tablet:grid-cols-4 gap-3 mb-4">
        <div className="relative tablet:col-span-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input className={`${inputCls} pl-9`} placeholder={t('pgc.consent.searchPlaceholder')} value={filters.search} onChange={(e) => { setPage(0); setFilters({ ...filters, search: e.target.value }); }} />
        </div>
        <select className={inputCls} value={filters.status} onChange={(e) => { setPage(0); setFilters({ ...filters, status: e.target.value }); }}>
          <option value="">{t('pgc.common.allStatuses')}</option>
          {CONSENT_STATUSES.map((s) => <option key={s} value={s}>{t(`pgc.consent.status.${s}`)}</option>)}
        </select>
        <select className={inputCls} value={filters.channel} onChange={(e) => { setPage(0); setFilters({ ...filters, channel: e.target.value }); }}>
          <option value="">{t('pgc.common.allChannels')}</option>
          {CHANNELS.map((c) => <option key={c} value={c}>{t(`pgc.channel.${c}`)}</option>)}
        </select>
        <select className={inputCls} value={filters.purpose_code} onChange={(e) => { setPage(0); setFilters({ ...filters, purpose_code: e.target.value }); }}>
          <option value="">{t('pgc.common.allPurposes')}</option>
          {purposes.map((p) => <option key={p.id} value={p.code}>{pickI18n(p.name_i18n, language)}</option>)}
        </select>
      </div>
      {data.items.length === 0 ? <EmptyState text={t('pgc.common.noData')} /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200 dark:divide-gray-700">
            <thead><tr><Th>{t('pgc.consent.subject')}</Th><Th>{t('pgc.consent.purpose')}</Th><Th>{t('pgc.common.status')}</Th><Th>{t('pgc.consent.channel')}</Th><Th>{t('pgc.consent.expires')}</Th><Th>{t('pgc.common.updated')}</Th><Th /></tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-gray-700">
              {data.items.map((c) => (
                <tr key={c.id}>
                  <Td><div className="font-medium">{c.subject_name || c.subject_ref}</div><div className="text-xs text-neutral-500">{c.subject_ref}{c.subject_email ? ` · ${c.subject_email}` : ''}</div></Td>
                  <Td>{pickI18n(purposes.find((p) => p.id === c.purpose_id)?.name_i18n, language) || c.purpose_code}</Td>
                  <Td><Badge size="small" variant={STATUS_TONE[c.status]}>{t(`pgc.consent.status.${c.status}`)}</Badge></Td>
                  <Td>{t(`pgc.channel.${c.channel}`)}{c.source_system && <div className="text-xs text-neutral-500">{c.source_system}</div>}</Td>
                  <Td>{fmtDate(c.expires_at, language)}</Td>
                  <Td>{fmtDate(c.updated_at, language)}</Td>
                  <Td className="whitespace-nowrap text-right">
                    <button className="p-1 text-neutral-500 hover:text-primary-600" title={t('pgc.consent.history')} onClick={() => setHistory(c)}><History className="h-4 w-4" /></button>
                    {canEdit && c.status === 'granted' && (
                      <button className="p-1 text-neutral-500 hover:text-amber-600" title={t('pgc.consent.withdraw')}
                        onClick={() => { const r = window.prompt(t('pgc.consent.withdrawReason')); if (r !== null) act(() => consentApi.withdraw(c.id, r || undefined)); }}><Ban className="h-4 w-4" /></button>
                    )}
                    {canEdit && c.status !== 'granted' && (
                      <button className="p-1 text-neutral-500 hover:text-green-600" title={t('pgc.consent.regrant')} onClick={() => act(() => consentApi.update(c.id, { status: 'granted' }))}><RotateCcw className="h-4 w-4" /></button>
                    )}
                    {canEdit && (
                      <button className="p-1 text-neutral-500 hover:text-red-600" title={t('common.delete')} onClick={() => window.confirm(t('pgc.consent.confirmErase')) && act(() => consentApi.remove(c.id))}><Trash2 className="h-4 w-4" /></button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-end gap-2 mt-4 text-sm">
        <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('pgc.common.prev')}</Button>
        <span>{page + 1} / {pages}</span>
        <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{t('pgc.common.next')}</Button>
      </div>
      <NewConsentModal open={creating} purposes={purposes} onClose={() => setCreating(false)} onSaved={load} />
      <HistoryModal consent={history} onClose={() => setHistory(null)} />
    </Panel>
  );
};

const ConsentManagement: React.FC = () => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'consents' | 'purposes'>('consents');
  const [purposes, setPurposes] = useState<Purpose[]>([]);
  const loadPurposes = useCallback(() => {
    consentApi.purposes().then(setPurposes).catch(() => setPurposes([]));
  }, []);
  useEffect(loadPurposes, [loadPurposes]);

  return (
    <div>
      <PageHeader title={t('common.consent.management')} subtitle={t('pgc.consent.subtitle')} />
      <div className="flex gap-1 border-b border-neutral-200 dark:border-gray-700 mb-4">
        {(['consents', 'purposes'] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? 'border-primary-600 text-primary-700 dark:text-primary-300' : 'border-transparent text-neutral-500 hover:text-neutral-800'}`}>
            {t(`pgc.consent.tab.${k}`)}
          </button>
        ))}
      </div>
      {tab === 'consents' ? <ConsentsTab purposes={purposes} /> : <PurposesTab purposes={purposes} reload={loadPurposes} />}
    </div>
  );
};

export default ConsentManagement;
