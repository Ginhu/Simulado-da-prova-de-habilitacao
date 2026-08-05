import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../../src/lib/LanguageContext';
import { SetupScreen } from '../../../src/features/setup/SetupScreen';
import type { QuizMode } from '../../../src/lib/scoring';

function renderSetup(onStart: (mode: QuizMode) => void = vi.fn()) {
  return render(
    <LanguageProvider>
      <SetupScreen onStart={onStart} />
    </LanguageProvider>,
  );
}

describe('SetupScreen', () => {
  it('renders the quiz title', () => {
    renderSetup();
    expect(
      screen.getByRole('heading', { name: /simulado de trânsito japonês/i }),
    ).toBeInTheDocument();
  });

  it('renders language selector with all supported languages', () => {
    renderSetup();
    expect(screen.getByLabelText(/idioma/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Português' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
  });

  it('renders mode selector with both quiz modes', () => {
    renderSetup();
    expect(screen.getByLabelText(/modo de simulado/i)).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /simulado simples/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /simulado completo/i })).toBeInTheDocument();
  });

  it('calls onStart with simples mode by default when Start is clicked', () => {
    const onStart = vi.fn();
    renderSetup(onStart);
    fireEvent.click(screen.getByRole('button', { name: /iniciar/i }));
    expect(onStart).toHaveBeenCalledWith('simples');
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('calls onStart with completo mode when mode is changed', () => {
    const onStart = vi.fn();
    renderSetup(onStart);
    fireEvent.change(screen.getByLabelText(/modo de simulado/i), {
      target: { value: 'completo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /iniciar/i }));
    expect(onStart).toHaveBeenCalledWith('completo');
  });

  it('switches UI language when language selector changes', () => {
    renderSetup();
    fireEvent.change(screen.getByLabelText(/idioma/i), { target: { value: 'en' } });
    expect(
      screen.getByRole('heading', { name: /japanese traffic rules quiz/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
  });

  it('renders a main landmark', () => {
    renderSetup();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('Start button has type="button"', () => {
    renderSetup();
    expect(screen.getByRole('button', { name: /iniciar/i })).toHaveAttribute('type', 'button');
  });
});
