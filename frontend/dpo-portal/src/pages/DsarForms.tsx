import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Copy, ExternalLink, KeyRound, Plus, Save, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import { EmptyState, Field, PageHeader, Panel, inputCls } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { API_BASE_URL, errorMessage } from '../services/api';
import { DsarForm, FIELD_TYPES, FormField, REQUEST_TYPES, dsarApi } from '../services/communityApi';

const LANGS = ['vi', 'en', 'ko', 'zh'] as const;
type Tab = 'general' | 'content' | 'types' | 'fields' | 'publish';

const blankForm = (): Partial<DsarForm> => ({
  name: '',
  slug: '',
  title_i18n: {},
  description_i18n: {},
  success_message_i18n: {},
  request_types: [...REQUEST_TYPES],
  fields: [],
  sla_hours: 72,
  primary_color: '#1f6feb',
  logo_url: '',
  allowed_origins: [],
  default_locale: 'vi',
  is_active: true,
});

const copy = (text: string, msg: string) => navigator.clipboard?.writeText(text).then(() => toast.success(msg));

const I18nInputs: React.FC<{ label: string; value: Record<string, string>; onChange: (v: Record<string, string>) => void; multiline?: boolean; disabled?: boolean }> = ({
  label, value, onChange, multiline, disabled,
}) => (
  <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
    {LANGS.map((l) => (
      <Field key={l} label={`${label} (${l.toUpperCase()})`}>
        {multiline ? (
          <textarea rows={2} disabled={disabled} className={inputCls} value={value[l] || ''} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
        ) : (
          <input disabled={disabled} className={inputCls} value={value[l] || ''} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
        )}
      </Field>
    ))}
  </div>
);

