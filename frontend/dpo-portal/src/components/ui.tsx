/** Small form/layout helpers shared by the Community pages (DPO portal look & feel). */
import React from 'react';

export const inputCls =
  'w-full rounded-md border border-neutral-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-neutral-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-60';

export const Field: React.FC<{ label: string; required?: boolean; hint?: string; children: React.ReactNode; className?: string }> = ({
  label,
  required,
  hint,
  children,
  className = '',
}) => (
  <label className={`block ${className}`}>
    <span className="block text-xs font-semibold text-neutral-700 dark:text-gray-300 mb-1">
      {label}
      {required && <span className="text-red-600"> *</span>}
    </span>
    {children}
    {hint && <span className="block mt-1 text-xs text-neutral-500">{hint}</span>}
  </label>
);

export const PageHeader: React.FC<{ title: string; subtitle?: string; actions?: React.ReactNode }> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
    <div>
      <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-neutral-600 dark:text-gray-400 max-w-3xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{ label: string; value: React.ReactNode; icon?: React.ReactNode; tone?: string; hint?: string }> = ({
  label,
  value,
  icon,
  tone = 'text-primary-600',
  hint,
}) => (
  <div className="rounded-md bg-white dark:bg-gray-800 shadow-sm border border-neutral-200 dark:border-gray-700 p-4">
    <div className="flex items-center justify-between">
      <span className="text-sm text-neutral-600 dark:text-gray-400">{label}</span>
      {icon && <span className={tone}>{icon}</span>}
    </div>
    <div className={`mt-2 text-2xl font-bold ${tone}`}>{value}</div>
    {hint && <div className="mt-1 text-xs text-neutral-500">{hint}</div>}
  </div>
);

export const Panel: React.FC<{ title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  title,
  actions,
  children,
  className = '',
}) => (
  <section className={`rounded-md bg-white dark:bg-gray-800 shadow-sm border border-neutral-200 dark:border-gray-700 ${className}`}>
    {(title || actions) && (
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-neutral-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-neutral-800 dark:text-gray-100">{title}</h3>
        {actions}
      </div>
    )}
    <div className="p-4">{children}</div>
  </section>
);

export const EmptyState: React.FC<{ text: string }> = ({ text }) => (
  <div className="py-10 text-center text-sm text-neutral-500 dark:text-gray-400">{text}</div>
);

export const Th: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <th className={`px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-gray-400 ${className}`}>
    {children}
  </th>
);

export const Td: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <td className={`px-3 py-2 text-sm text-neutral-800 dark:text-gray-200 align-top ${className}`}>{children}</td>
);

export const fmtDate = (v?: string | null, lang = 'vi') => {
  if (!v) return '—';
  const d = new Date(/Z|[+-]\d\d:\d\d$/.test(v) ? v : `${v}Z`);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString(lang === 'vi' ? 'vi-VN' : lang);
};

export const STATUS_TONE: Record<string, 'success' | 'warning' | 'error' | 'info' | 'default' | 'primary'> = {
  granted: 'success',
  denied: 'warning',
  withdrawn: 'error',
  expired: 'default',
  PENDING: 'warning',
  IN_PROGRESS: 'primary',
  NEEDS_INFO: 'info',
  COMPLETED: 'success',
  REJECTED: 'error',
  CANCELLED: 'default',
  low: 'default',
  normal: 'info',
  high: 'warning',
  urgent: 'error',
};
