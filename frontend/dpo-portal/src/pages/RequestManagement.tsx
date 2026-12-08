import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertTriangle, Download, Plus, Search } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { EmptyState, Field, PageHeader, Panel, StatCard, Td, Th, fmtDate, inputCls, STATUS_TONE } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { errorMessage } from '../services/api';
import {
  DSAR_STATUSES,
  DsarRequest,
  DsarStats,
  INTAKE_CHANNELS,
  PRIORITIES,
  REQUEST_TYPES,
  dsarApi,
} from '../services/communityApi';
import { downloadWithAuth } from '../utils/authDownload';

const PAGE = 20;

const NewRequestModal: React.FC<{ open: boolean; onClose: () => void; onSaved: (r: DsarRequest) => void }> = ({ open, onClose, onSaved }) => {
  const { t } = useLanguage();
  const blank = { request_type: 'ACCESS_DATA', subject_name: '', subject_email: '', subject_phone: '', subject_ref: '', description: '', intake_channel: 'call_center', priority: 'normal' };
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(blank); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setBusy(true);
    try {
      const r = await dsarApi.create(Object.fromEntries(Object.entries(form).filter(([, v]) => v !== '')));
      toast.success(t('pgc.dsar.created', { ticket: r.ticket_no }));
      onSaved(r);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title={t('pgc.dsar.new')} size="large"
      footer={<><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button loading={busy} onClick={save}>{t('common.save')}</Button></>}>
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <Field label={t('pgc.dsar.requestType')} required>
          <select className={inputCls} value={form.request_type} onChange={(e) => setForm({ ...form, request_type: e.target.value })}>
            {REQUEST_TYPES.map((x) => <option key={x} value={x}>{t(`pgc.dsar.type.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('pgc.dsar.channel')}>
          <select className={inputCls} value={form.intake_channel} onChange={(e) => setForm({ ...form, intake_channel: e.target.value })}>
            {INTAKE_CHANNELS.map((x) => <option key={x} value={x}>{t(`pgc.intake.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('pgc.consent.subjectName')} required><input className={inputCls} value={form.subject_name} onChange={(e) => setForm({ ...form, subject_name: e.target.value })} /></Field>
        <Field label={t('pgc.consent.subjectRef')}><input className={inputCls} value={form.subject_ref} onChange={(e) => setForm({ ...form, subject_ref: e.target.value })} /></Field>
        <Field label={t('pgc.field.email')}><input type="email" className={inputCls} value={form.subject_email} onChange={(e) => setForm({ ...form, subject_email: e.target.value })} /></Field>
        <Field label={t('pgc.field.phone')}><input className={inputCls} value={form.subject_phone} onChange={(e) => setForm({ ...form, subject_phone: e.target.value })} /></Field>
        <Field label={t('pgc.dsar.priority')}>
          <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {PRIORITIES.map((x) => <option key={x} value={x}>{t(`pgc.priority.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('pgc.dsar.description')} className="tablet:col-span-2">
          <textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
};

const RequestManagement: React.FC = () => {
  const { t, language } = useLanguage();
  const { canEdit } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ search: '', status: '', request_type: '', channel: '', priority: '', overdue: '' });
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ total: number; items: DsarRequest[] }>({ total: 0, items: [] });
  const [stats, setStats] = useState<DsarStats | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    dsarApi.list({ ...filters, skip: page * PAGE, limit: PAGE }).then(setData).catch((e) => toast.error(errorMessage(e)));
    dsarApi.stats().then(setStats).catch(() => undefined);
  }, [filters, page]);
  useEffect(load, [load]);

  const setF = (k: string, v: string) => { setPage(0); setFilters({ ...filters, [k]: v }); };
  const pages = Math.max(1, Math.ceil(data.total / PAGE));

  return (
    <div className="space-y-4">
      <PageHeader title={t('common.request.management')} subtitle={t('pgc.dsar.subtitle')}
        actions={<>
          <Button variant="outline" icon={Download} onClick={() => downloadWithAuth(dsarApi.exportUrl({ status: filters.status, request_type: filters.request_type }), { filename: 'dsar-requests.csv' }).catch((e) => toast.error(errorMessage(e)))}>{t('pgc.common.exportCsv')}</Button>
          {canEdit && <Button icon={Plus} onClick={() => setCreating(true)}>{t('pgc.dsar.new')}</Button>}
        </>} />
      {stats && (
        <div className="grid grid-cols-2 desktop:grid-cols-4 gap-4">
          <StatCard label={t('pgc.dsar.statTotal')} value={stats.total} />
          <StatCard label={t('pgc.dsar.statOpen')} value={stats.open} tone="text-secondary-600" />
          <StatCard label={t('pgc.dsar.statDueSoon')} value={stats.due_soon} tone="text-amber-600" />
          <StatCard label={t('pgc.dsar.statOverdue')} value={stats.overdue} tone={stats.overdue ? 'text-red-600' : 'text-neutral-500'} />
        </div>
      )}
      <Panel>
        <div className="grid grid-cols-1 tablet:grid-cols-3 desktop:grid-cols-6 gap-3 mb-4">
          <div className="relative desktop:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input className={`${inputCls} pl-9`} placeholder={t('pgc.dsar.searchPlaceholder')} value={filters.search} onChange={(e) => setF('search', e.target.value)} />
          </div>
          <select className={inputCls} value={filters.status} onChange={(e) => setF('status', e.target.value)}>
            <option value="">{t('pgc.common.allStatuses')}</option>
            {DSAR_STATUSES.map((s) => <option key={s} value={s}>{t(`pgc.dsar.status.${s}`)}</option>)}
          </select>
          <select className={inputCls} value={filters.request_type} onChange={(e) => setF('request_type', e.target.value)}>
            <option value="">{t('pgc.dsar.allTypes')}</option>
            {REQUEST_TYPES.map((s) => <option key={s} value={s}>{t(`pgc.dsar.type.${s}`)}</option>)}
          </select>
          <select className={inputCls} value={filters.priority} onChange={(e) => setF('priority', e.target.value)}>
            <option value="">{t('pgc.dsar.allPriorities')}</option>
            {PRIORITIES.map((s) => <option key={s} value={s}>{t(`pgc.priority.${s}`)}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-gray-300">
            <input type="checkbox" checked={filters.overdue === 'true'} onChange={(e) => setF('overdue', e.target.checked ? 'true' : '')} /> {t('pgc.dsar.onlyOverdue')}
          </label>
        </div>
        {data.items.length === 0 ? <EmptyState text={t('pgc.common.noData')} /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-neutral-200 dark:divide-gray-700">
              <thead><tr><Th>{t('pgc.dsar.ticket')}</Th><Th>{t('pgc.consent.subject')}</Th><Th>{t('pgc.dsar.requestType')}</Th><Th>{t('pgc.common.status')}</Th><Th>{t('pgc.dsar.priority')}</Th><Th>{t('pgc.dsar.channel')}</Th><Th>{t('pgc.dsar.dueAt')}</Th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-gray-700">
                {data.items.map((r) => (
                  <tr key={r.id} className="hover:bg-neutral-50 dark:hover:bg-gray-700/50 cursor-pointer" onClick={() => navigate(`/requests/${r.id}`)}>
                    <Td><Link to={`/requests/${r.id}`} className="font-mono text-xs text-primary-700 dark:text-primary-300 hover:underline">{r.ticket_no}</Link></Td>
                    <Td><div className="font-medium">{r.subject_name}</div><div className="text-xs text-neutral-500">{r.subject_email || r.subject_phone}</div></Td>
                    <Td>{t(`pgc.dsar.type.${r.request_type}`)}</Td>
                    <Td><Badge size="small" variant={STATUS_TONE[r.status]}>{t(`pgc.dsar.status.${r.status}`)}</Badge></Td>
                    <Td><Badge size="small" variant={STATUS_TONE[r.priority]}>{t(`pgc.priority.${r.priority}`)}</Badge></Td>
                    <Td>{t(`pgc.intake.${r.intake_channel}`)}</Td>
                    <Td className={r.is_overdue ? 'text-red-600 font-semibold' : ''}>
                      {r.is_overdue && <AlertTriangle className="inline h-3.5 w-3.5 mr-1" />}{fmtDate(r.due_at, language)}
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
      </Panel>
      <NewRequestModal open={creating} onClose={() => setCreating(false)} onSaved={(r) => { setCreating(false); navigate(`/requests/${r.id}`); }} />
    </div>
  );
};

export default RequestManagement;
