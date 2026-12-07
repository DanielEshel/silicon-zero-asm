import fs from 'node:fs';
import path from 'node:path';
import {
  ENARSI_QUESTIONS,
  ENARSI_QUESTIONS_D1_D2,
  ENARSI_QUESTIONS_D3_D4,
  ENARSI_QUESTIONS_EXAM_BANK,
  ENARSI_QUESTIONS_EXPANDED,
} from '../../src/data/enarsi/questions';
import { ENARSI_TOPICS } from '../../src/data/enarsi/index';
import { generateDynamicQuestionsForTopic } from '../../src/lib/dynamic-questions';
import type { QuizQuestion } from '../../src/types';

interface FlaggedEntry {
  id: string;
  pool: string;
  reasons: string[];
}

interface PoolStats {
  name: string;
  total: number;
  longestCorr: number;
  strictLongest: number;
  longestPct: number;
  avgRatio: number;
}

const GIVEAWAY_RE = /\b(because|since|so that|therefore|which ensures|which prevents|meaning that)\b/i;
const ARTIFACT_RE = /\b(no,\s*wait|wait:|todo|fixme)\b/i;
const LEAK_RE = /cliSnippet|optionBreakdown|\$cli|"\}\s*\]\s*\}/;

function parseArgs(argv: string[]) {
  let strict = false;
  let outFlagged: string | null = null;
  let exportCatalog: string | null = null;
  let dynamicPerTopic = 6;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict') {
      strict = true;
    } else if (arg === '--out-flagged' && argv[i + 1]) {
      outFlagged = argv[i + 1];
      i += 1;
    } else if (arg === '--export-catalog' && argv[i + 1]) {
      exportCatalog = argv[i + 1];
      i += 1;
    } else if (arg === '--dynamic-per-topic' && argv[i + 1]) {
      const parsed = Number(argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) {
        dynamicPerTopic = Math.floor(parsed);
      }
      i += 1;
    }
  }

  return { strict, outFlagged, exportCatalog, dynamicPerTopic };
}

