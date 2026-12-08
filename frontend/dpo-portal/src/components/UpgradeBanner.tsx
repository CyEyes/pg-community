import React, { useState } from 'react';
import { Mail, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import CyEyesLogo from '../assets/partner-cyeyes.png';

export const UPGRADE_EMAIL = 'xinchao@cyeyes.io';

export function upgradeMailto(subject: string): string {
  return `mailto:${UPGRADE_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

/** Top-of-page notice: Community edition, contact CyEyes to upgrade. Dismissed per browser session. */
const UpgradeBanner: React.FC = () => {
  const { t } = useLanguage();
  const { edition } = useAuth();
  const email = edition?.upgrade.email || UPGRADE_EMAIL;
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('pgc.banner.hidden') === '1');
  if (hidden) return null;
  return (
    <div className="bg-gradient-to-r from-primary-800 via-primary-700 to-secondary-700 text-white" role="region" aria-label={t('pgc.upgrade.bannerAria')}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm">
        <span className="flex items-center bg-white rounded px-1.5 py-0.5">
          <img src={CyEyesLogo} alt="CyEyes" className="h-5 w-auto" />
        </span>
        <Sparkles className="h-4 w-4 flex-shrink-0" />
        <span className="flex-1 min-w-[200px]">
          <strong>{t('pgc.edition.community')}</strong> — {t('pgc.upgrade.bannerText')}
        </span>
        <a
          href={upgradeMailto(t('pgc.upgrade.mailSubject'))}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 px-3 py-1 font-medium"
        >
          <Mail className="h-4 w-4" /> {email}
        </a>
        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem('pgc.banner.hidden', '1');
            setHidden(true);
          }}
          className="p-1 rounded hover:bg-white/20"
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default UpgradeBanner;
