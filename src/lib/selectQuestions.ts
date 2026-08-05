import type { Question } from '../types/question';
import { QUIZ_SIZE } from './scoring';

export function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function groupBy<T>(arr: T[], key: keyof T): Record<string, T[]> {
  const map: Record<string, T[]> = {};
  arr.forEach((item) => {
    const k = String(item[key]);
    if (!map[k]) map[k] = [];
    map[k].push(item);
  });
  return map;
}

function proportions(items: Question[], key: keyof Question): Record<string, number> {
  const counts: Record<string, number> = {};
  items.forEach((q) => {
    const k = String(q[key]);
    counts[k] = (counts[k] || 0) + 1;
  });
  const n = items.length;
  const result: Record<string, number> = {};
  Object.keys(counts).forEach((k) => (result[k] = counts[k] / n));
  return result;
}

function largestRemainderQuotas(
  byChapter: Record<string, Question[]>,
  total: number,
): Record<string, number> {
  const chapters = Object.keys(byChapter);
  const bankSize = Object.values(byChapter).reduce((s, qs) => s + qs.length, 0);

  const exact = chapters.map((c) => ({
    chapter: c,
    value: (byChapter[c].length / bankSize) * total,
  }));

  const quotas: Record<string, number> = {};
  exact.forEach((e) => (quotas[e.chapter] = Math.floor(e.value)));

  const leftover = total - Object.values(quotas).reduce((a, b) => a + b, 0);

  exact
    .map((e) => ({ chapter: e.chapter, remainder: e.value - Math.floor(e.value) }))
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, leftover)
    .forEach((e) => quotas[e.chapter]++);

  // Guarantee at least 1 per chapter (edge case for very small chapters)
  chapters.forEach((c) => {
    if (quotas[c] === 0) {
      quotas[c] = 1;
      const biggest = Object.entries(quotas)
        .filter(([ch]) => ch !== c && quotas[ch] > 1)
        .sort((a, b) => b[1] - a[1])[0];
      if (biggest) quotas[biggest[0]]--;
    }
  });

  // Clamp to chapter size
  chapters.forEach((c) => {
    quotas[c] = Math.min(quotas[c], byChapter[c].length);
  });

  return quotas;
}

function sampleChapter(
  questions: Question[],
  quota: number,
  diffProp: Record<string, number>,
): Question[] {
  if (quota >= questions.length) return [...questions];

  const byDiff = groupBy(questions, 'nivelDificuldade');
  const selected: Question[] = [];

  const diffKeys = Object.keys(diffProp);
  const targets: Record<string, number> = {};

  diffKeys.forEach((d) => {
    const available = (byDiff[d] || []).length;
    targets[d] = Math.min(Math.floor(diffProp[d] * quota), available);
  });

  let allocated = Object.values(targets).reduce((a, b) => a + b, 0);
  const sortedByRemainder = diffKeys
    .map((d) => ({
      d,
      remainder: diffProp[d] * quota - Math.floor(diffProp[d] * quota),
      available: (byDiff[d] || []).length - targets[d],
    }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { d, available } of sortedByRemainder) {
    if (allocated >= quota) break;
    if (available > 0) {
      targets[d]++;
      allocated++;
    }
  }

  diffKeys.forEach((d) => {
    const pool = shuffleArray(byDiff[d] || []);
    selected.push(...pool.slice(0, targets[d]));
  });

  const usedIds = new Set(selected.map((q) => q.id));
  const leftover = shuffleArray(questions.filter((q) => !usedIds.has(q.id)));
  selected.push(...leftover.slice(0, quota - selected.length));

  return selected;
}

function isBalanced(
  selected: Question[],
  diffProp: Record<string, number>,
  typeProp: Record<string, number>,
  tolerance: number,
): boolean {
  const curDiff = proportions(selected, 'nivelDificuldade');
  const curType = proportions(selected, 'tipo');

  return (
    selected.length > 0 &&
    Object.keys(diffProp).every(
      (k) => Math.abs((curDiff[k] || 0) - diffProp[k]) <= tolerance,
    ) &&
    Object.keys(typeProp).every(
      (k) => Math.abs((curType[k] || 0) - typeProp[k]) <= tolerance,
    )
  );
}

function correctBalance(
  selected: Question[],
  bank: Question[],
  diffProp: Record<string, number>,
  typeProp: Record<string, number>,
): void {
  const TOLERANCE = 0.05;
  const MAX_ATTEMPTS = selected.length * 5;

  const selectedIds = new Set(selected.map((q) => q.id));
  const notSelectedByChapter: Record<string, Question[]> = {};
  bank
    .filter((q) => !selectedIds.has(q.id))
    .forEach((q) => {
      if (!notSelectedByChapter[q.capitulo]) notSelectedByChapter[q.capitulo] = [];
      notSelectedByChapter[q.capitulo].push(q);
    });

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (isBalanced(selected, diffProp, typeProp, TOLERANCE)) break;

    const removeIdx = Math.floor(Math.random() * selected.length);
    const toRemove = selected[removeIdx];
    const pool = notSelectedByChapter[toRemove.capitulo];

    if (!pool || pool.length === 0) continue;

    const addIdx = Math.floor(Math.random() * pool.length);
    const toAdd = pool[addIdx];

    selected[removeIdx] = toAdd;
    pool.splice(addIdx, 1);
    notSelectedByChapter[toRemove.capitulo].push(toRemove);
  }
}

export function selectQuestions(bank: Question[]): Question[] {
  if (bank.length < QUIZ_SIZE) {
    console.warn(
      `selectQuestions: bank has only ${bank.length} questions; returning all ${bank.length}`,
    );
    return shuffleArray(bank);
  }

  const diffProp = proportions(bank, 'nivelDificuldade');
  const typeProp = proportions(bank, 'tipo');

  const byChapter = groupBy(bank, 'capitulo');
  const quotas = largestRemainderQuotas(byChapter, QUIZ_SIZE);

  const selected: Question[] = [];
  for (const [chapter, questions] of Object.entries(byChapter)) {
    selected.push(...sampleChapter(shuffleArray(questions), quotas[chapter], diffProp));
  }

  correctBalance(selected, bank, diffProp, typeProp);

  return shuffleArray(selected);
}
