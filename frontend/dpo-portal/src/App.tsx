import React, { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import LoadingSpinner from './components/LoadingSpinner';
import MainLayout from './layouts/MainLayout';

const Login = React.lazy(() => import('./pages/Login'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const ConsentManagement = React.lazy(() => import('./pages/ConsentManagement'));
const RequestManagement = React.lazy(() => import('./pages/RequestManagement'));
const RequestDetail = React.lazy(() => import('./pages/RequestDetail'));
const DsarForms = React.lazy(() => import('./pages/DsarForms'));
const CookieConsent = React.lazy(() => import('./pages/CookieConsent'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Help = React.lazy(() => import('./pages/Help'));
const UpgradePage = React.lazy(() => import('./pages/UpgradePage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <LoadingSpinner size="large" />
  </div>
);

const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
};

// Enterprise modules of the original DPO portal: kept as routes so old links
// land on the upgrade page instead of a 404.
export const ENTERPRISE_ROUTES: Record<string, string> = {
  '/processing-records': 'ropa',
  '/data-mapping': 'data_mapping',
  '/dpia-reports-nd356': 'dpia',
  '/it-systems': 'it_systems',
  '/cross-border-transfers': 'cross_border_transfer',
  '/compliance': 'compliance_assessment',
  '/privacy-intelligence': 'privacy_intelligence',
  '/approval-requests': 'approval_workflow',
  '/workflow-builder/my': 'workflow_builder',
  '/incidents': 'incident_response',
  '/vendors': 'vendor_management',
  '/ai-assistant': 'ai_assistant',
  '/audit-logs': 'audit_reports',
};

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthProvider>
            <Toaster position="top-right" />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<RequireAuth><MainLayout /></RequireAuth>}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/consents" element={<ConsentManagement />} />
                  <Route path="/requests" element={<RequestManagement />} />
                  <Route path="/requests/:id" element={<RequestDetail />} />
                  <Route path="/dsar-forms" element={<DsarForms />} />
                  <Route path="/cookie-consent" element={<CookieConsent />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/help" element={<Help />} />
                  <Route path="/upgrade/:feature" element={<UpgradePage />} />
                  {Object.entries(ENTERPRISE_ROUTES).map(([path, feature]) => (
                    <Route key={path} path={path} element={<Navigate to={`/upgrade/${feature}`} replace />} />
                  ))}
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
