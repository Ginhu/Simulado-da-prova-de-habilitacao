import { describe, it, expect, vi } from 'vitest';
import { getQuestions } from '../../src/lib/i18n';
import { selectQuestions } from '../../src/lib/selectQuestions';
import { QUIZ_SIZE } from '../../src/lib/scoring';

const BANK = getQuestions('pt');

describe('selectQuestions', () => {
  it('returns exactly 95 questions from a full bank', () => {
    expect(selectQuestions(BANK)).toHaveLength(QUIZ_SIZE);
  });

  it('never returns duplicate ids', () => {
    const result = selectQuestions(BANK);
    const ids = result.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every chapter in the bank is represented at least once', () => {
    const result = selectQuestions(BANK);
    const bankChapters = new Set(BANK.map((q) => q.capitulo));
    const sampleChapters = new Set(result.map((q) => q.capitulo));
    bankChapters.forEach((c) => {
      expect(sampleChapters.has(c)).toBe(true);
    });
  });

  it('difficulty proportions are within 5pp of the bank', () => {
    const result = selectQuestions(BANK);
    const n = result.length;
    const bankN = BANK.length;

    (['Facil', 'Medio', 'Dificil'] as const).forEach((level) => {
      const bankRatio = BANK.filter((q) => q.nivelDificuldade === level).length / bankN;
      const sampleRatio = result.filter((q) => q.nivelDificuldade === level).length / n;
      expect(Math.abs(sampleRatio - bankRatio)).toBeLessThanOrEqual(0.05);
    });
  });

  it('tipo proportions are within 5pp of the bank', () => {
    const result = selectQuestions(BANK);
    const n = result.length;
    const bankN = BANK.length;

    (['Padrao', 'Pegadinha'] as const).forEach((tipo) => {
      const bankRatio = BANK.filter((q) => q.tipo === tipo).length / bankN;
      const sampleRatio = result.filter((q) => q.tipo === tipo).length / n;
      expect(Math.abs(sampleRatio - bankRatio)).toBeLessThanOrEqual(0.05);
    });
  });

  it('repeated calls produce different orderings', () => {
    const result1 = selectQuestions(BANK);
    const result2 = selectQuestions(BANK);
    const sameOrder = result1.every((q, i) => q.id === result2[i].id);
    expect(sameOrder).toBe(false);
  });

  it('returns min(95, bank.length) and warns when bank is smaller', () => {
    const smallBank = BANK.slice(0, 50);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = selectQuestions(smallBank);
    expect(result).toHaveLength(50);
    expect(warnSpy).toHaveBeenCalledOnce();
    warnSpy.mockRestore();
  });
});