const FieldEditor: React.FC<{ field: FormField; onChange: (f: FormField) => void; onRemove: () => void; onMove: (d: -1 | 1) => void; disabled?: boolean }> = ({
  field, onChange, onRemove, onMove, disabled,
}) => {
  const { t } = useLanguage();
  return (
    <div className="rounded-md border border-neutral-200 dark:border-gray-700 p-3 space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t('pgc.forms.fieldKey')} required className="w-40"><input disabled={disabled} className={inputCls} value={field.key} onChange={(e) => onChange({ ...field, key: e.target.value })} /></Field>
        <Field label={t('pgc.forms.fieldType')} className="w-40">
          <select disabled={disabled} className={inputCls} value={field.type} onChange={(e) => onChange({ ...field, type: e.target.value as FormField['type'] })}>
            {FIELD_TYPES.map((x) => <option key={x} value={x}>{t(`pgc.forms.type.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('pgc.forms.maxLength')} className="w-28"><input disabled={disabled} type="number" min={1} className={inputCls} value={field.max_length ?? ''} onChange={(e) => onChange({ ...field, max_length: e.target.value ? Number(e.target.value) : null })} /></Field>
        <label className="flex items-center gap-2 text-sm pb-2"><input disabled={disabled} type="checkbox" checked={field.required} onChange={(e) => onChange({ ...field, required: e.target.checked })} /> {t('pgc.forms.required')}</label>
        <div className="ml-auto flex gap-1 pb-1">
          <button disabled={disabled} className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-gray-700" onClick={() => onMove(-1)} title={t('pgc.forms.moveUp')}><ArrowUp className="h-4 w-4" /></button>
          <button disabled={disabled} className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-gray-700" onClick={() => onMove(1)} title={t('pgc.forms.moveDown')}><ArrowDown className="h-4 w-4" /></button>
          <button disabled={disabled} className="p-1.5 rounded text-red-600 hover:bg-red-50" onClick={onRemove} title={t('common.delete')}><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
      <I18nInputs disabled={disabled} label={t('pgc.forms.fieldLabel')} value={field.label_i18n as Record<string, string>} onChange={(v) => onChange({ ...field, label_i18n: v })} />
      {field.type === 'select' && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-neutral-700 dark:text-gray-300">{t('pgc.forms.options')}</div>
          {field.options.map((o, i) => (
            <div key={i} className="flex flex-wrap gap-2 items-center">
              <input disabled={disabled} className={`${inputCls} w-28`} placeholder={t('pgc.forms.optionValue')} value={o.value}
                onChange={(e) => { const opts = [...field.options]; opts[i] = { ...o, value: e.target.value }; onChange({ ...field, options: opts }); }} />
              {LANGS.map((l) => (
                <input key={l} disabled={disabled} className={`${inputCls} w-32`} placeholder={l.toUpperCase()} value={(o.label_i18n as any)[l] || ''}
                  onChange={(e) => { const opts = [...field.options]; opts[i] = { ...o, label_i18n: { ...o.label_i18n, [l]: e.target.value } }; onChange({ ...field, options: opts }); }} />
              ))}
              <button disabled={disabled} className="p-1 text-red-600" onClick={() => onChange({ ...field, options: field.options.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <Button disabled={disabled} size="sm" variant="outline" icon={Plus} onClick={() => onChange({ ...field, options: [...field.options, { value: '', label_i18n: {} }] })}>{t('pgc.forms.addOption')}</Button>
        </div>
      )}
    </div>
  );
};

const DsarForms: React.FC = () => {
  const { t } = useLanguage();
  const { canEdit } = useAuth();
  const [forms, setForms] = useState<DsarForm[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<DsarForm>>(blankForm());
  const [tab, setTab] = useState<Tab>('general');
  const [embed, setEmbed] = useState<{ public_url: string; embed_snippet: string; api_endpoint: string; form_key: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (selectId?: string) => {
    const list = await dsarApi.forms();
    setForms(list);
    const pick = list.find((f) => f.id === (selectId ?? selectedId)) || list[0];
    if (pick) { setSelectedId(pick.id); setDraft(pick); } else { setSelectedId(null); setDraft(blankForm()); }
  }, [selectedId]);

  useEffect(() => { load().catch((e) => toast.error(errorMessage(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab === 'publish' && selectedId) {
      const base = API_BASE_URL || window.location.origin;
      dsarApi.embed(selectedId, base).then(setEmbed).catch(() => setEmbed(null));
    }
  }, [tab, selectedId]);

  const isNew = !selectedId;
  const set = (patch: Partial<DsarForm>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    setBusy(true);
    const { id, public_key, created_at, updated_at, slug, ...rest } = draft as DsarForm;
    const payload: any = { ...rest, logo_url: rest.logo_url || null };
    try {
      const saved = isNew ? await dsarApi.createForm({ ...payload, slug }) : await dsarApi.updateForm(id, payload);
      toast.success(t('pgc.common.saved'));
      await load(saved.id);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!selectedId || !window.confirm(t('pgc.forms.confirmDelete'))) return;
    try {
      await dsarApi.deleteForm(selectedId);
      setSelectedId(null);
      await load('');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const fields = (draft.fields || []) as FormField[];
  const moveField = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    set({ fields: next });
  };

  return (
    <div>
      <PageHeader title={t('pgc.forms.title')} subtitle={t('pgc.forms.subtitle')}
        actions={canEdit && <Button icon={Plus} onClick={() => { setSelectedId(null); setDraft(blankForm()); setTab('general'); }}>{t('pgc.forms.new')}</Button>} />
      <div className="grid grid-cols-1 desktop:grid-cols-4 gap-4">
        <Panel title={t('pgc.forms.list')} className="desktop:col-span-1">
          {forms.length === 0 ? <EmptyState text={t('pgc.common.noData')} /> : (
            <ul className="space-y-1">
              {forms.map((f) => (
                <li key={f.id}>
                  <button onClick={() => { setSelectedId(f.id); setDraft(f); }}
                    className={`w-full text-left rounded-md px-3 py-2 text-sm ${f.id === selectedId ? 'bg-primary-50 text-primary-800 dark:bg-primary-900/40 dark:text-primary-100' : 'hover:bg-neutral-50 dark:hover:bg-gray-700'}`}>
                    <div className="font-medium flex items-center justify-between gap-2">{f.name} {!f.is_active && <Badge size="small">{t('pgc.common.inactive')}</Badge>}</div>
                    <div className="text-xs text-neutral-500">/{f.slug} · {t('pgc.forms.slaShort', { h: f.sla_hours })}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="desktop:col-span-3"
          title={isNew ? t('pgc.forms.new') : draft.name}
          actions={canEdit && <div className="flex gap-2">
            {!isNew && <Button size="sm" variant="outline" icon={Trash2} onClick={remove}>{t('common.delete')}</Button>}
            <Button size="sm" icon={Save} loading={busy} onClick={save}>{t('common.save')}</Button>
          </div>}>
          <div className="flex flex-wrap gap-1 border-b border-neutral-200 dark:border-gray-700 mb-4">
            {(['general', 'content', 'types', 'fields', 'publish'] as Tab[]).map((k) => (
              <button key={k} disabled={k === 'publish' && isNew} onClick={() => setTab(k)}
                className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px disabled:opacity-40 ${tab === k ? 'border-primary-600 text-primary-700 dark:text-primary-300' : 'border-transparent text-neutral-500 hover:text-neutral-800'}`}>
                {t(`pgc.forms.tab.${k}`)}
              </button>
            ))}
          </div>

          {tab === 'general' && (
            <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
              <Field label={t('pgc.forms.name')} required><input disabled={!canEdit} className={inputCls} value={draft.name || ''} onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label={t('pgc.forms.slug')} required hint={t('pgc.forms.slugHint')}><input disabled={!isNew || !canEdit} className={inputCls} value={draft.slug || ''} onChange={(e) => set({ slug: e.target.value })} /></Field>
              <Field label={t('pgc.forms.sla')} hint={t('pgc.forms.slaHint')}><input disabled={!canEdit} type="number" min={1} className={inputCls} value={draft.sla_hours ?? 72} onChange={(e) => set({ sla_hours: Number(e.target.value) })} /></Field>
              <Field label={t('pgc.forms.defaultLocale')}>
                <select disabled={!canEdit} className={inputCls} value={draft.default_locale} onChange={(e) => set({ default_locale: e.target.value as any })}>
                  {LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </Field>
              <Field label={t('pgc.forms.color')}>
                <div className="flex gap-2"><input disabled={!canEdit} type="color" className="h-9 w-12 rounded border" value={draft.primary_color || '#1f6feb'} onChange={(e) => set({ primary_color: e.target.value })} />
                  <input disabled={!canEdit} className={inputCls} value={draft.primary_color || ''} onChange={(e) => set({ primary_color: e.target.value })} /></div>
              </Field>
              <Field label={t('pgc.forms.logoUrl')}><input disabled={!canEdit} className={inputCls} value={draft.logo_url || ''} onChange={(e) => set({ logo_url: e.target.value })} /></Field>
              <Field label={t('pgc.forms.allowedOrigins')} hint={t('pgc.forms.allowedOriginsHint')} className="tablet:col-span-2">
                <input disabled={!canEdit} className={inputCls} value={(draft.allowed_origins || []).join(', ')}
                  onChange={(e) => set({ allowed_origins: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
              </Field>
              <label className="flex items-center gap-2 text-sm"><input disabled={!canEdit} type="checkbox" checked={!!draft.is_active} onChange={(e) => set({ is_active: e.target.checked })} /> {t('pgc.forms.active')}</label>
            </div>
          )}

          {tab === 'content' && (
            <div className="space-y-5">
              <I18nInputs disabled={!canEdit} label={t('pgc.forms.formTitle')} value={(draft.title_i18n || {}) as any} onChange={(v) => set({ title_i18n: v })} />
              <I18nInputs disabled={!canEdit} multiline label={t('pgc.forms.formDescription')} value={(draft.description_i18n || {}) as any} onChange={(v) => set({ description_i18n: v })} />
              <I18nInputs disabled={!canEdit} multiline label={t('pgc.forms.successMessage')} value={(draft.success_message_i18n || {}) as any} onChange={(v) => set({ success_message_i18n: v })} />
            </div>
          )}

          {tab === 'types' && (
            <div className="grid grid-cols-1 tablet:grid-cols-2 gap-2">
              {REQUEST_TYPES.map((rt) => {
                const on = (draft.request_types || []).includes(rt);
                return (
                  <label key={rt} className={`flex items-start gap-3 rounded-md border p-3 text-sm ${on ? 'border-primary-300 bg-primary-50 dark:bg-primary-900/20' : 'border-neutral-200 dark:border-gray-700'}`}>
                    <input disabled={!canEdit} type="checkbox" checked={on} onChange={(e) => set({ request_types: e.target.checked ? [...(draft.request_types || []), rt] : (draft.request_types || []).filter((x) => x !== rt) })} />
                    <span><span className="font-medium">{t(`pgc.dsar.type.${rt}`)}</span><span className="block text-xs text-neutral-500">{t(`pgc.dsar.typeHelp.${rt}`)}</span></span>
                  </label>
                );
              })}
            </div>
          )}

          {tab === 'fields' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-600 dark:text-gray-400">{t('pgc.forms.builtinFields')}</p>
              {fields.map((f, i) => (
                <FieldEditor key={i} field={f} disabled={!canEdit}
                  onChange={(nf) => set({ fields: fields.map((x, j) => (j === i ? nf : x)) })}
                  onRemove={() => set({ fields: fields.filter((_, j) => j !== i) })}
                  onMove={(d) => moveField(i, d)} />
              ))}
              {canEdit && <Button variant="outline" icon={Plus} onClick={() => set({ fields: [...fields, { key: `field_${fields.length + 1}`, type: 'text', label_i18n: {}, required: false, options: [] }] })}>{t('pgc.forms.addField')}</Button>}
            </div>
          )}

          {tab === 'publish' && embed && (
            <div className="space-y-5">
              <Field label={t('pgc.forms.publicUrl')}>
                <div className="flex gap-2">
                  <input readOnly className={inputCls} value={embed.public_url} />
                  <Button variant="outline" icon={Copy} onClick={() => copy(embed.public_url, t('pgc.common.copied'))}>{t('pgc.common.copy')}</Button>
                  <a href={embed.public_url} target="_blank" rel="noreferrer"><Button variant="outline" icon={ExternalLink}>{t('pgc.common.open')}</Button></a>
                </div>
              </Field>
              <Field label={t('pgc.forms.embedSnippet')} hint={t('pgc.forms.embedHint')}>
                <div className="relative">
                  <pre className="rounded-md bg-neutral-900 text-neutral-100 text-xs p-3 overflow-x-auto">{embed.embed_snippet}</pre>
                  <button className="absolute top-2 right-2 p-1 rounded bg-white/10 text-white" onClick={() => copy(embed.embed_snippet, t('pgc.common.copied'))}><Copy className="h-4 w-4" /></button>
                </div>
              </Field>
              <Field label={t('pgc.forms.apiEndpoint')} hint={t('pgc.forms.apiHint')}>
                <pre className="rounded-md bg-neutral-100 dark:bg-gray-900 text-xs p-3 overflow-x-auto">POST {embed.api_endpoint}</pre>
              </Field>
              {canEdit && (
                <Button variant="outline" icon={KeyRound} onClick={async () => {
                  if (!selectedId || !window.confirm(t('pgc.forms.rotateConfirm'))) return;
                  await dsarApi.rotateFormKey(selectedId);
                  setEmbed(await dsarApi.embed(selectedId, API_BASE_URL || window.location.origin));
                  toast.success(t('pgc.common.saved'));
                }}>{t('pgc.forms.rotateKey')}</Button>
              )}
              <div>
                <div className="text-xs font-semibold mb-2">{t('pgc.forms.preview')}</div>
                <iframe title="preview" src={`${API_BASE_URL}/dsar/${draft.slug}`} className="w-full h-[640px] rounded-md border border-neutral-200 dark:border-gray-700 bg-white" />
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};

export default DsarForms;
