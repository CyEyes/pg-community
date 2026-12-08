import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, ExternalLink, HelpCircle, Mail, Search } from 'lucide-react';
import { PageHeader, inputCls } from '../components/ui';
import { upgradeMailto, UPGRADE_EMAIL } from '../components/UpgradeBanner';
import { useLanguage } from '../contexts/LanguageContext';
import { API_BASE_URL } from '../services/api';
import { HELP_ARTICLES, HelpLang } from '../data/helpContent';

const Help: React.FC = () => {
  const { t, language } = useLanguage();
  const lang = (['vi', 'en', 'ko', 'zh'].includes(language) ? language : 'en') as HelpLang;
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(HELP_ARTICLES[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_ARTICLES;
    return HELP_ARTICLES.filter((a) => `${a.title[lang]} ${a.body[lang]}`.toLowerCase().includes(q));
  }, [query, lang]);

  const active = filtered.find((a) => a.id === activeId) || filtered[0];
  const apiBase = API_BASE_URL || window.location.origin;

  const list = (group: 'guide' | 'kb') => filtered.filter((a) => a.group === group);

  return (
    <div>
      <PageHeader title={t('pgc.help.title')} subtitle={t('pgc.help.subtitle')}
        actions={<a href={`${apiBase}/docs`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-50 dark:hover:bg-gray-700">
          <ExternalLink className="h-4 w-4" /> {t('pgc.help.apiDocs')}</a>} />
      <div className="grid grid-cols-1 desktop:grid-cols-4 gap-4">
        <aside className="desktop:col-span-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input className={`${inputCls} pl-9`} placeholder={t('pgc.help.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {(['guide', 'kb'] as const).map((g) => (
            <nav key={g} className="rounded-md bg-white dark:bg-gray-800 border border-neutral-200 dark:border-gray-700 p-2">
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500 flex items-center gap-1.5">
                {g === 'guide' ? <BookOpen className="h-3.5 w-3.5" /> : <HelpCircle className="h-3.5 w-3.5" />} {t(`pgc.help.group.${g}`)}
              </div>
              {list(g).length === 0 && <div className="px-2 py-1 text-xs text-neutral-400">{t('pgc.help.noResult')}</div>}
              {list(g).map((a) => (
                <button key={a.id} onClick={() => setActiveId(a.id)}
                  className={`w-full text-left rounded px-2 py-1.5 text-sm ${active?.id === a.id ? 'bg-primary-50 text-primary-800 dark:bg-primary-900/40 dark:text-primary-100 font-medium' : 'text-neutral-700 dark:text-gray-300 hover:bg-neutral-50 dark:hover:bg-gray-700'}`}>
                  {a.title[lang]}
                </button>
              ))}
            </nav>
          ))}
          <div className="rounded-md border border-primary-200 bg-primary-50 dark:bg-primary-900/20 p-3 text-sm">
            <div className="font-semibold text-primary-800 dark:text-primary-200">{t('pgc.help.needHelp')}</div>
            <p className="text-primary-700 dark:text-primary-300 mt-1">{t('pgc.help.needHelpText')}</p>
            <a href={upgradeMailto(t('pgc.upgrade.mailSubject'))} className="mt-2 inline-flex items-center gap-1 font-semibold text-primary-700 underline"><Mail className="h-4 w-4" /> {UPGRADE_EMAIL}</a>
          </div>
        </aside>
        <article className="desktop:col-span-3 rounded-md bg-white dark:bg-gray-800 border border-neutral-200 dark:border-gray-700 p-6">
          {active ? (
            <>
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-white mb-4">{active.title[lang]}</h2>
              <div className="pgc-markdown text-sm leading-relaxed text-neutral-800 dark:text-gray-200">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{active.body[lang]}</ReactMarkdown>
              </div>
            </>
          ) : (
            <p className="text-sm text-neutral-500">{t('pgc.help.noResult')}</p>
          )}
        </article>
      </div>
    </div>
  );
};

export default Help;
