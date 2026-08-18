import { describe, it, expect } from 'vitest';
import ptQuestions from '../../src/data/questions.pt.json';
import enQuestions from '../../src/data/questions.en.json';
import type { Question, GeralQuestion, SignQuestion } from '../../src/types/question';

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

  it('categoria is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].categoria).toBe(q.categoria);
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

  it('paginaReferencia is identical across PT and EN', () => {
    pt.forEach((q, i) => {
      expect(en[i].paginaReferencia).toBe(q.paginaReferencia);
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

describe('geral question parity (PT ↔ EN)', () => {
  const geralPt = pt.filter((q): q is GeralQuestion => q.categoria === 'geral');
  const geralEn = en.filter((q): q is GeralQuestion => q.categoria === 'geral');

  it('geral counts match', () => {
    expect(geralEn.length).toBe(geralPt.length);
  });

  it('respostaCorreta is identical across PT and EN for geral questions', () => {
    const enMap = new Map(geralEn.map((q) => [q.id, q]));
    geralPt.forEach((q) => {
      expect(enMap.get(q.id)?.respostaCorreta).toBe(q.respostaCorreta);
    });
  });

  it('respostaCorreta values are boolean', () => {
    geralPt.forEach((q) => {
      expect(typeof q.respostaCorreta).toBe('boolean');
    });
  });
});

describe('sign question parity (PT ↔ EN)', () => {
  const signPt = pt.filter((q): q is SignQuestion => q.categoria === 'sign');
  const signEn = en.filter((q): q is SignQuestion => q.categoria === 'sign');

  it('sign counts match', () => {
    expect(signEn.length).toBe(signPt.length);
  });

  it('respostaCorretaIndex is identical across PT and EN', () => {
    const enMap = new Map(signEn.map((q) => [q.id, q]));
    signPt.forEach((q) => {
      expect(enMap.get(q.id)?.respostaCorretaIndex).toBe(q.respostaCorretaIndex);
    });
  });

  it('respostaCorretaIndex is 0, 1, or 2', () => {
    signPt.forEach((q) => {
      expect([0, 1, 2]).toContain(q.respostaCorretaIndex);
    });
  });

  it('alternativas has exactly 3 options', () => {
    signPt.forEach((q) => {
      expect(q.alternativas).toHaveLength(3);
    });
  });

  it('imageUrl is a non-empty string', () => {
    signPt.forEach((q) => {
      expect(typeof q.imageUrl).toBe('string');
      expect(q.imageUrl.length).toBeGreaterThan(0);
    });
  });

  it('sign IDs are above the geral ID space (offset 10000)', () => {
    signPt.forEach((q) => {
      expect(q.id).toBeGreaterThan(10000);
    });
  });
});
