import { describe, it, expect } from 'vitest';
import type { GeralQuestion, SignQuestion } from '../../src/types/question';
import {
  QUIZ_SIZE,
  PASS_THRESHOLD,
  PASS_RATIO,
  calculateResult,
  type UserAnswer,
} from '../../src/lib/scoring';

function makeGeral(id: number, correct: boolean): GeralQuestion {
  return {
    id,
    categoria: 'geral',
    capitulo: 'Cap 1',
    paginaReferencia: '1',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
  };
}

function makeSign(id: number, correctIndex: number): SignQuestion {
  return {
    id,
    categoria: 'sign',
    capitulo: 'Sinalização de Regulamentação',
    paginaReferencia: '',
    pergunta: 'Qual é o significado desta placa?',
    imageUrl: 'https://example.com/sign.svg',
    alternativas: ['Opção A', 'Opção B', 'Opção C'],
    respostaCorretaIndex: correctIndex,
    nivelDificuldade: 'Facil',
    tipo: 'Padrao',
  };
}

function makeBank(size: number, allCorrect: boolean): GeralQuestion[] {
  return Array.from({ length: size }, (_, i) => makeGeral(i + 1, allCorrect));
}

describe('constants', () => {
  it('QUIZ_SIZE is 95', () => {
    expect(QUIZ_SIZE).toBe(95);
  });

  it('PASS_THRESHOLD is 90', () => {
    expect(PASS_THRESHOLD).toBe(90);
  });

  it('PASS_RATIO is 90/95', () => {
    expect(PASS_RATIO).toBeCloseTo(90 / 95);
  });
});

describe('calculateResult — geral questions', () => {
  it('unanswered question counts as wrong', () => {
    const questions = [makeGeral(1, true)];
    const answers = new Map<number, UserAnswer>();
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions).toHaveLength(1);
    expect(result.wrongQuestions[0].userAnswer).toBeNull();
  });

  it('correct boolean answer increments score', () => {
    const questions = [makeGeral(1, true)];
    const answers = new Map<number, UserAnswer>([[1, true]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(1);
    expect(result.wrongQuestions).toHaveLength(0);
  });

  it('wrong boolean answer is listed in wrongQuestions', () => {
    const questions = [makeGeral(1, true)];
    const answers = new Map<number, UserAnswer>([[1, false]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions[0].userAnswer).toBe(false);
    expect(result.wrongQuestions[0].question.id).toBe(1);
  });

  it('passes with exactly 90 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, UserAnswer>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD);
    expect(result.passed).toBe(true);
  });

  it('fails with 89 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, UserAnswer>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD - 1 ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD - 1);
    expect(result.passed).toBe(false);
  });

  it('result includes total, score, mode', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, UserAnswer>(questions.map((q) => [q.id, true]));
    const result = calculateResult(questions, answers, 'simples');
    expect(result.total).toBe(QUIZ_SIZE);
    expect(result.score).toBe(QUIZ_SIZE);
    expect(result.mode).toBe('simples');
  });
});

describe('calculateResult — sign questions', () => {
  it('correct index answer increments score', () => {
    const q = makeSign(10001, 2);
    const answers = new Map<number, UserAnswer>([[10001, 2]]);
    const result = calculateResult([q], answers, 'simples');
    expect(result.score).toBe(1);
    expect(result.wrongQuestions).toHaveLength(0);
  });

  it('wrong index answer is counted as wrong', () => {
    const q = makeSign(10001, 2);
    const answers = new Map<number, UserAnswer>([[10001, 0]]);
    const result = calculateResult([q], answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions[0].userAnswer).toBe(0);
  });

  it('unanswered sign question counts as wrong', () => {
    const q = makeSign(10001, 1);
    const answers = new Map<number, UserAnswer>();
    const result = calculateResult([q], answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions[0].userAnswer).toBeNull();
  });

  it('boolean answer is wrong for a sign question', () => {
    const q = makeSign(10001, 0);
    const answers = new Map<number, UserAnswer>([[10001, true]]);
    const result = calculateResult([q], answers, 'simples');
    expect(result.score).toBe(0);
  });
});

describe('calculateResult — mixed geral + sign', () => {
  it('scores correctly across both question types', () => {
    const g = makeGeral(1, true);
    const s = makeSign(10001, 1);
    const answers = new Map<number, UserAnswer>([
      [1, true],
      [10001, 1],
    ]);
    const result = calculateResult([g, s], answers, 'simples');
    expect(result.score).toBe(2);
    expect(result.wrongQuestions).toHaveLength(0);
  });

  it('wrong answers for both types appear in wrongQuestions', () => {
    const g = makeGeral(1, true);
    const s = makeSign(10001, 1);
    const answers = new Map<number, UserAnswer>([
      [1, false],
      [10001, 0],
    ]);
    const result = calculateResult([g, s], answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions).toHaveLength(2);
  });
});

describe('calculateResult — completo mode', () => {
  it('uses proportional threshold rounded up', () => {
    const questions = makeBank(200, true);
    const threshold = Math.ceil(PASS_RATIO * 200);
    const answersPass = new Map<number, UserAnswer>(
      questions.map((q, i) => [q.id, i < threshold ? true : null]),
    );
    const answersFail = new Map<number, UserAnswer>(
      questions.map((q, i) => [q.id, i < threshold - 1 ? true : null]),
    );
    expect(calculateResult(questions, answersPass, 'completo').passed).toBe(true);
    expect(calculateResult(questions, answersFail, 'completo').passed).toBe(false);
  });

  it('wrong questions include full question object', () => {
    const q = makeGeral(42, false);
    const answers = new Map<number, UserAnswer>([[42, true]]);
    const result = calculateResult([q], answers, 'completo');
    expect(result.wrongQuestions[0].question.id).toBe(42);
    expect(result.wrongQuestions[0].question.capitulo).toBe('Cap 1');
    expect(result.wrongQuestions[0].question.paginaReferencia).toBe('1');
  });
});
