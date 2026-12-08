import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { makeT } from '../testUtils';

const mockLang = { language: 'en', t: makeT('en'), setLanguage: jest.fn(), tHasKey: () => true };
jest.mock('../contexts/LanguageContext', () => ({ useLanguage: () => mockLang }));
const mockAuth: any = {
  user: { id: 'u1', email: 'dpo@example.com', role: 'dpo', is_active: true, must_change_password: false },
  edition: null,
  login: jest.fn(),
  logout: jest.fn(),
  refreshUser: jest.fn(),
  canEdit: true,
  isAdmin: true,
};
jest.mock('../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock('../utils/authDownload', () => ({ downloadWithAuth: jest.fn(() => Promise.resolve()) }));

const purpose = {
  id: 'p1', code: 'marketing', name_i18n: { en: 'Marketing', vi: 'Tiếp thị' }, description_i18n: { en: 'Promotions' },
  legal_basis: 'consent', data_categories: ['contact'], is_sensitive: false, retention_days: 365, is_active: true, version: 1,
  created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00',
};
const consent = {
  id: 'c1', subject_ref: 'CUS-1', subject_name: 'Nguyen A', subject_email: 'a@example.com', purpose_id: 'p1', purpose_code: 'marketing',
  purpose_version: 1, status: 'granted', channel: 'web', extra: {}, proof_hash: 'f'.repeat(64),
  created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00', expires_at: null,
};
const ticket = {
  id: 'r1', ticket_no: 'DSAR-20260101-ABC123', request_type: 'DELETE_DATA', status: 'PENDING', priority: 'high',
  subject_name: 'Tran B', subject_email: 'b@example.com', form_data: { cif: '42' }, intake_channel: 'web_form',
  verification_status: 'unverified', created_at: '2026-01-01T00:00:00', updated_at: '2026-01-01T00:00:00',
  due_at: '2026-01-04T00:00:00', is_overdue: true,
  notes: [{ id: 'n1', note_type: 'system', content: 'Request received via web_form.', created_at: '2026-01-01T00:00:00' }],
};
const form = {
  id: 'f1', name: 'Default', slug: 'default', public_key: 'k1', title_i18n: { en: 'Rights request' }, description_i18n: {},
  success_message_i18n: {}, request_types: ['ACCESS_DATA'], fields: [], sla_hours: 72, primary_color: '#1f6feb',
  allowed_origins: [], default_locale: 'vi', is_active: true, created_at: '', updated_at: '',
};

const mockConsentApi = {
  purposes: jest.fn(), list: jest.fn(), create: jest.fn(), history: jest.fn(), withdraw: jest.fn(), update: jest.fn(),
  remove: jest.fn(), createPurpose: jest.fn(), updatePurpose: jest.fn(), deletePurpose: jest.fn(), exportUrl: () => '/x',
};
const mockDsarApi = {
  list: jest.fn(), stats: jest.fn(), get: jest.fn(), update: jest.fn(), addNote: jest.fn(), create: jest.fn(), remove: jest.fn(),
  forms: jest.fn(), createForm: jest.fn(), updateForm: jest.fn(), deleteForm: jest.fn(), embed: jest.fn(), rotateFormKey: jest.fn(),
  exportUrl: () => '/x',
};
const mockAdminApi = {
  users: jest.fn(), apiKeys: jest.fn(), createApiKey: jest.fn(), revokeApiKey: jest.fn(), createUser: jest.fn(), updateUser: jest.fn(), deleteUser: jest.fn(),
};
const mockSystemApi = { dashboard: jest.fn(), edition: jest.fn() };
const mockAuthApi = { updateMe: jest.fn(), changePassword: jest.fn() };
jest.mock('../services/communityApi', () => {
  const actual = jest.requireActual('../services/communityApi');
  return {
    ...actual,
    // getters: the page modules are imported (hoisted) before these consts exist
    get consentApi() { return mockConsentApi; },
    get dsarApi() { return mockDsarApi; },
    get adminApi() { return mockAdminApi; },
    get systemApi() { return mockSystemApi; },
    get authApi() { return mockAuthApi; },
  };
});

/* eslint-disable import/first */
import ConsentManagement from '../pages/ConsentManagement';
import RequestManagement from '../pages/RequestManagement';
import RequestDetail from '../pages/RequestDetail';
import DsarForms from '../pages/DsarForms';
import Settings from '../pages/Settings';
import Dashboard from '../pages/Dashboard';
import Login from '../pages/Login';
/* eslint-enable import/first */

beforeEach(() => {
  mockConsentApi.purposes.mockResolvedValue([purpose]);
  mockConsentApi.list.mockResolvedValue({ total: 1, items: [consent] });
  mockConsentApi.create.mockResolvedValue(consent);
  mockConsentApi.history.mockResolvedValue([{ id: 'h1', action: 'created', to_status: 'granted', actor: 'dpo@example.com', channel: 'web', created_at: '2026-01-01T00:00:00' }]);
  mockConsentApi.withdraw.mockResolvedValue({ ...consent, status: 'withdrawn' });
  mockConsentApi.createPurpose.mockResolvedValue(purpose);
  mockDsarApi.list.mockResolvedValue({ total: 1, items: [ticket] });
  mockDsarApi.stats.mockResolvedValue({ total: 1, open: 1, overdue: 1, due_soon: 0, by_status: {}, by_type: {}, by_channel: {} });
  mockDsarApi.get.mockResolvedValue(ticket);
  mockDsarApi.update.mockResolvedValue({ ...ticket, status: 'IN_PROGRESS' });
  mockDsarApi.addNote.mockResolvedValue({});
  mockDsarApi.forms.mockResolvedValue([form]);
  mockDsarApi.updateForm.mockResolvedValue(form);
  mockDsarApi.embed.mockResolvedValue({ form_key: 'k1', public_url: 'http://localhost/dsar/default', embed_snippet: '<script src="x"></script>', api_endpoint: '/api' });
  mockAdminApi.users.mockResolvedValue([{ ...mockAuth.user, full_name: 'Me', created_at: '' }]);
  mockAdminApi.apiKeys.mockResolvedValue([]);
  mockAdminApi.createApiKey.mockResolvedValue({ id: 'k', name: 'web', channel: 'web', prefix: 'pgc_abc', scopes: ['consent:read'], is_active: true, created_at: '', api_key: 'pgc_secret_value' });
  mockSystemApi.dashboard.mockResolvedValue({
    consents: { total: 3, by_status: { granted: 2, withdrawn: 1 }, by_channel: { web: 3 }, by_purpose: {}, subjects: 2, expiring_30d: 0 },
    dsar: { total: 1, open: 1, overdue: 0, due_soon: 1, by_status: { PENDING: 1 }, by_type: { ACCESS_DATA: 1 }, by_channel: {} },
    cookies: { domains: 1, records: 5, by_action: {} },
  });
  window.confirm = jest.fn(() => true);
  window.prompt = jest.fn(() => 'customer asked');
});

const at = (path: string, route: string, el: React.ReactElement) =>
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={el} /><Route path="*" element={<div>elsewhere</div>} /></Routes></MemoryRouter>);

