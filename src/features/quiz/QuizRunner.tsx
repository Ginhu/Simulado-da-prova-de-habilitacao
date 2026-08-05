import { useState } from 'react';
import { useLanguage } from '../../lib/LanguageContext';
import signImages from '../../assets/signs/index';
import type { Question } from '../../types/question';
import type { QuizMode } from '../../lib/scoring';

interface QuizRunnerProps {
  questions: Question[];
  mode: QuizMode;
  onFinish: (answers: Map<number, boolean | null>) => void;
}

function formatStr(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (s, [k, v]) => s.replace(`{${k}}`, String(v)),
    template,
  );
}

function SignImage({ id }: { id: number }) {
  const [failed, setFailed] = useState(false);
  const src = signImages[id];

  if (!src || failed) {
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
      src={src}
      alt=""
      onError={() => setFailed(true)}
      className="mx-auto max-h-32 object-contain"
    />
  );
}

export function QuizRunner({ questions, onFinish }: QuizRunnerProps) {
  const { ui } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, boolean | null>>(new Map());

  const question = questions[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === questions.length - 1;

  function handleAnswer(value: boolean) {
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

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-lg p-6 sm:p-8 flex flex-col gap-6">
        <p
          className="text-sm text-gray-500 text-center"
          aria-live="polite"
          aria-atomic="true"
        >
          {formatStr(ui.quiz.progress, { current: currentIndex + 1, total: questions.length })}
        </p>

        {question.categoria === 'sign' && <SignImage id={question.id} />}

        <h1 className="text-lg font-medium text-gray-800 text-center">{question.pergunta}</h1>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => handleAnswer(true)}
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
            onClick={() => handleAnswer(false)}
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
