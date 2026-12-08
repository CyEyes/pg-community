import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Lock, MessageSquare, Send, Trash2, Globe } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner';
import { Field, Panel, fmtDate, inputCls, STATUS_TONE } from '../components/ui';
import { upgradeMailto } from '../components/UpgradeBanner';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { errorMessage } from '../services/api';
import { DsarRequest, PRIORITIES, TRANSITIONS, User, adminApi, dsarApi } from '../services/communityApi';

const RequestDetail: React.FC = () => {
  const { id = '' } = useParams();
  const { t, language } = useLanguage();
  const { canEdit, user } = useAuth();
  const navigate = useNavigate();
  const [req, setReq] = useState<DsarRequest | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [note, setNote] = useState('');
  const [noteType, setNoteType] = useState<'internal' | 'external'>('internal');
  const [resolution, setResolution] = useState('');

  const load = useCallback(() => {
    dsarApi.get(id).then((r) => { setReq(r); setResolution(r.resolution_note || ''); }).catch((e) => toast.error(errorMessage(e)));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => { adminApi.users().then(setUsers).catch(() => setUsers([])); }, []);

  const update = async (data: Record<string, any>) => {
    try {
      setReq(await dsarApi.update(id, data));
      toast.success(t('pgc.common.saved'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const addNote = async () => {
    if (!note.trim()) return;
    try {
      await dsarApi.addNote(id, note.trim(), noteType);
      setNote('');
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async () => {
    if (!window.confirm(t('pgc.common.confirmDelete'))) return;
    try {
      await dsarApi.remove(id);
      navigate('/requests');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!req) return <div className="py-20 flex justify-center"><LoadingSpinner size="large" /></div>;
  const next = TRANSITIONS[req.status] || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/requests" className="p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-gray-700"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h2 className="text-xl font-semibold font-mono text-neutral-900 dark:text-white">{req.ticket_no}</h2>
            <p className="text-sm text-neutral-600 dark:text-gray-400">{t(`pgc.dsar.type.${req.request_type}`)} · {t(`pgc.intake.${req.intake_channel}`)}</p>
          </div>
          <Badge variant={STATUS_TONE[req.status]}>{t(`pgc.dsar.status.${req.status}`)}</Badge>
          {req.is_overdue && <Badge variant="error">{t('pgc.dsar.overdue')}</Badge>}
        </div>
        {canEdit && <Button variant="outline" icon={Trash2} onClick={remove}>{t('common.delete')}</Button>}
      </div>

      <div className="grid grid-cols-1 desktop:grid-cols-3 gap-4">
        <div className="desktop:col-span-2 space-y-4">
          <Panel title={t('pgc.dsar.subjectInfo')}>
            <dl className="grid grid-cols-1 tablet:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div><dt className="text-neutral-500">{t('pgc.consent.subjectName')}</dt><dd className="font-medium">{req.subject_name}</dd></div>
              <div><dt className="text-neutral-500">{t('pgc.consent.subjectRef')}</dt><dd>{req.subject_ref || '—'}</dd></div>
              <div><dt className="text-neutral-500">{t('pgc.field.email')}</dt><dd>{req.subject_email || '—'}</dd></div>
              <div><dt className="text-neutral-500">{t('pgc.field.phone')}</dt><dd>{req.subject_phone || '—'}</dd></div>
              {Object.entries(req.form_data || {}).map(([k, v]) => (
                <div key={k}><dt className="text-neutral-500">{k}</dt><dd>{String(v)}</dd></div>
              ))}
              <div className="tablet:col-span-2"><dt className="text-neutral-500">{t('pgc.dsar.description')}</dt><dd className="whitespace-pre-wrap">{req.description || '—'}</dd></div>
            </dl>
          </Panel>

          <Panel title={<span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" /> {t('pgc.dsar.activity')}</span>}>
            <ol className="space-y-3">
              {(req.notes || []).map((n) => (
                <li key={n.id} className={`rounded-md border px-3 py-2 text-sm ${n.note_type === 'external' ? 'border-secondary-200 bg-secondary-50 dark:bg-secondary-900/20' : n.note_type === 'system' ? 'border-neutral-200 bg-neutral-50 dark:bg-gray-700/40 text-neutral-600' : 'border-amber-200 bg-amber-50 dark:bg-amber-900/20'}`}>
                  <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
                    <span className="flex items-center gap-1">
                      {n.note_type === 'external' ? <Globe className="h-3 w-3" /> : n.note_type === 'internal' ? <Lock className="h-3 w-3" /> : null}
                      {t(`pgc.dsar.noteType.${n.note_type}`)} · {n.author_name || t('pgc.dsar.system')}
                    </span>
                    <span>{fmtDate(n.created_at, language)}</span>
                  </div>
                  <div className="whitespace-pre-wrap">{n.content}</div>
                </li>
              ))}
            </ol>
            {canEdit && (
              <div className="mt-4 space-y-2">
                <textarea rows={3} className={inputCls} placeholder={t('pgc.dsar.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex items-center justify-between gap-2">
                  <select className={`${inputCls} w-auto`} value={noteType} onChange={(e) => setNoteType(e.target.value as any)}>
                    <option value="internal">{t('pgc.dsar.noteType.internal')}</option>
                    <option value="external">{t('pgc.dsar.noteType.external')}</option>
                  </select>
                  <Button size="sm" icon={Send} onClick={addNote}>{t('pgc.dsar.addNote')}</Button>
                </div>
                <p className="text-xs text-neutral-500">{t('pgc.dsar.externalHint')}</p>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t('pgc.dsar.handling')}>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-neutral-500">{t('pgc.common.created')}</span><span>{fmtDate(req.created_at, language)}</span></div>
              <div className="flex justify-between"><span className="text-neutral-500">{t('pgc.dsar.dueAt')}</span><span className={req.is_overdue ? 'text-red-600 font-semibold' : ''}>{fmtDate(req.due_at, language)}</span></div>
              {req.resolved_at && <div className="flex justify-between"><span className="text-neutral-500">{t('pgc.dsar.resolvedAt')}</span><span>{fmtDate(req.resolved_at, language)}</span></div>}
              <Field label={t('pgc.dsar.priority')}>
                <select className={inputCls} disabled={!canEdit} value={req.priority} onChange={(e) => update({ priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{t(`pgc.priority.${p}`)}</option>)}
                </select>
              </Field>
              <Field label={t('pgc.dsar.assignee')}>
                <select className={inputCls} disabled={!canEdit} value={req.assignee_id || ''}
                  onChange={(e) => update(e.target.value ? { assignee_id: e.target.value } : { unassign: true })}>
                  <option value="">{t('pgc.dsar.unassigned')}</option>
                  {users.filter((u) => u.is_active && u.role !== 'viewer').map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}{u.id === user?.id ? ` (${t('pgc.common.me')})` : ''}</option>)}
                </select>
              </Field>
              <Field label={t('pgc.dsar.verification')} hint={t('pgc.dsar.verificationHint')}>
                <select className={inputCls} disabled={!canEdit} value={req.verification_status} onChange={(e) => update({ verification_status: e.target.value })}>
                  {['unverified', 'verified', 'failed'].map((v) => <option key={v} value={v}>{t(`pgc.dsar.verif.${v}`)}</option>)}
                </select>
              </Field>
            </div>
          </Panel>

          {canEdit && next.length > 0 && (
            <Panel title={t('pgc.dsar.changeStatus')}>
              <Field label={t('pgc.dsar.resolutionNote')}>
                <textarea rows={3} className={inputCls} value={resolution} onChange={(e) => setResolution(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2 mt-3">
                {next.map((s) => (
                  <Button key={s} size="sm" variant={s === 'COMPLETED' ? 'success' : s === 'REJECTED' || s === 'CANCELLED' ? 'outline' : 'primary'}
                    onClick={() => update({ status: s, ...(resolution ? { resolution_note: resolution } : {}) })}>
                    {t(`pgc.dsar.toStatus.${s}`)}
                  </Button>
                ))}
              </div>
            </Panel>
          )}

          <div className="rounded-md border border-dashed border-primary-300 bg-primary-50 dark:bg-primary-900/20 p-4 text-sm">
            <div className="font-semibold text-primary-800 dark:text-primary-200 flex items-center gap-2"><Lock className="h-4 w-4" /> {t('pgc.upgrade.dsarTitle')}</div>
            <p className="mt-1 text-primary-700 dark:text-primary-300">{t('pgc.upgrade.dsarText')}</p>
            <a className="mt-2 inline-block font-semibold text-primary-700 underline" href={upgradeMailto(t('pgc.upgrade.mailSubject'))}>xinchao@cyeyes.io</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestDetail;
