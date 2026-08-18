import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import type { Question, SignQuestion } from '../../types/question';
import type { QuizMode, UserAnswer } from '../../lib/scoring';

interface QuizRunnerProps {
  questions: Question[];
  mode: QuizMode;
  onFinish: (answers: Map<number, UserAnswer>) => void;
  onExit: () => void;
}

function formatStr(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), template);
}

function SignImage({ imageUrl }: { imageUrl: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        data-testid="sign-placeholder"
        className="mx-auto flex h-24 w-24 items-center justify-center rounded-lg bg-gray-100"
        aria-hidden="true"
      >
        <span className="text-4xl">🚦</span>
      </div>
    );
  }

  return (
    <img
      data-testid="sign-image"
      src={imageUrl}
      alt=""
      onError={() => setFailed(true)}
      className="mx-auto max-h-32 object-contain"
    />
  );
}

function SignAlternatives({
  question,
  selected,
  onSelect,
}: {
  question: SignQuestion;
  selected: UserAnswer;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {question.alternativas.map((alt, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i)}
          aria-pressed={selected === i}
          className={`w-full rounded-lg border-2 px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
            selected === i
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {alt}
        </button>
      ))}
    </div>
  );
}

export function QuizRunner({ questions, onFinish, onExit }: QuizRunnerProps) {
  const { ui } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, UserAnswer>>(new Map());

  const question = questions[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === questions.length - 1;

  function recordAnswer(value: boolean | number) {
    setAnswers((prev) => new Map(prev).set(question.id, value));
  }

  function handleFinishClick() {
    const unanswered = questions.filter((q) => answers.get(q.id) == null).length;
    if (unanswered > 0) {
      const msg = formatStr(ui.quiz.unansweredWarning, { count: unanswered });
      if (!window.confirm(msg)) return;
    }
    onFinish(answers);
  }

  function handleExitClick() {
    if (window.confirm(ui.quiz.exitWarning)) onExit();
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleExitClick}
            className="text-sm text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            {ui.quiz.exitButton}
          </button>
          <p className="text-sm text-gray-500" aria-live="polite" aria-atomic="true">
            {formatStr(ui.quiz.progress, { current: currentIndex + 1, total: questions.length })}
          </p>
          <div className="w-16" />
        </div>


        {question.categoria === 'sign' && <SignImage imageUrl={question.imageUrl} />}

        <h1 className="text-lg font-medium text-gray-800 text-center">{question.pergunta}</h1>

        {question.categoria === 'sign' ? (
          <SignAlternatives
            question={question}
            selected={answers.get(question.id) ?? null}
            onSelect={recordAnswer}
          />
        ) : (
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => recordAnswer(true)}
              aria-pressed={answers.get(question.id) === true}
              className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                answers.get(question.id) === true
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {ui.quiz.trueButton}
            </button>
            <button
              type="button"
              onClick={() => recordAnswer(false)}
              aria-pressed={answers.get(question.id) === false}
              className={`flex-1 rounded-lg border-2 py-3 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                answers.get(question.id) === false
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {ui.quiz.falseButton}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => i - 1)}
            disabled={isFirst}
            className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {ui.quiz.prevButton}
          </button>
          <div className="flex gap-2">
            {!isLast && (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                {ui.quiz.nextButton}
              </button>
            )}
            <button
              type="button"
              onClick={handleFinishClick}
              className="rounded-lg bg-gray-700 px-4 py-2 font-semibold text-white hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2"
            >
              {ui.quiz.finishButton}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
