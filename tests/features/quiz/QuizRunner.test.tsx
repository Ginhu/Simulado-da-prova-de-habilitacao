import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { QuizRunner } from '../../../src/features/quiz/QuizRunner';
import type { GeralQuestion, SignQuestion, Question } from '../../../src/types/question';
import type { QuizMode, UserAnswer } from '../../../src/lib/scoring';

function makeGeralQ(id: number, correct: boolean): GeralQuestion {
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

function makeSignQ(id: number): SignQuestion {
  return {
    id,
    categoria: 'sign',
    capitulo: 'Sinalização de Regulamentação',
    paginaReferencia: '',
    pergunta: 'Qual é o significado desta placa?',
    imageUrl: 'https://example.com/sign.svg',
    alternativas: ['Opção A', 'Opção B', 'Opção C'],
    respostaCorretaIndex: 0,
    nivelDificuldade: 'Facil',
    tipo: 'Padrao',
  };
}

const THREE_QS: Question[] = [makeGeralQ(1, true), makeGeralQ(2, false), makeGeralQ(3, true)];

function renderQuiz(
  questions: Question[] = THREE_QS,
  mode: QuizMode = 'simples',
  onFinish = vi.fn(),
  onExit = vi.fn(),
) {
  return render(
    <LanguageProvider>
      <QuizRunner questions={questions} mode={mode} onFinish={onFinish} onExit={onExit} />
    </LanguageProvider>,
  );
}

describe('QuizRunner — geral questions', () => {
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
    renderQuiz([makeGeralQ(1, true)]);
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

  it('calls onFinish with boolean answers map', () => {
    const onFinish = vi.fn();
    vi.stubGlobal('confirm', () => true);
    renderQuiz(THREE_QS, 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).toHaveBeenCalledOnce();
    const answers = onFinish.mock.calls[0][0] as Map<number, UserAnswer>;
    expect(answers.get(1)).toBe(true);
    vi.unstubAllGlobals();
  });

  it('calls onFinish without confirm when all questions are answered', () => {
    const onFinish = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm');
    renderQuiz([makeGeralQ(1, true)], 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: /verdadeiro/i }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onFinish).toHaveBeenCalledOnce();
    confirmSpy.mockRestore();
  });
});

describe('QuizRunner — sign questions', () => {
  it('renders image with the question imageUrl', () => {
    const q = makeSignQ(10001);
    renderQuiz([q]);
    expect(screen.getByTestId('sign-image')).toHaveAttribute('src', q.imageUrl);
  });

  it('shows placeholder when image fails to load', () => {
    renderQuiz([makeSignQ(10001)]);
    fireEvent.error(screen.getByTestId('sign-image'));
    expect(screen.getByTestId('sign-placeholder')).toBeInTheDocument();
  });

  it('shows 3 alternative buttons instead of True/False', () => {
    renderQuiz([makeSignQ(10001)]);
    expect(screen.queryByRole('button', { name: /verdadeiro/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opção A' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opção B' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Opção C' })).toBeInTheDocument();
  });

  it('clicking an alternative marks it as pressed', () => {
    renderQuiz([makeSignQ(10001)]);
    const btn = screen.getByRole('button', { name: 'Opção A' });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('only one alternative is selected at a time', () => {
    renderQuiz([makeSignQ(10001)]);
    fireEvent.click(screen.getByRole('button', { name: 'Opção A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Opção B' }));
    expect(screen.getByRole('button', { name: 'Opção A' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Opção B' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Opção C' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('selected alternative persists when revisiting the question', () => {
    const qs: Question[] = [makeSignQ(10001), makeGeralQ(2, true)];
    renderQuiz(qs);
    fireEvent.click(screen.getByRole('button', { name: 'Opção C' }));
    fireEvent.click(screen.getByRole('button', { name: /próximo/i }));
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(screen.getByRole('button', { name: 'Opção C' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onFinish with the selected alternative index', () => {
    const onFinish = vi.fn();
    renderQuiz([makeSignQ(10001)], 'simples', onFinish);
    fireEvent.click(screen.getByRole('button', { name: 'Opção B' }));
    fireEvent.click(screen.getByRole('button', { name: /finalizar/i }));
    expect(onFinish).toHaveBeenCalledOnce();
    const answers = onFinish.mock.calls[0][0] as Map<number, UserAnswer>;
    expect(answers.get(10001)).toBe(1);
  });
});

describe('QuizRunner — accessibility', () => {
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

describe('QuizRunner — exit button', () => {
  it('renders the exit button', () => {
    renderQuiz();
    expect(screen.getByRole('button', { name: /início/i })).toBeInTheDocument();
  });

  it('does not call onExit when user cancels the confirmation', () => {
    const onExit = vi.fn();
    vi.stubGlobal('confirm', () => false);
    renderQuiz(THREE_QS, 'simples', vi.fn(), onExit);
    fireEvent.click(screen.getByRole('button', { name: /início/i }));
    expect(onExit).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('calls onExit when user confirms', () => {
    const onExit = vi.fn();
    vi.stubGlobal('confirm', () => true);
    renderQuiz(THREE_QS, 'simples', vi.fn(), onExit);
    fireEvent.click(screen.getByRole('button', { name: /início/i }));
    expect(onExit).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
