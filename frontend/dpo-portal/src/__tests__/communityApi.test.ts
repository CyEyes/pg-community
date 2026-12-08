import { consentApi, dsarApi, pickI18n, TRANSITIONS } from '../services/communityApi';
import { errorMessage } from '../services/api';

describe('communityApi helpers', () => {
  it('pickI18n falls back vi → en → first value', () => {
    expect(pickI18n({ en: 'A', vi: 'B' }, 'ko')).toBe('B');
    expect(pickI18n({ en: 'A' }, 'zh')).toBe('A');
    expect(pickI18n({ ko: 'K' } as any, 'zh')).toBe('K');
    expect(pickI18n(undefined, 'vi')).toBe('');
  });

  it('export URLs drop empty filters', () => {
    expect(consentApi.exportUrl({ status: 'granted', channel: '' })).toBe('/api/v1/consents/export?status=granted');
    expect(dsarApi.exportUrl({})).toBe('/api/v1/dsar/requests/export?');
  });

  it('mirrors the backend workflow: closed tickets are final', () => {
    expect(TRANSITIONS.COMPLETED).toEqual([]);
    expect(TRANSITIONS.PENDING).toContain('IN_PROGRESS');
    expect(TRANSITIONS.IN_PROGRESS).toContain('COMPLETED');
    expect(TRANSITIONS.PENDING).not.toContain('COMPLETED');
  });
});

describe('errorMessage', () => {
  it('uses the localised backend detail', () => {
    expect(errorMessage({ response: { data: { detail: 'Email hoặc mật khẩu không đúng.' } } })).toBe('Email hoặc mật khẩu không đúng.');
  });
  it('flattens FastAPI validation errors', () => {
    const err = { response: { data: { detail: [{ loc: ['body', 'slug'], msg: 'Value error, slug must be 2-64 chars' }] } } };
    expect(errorMessage(err)).toBe('slug: slug must be 2-64 chars');
  });
  it('falls back to the error message', () => {
    expect(errorMessage({ message: 'Network Error' })).toBe('Network Error');
    expect(errorMessage(undefined, 'fallback')).toBe('fallback');
  });
});