describe('Dashboard', () => {
  it('shows counters from the summary API', async () => {
    at('/dashboard', '/dashboard', <Dashboard />);
    expect(await screen.findByText('Consent records')).toBeInTheDocument();
    expect(screen.getByText('2 granted · 2 data subjects')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });
});

describe('ConsentManagement', () => {
  it('lists consents, shows history and withdraws', async () => {
    at('/consents', '/consents', <ConsentManagement />);
    expect(await screen.findByText('Nguyen A')).toBeInTheDocument();
    expect(screen.getAllByText('Marketing').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByTitle('History'));
    expect(await screen.findByText('dpo@example.com', { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Withdraw consent'));
    await waitFor(() => expect(mockConsentApi.withdraw).toHaveBeenCalledWith('c1', 'customer asked'));
  });

  it('filters and records a new consent', async () => {
    at('/consents', '/consents', <ConsentManagement />);
    await screen.findByText('Nguyen A');
    fireEvent.change(screen.getByPlaceholderText('Search subject, name, email'), { target: { value: 'CUS' } });
    await waitFor(() => expect(mockConsentApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'CUS' })));
    fireEvent.click(screen.getAllByRole('button', { name: /Record consent/ })[0]);
    fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'CUS-9' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockConsentApi.create).toHaveBeenCalledWith(expect.objectContaining({ subject_ref: 'CUS-9', purpose_id: 'p1' })));
  });

  it('manages purposes', async () => {
    at('/consents', '/consents', <ConsentManagement />);
    fireEvent.click(await screen.findByRole('button', { name: 'Processing purposes' }));
    expect(await screen.findByText('marketing')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /New purpose/ }));
    const inputs = screen.getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'newsletter' } });
    fireEvent.change(inputs[1], { target: { value: 'Bản tin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockConsentApi.createPurpose).toHaveBeenCalledWith(expect.objectContaining({ code: 'newsletter' })));
  });
});

