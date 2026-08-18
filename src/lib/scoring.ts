import type { Question } from '../types/question';

export const QUIZ_SIZE = 95;
export const PASS_THRESHOLD = 90;
export const PASS_RATIO = PASS_THRESHOLD / QUIZ_SIZE;

export type QuizMode = 'simples' | 'completo' | `chapter:${string}` | `signs:${string}`;

// boolean for geral (true/false answer), number for sign (selected alternative index)
export type UserAnswer = boolean | number | null;

export interface WrongQuestion {
  question: Question;
  userAnswer: UserAnswer;
}

export interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  wrongQuestions: WrongQuestion[];
  mode: QuizMode;
}

function isCorrect(question: Question, userAnswer: UserAnswer): boolean {
  if (userAnswer === null) return false;
  if (question.categoria === 'geral') return userAnswer === question.respostaCorreta;
  return userAnswer === question.respostaCorretaIndex;
}

export function calculateResult(
  questions: Question[],
  answers: Map<number, UserAnswer>,
  mode: QuizMode,
): QuizResult {
  const wrongQuestions: WrongQuestion[] = [];
  let score = 0;

  for (const question of questions) {
    const userAnswer = answers.get(question.id) ?? null;
    if (isCorrect(question, userAnswer)) {
      score++;
    } else {
      wrongQuestions.push({ question, userAnswer });
    }
  }

  const total = questions.length;
  const minPass = mode === 'simples' ? PASS_THRESHOLD : Math.ceil(PASS_RATIO * total);

  return { score, total, passed: score >= minPass, wrongQuestions, mode };
}
