import { useLanguage } from '../../lib/LanguageContext';
import type { QuizResult, UserAnswer } from '../../lib/scoring';
import type { Question } from '../../types/question';

interface ResultsModalProps {
  result: QuizResult;
  onRetry: () => void;
  onNewQuiz: () => void;
}

function formatStr(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), template);
}

export function ResultsModal({ result, onRetry, onNewQuiz }: ResultsModalProps) {
  const { ui } = useLanguage();

  function getAnswerText(question: Question, answer: UserAnswer): string {
    if (answer === null || answer === undefined) return '—';
    if (question.categoria === 'geral') {
      return answer === true ? ui.results.answerTrue : ui.results.answerFalse;
    }
    if (typeof answer === 'number' && answer >= 0 && answer < question.alternativas.length) {
      return question.alternativas[answer];
    }
    return '—';
  }

  function getCorrectText(question: Question): string {
    if (question.categoria === 'geral') {
      return question.respostaCorreta ? ui.results.answerTrue : ui.results.answerFalse;
    }
    return question.alternativas[question.respostaCorretaIndex];
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-2xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="text-center flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-gray-800">
            {formatStr(ui.results.scoreLabel, { score: result.score, total: result.total })}
          </h1>
          <p
            className={`text-xl font-semibold ${result.passed ? 'text-green-600' : 'text-red-600'}`}
          >
            {result.passed ? ui.results.passLabel : ui.results.failLabel}
          </p>
          <p className="text-sm text-gray-500">
            {result.mode === 'simples'
              ? ui.results.passThresholdSimple
              : ui.results.passThresholdFull}
          </p>
        </div>

        {result.wrongQuestions.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-700 mb-3">
              {ui.results.wrongAnswersHeading}
            </h2>
            <div className="flex flex-col gap-3 max-h-96 overflow-y-auto pr-1">
              {result.wrongQuestions.map(({ question, userAnswer }) => (
                <div key={question.id} className="rounded-lg border border-gray-200 p-4">
                  <p className="mb-1 text-xs text-gray-500">
                    {question.capitulo}
                    {question.paginaReferencia &&
                      ` · ${ui.results.pageRef} ${question.paginaReferencia}`}
                    {` · ${question.nivelDificuldade} · ${question.tipo}`}
                  </p>
                  <p className="mb-2 text-sm text-gray-700">{question.pergunta}</p>
                  <div className="flex flex-col gap-1 text-sm sm:flex-row sm:gap-6">
                    <span className="text-red-600">
                      {ui.results.yourAnswer}: {getAnswerText(question, userAnswer)}
                    </span>
                    <span className="text-green-600">
                      {ui.results.correctAnswer}: {getCorrectText(question)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 rounded-lg border-2 border-blue-600 px-4 py-3 font-semibold text-blue-600 hover:bg-blue-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {ui.results.retryButton}
          </button>
          <button
            type="button"
            onClick={onNewQuiz}
            className="flex-1 rounded-lg bg-gray-700 px-4 py-3 font-semibold text-white hover:bg-gray-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2"
          >
            {ui.results.newQuizButton}
          </button>
        </div>
      </div>
    </main>
  );
}