function tokenize(text: string): Set<string> {
  const matches = text.toLowerCase().match(/[a-z0-9]{3,}/g);
  return new Set(matches ?? []);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const tok of a) {
    if (b.has(tok)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function validateAndMeasurePool(
  poolName: string,
  questions: QuizQuestion[],
  validTopicIds: Set<string>,
  validSectionIds: Set<string>,
  structuralErrors: string[],
  flagged: FlaggedEntry[]
): PoolStats {
  let longestCorr = 0;
  let strictLongest = 0;
  let sumRatio = 0;

  for (const q of questions) {
    if (!validTopicIds.has(q.topicId)) {
      structuralErrors.push(`${poolName} ${q.id}: invalid topicId "${q.topicId}"`);
    }
    if (!q.sectionId || !validSectionIds.has(q.sectionId)) {
      structuralErrors.push(`${poolName} ${q.id}: invalid sectionId "${q.sectionId ?? ''}"`);
    }
    if (!q.prompt.trim() || !q.explanation.trim()) {
      structuralErrors.push(`${poolName} ${q.id}: empty prompt or explanation`);
    }

    const optIds = new Set(q.options.map((o) => o.id));
    if (q.options.length < 4 || optIds.size !== q.options.length) {
      structuralErrors.push(`${poolName} ${q.id}: expected >=4 unique options`);
    }
    if (q.options.some((o) => !o.text.trim())) {
      structuralErrors.push(`${poolName} ${q.id}: empty option text`);
    }
    if (
      q.correctOptionIds.length === 0 ||
      q.correctOptionIds.some((id) => !optIds.has(id))
    ) {
      structuralErrors.push(`${poolName} ${q.id}: invalid correctOptionIds`);
    }
    if (q.format === 'multi-select' && q.correctOptionIds.length < 2) {
      structuralErrors.push(`${poolName} ${q.id}: multi-select needs >=2 correctOptionIds`);
    }
    if (q.format !== 'multi-select' && q.correctOptionIds.length !== 1) {
      structuralErrors.push(`${poolName} ${q.id}: ${q.format} needs exactly 1 correctOptionId`);
    }
    if (q.optionBreakdown) {
      const breakdownKeys = Object.keys(q.optionBreakdown);
      if (
        breakdownKeys.length !== optIds.size ||
        breakdownKeys.some((k) => !optIds.has(k))
      ) {
        structuralErrors.push(`${poolName} ${q.id}: optionBreakdown key mismatch`);
      }
    }

    const allTexts = [
      q.prompt,
      q.explanation,
      ...q.options.map((o) => o.text),
      ...Object.values(q.optionBreakdown ?? {}),
    ];
    for (const text of allTexts) {
      if (text.includes('\\"') || LEAK_RE.test(text)) {
        structuralErrors.push(`${poolName} ${q.id}: escape or JSON fragment leak detected`);
      }
    }
    if (ARTIFACT_RE.test(q.prompt) || ARTIFACT_RE.test(q.explanation)) {
      structuralErrors.push(`${poolName} ${q.id}: drafting artifact detected`);
    }

    // Length & wording bias metrics
    const corrSet = new Set(q.correctOptionIds);
    const lens = q.options.map((o) => ({ id: o.id, len: o.text.length, text: o.text }));
    const maxLen = Math.max(...lens.map((x) => x.len));
    const maxIds = lens.filter((x) => x.len === maxLen).map((x) => x.id);
    if (maxIds.some((id) => corrSet.has(id))) {
      longestCorr += 1;
    }
    if (maxIds.length === 1 && corrSet.has(maxIds[0])) {
      strictLongest += 1;
    }

    const corrLens = lens.filter((x) => corrSet.has(x.id)).map((x) => x.len);
    const wrongLens = lens.filter((x) => !corrSet.has(x.id)).map((x) => x.len);
    const avgC = corrLens.reduce((a, b) => a + b, 0) / Math.max(1, corrLens.length);
    const avgW = wrongLens.reduce((a, b) => a + b, 0) / Math.max(1, wrongLens.length);
    sumRatio += avgC / Math.max(1, avgW);

    const reasons: string[] = [];
    const maxC = Math.max(...corrLens);
    const maxW = Math.max(...wrongLens);
    if (maxC > 1.25 * maxW) {
      reasons.push(`max_corr(${maxC}) > 1.25*max_wrong(${maxW})`);
    }
    if (avgC > 1.3 * avgW) {
      reasons.push(`avg_corr(${avgC.toFixed(1)}) > 1.30*avg_wrong(${avgW.toFixed(1)})`);
    }
    const corrTexts = lens.filter((x) => corrSet.has(x.id)).map((x) => x.text);
    const wrongTexts = lens.filter((x) => !corrSet.has(x.id)).map((x) => x.text);
    if (
      corrTexts.some((t) => GIVEAWAY_RE.test(t)) &&
      !wrongTexts.some((t) => GIVEAWAY_RE.test(t))
    ) {
      reasons.push('giveaway_because_in_correct_only');
    }

    if (reasons.length > 0 && poolName !== 'ALL STATIC') {
      flagged.push({ id: q.id, pool: poolName, reasons });
    }
  }

  const total = questions.length;
  return {
    name: poolName,
    total,
    longestCorr,
    strictLongest,
    longestPct: total > 0 ? (100 * longestCorr) / total : 0,
    avgRatio: total > 0 ? sumRatio / total : 0,
  };
}

function main() {
  const { strict, outFlagged, exportCatalog, dynamicPerTopic } = parseArgs(process.argv.slice(2));

  const validTopicIds = new Set(ENARSI_TOPICS.map((t) => t.id));
  const validSectionIds = new Set(ENARSI_TOPICS.flatMap((t) => t.sections.map((s) => s.id)));

  const structuralErrors: string[] = [];
  const flagged: FlaggedEntry[] = [];

  // Duplicate ID check across static questions
  const seenIds = new Set<string>();
  for (const q of ENARSI_QUESTIONS) {
    if (seenIds.has(q.id)) {
      structuralErrors.push(`Duplicate static question ID: ${q.id}`);
    }
    seenIds.add(q.id);
  }

  // Same-topic prompt Jaccard duplicate check
  const tokenized = ENARSI_QUESTIONS.map((q) => ({
    id: q.id,
    topicId: q.topicId,
    tokens: tokenize(q.prompt),
  }));
  const jaccardDuplicates: Array<{ a: string; b: string; score: number }> = [];
  for (let i = 0; i < tokenized.length; i += 1) {
    for (let j = i + 1; j < tokenized.length; j += 1) {
      if (tokenized[i].topicId !== tokenized[j].topicId) continue;
      const score = jaccardSimilarity(tokenized[i].tokens, tokenized[j].tokens);
      if (score >= 0.65) {
        jaccardDuplicates.push({
          a: tokenized[i].id,
          b: tokenized[j].id,
          score: Number(score.toFixed(2)),
        });
      }
    }
  }
  for (const dup of jaccardDuplicates) {
    structuralErrors.push(
      `High prompt overlap (${dup.score}) within same topic: ${dup.a} <-> ${dup.b}`
    );
  }

  const normalizedById = new Map(ENARSI_QUESTIONS.map((q) => [q.id, q]));
  const mapNormalized = (list: QuizQuestion[]): QuizQuestion[] =>
    list.map((q) => normalizedById.get(q.id) ?? q);

  const pools: Array<[string, QuizQuestion[]]> = [
    ['d1-d2', mapNormalized(ENARSI_QUESTIONS_D1_D2)],
    ['d3-d4', mapNormalized(ENARSI_QUESTIONS_D3_D4)],
    ['expanded', mapNormalized(ENARSI_QUESTIONS_EXPANDED)],
    ['exam-bank', mapNormalized(ENARSI_QUESTIONS_EXAM_BANK)],
    ['ALL STATIC', ENARSI_QUESTIONS],
  ];

  // Dynamic sampling across all topics
  const dynamicSample: QuizQuestion[] = [];
  for (const topic of ENARSI_TOPICS) {
    const generated = generateDynamicQuestionsForTopic(topic.id, undefined, dynamicPerTopic);
    if (generated.length === 0) {
      structuralErrors.push(`No dynamic questions generated for topic "${topic.id}"`);
    }
    dynamicSample.push(...generated);
  }
  pools.push([`DYNAMIC (${dynamicSample.length})`, dynamicSample]);

  const statsList = pools.map(([name, qs]) =>
    validateAndMeasurePool(name, qs, validTopicIds, validSectionIds, structuralErrors, flagged)
  );

  console.log(`Static ENARSI questions: ${ENARSI_QUESTIONS.length} (${seenIds.size} unique IDs)`);
  for (const s of statsList) {
    const strictPct = s.total > 0 ? ((100 * s.strictLongest) / s.total).toFixed(1) : '0.0';
    console.log(
      `${s.name.padEnd(16)}: n=${String(s.total).padStart(3)} | longest_corr=${s.longestPct.toFixed(1).padStart(5)}% | strict_longest=${strictPct.padStart(5)}% | avg(c/w)=${s.avgRatio.toFixed(2)}`
    );
  }
  console.log(`Flagged bias/phrasing outliers: ${flagged.length}`);
  if (flagged.length > 0) {
    for (const item of flagged.slice(0, 15)) {
      console.log(`  - [${item.pool}] ${item.id}: ${item.reasons.join(', ')}`);
    }
    if (flagged.length > 15) {
      console.log(`  ... and ${flagged.length - 15} more`);
    }
  }

  if (outFlagged) {
    fs.mkdirSync(path.dirname(path.resolve(outFlagged)), { recursive: true });
    fs.writeFileSync(
      outFlagged,
      JSON.stringify({ flagged, jaccardDuplicates }, null, 2)
    );
    console.log(`Wrote flagged report to ${outFlagged}`);
  }

  if (exportCatalog) {
    fs.mkdirSync(path.dirname(path.resolve(exportCatalog)), { recursive: true });
    const catalog = ENARSI_QUESTIONS.map((q) => ({
      id: q.id,
      topicId: q.topicId,
      sectionId: q.sectionId,
      conceptTag: q.conceptTag,
      prompt: q.prompt,
    }));
    fs.writeFileSync(exportCatalog, JSON.stringify(catalog, null, 2));
    console.log(`Exported ${catalog.length} catalog entries to ${exportCatalog}`);
  }

  if (structuralErrors.length > 0) {
    console.error(`\nStructural validation errors (${structuralErrors.length}):`);
    for (const err of structuralErrors) {
      console.error(`  ERROR: ${err}`);
    }
    process.exit(1);
  }

  const highBiasPools = statsList.filter((s) => s.longestPct > 40);
  if (highBiasPools.length > 0) {
    const summary = highBiasPools
      .map((s) => `${s.name} (${s.longestPct.toFixed(1)}%)`)
      .join(', ');
    if (strict) {
      console.error(`\nStrict bias check failed (>40% longest_corr): ${summary}`);
      process.exit(1);
    } else {
      console.warn(`\nBias warning (>40% longest_corr): ${summary}`);
    }
  }

  console.log('Question QA validation passed.');
}

main();
