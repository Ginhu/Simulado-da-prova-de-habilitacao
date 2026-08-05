import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { QuizRunner } from '../../../src/features/quiz/QuizRunner';
import type { Question } from '../../../src/types/question';
import type { QuizMode } from '../../../src/lib/scoring';

function makeQ(id: number, correct: boolean, categoria: 'geral' | 'sign' = 'geral'): Question {
  return {
    id,
    capitulo: 'Cap 1',
    paginaReferencia: '1',
    pergunta: `Pergunta ${id}`,
    respostaCorreta: correct,
    nivelDificuldade: 'Medio',
    tipo: 'Padrao',
    categoria,
  };
}

const THREE_QS: Question[] = [makeQ(1, true), makeQ(2, false), makeQ(3, true)];

function renderQuiz(
  questions: Question[] = THREE_QS,
  mode: QuizMode = 'simples',
  onFinish = vi.fn(),
) {
  return render(
    <LanguageProvider>
      <QuizRunner questions={questions} mode={mode} onFinish={onFinish} />
    </LanguageProvider>,
  );
}

describe('QuizRunner', () => {
  it('renders progress for first question', () => {
    renderQuiz();
    expect(screen.getByText(/pergunta 1 de 3/i)).toBeInTheDocument();
  });

  it('renders question text', () => {
    renderQuiz();
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument();
  });

  it('renders True and False buttons', () => {
    renderQuiz();
    expect(screen.getByRole('button', { name: /verdadeiro/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /falso/i })).toBeInTheDocument();
  });

  it('Prev button is disabled on first question', () => {
    renderQuiz();
    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
  });

  it('Next button is not shown on a single-question bank', () => {
    renderQuiz([makeQ(1, true)]);
    expect(screen.queryByRole('button', { name: /próximo/i })).not.toBeInTheDocument();
  });

  it('Next button advances to second question', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    expect(screen.getByText(/pergunta 2 de 3/i)).toBeInTheDocument();
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument();
  });

  it('Prev button goes back after advancing', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(screen.getByText(/pergunta 1 de 3/i)).toBeInTheDocument();
  });

  it('clicking True marks button as pressed', () => {
    renderQuiz();
    const trueBtn = screen.getByRole('button', { name: /verdadeiro/i });
    expect(trueBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(trueBtn);
    expect(trueBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('clicking False marks button as pressed', () => {
    renderQuiz();
    const falseBtn = screen.getByRole('button', { name: /falso/i });
    expect(falseBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(falseBtn);
    expect(falseBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('recorded answer persists when revisiting question', () => {
    renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(screen.getByRole('button', { name: /verdadeiro/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('does not call onFinish when user cancels unanswered warning', () => {
    const onFinish = vi.fn();
    vi.stubGlobal('confirm', () => false);
    renderQuiz(THREE_QS, 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('calls onFinish with correct answers map when user confirms', () => {
    const onFinish = vi.fn();
    vi.stubGlobal('confirm', () => true);
    renderQuiz(THREE_QS, 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).toHaveBeenCalledOnce();
    const answers = onFinish.mock.calls[0][0] as Map<number, boolean | null>;
    expect(answers.get(1)).toBe(true);
    vi.unstubAllGlobals();
  });

  it('calls onFinish without confirm when all questions are answered', () => {
    const onFinish = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm');
    renderQuiz([makeQ(1, true)], 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onFinish).toHaveBeenCalledOnce();
    confirmSpy.mockRestore();
  });

  it('sign question shows placeholder when no image is mapped', () => {
    renderQuiz([makeQ(1, true, 'sign')]);
    expect(screen.getByTestId('sign-placeholder')).toBeInTheDocument();
  });

  it('renders a main landmark', () => {
    renderQuiz();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('progress indicator has aria-live="polite" and aria-atomic="true"', () => {
    renderQuiz();
    const progress = screen.getByText(/pergunta 1 de 3/i);
    expect(progress).toHaveAttribute('aria-live', 'polite');
    expect(progress).toHaveAttribute('aria-atomic', 'true');
  });

  it('all buttons have type="button"', () => {
    renderQuiz();
    screen.getAllByRole('button').forEach((btn) => {
      expect(btn).toHaveAttribute('type', 'button');
    });
  });
});
