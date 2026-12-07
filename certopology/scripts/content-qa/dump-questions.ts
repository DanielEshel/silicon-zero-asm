import fs from 'node:fs';
import path from 'node:path';
import {
  ENARSI_QUESTIONS,
  ENARSI_QUESTIONS_D1_D2,
  ENARSI_QUESTIONS_D3_D4,
  ENARSI_QUESTIONS_EXAM_BANK,
  ENARSI_QUESTIONS_EXPANDED,
} from '../../src/data/enarsi/questions';
import { TOPIC_TEMPLATE_REGISTRY } from '../../src/lib/dynamic-questions';

function parseOutDir(argv: string[]): string {
  for (const arg of argv) {
    if (arg.startsWith('--out-dir=')) {
      const val = arg.slice('--out-dir='.length).trim();
      if (val) return path.resolve(val);
    }
  }
  return '/tmp/enarsi-rewrite';
}

const outDir = parseOutDir(process.argv.slice(2));
const byTopicDir = path.join(outDir, 'questions-by-topic');
fs.mkdirSync(byTopicDir, { recursive: true });
fs.mkdirSync(path.join(outDir, 'remap'), { recursive: true });

const sourceById = new Map<string, string>();
for (const q of ENARSI_QUESTIONS_D1_D2) sourceById.set(q.id, 'questions-d1-d2.ts');
for (const q of ENARSI_QUESTIONS_D3_D4) sourceById.set(q.id, 'questions-d3-d4.ts');
for (const q of ENARSI_QUESTIONS_EXPANDED) sourceById.set(q.id, 'questions-expanded.ts');
for (const q of ENARSI_QUESTIONS_EXAM_BANK) sourceById.set(q.id, 'questions-exam-bank.ts');

const byTopic = new Map<
  string,
  Array<{
    id: string;
    sourceFile: string;
    currentSectionId: string;
    conceptTag: string;
    prompt: string;
  }>
>();

for (const q of ENARSI_QUESTIONS) {
  const list = byTopic.get(q.topicId) ?? [];
  list.push({
    id: q.id,
    sourceFile: sourceById.get(q.id) ?? 'unknown',
    currentSectionId: q.sectionId ?? '',
    conceptTag: q.conceptTag ?? '',
    prompt: q.prompt,
  });
  byTopic.set(q.topicId, list);
}

for (const [topicId, questions] of byTopic.entries()) {
  const outPath = path.join(byTopicDir, `${topicId}.json`);
  fs.writeFileSync(outPath, JSON.stringify(questions, null, 2) + '\n', 'utf-8');
}

const dynamicEntries: Array<{
  topicId: string;
  variantKey: string;
  sectionSlots: string[];
  conceptTag: string;
  promptFirstLine: string;
}> = [];

for (const [topicId, templates] of Object.entries(TOPIC_TEMPLATE_REGISTRY)) {
  const seenKeys = new Set<string>();
  for (const tpl of templates) {
    if (seenKeys.has(tpl.variantKey)) {
      throw new Error(`Duplicate variantKey "${tpl.variantKey}" in topic "${topicId}"`);
    }
    seenKeys.add(tpl.variantKey);
    const sample = tpl.generate(`${topicId}-${tpl.sectionSlots[0] ?? 's1'}`);
    dynamicEntries.push({
      topicId,
      variantKey: tpl.variantKey,
      sectionSlots: [...tpl.sectionSlots],
      conceptTag: sample.conceptTag ?? '',
      promptFirstLine: sample.prompt.split('\n')[0],
    });
  }
}

fs.writeFileSync(
  path.join(outDir, 'dynamic-templates.json'),
  JSON.stringify(dynamicEntries, null, 2) + '\n',
  'utf-8'
);

console.log(
  `Wrote ${byTopic.size} topic question files (${ENARSI_QUESTIONS.length} total questions) and ${dynamicEntries.length} dynamic templates into ${outDir}.`
);
