import type { Question } from '../types/question';

export const QUIZ_SIZE = 95;
export const PASS_THRESHOLD = 90;
export const PASS_RATIO = PASS_THRESHOLD / QUIZ_SIZE;

export type QuizMode = 'simples' | 'completo';

export interface WrongQuestion {
  question: Question;
  userAnswer: boolean | null;
}

export interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  wrongQuestions: WrongQuestion[];
  mode: QuizMode;
}

export function calculateResult(
  questions: Question[],
  answers: Map<number, boolean | null>,
  mode: QuizMode,
): QuizResult {
  const wrongQuestions: WrongQuestion[] = [];
  let score = 0;

  for (const question of questions) {
    const userAnswer = answers.get(question.id) ?? null;
    if (userAnswer === question.respostaCorreta) {
      score++;
    } else {
      wrongQuestions.push({ question, userAnswer });
    }
  }

  const total = questions.length;
  const minPass =
    mode === 'simples' ? PASS_THRESHOLD : Math.ceil(PASS_RATIO * total);

  return { score, total, passed: score >= minPass, wrongQuestions, mode };
}
