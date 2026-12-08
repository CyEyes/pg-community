import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Cookie, FileCheck, Inbox, Users, BookOpen, ArrowRight } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { EmptyState, PageHeader, Panel, StatCard } from '../components/ui';
import { useLanguage } from '../contexts/LanguageContext';
import { systemApi } from '../services/communityApi';

type Summary = Awaited<ReturnType<typeof systemApi.dashboard>>;

const Bars: React.FC<{ data: Record<string, number>; label: (k: string) => string; color?: string }> = ({ data, label, color = 'bg-primary-500' }) => {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  const { t } = useLanguage();
  if (!entries.length) return <EmptyState text={t('pgc.common.noData')} />;
  return (
    <ul className="space-y-2">
      {entries.map(([k, v]) => (
        <li key={k}>
          <div className="flex justify-between text-xs text-neutral-600 dark:text-gray-300"><span>{label(k)}</span><span className="font-semibold">{v}</span></div>
          <div className="h-2 rounded bg-neutral-100 dark:bg-gray-700"><div className={`h-2 rounded ${color}`} style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
};

const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    systemApi.dashboard().then(setData).catch(() => setError(true));
  }, []);

  if (error) return <EmptyState text={t('pgc.common.loadError')} />;
  if (!data) return <div className="py-20 flex justify-center"><LoadingSpinner size="large" /></div>;

  const granted = data.consents.by_status.granted || 0;
  return (
    <div className="space-y-6">
      <PageHeader title={t('pgc.dashboard.title')} subtitle={t('pgc.dashboard.subtitle')} />
      <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-4 gap-4">
        <StatCard label={t('pgc.dashboard.consents')} value={data.consents.total} icon={<FileCheck className="h-5 w-5" />}
          hint={t('pgc.dashboard.grantedHint', { n: granted, s: data.consents.subjects })} />
        <StatCard label={t('pgc.dashboard.openRequests')} value={data.dsar.open} icon={<Inbox className="h-5 w-5" />} tone="text-secondary-600"
          hint={t('pgc.dashboard.totalRequests', { n: data.dsar.total })} />
        <StatCard label={t('pgc.dashboard.overdue')} value={data.dsar.overdue} icon={<AlertTriangle className="h-5 w-5" />}
          tone={data.dsar.overdue ? 'text-red-600' : 'text-neutral-500'} hint={t('pgc.dashboard.dueSoon', { n: data.dsar.due_soon })} />
        <StatCard label={t('pgc.dashboard.cookieRecords')} value={data.cookies.records} icon={<Cookie className="h-5 w-5" />} tone="text-amber-600"
          hint={t('pgc.dashboard.cookieDomains', { n: data.cookies.domains })} />
      </div>

      <div className="grid grid-cols-1 desktop:grid-cols-3 gap-4">
        <Panel title={t('pgc.dashboard.consentByStatus')}>
          <Bars data={data.consents.by_status} label={(k) => t(`pgc.consent.status.${k}`)} color="bg-secondary-500" />
        </Panel>
        <Panel title={t('pgc.dashboard.consentByChannel')}>
          <Bars data={data.consents.by_channel} label={(k) => t(`pgc.channel.${k}`)} />
        </Panel>
        <Panel title={t('pgc.dashboard.requestsByStatus')}>
          <Bars data={data.dsar.by_status} label={(k) => t(`pgc.dsar.status.${k}`)} color="bg-amber-500" />
        </Panel>
      </div>

      <div className="grid grid-cols-1 desktop:grid-cols-2 gap-4">
        <Panel title={t('pgc.dashboard.requestsByType')}>
          <Bars data={data.dsar.by_type} label={(k) => t(`pgc.dsar.type.${k}`)} color="bg-primary-400" />
        </Panel>
        <Panel title={t('pgc.dashboard.quickStart')}>
          <ul className="space-y-2 text-sm">
            {[
              { to: '/consents', icon: FileCheck, text: t('pgc.dashboard.qs.consent') },
              { to: '/dsar-forms', icon: Inbox, text: t('pgc.dashboard.qs.dsar') },
              { to: '/cookie-consent', icon: Cookie, text: t('pgc.dashboard.qs.cookie') },
              { to: '/settings?tab=api', icon: Users, text: t('pgc.dashboard.qs.api') },
              { to: '/help', icon: BookOpen, text: t('pgc.dashboard.qs.help') },
            ].map(({ to, icon: Icon, text }) => (
              <li key={to}>
                <Link to={to} className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-neutral-50 dark:hover:bg-gray-700 text-neutral-700 dark:text-gray-200">
                  <Icon className="h-4 w-4 text-primary-600" /> <span className="flex-1">{text}</span> <ArrowRight className="h-4 w-4 text-neutral-400" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-2 text-xs text-neutral-500"><Clock className="h-3.5 w-3.5" /> {t('pgc.dashboard.slaNote')}</p>
        </Panel>
      </div>
    </div>
  );
};

export default Dashboard;
