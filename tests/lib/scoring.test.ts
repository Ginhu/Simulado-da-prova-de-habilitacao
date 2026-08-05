import { describe, it, expect } from 'vitest';
import type { Question } from '../../src/types/question';
import {
  QUIZ_SIZE,
  PASS_THRESHOLD,
  PASS_RATIO,
  calculateResult,
} from '../../src/lib/scoring';

function makeQuestion(id: number, correct: boolean): Question {
  return {
    id,
    capitulo: 'Cap 1',
    paginaReferencia: '1',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria: 'geral',
  };
}

function makeBank(size: number, allCorrect: boolean): Question[] {
  return Array.from({ length: size }, (_, i) => makeQuestion(i + 1, allCorrect));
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

describe('calculateResult — simple mode', () => {
  it('unanswered question counts as wrong', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map<number, boolean | null>();
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions).toHaveLength(1);
    expect(result.wrongQuestions[0].userAnswer).toBeNull();
  });

  it('correct answer increments score', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map([[1, true]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(1);
    expect(result.wrongQuestions).toHaveLength(0);
  });

  it('wrong answer is listed in wrongQuestions with user answer', () => {
    const questions = [makeQuestion(1, true)];
    const answers = new Map<number, boolean | null>([[1, false]]);
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(0);
    expect(result.wrongQuestions[0].userAnswer).toBe(false);
    expect(result.wrongQuestions[0].question.id).toBe(1);
  });

  it('passes with exactly 90 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD);
    expect(result.passed).toBe(true);
  });

  it('fails with 89 correct out of 95', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < PASS_THRESHOLD - 1 ? true : null]),
    );
    const result = calculateResult(questions, answers, 'simples');
    expect(result.score).toBe(PASS_THRESHOLD - 1);
    expect(result.passed).toBe(false);
  });

  it('result includes total, score, mode', () => {
    const questions = makeBank(QUIZ_SIZE, true);
    const answers = new Map(questions.map((q) => [q.id, true]));
    const result = calculateResult(questions, answers, 'simples');
    expect(result.total).toBe(QUIZ_SIZE);
    expect(result.score).toBe(QUIZ_SIZE);
    expect(result.mode).toBe('simples');
  });
});

describe('calculateResult — completo mode', () => {
  it('uses proportional threshold rounded up', () => {
    // 200 questions: ceil(200 * 90/95) = ceil(189.47) = 190
    const questions = makeBank(200, true);
    const threshold = Math.ceil(PASS_RATIO * 200);
    const answersPass = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < threshold ? true : null]),
    );
    const answersFail = new Map<number, boolean | null>(
      questions.map((q, i) => [q.id, i < threshold - 1 ? true : null]),
    );
    expect(calculateResult(questions, answersPass, 'completo').passed).toBe(true);
    expect(calculateResult(questions, answersFail, 'completo').passed).toBe(false);
  });

  it('wrong questions include full question object', () => {
    const q = makeQuestion(42, false);
    const answers = new Map<number, boolean | null>([[42, true]]);
    const result = calculateResult([q], answers, 'completo');
    expect(result.wrongQuestions[0].question.id).toBe(42);
    expect(result.wrongQuestions[0].question.capitulo).toBe('Cap 1');
    expect(result.wrongQuestions[0].question.paginaReferencia).toBe('1');
  });
});
