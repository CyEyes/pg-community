import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  FileCheck,
  UserCheck,
  Monitor,
  CheckCircle,
  Brain,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ChevronRight,
  Globe,
  Bot,
  ClipboardList,
  BookOpen,
  Map,
  Workflow as WorkflowIcon,
  FileBarChart,
  Siren,
  Truck,
  Cookie,
  Lock,
  LayoutTemplate,
  LifeBuoy,
  User as UserIcon,
} from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import UpgradeBanner from '../components/UpgradeBanner';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import PrivaGuardLogo from '../assets/privaguard-logo.png';
import CyEyesLogo from '../assets/partner-cyeyes.png';

type NavItem = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  locked?: boolean;
};
type NavGroup = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; items: NavItem[] };

const MainLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const lockedItem = (name: string, feature: string, icon: NavItem['icon']): NavItem => ({
    name,
    href: `/upgrade/${feature}`,
    icon,
    locked: true,
  });

  const navGroups: NavGroup[] = [
    {
      id: 'overview',
      label: t('sidebar.group.overview'),
      icon: Shield,
      items: [{ name: t('dashboard.title'), href: '/dashboard', icon: Shield }],
    },
    {
      id: 'consent',
      label: t('sidebar.group.consent'),
      icon: FileCheck,
      items: [
        { name: t('common.consent.management'), href: '/consents', icon: FileCheck },
        { name: t('cookies.menu'), href: '/cookie-consent', icon: Cookie },
        { name: t('common.request.management'), href: '/requests', icon: UserCheck },
        { name: t('pgc.nav.dsarForms'), href: '/dsar-forms', icon: LayoutTemplate },
      ],
    },
    {
      id: 'inventory',
      label: t('sidebar.group.inventory'),
      icon: Map,
      items: [
        lockedItem(t('common.it.systems'), 'it_systems', Monitor),
        lockedItem(t('common.crossborder.transfers'), 'cross_border_transfer', Globe),
        lockedItem(t('ropa.sidebar'), 'ropa', BookOpen),
        lockedItem(t('ropa.mapping.sidebar'), 'data_mapping', Map),
      ],
    },
    {
      id: 'risk',
      label: t('sidebar.group.risk'),
      icon: FileBarChart,
      items: [
        lockedItem(t('dpia_nd356.sidebar'), 'dpia', FileBarChart),
        lockedItem(t('common.compliance.assessment'), 'compliance_assessment', CheckCircle),
        lockedItem(t('common.privacy.intelligence'), 'privacy_intelligence', Brain),
      ],
    },
    {
      id: 'workflow',
      label: t('sidebar.group.workflow'),
      icon: WorkflowIcon,
      items: [
        lockedItem(t('approval.menu.title'), 'approval_workflow', WorkflowIcon),
        lockedItem(t('workflowBuilder.sidebarFlows'), 'workflow_builder', ClipboardList),
        lockedItem(t('pgc.nav.aiAssistant'), 'ai_assistant', Bot),
      ],
    },
    {
      id: 'incident',
      label: t('sidebar.group.incident'),
      icon: Siren,
      items: [
        lockedItem(t('incident.sidebar'), 'incident_response', Siren),
        lockedItem(t('vendor.sidebar'), 'vendor_management', Truck),
      ],
    },
    {
      id: 'admin',
      label: t('sidebar.group.admin'),
      icon: Settings,
      items: [
        lockedItem(t('audit.sidebar'), 'audit_reports', ClipboardList),
        { name: t('common.settings'), href: '/settings', icon: Settings },
        { name: t('pgc.nav.help'), href: '/help', icon: LifeBuoy },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const activeGroup = (path: string) => navGroups.find((g) => g.items.some((i) => path.startsWith(i.href)))?.id;

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const active = activeGroup(location.pathname);
    return { overview: true, consent: true, admin: active === 'admin', [active || 'overview']: true };
  });

  useEffect(() => {
    const active = activeGroup(location.pathname);
    if (active) setOpenGroups((prev) => (prev[active] ? prev : { ...prev, [active]: true }));
    setSidebarOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const pageTitle =
    allItems.find((i) => location.pathname === i.href || location.pathname.startsWith(`${i.href}/`))?.name ||
    t('dashboard.title');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNav = () => (
    <nav className="mt-4 flex-1 px-2 pb-4 overflow-y-auto">
      {navGroups.map((group) => {
        const GIcon = group.icon;
        const open = !!openGroups[group.id];
        const allLocked = group.items.every((i) => i.locked);
        return (
          <div key={group.id} className="mb-1">
            <button
              type="button"
              onClick={() => setOpenGroups((p) => ({ ...p, [group.id]: !p[group.id] }))}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-wide rounded-md text-primary-200 hover:bg-primary-800 hover:text-white"
              aria-expanded={open}
            >
              <span className="flex items-center gap-2 min-w-0">
                <GIcon className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{group.label}</span>
                {allLocked && <Lock className="h-3 w-3 flex-shrink-0 opacity-70" />}
              </span>
              <ChevronRight className={`h-3.5 w-3.5 transition-transform flex-shrink-0 ${open ? 'rotate-90' : ''}`} />
            </button>
            {open && (
              <div className="mt-1 ml-2 border-l border-primary-800/60 pl-2 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      title={item.locked ? t('pgc.upgrade.lockedTooltip') : undefined}
                      className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-150 ${
                        active
                          ? 'bg-primary-800 text-white'
                          : item.locked
                          ? 'text-primary-300/70 hover:bg-primary-800/60 hover:text-primary-100'
                          : 'text-primary-100 hover:bg-primary-800 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="ml-3 flex-1 truncate">{item.name}</span>
                      {item.locked && (
                        <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                          <Lock className="h-3 w-3" /> PRO
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-2 bg-white rounded-md px-2 py-1">
      <img src={PrivaGuardLogo} alt="PrivaGuard" className="h-8 w-auto" />
    </div>
  );

  const sidebarFooter = (
    <div className="px-4 py-3 border-t border-primary-800 text-[11px] text-primary-200">
      <div className="flex items-center gap-2">
        <span className="bg-white rounded px-1.5 py-0.5">
          <img src={CyEyesLogo} alt="CyEyes" className="h-4 w-auto" />
        </span>
        <span>{t('pgc.edition.communityShort')}</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-gray-900">
      <div className="flex h-screen">
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-neutral-600 bg-opacity-75 desktop:hidden" onClick={() => setSidebarOpen(false)} />
        )}
        {/* Mobile sidebar */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-primary-900 text-white flex flex-col transform transition-transform duration-300 desktop:hidden ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between p-4">
            {brand}
            <button onClick={() => setSidebarOpen(false)} className="text-white hover:bg-primary-800 rounded p-1" aria-label={t('common.close')}>
              <X className="h-5 w-5" />
            </button>
          </div>
          {renderNav()}
          {sidebarFooter}
        </div>
        {/* Desktop sidebar */}
        <div className="hidden desktop:flex desktop:flex-shrink-0 w-64">
          <div className="flex flex-col w-full bg-primary-900 text-white">
            <div className="flex items-center px-4 h-16">{brand}</div>
            {renderNav()}
            {sidebarFooter}
          </div>
        </div>

        <div className="flex flex-col flex-1 overflow-hidden">
          <UpgradeBanner />
          <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-neutral-200 dark:border-gray-700">
            <div className="flex items-center justify-between h-16 px-4 desktop:px-6">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="desktop:hidden p-2 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-gray-700"
                  aria-label={t('pgc.nav.openMenu')}
                >
                  <Menu className="h-5 w-5" />
                </button>
                <h1 className="text-lg font-semibold text-neutral-900 dark:text-white truncate">{pageTitle}</h1>
              </div>
              <div className="flex items-center gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen((v) => !v)}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-neutral-100 dark:hover:bg-gray-700"
                  >
                    <span className="h-8 w-8 rounded-full bg-primary-600 text-white flex items-center justify-center">
                      <UserIcon className="h-4 w-4" />
                    </span>
                    <span className="hidden tablet:block text-left">
                      <span className="block text-sm font-medium text-neutral-800 dark:text-gray-100">{user?.full_name || user?.email}</span>
                      <span className="block text-xs text-neutral-500">{t(`pgc.role.${user?.role}`)}</span>
                    </span>
                    <ChevronDown className="h-4 w-4 text-neutral-500" />
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black/5 z-50 py-1">
                      <Link to="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-neutral-700 dark:text-gray-200 hover:bg-neutral-100 dark:hover:bg-gray-700">
                        <Settings className="h-4 w-4" /> {t('common.settings')}
                      </Link>
                      <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-neutral-100 dark:hover:bg-gray-700">
                        <LogOut className="h-4 w-4" /> {t('common.logout')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 desktop:p-6">
            {user?.must_change_password && location.pathname !== '/settings' && (
              <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {t('pgc.auth.mustChangePassword')}{' '}
                <Link to="/settings?tab=security" className="font-semibold underline">{t('pgc.auth.changeNow')}</Link>
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
