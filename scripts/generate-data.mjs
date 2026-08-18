#!/usr/bin/env node
/**
 * Generates src/data/questions.pt.json and src/data/questions.en.json from:
 *   - mock_test_regras_transito.json  (geral True/False questions, PT source)
 *   - signs_questions.json            (sign multiple-choice questions, PT+EN)
 *
 * EN translations for geral questions are read from the existing questions.en.json
 * (capitulo + pergunta only — all other fields come from the PT source).
 *
 * Run with: npm run generate-data
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// ── helpers ──────────────────────────────────────────────────────────────────

function read(rel) {
  return JSON.parse(readFileSync(join(root, rel), 'utf-8'));
}

function write(rel, data) {
  writeFileSync(join(root, rel), JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

/** Fisher-Yates shuffle on a copy of arr */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Returns a shuffled permutation of [0, 1, …, n-1] */
function shuffledIndices(n) {
  return shuffle(Array.from({ length: n }, (_, i) => i));
}

// ── normalisation maps ────────────────────────────────────────────────────────

const DIFF_MAP = {
  Fácil: 'Facil',
  Médio: 'Medio',
  Difícil: 'Dificil',
  Facil: 'Facil',
  Medio: 'Medio',
  Dificil: 'Dificil',
};

const TIPO_MAP = {
  Padrão: 'Padrao',
  Padrao: 'Padrao',
  Pegadinha: 'Pegadinha',
};

// capitulo label per sign type, per language
const CAPITULO = {
  pt: {
    regulatory: 'Sinalização de Regulamentação',
    auxiliary: 'Sinalização Auxiliar',
    informative: 'Sinalização de Indicação',
    warning: 'Sinalização de Advertência',
    horizontal: 'Sinalização Horizontal',
    police: 'Sinalização Policial',
  },
  en: {
    regulatory: 'Regulatory signs',
    auxiliary: 'Auxiliary signs',
    informative: 'Informative signs',
    warning: 'Warning signs',
    horizontal: 'Horizontal markings',
    police: 'Police signals',
  },
};

// Sign question IDs are offset to avoid collisions with geral IDs (which reach ~583)
const SIGN_ID_OFFSET = 10000;

// ── geral questions ───────────────────────────────────────────────────────────

const sourceData = read('mock_test_regras_transito.json');
const existingEn = read('src/data/questions.en.json');

const enByIdGeral = new Map(
  existingEn.filter((q) => q.categoria === 'geral').map((q) => [q.id, q]),
);

const geralSources = sourceData.perguntas.filter((p) => p.categoria === 'geral');

const geralPt = [];
const geralEn = [];
let geralSkipped = 0;

for (const src of geralSources) {
  const enQ = enByIdGeral.get(src.id);
  if (!enQ) {
    console.warn(`[geral] no EN translation for id=${src.id} — skipped`);
    geralSkipped++;
    continue;
  }

  const shared = {
    id: src.id,
    categoria: 'geral',
    paginaReferencia: src.pagina_referencia,
    respostaCorreta: src.resposta === 'Verdadeiro',
    nivelDificuldade: DIFF_MAP[src.nivel_dificuldade] ?? src.nivel_dificuldade,
    tipo: TIPO_MAP[src.tipo] ?? src.tipo,
  };

  geralPt.push({ ...shared, capitulo: src.capitulo, pergunta: src.pergunta });
  geralEn.push({ ...shared, capitulo: enQ.capitulo, pergunta: enQ.pergunta });
}

// ── sign questions ────────────────────────────────────────────────────────────

const signsData = read('signs_questions.json');
const signPt = [];
const signEn = [];
let signSkipped = 0;

for (const entry of signsData.signs_entries) {
  if (!Array.isArray(entry.answers_por) || !Array.isArray(entry.answers_en)) {
    console.warn(`[sign] missing answers for id=${entry.id} — skipped`);
    signSkipped++;
    continue;
  }

  // Same permutation applied to both PT and EN so respostaCorretaIndex is identical
  const perm = shuffledIndices(entry.answers_por.length);
  const respostaCorretaIndex = perm.indexOf(0); // correct was at index 0 in source

  const shared = {
    id: SIGN_ID_OFFSET + entry.id,
    categoria: 'sign',
    paginaReferencia: '',
    imageUrl: entry.reference,
    alternativas: null, // set per-language below
    respostaCorretaIndex,
    nivelDificuldade: 'Facil',
    tipo: 'Padrao',
  };

  signPt.push({
    ...shared,
    capitulo: CAPITULO.pt[entry.type] ?? entry.type,
    pergunta: signsData.question_por,
    alternativas: perm.map((i) => entry.answers_por[i]),
  });

  signEn.push({
    ...shared,
    capitulo: CAPITULO.en[entry.type] ?? entry.type,
    pergunta: signsData.question_en,
    alternativas: perm.map((i) => entry.answers_en[i]),
  });
}

// ── write output ──────────────────────────────────────────────────────────────

const ptOut = [...geralPt, ...signPt];
const enOut = [...geralEn, ...signEn];

write('src/data/questions.pt.json', ptOut);
write('src/data/questions.en.json', enOut);

console.log(`✓ geral:  ${geralPt.length} questions (${geralSkipped} skipped — no EN translation)`);
console.log(`✓ sign:   ${signPt.length} questions (${signSkipped} skipped — missing answers)`);
console.log(`✓ total:  ${ptOut.length} per language file`);
