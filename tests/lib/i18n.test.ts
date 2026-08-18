import { describe, it, expect } from 'vitest';
import uiPt from '../../src/locales/ui.pt.json';
import uiEn from '../../src/locales/ui.en.json';
import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_LABELS,
  getQuestions,
  getUiStrings,
} from '../../src/lib/i18n';

describe('i18n helpers', () => {
  it('SUPPORTED_LANGUAGES contains pt and en', () => {
    expect(SUPPORTED_LANGUAGES).toContain('pt');
    expect(SUPPORTED_LANGUAGES).toContain('en');
  });

  it('LANGUAGE_LABELS has a display name for each supported language', () => {
    SUPPORTED_LANGUAGES.forEach((lang) => {
      expect(typeof LANGUAGE_LABELS[lang]).toBe('string');
      expect(LANGUAGE_LABELS[lang].length).toBeGreaterThan(0);
    });
  });

  it('getQuestions returns a non-empty array for each language', () => {
    SUPPORTED_LANGUAGES.forEach((lang) => {
      expect(getQuestions(lang).length).toBeGreaterThan(0);
    });
  });

  it('getQuestions returns the same count for all languages', () => {
    const counts = SUPPORTED_LANGUAGES.map((lang) => getQuestions(lang).length);
    counts.forEach((c) => expect(c).toBe(counts[0]));
  });

  it('getUiStrings returns the pt locale object', () => {
    expect(getUiStrings('pt')).toBe(uiPt);
  });

  it('getUiStrings returns the en locale object', () => {
    expect(getUiStrings('en')).toBe(uiEn);
  });

  it('PT and EN locale files have identical nested key structure', () => {
    const getAllKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj).flatMap(([k, v]) =>
        typeof v === 'object' && v !== null
          ? getAllKeys(v as Record<string, unknown>, `${prefix}${k}.`)
          : [`${prefix}${k}`],
      );
    const ptKeys = getAllKeys(uiPt as Record<string, unknown>).sort();
    const enKeys = getAllKeys(uiEn as Record<string, unknown>).sort();
    expect(enKeys).toEqual(ptKeys);
  });
});
