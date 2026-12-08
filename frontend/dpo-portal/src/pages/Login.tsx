import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, Cookie, FileCheck, UserCheck } from 'lucide-react';
import Button from '../components/Button';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { inputCls } from '../components/ui';
import { UPGRADE_EMAIL, upgradeMailto } from '../components/UpgradeBanner';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { errorMessage } from '../services/api';
import PrivaGuardLogo from '../assets/privaguard-logo.png';
import CyEyesLogo from '../assets/partner-cyeyes.png';

const Login: React.FC = () => {
  const { t } = useLanguage();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t('pgc.auth.loginFailed')));
    } finally {
      setBusy(false);
    }
  };

  const features = [
    { icon: FileCheck, text: t('pgc.login.feature.consent') },
    { icon: UserCheck, text: t('pgc.login.feature.dsar') },
    { icon: Cookie, text: t('pgc.login.feature.cookie') },
  ];

  return (
    <div className="min-h-screen grid desktop:grid-cols-2 bg-neutral-50 dark:bg-gray-900">
      <div className="hidden desktop:flex flex-col justify-between bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-800 text-white p-12">
        <div className="flex items-center gap-3">
          <span className="bg-white rounded-md px-3 py-2"><img src={PrivaGuardLogo} alt="PrivaGuard" className="h-10" /></span>
          <span className="bg-white rounded-md px-3 py-2"><img src={CyEyesLogo} alt="CyEyes" className="h-10" /></span>
        </div>
        <div>
          <h1 className="text-3xl font-bold font-heading">{t('pgc.login.heroTitle')}</h1>
          <p className="mt-3 text-primary-100 max-w-md">{t('pgc.login.heroText')}</p>
          <ul className="mt-8 space-y-3">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3"><Icon className="h-5 w-5 text-secondary-200" /> {text}</li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-primary-200">
          {t('pgc.upgrade.loginText')}{' '}
          <a className="underline font-semibold text-white" href={upgradeMailto(t('pgc.upgrade.mailSubject'))}>{UPGRADE_EMAIL}</a>
        </p>
      </div>

      <div className="flex flex-col">
        <div className="flex justify-end p-4"><LanguageSwitcher /></div>
        <div className="flex-1 flex items-center justify-center px-4 pb-12">
          <form onSubmit={submit} className="w-full max-w-sm space-y-5">
            <div className="desktop:hidden flex justify-center gap-3 mb-2">
              <img src={PrivaGuardLogo} alt="PrivaGuard" className="h-10" />
              <img src={CyEyesLogo} alt="CyEyes" className="h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-primary-600" /> {t('pgc.login.title')}
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-gray-400">{t('pgc.login.subtitle')}</p>
            </div>
            <label className="block">
              <span className="block text-sm font-medium text-neutral-700 dark:text-gray-300 mb-1">{t('pgc.field.email')}</span>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} pl-9`} />
              </div>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-neutral-700 dark:text-gray-300 mb-1">{t('pgc.field.password')}</span>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pl-9`} />
              </div>
            </label>
            {error && <div role="alert" className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
            <Button type="submit" fullWidth loading={busy}>{t('pgc.login.submit')}</Button>
            <p className="text-xs text-neutral-500 text-center">{t('pgc.edition.communityShort')} · PolyForm Noncommercial</p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
