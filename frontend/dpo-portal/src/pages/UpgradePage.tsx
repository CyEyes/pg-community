import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, Mail } from 'lucide-react';
import { upgradeMailto } from '../components/UpgradeBanner';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import PrivaGuardLogo from '../assets/privaguard-logo.png';
import CyEyesLogo from '../assets/partner-cyeyes.png';

const UpgradePage: React.FC = () => {
  const { feature = '' } = useParams();
  const { t } = useLanguage();
  const { edition } = useAuth();
  const email = edition?.upgrade.email || 'xinchao@cyeyes.io';
  const name = t(`pgc.feature.${feature}`);
  const subject = `${t('pgc.upgrade.mailSubject')} — ${name}`;

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-primary-700 mb-4">
        <ArrowLeft className="h-4 w-4" /> {t('pgc.common.back')}
      </Link>
      <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm">
        <div className="bg-gradient-to-r from-primary-900 via-primary-800 to-secondary-700 px-8 py-10 text-white">
          <div className="flex items-center gap-3 mb-6">
            <span className="bg-white rounded-md px-2 py-1"><img src={PrivaGuardLogo} alt="PrivaGuard" className="h-8" /></span>
            <span className="bg-white rounded-md px-2 py-1"><img src={CyEyesLogo} alt="CyEyes" className="h-8" /></span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200">
            <Lock className="h-3.5 w-3.5" /> {t('pgc.upgrade.enterpriseFeature')}
          </div>
          <h2 className="mt-3 text-2xl font-bold">{name}</h2>
          <p className="mt-2 text-primary-100">{t(`pgc.feature.${feature}.desc`)}</p>
        </div>
        <div className="px-8 py-6 space-y-5">
          <p className="text-neutral-700 dark:text-gray-300">{t('pgc.upgrade.pageText')}</p>
          <ul className="grid grid-cols-1 tablet:grid-cols-2 gap-2 text-sm">
            {['ropa', 'dpia', 'approval_workflow', 'incident_response', 'vendor_management', 'ai_assistant', 'dsar_identity_verification', 'sso_mfa'].map((f) => (
              <li key={f} className="flex items-center gap-2 text-neutral-700 dark:text-gray-300"><CheckCircle2 className="h-4 w-4 text-secondary-600" /> {t(`pgc.feature.${f}`)}</li>
            ))}
          </ul>
          <a href={upgradeMailto(subject)} className="inline-flex items-center gap-2 rounded-md bg-primary-600 hover:bg-primary-700 px-5 py-3 text-white font-semibold">
            <Mail className="h-5 w-5" /> {t('pgc.upgrade.contact')} {email}
          </a>
        </div>
      </div>
    </div>
  );
};

export default UpgradePage;