describe('DSAR tickets', () => {
  it('lists tickets with overdue marker and stats', async () => {
    at('/requests', '/requests', <RequestManagement />);
    expect(await screen.findByText('DSAR-20260101-ABC123')).toBeInTheDocument();
    expect(screen.getAllByText('Delete data').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Overdue').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByLabelText('Overdue only'));
    await waitFor(() => expect(mockDsarApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ overdue: 'true' })));
  });

  it('moves a ticket through the workflow and adds a reply', async () => {
    at('/requests/r1', '/requests/:id', <RequestDetail />);
    expect(await screen.findByText('DSAR-20260101-ABC123')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start processing' }));
    await waitFor(() => expect(mockDsarApi.update).toHaveBeenCalledWith('r1', { status: 'IN_PROGRESS' }));
    fireEvent.change(screen.getByPlaceholderText(/Write a note/), { target: { value: 'We are on it' } });
    fireEvent.change(screen.getByDisplayValue('Internal note'), { target: { value: 'external' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(mockDsarApi.addNote).toHaveBeenCalledWith('r1', 'We are on it', 'external'));
  });
});

describe('DSAR form designer', () => {
  it('edits fields and saves the form', async () => {
    at('/dsar-forms', '/dsar-forms', <DsarForms />);
    expect(await screen.findAllByText('Default')).not.toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Fields' }));
    fireEvent.click(screen.getByRole('button', { name: /Add field/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Request types' }));
    fireEvent.click(screen.getByLabelText(/Delete data/));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mockDsarApi.updateForm).toHaveBeenCalled());
    const payload = mockDsarApi.updateForm.mock.calls[0][1];
    expect(payload.fields).toHaveLength(1);
    expect(payload.request_types).toEqual(['ACCESS_DATA', 'DELETE_DATA']);
    fireEvent.click(screen.getByRole('button', { name: 'Publish & embed' }));
    expect(await screen.findByDisplayValue('http://localhost/dsar/default')).toBeInTheDocument();
  });
});

describe('Settings', () => {
  it('creates an API key and shows it once', async () => {
    at('/settings?tab=api', '/settings', <Settings />);
    fireEvent.click(await screen.findByRole('button', { name: /New API key/ }));
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'web' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('pgc_secret_value')).toBeInTheDocument();
    expect(mockAdminApi.createApiKey).toHaveBeenCalledWith({ name: 'web', channel: 'web', scopes: ['consent:read', 'consent:write'] });
  });

  it('rejects mismatched passwords before calling the API', async () => {
    at('/settings?tab=security', '/settings', <Settings />);
    const fields = document.querySelectorAll('input[type=password]');
    fireEvent.change(fields[0], { target: { value: 'old' } });
    fireEvent.change(fields[1], { target: { value: 'NewPassw0rd1' } });
    fireEvent.change(fields[2], { target: { value: 'Different1x' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Change password' })[0]);
    expect(mockAuthApi.changePassword).not.toHaveBeenCalled();
  });

  it('lists users for admins', async () => {
    at('/settings?tab=users', '/settings', <Settings />);
    expect(await screen.findByText('dpo@example.com')).toBeInTheDocument();
  });
});

describe('Login', () => {
  it('shows the backend error message', async () => {
    const saved = mockAuth.user;
    mockAuth.user = null;
    mockAuth.login.mockRejectedValue({ response: { data: { detail: 'Incorrect email or password.' } } });
    at('/login', '/login', <Login />);
    fireEvent.change(document.querySelector('input[type=email]')!, { target: { value: 'x@example.com' } });
    fireEvent.change(document.querySelector('input[type=password]')!, { target: { value: 'bad' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    mockAuth.user = saved;
  });
});
