import { describe, it, expect } from 'vitest';
import ptQuestions from '../../src/data/questions.pt.json';
import enQuestions from '../../src/data/questions.en.json';
import type { Question } from '../../src/types/question';

const pt = ptQuestions as Question[];
const en = enQuestions as Question[];

describe('question bank parity (PT ↔ EN)', () => {
  it('EN has the same number of questions as PT', () => {
    expect(en.length).toBe(pt.length);
  });

  it('ids are identical across PT and EN in the same order', () => {
    pt.forEach((q, i) => {
      expect(en[i].id).toBe(q.id);
    });
  });

  it('respostaCorreta is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].respostaCorreta).toBe(q.respostaCorreta);
    });
  });

  it('nivelDificuldade is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].nivelDificuldade).toBe(q.nivelDificuldade);
    });
  });

  it('tipo is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].tipo).toBe(q.tipo);
    });
  });

  it('categoria is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].categoria).toBe(q.categoria);
    });
  });

  it('paginaReferencia is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].paginaReferencia).toBe(q.paginaReferencia);
    });
  });

  it('respostaCorreta values are boolean', () => {
    pt.forEach((q) => {
      expect(typeof q.respostaCorreta).toBe('boolean');
    });
  });

  it('nivelDificuldade values use unaccented enum strings', () => {
    const valid = new Set(['Facil', 'Medio', 'Dificil']);
    pt.forEach((q) => {
      expect(valid.has(q.nivelDificuldade)).toBe(true);
    });
  });

  it('tipo values use unaccented enum strings', () => {
    const valid = new Set(['Padrao', 'Pegadinha']);
    pt.forEach((q) => {
      expect(valid.has(q.tipo)).toBe(true);
    });
  });
});
