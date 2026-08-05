import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { ResultsModal } from '../../../src/features/results/ResultsModal';
import type { QuizResult } from '../../../src/lib/scoring';
import type { Question } from '../../../src/types/question';

function makeQ(id: number, correct: boolean): Question {
  return {
    id,
    capitulo: 'Capítulo 1',
    paginaReferencia: '42',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria: 'geral',
  };
}

const PASSED: QuizResult = {
  score: 90,
  total: 95,
  passed: true,
  wrongQuestions: [],
  mode: 'simples',
};

const FAILED: QuizResult = {
  score: 5,
  total: 95,
  passed: false,
  wrongQuestions: [
    { question: makeQ(1, true), userAnswer: false },
    { question: makeQ(2, false), userAnswer: null },
  ],
  mode: 'simples',
};

function renderResults(
  result: QuizResult = PASSED,
  onRetry = vi.fn(),
  onNewQuiz = vi.fn(),
) {
  return render(
    <LanguageProvider>
      <ResultsModal result={result} onRetry={onRetry} onNewQuiz={onNewQuiz} />
    </LanguageProvider>,
  );
}

describe('ResultsModal', () => {
  it('shows formatted score label', () => {
    renderResults();
    expect(screen.getByText(/resultado: 90\/95/i)).toBeInTheDocument();
  });

  it('shows Aprovado when passed', () => {
    renderResults();
    expect(screen.getByText(/aprovado/i)).toBeInTheDocument();
  });

  it('shows Reprovado when failed', () => {
    renderResults(FAILED);
    expect(screen.getByText(/reprovado/i)).toBeInTheDocument();
  });

  it('shows simples pass threshold when mode is simples', () => {
    renderResults();
    expect(screen.getByText(/mínimo 90 acertos/i)).toBeInTheDocument();
  });

  it('shows completo reference threshold when mode is completo', () => {
    renderResults({ ...PASSED, mode: 'completo' });
    expect(screen.getByText(/94,7%/i)).toBeInTheDocument();
  });

  it('does not show wrong answers section when all correct', () => {
    renderResults(PASSED);
    expect(screen.queryByText(/perguntas erradas/i)).not.toBeInTheDocument();
  });

  it('shows wrong answers heading when there are mistakes', () => {
    renderResults(FAILED);
    expect(screen.getByText(/perguntas erradas/i)).toBeInTheDocument();
  });

  it('shows question text for each wrong answer', () => {
    renderResults(FAILED);
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument();
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument();
  });

  it('shows page ref for wrong answers', () => {
    renderResults(FAILED);
    expect(screen.getAllByText(/página 42/i)).toHaveLength(2);
  });

  it('shows user answer and correct answer for each wrong answer', () => {
    renderResults(FAILED);
    expect(screen.getAllByText(/sua resposta/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/resposta correta/i).length).toBeGreaterThan(0);
  });

  it('shows em dash for unanswered questions', () => {
    renderResults(FAILED);
    expect(screen.getByText(/sua resposta: —/i)).toBeInTheDocument();
  });

  it('calls onRetry when Retry button is clicked', () => {
    const onRetry = vi.fn();
    renderResults(PASSED, onRetry);
    fireEvent.click(screen.getByRole('button', { name: /refazer simulado/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('calls onNewQuiz when New Quiz button is clicked', () => {
    const onNewQuiz = vi.fn();
    renderResults(PASSED, vi.fn(), onNewQuiz);
    fireEvent.click(screen.getByRole('button', { name: /novo simulado/i }));
    expect(onNewQuiz).toHaveBeenCalledOnce();
  });

  it('renders a main landmark', () => {
    renderResults();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('all buttons have type="button"', () => {
    renderResults();
    screen.getAllByRole('button').forEach((btn) => {
      expect(btn).toHaveAttribute('type', 'button');
    });
  });
});
