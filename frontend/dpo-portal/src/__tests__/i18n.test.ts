import en from '../i18n/en.json';
import vi from '../i18n/vi.json';
import ko from '../i18n/ko.json';
import zh from '../i18n/zh.json';
import { HELP_ARTICLES } from '../data/helpContent';
import { DSAR_STATUSES, REQUEST_TYPES, CHANNELS, INTAKE_CHANNELS, PRIORITIES, LEGAL_BASES, CONSENT_STATUSES } from '../services/communityApi';

const files: Record<string, Record<string, string>> = { en, vi, ko, zh };

describe('i18n files', () => {
  it('have exactly the same keys in all four languages', () => {
    const base = Object.keys(en).sort();
    for (const [lang, dict] of Object.entries(files)) {
      expect({ lang, keys: Object.keys(dict).sort() }).toEqual({ lang, keys: base });
    }
  });

  it('translate every community key (no empty values except placeholders)', () => {
    for (const [lang, dict] of Object.entries(files)) {
      const empty = Object.entries(dict).filter(([k, v]) => k.startsWith('pgc.') && !v && k !== 'pgc.role.undefined');
      expect({ lang, empty }).toEqual({ lang, empty: [] });
    }
  });

  it('cover every enum rendered through dynamic keys', () => {
    const expected = [
      ...DSAR_STATUSES.map((s) => `pgc.dsar.status.${s}`),
      ...DSAR_STATUSES.map((s) => `pgc.dsar.toStatus.${s}`),
      ...REQUEST_TYPES.map((s) => `pgc.dsar.type.${s}`),
      ...REQUEST_TYPES.map((s) => `pgc.dsar.typeHelp.${s}`),
      ...CHANNELS.map((s) => `pgc.channel.${s}`),
      ...INTAKE_CHANNELS.map((s) => `pgc.intake.${s}`),
      ...PRIORITIES.map((s) => `pgc.priority.${s}`),
      ...LEGAL_BASES.map((s) => `pgc.legalBasis.${s}`),
      ...CONSENT_STATUSES.map((s) => `pgc.consent.status.${s}`),
    ];
    expect(expected.filter((k) => !(k in en))).toEqual([]);
  });

  it('keep Vietnamese text different from English for community keys', () => {
    const same = Object.keys(en).filter((k) => k.startsWith('pgc.dsar.status.') && (en as any)[k] === (vi as any)[k]);
    expect(same).toEqual([]);
  });
});

describe('help centre content', () => {
  it('has every article in four languages', () => {
    for (const a of HELP_ARTICLES) {
      for (const lang of ['vi', 'en', 'ko', 'zh'] as const) {
        expect(a.title[lang].length).toBeGreaterThan(2);
        expect(a.body[lang].length).toBeGreaterThan(20);
      }
    }
  });

  it('has both a guide and a knowledge base with unique ids', () => {
    const ids = HELP_ARTICLES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(HELP_ARTICLES.some((a) => a.group === 'guide')).toBe(true);
    expect(HELP_ARTICLES.some((a) => a.group === 'kb')).toBe(true);
  });

  it('mentions the upgrade contact', () => {
    expect(HELP_ARTICLES.find((a) => a.id === 'kb-upgrade')!.body.vi).toContain('xinchao@cyeyes.io');
  });
});
