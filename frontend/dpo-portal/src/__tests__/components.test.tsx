import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { makeT } from '../testUtils';

const mockLang = { language: 'en', t: makeT('en'), setLanguage: jest.fn(), tHasKey: () => true };
jest.mock('../contexts/LanguageContext', () => ({ useLanguage: () => mockLang }));
const mockAuth = {
  user: { id: '1', email: 'dpo@example.com', full_name: 'Data Officer', role: 'dpo', must_change_password: true },
  edition: { upgrade: { email: 'xinchao@cyeyes.io' } },
  logout: jest.fn(),
  canEdit: true,
  isAdmin: false,
};
jest.mock('../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('react-markdown', () => ({ __esModule: true, default: ({ children }: { children: string }) => <div>{children}</div> }));
jest.mock('remark-gfm', () => () => null);

/* eslint-disable import/first */
import UpgradeBanner, { upgradeMailto } from '../components/UpgradeBanner';
import UpgradePage from '../pages/UpgradePage';
import Help from '../pages/Help';
import MainLayout from '../layouts/MainLayout';
import { Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
/* eslint-enable import/first */

beforeEach(() => {
  // CRA resets jest.fn implementations between tests, so stub matchMedia with a plain function.
  (window as any).matchMedia = (query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => undefined, removeListener: () => undefined,
    addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false,
  });
  window.sessionStorage.clear();
});

describe('UpgradeBanner', () => {
  it('shows the CyEyes contact and can be dismissed', () => {
    render(<UpgradeBanner />);
    const link = screen.getByRole('link', { name: /xinchao@cyeyes.io/ });
    expect(link.getAttribute('href')).toContain('mailto:xinchao@cyeyes.io');
    expect(screen.getByText('PrivaGuard Community Edition')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('link', { name: /xinchao@cyeyes.io/ })).toBeNull();
  });

  it('builds an encoded mailto link', () => {
    expect(upgradeMailto('Upgrade & more')).toBe('mailto:xinchao@cyeyes.io?subject=Upgrade%20%26%20more');
  });
});

describe('UpgradePage', () => {
  it('describes the locked module and links to CyEyes', () => {
    render(
      <MemoryRouter initialEntries={['/upgrade/ropa']}>
        <Routes><Route path="/upgrade/:feature" element={<UpgradePage />} /></Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Record of processing activities (RoPA)' })).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: /Contact CyEyes/ });
    expect(cta.getAttribute('href')).toMatch(/^mailto:xinchao@cyeyes\.io\?subject=/);
  });
});

describe('Help centre', () => {
  it('lists guide and KB articles and filters by search', () => {
    render(<MemoryRouter><Help /></MemoryRouter>);
    expect(screen.getAllByText('Getting started').length).toBeGreaterThan(0);
    expect(screen.getByText('Knowledge base')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Search the guide…'), { target: { value: 'GPC' } });
    expect(screen.getAllByText('Cookie consent: banner & embed script').length).toBeGreaterThan(0);
    expect(screen.queryByText('Forgot the admin password?')).toBeNull();
    fireEvent.change(screen.getByPlaceholderText('Search the guide…'), { target: { value: 'zzzz-nothing' } });
    expect(screen.getAllByText('No matching article.').length).toBeGreaterThan(0);
  });

  it('opens an article when clicked', () => {
    render(<MemoryRouter><Help /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Forgot the admin password?' }));
    expect(screen.getByRole('heading', { name: 'Forgot the admin password?' })).toBeInTheDocument();
  });
});

describe('MainLayout', () => {
  const renderLayout = () =>
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/consents']}>
          <Routes><Route element={<MainLayout />}><Route path="/consents" element={<div>page</div>} /></Route></Routes>
        </MemoryRouter>
      </ThemeProvider>
    );

  it('shows community modules and locks enterprise ones', () => {
    renderLayout();
    expect(screen.getAllByRole('link', { name: /Consent Management|Consent management/i }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /Data inventory/i })[0]);
    const ropa = screen.getAllByRole('link', { name: /RoPA|Processing/i })[0];
    expect(ropa.getAttribute('href')).toBe('/upgrade/ropa');
    expect(screen.getAllByText('PRO').length).toBeGreaterThan(0);
  });

  it('warns about the temporary password and shows the upgrade banner', () => {
    renderLayout();
    expect(screen.getByText(/temporary password/)).toBeInTheDocument();
    expect(screen.getAllByText(/xinchao@cyeyes.io/).length).toBeGreaterThan(0);
  });
});
