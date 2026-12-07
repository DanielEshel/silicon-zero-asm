import type { QuestionCoreScope, QuestionScope, QuizQuestion, Topic } from '@/types';
import { ENARSI_TOPICS } from '@/data/enarsi';
import { ENARSI_QUESTIONS } from '@/data/enarsi/questions';
import { generateDynamicPool, generateDynamicQuestionsForTopic } from './dynamic-questions';

export interface BuildQuizOptions {
  certId: string;
  topicId?: string;
  topicIds?: string[];
  scope: QuestionScope;
  count?: number;
  shuffle?: boolean;
  excludeIds?: string[];
  includeDynamic?: boolean;
}

export interface BuildSectionQuizOptions {
  certId: string;
  topicId: string;
  sectionId: string;
  targetCount?: number;
  excludeIds?: string[];
}

const CORE_SCOPES: ReadonlySet<QuestionCoreScope> = new Set([
  'protocol-mechanics',
  'cli-commands',
  'cross-topic-interactions',
]);

const OPTION_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function isCoreScope(scope: QuestionScope): scope is QuestionCoreScope {
  return CORE_SCOPES.has(scope as QuestionCoreScope);
}

function getQuestionsByCert(certId: string): QuizQuestion[] {
  return ENARSI_QUESTIONS.filter((question) => question.certId === certId);
}

function getTopicsByCert(certId: string): Topic[] {
  return ENARSI_TOPICS.filter((topic) => topic.certId === certId);
}

function getRelatedTopicQuestions(
  certQuestions: QuizQuestion[],
  certTopics: Topic[],
  topicId: string
): QuizQuestion[] {
  const topic = certTopics.find((item) => item.id === topicId);
  const includedTopicIds = new Set<string>([topicId]);

  if (topic) {
    for (const relatedId of topic.relatedTopicIds) {
      includedTopicIds.add(relatedId);
    }
    for (const prereqId of topic.prerequisites) {
      includedTopicIds.add(prereqId);
    }
  }

  const seen = new Set<string>();
  const matched: QuizQuestion[] = [];

  for (const question of certQuestions) {
    const matchesTopic =
      includedTopicIds.has(question.topicId) ||
      Boolean(question.relatedTopicIds?.includes(topicId));

    if (matchesTopic && !seen.has(question.id)) {
      seen.add(question.id);
      matched.push(question);
    }
  }

  return matched;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Prioritizes unseen questions (not in excludeIds) while retaining seen questions as fallback.
 */
function prioritizeUnseen(
  pool: QuizQuestion[],
  excludeIds?: string[],
  shouldShuffle = true
): QuizQuestion[] {
  if (!excludeIds || excludeIds.length === 0) {
    return shouldShuffle ? shuffleArray(pool) : [...pool];
  }
  const excluded = new Set(excludeIds);
  const unseen = pool.filter((q) => !excluded.has(q.id));
  const seen = pool.filter((q) => excluded.has(q.id));
  return [
    ...(shouldShuffle ? shuffleArray(unseen) : unseen),
    ...(shouldShuffle ? shuffleArray(seen) : seen),
  ];
}

/**
 * Returns a copy of a QuizQuestion with randomized option order while keeping
 * sequential option IDs (a, b, c, d), correctOptionIds, and optionBreakdown accurate.
 */
export function shuffleOptions(question: QuizQuestion): QuizQuestion {
  if (question.options.length <= 1) {
    return { ...question };
  }

  const shuffledRaw = shuffleArray(question.options);
  const oldToNewId = new Map<string, string>();
  const remappedOptions = shuffledRaw.map((opt, index) => {
    const newId = OPTION_LETTERS[index] ?? opt.id;
    oldToNewId.set(opt.id, newId);
    return {
      id: newId,
      text: opt.text,
    };
  });

  const remappedCorrectIds = question.correctOptionIds.map(
    (oldId) => oldToNewId.get(oldId) ?? oldId
  );

  let remappedBreakdown: Record<string, string> | undefined;
  if (question.optionBreakdown) {
    remappedBreakdown = {};
    for (const [oldId, text] of Object.entries(question.optionBreakdown)) {
      const newId = oldToNewId.get(oldId) ?? oldId;
      remappedBreakdown[newId] = text;
    }
  }

  return {
    ...question,
    options: remappedOptions,
    correctOptionIds: remappedCorrectIds,
    ...(remappedBreakdown ? { optionBreakdown: remappedBreakdown } : {}),
  };
}

/**
 * Returns question counts per QuestionScope for a specific certification and topic.
 */
export function getScopeQuestionCounts(
  certId: string,
  topicId: string
): Record<QuestionScope, number> {
  const certQuestions = getQuestionsByCert(certId);
  const certTopics = getTopicsByCert(certId);
  const topicQuestions = certQuestions.filter((question) => question.topicId === topicId);

  return {
    'protocol-mechanics': topicQuestions.filter((q) => q.scope === 'protocol-mechanics').length,
    'cli-commands': topicQuestions.filter((q) => q.scope === 'cli-commands').length,
    'cross-topic-interactions': topicQuestions.filter(
      (q) => q.scope === 'cross-topic-interactions'
    ).length,
    'related-topics': getRelatedTopicQuestions(certQuestions, certTopics, topicId).length,
    all: topicQuestions.length,
  };
}

/**
 * Builds a scoped quiz from the question bank according to topic, scope, shuffle,
 * pool rotation (excludeIds), and dynamic procedural question injection.
 */
export function buildQuiz(options: BuildQuizOptions): QuizQuestion[] {
  const certQuestions = getQuestionsByCert(options.certId);
  const certTopics = getTopicsByCert(options.certId);
  let pool: QuizQuestion[];

  if (options.topicId) {
    if (options.scope === 'related-topics') {
      pool = getRelatedTopicQuestions(certQuestions, certTopics, options.topicId);
    } else if (options.scope === 'all') {
      pool = certQuestions.filter((q) => q.topicId === options.topicId);
    } else {
      pool = certQuestions.filter(
        (q) => q.topicId === options.topicId && q.scope === options.scope
      );
    }
  } else if (options.topicIds?.length) {
    const targetTopicIds = new Set(options.topicIds);

    if (options.scope === 'related-topics') {
      const seen = new Set<string>();
      pool = [];
      for (const id of targetTopicIds) {
        for (const question of getRelatedTopicQuestions(certQuestions, certTopics, id)) {
          if (!seen.has(question.id)) {
            seen.add(question.id);
            pool.push(question);
          }
        }
      }
    } else if (options.scope === 'all') {
      pool = certQuestions.filter((q) => targetTopicIds.has(q.topicId));
    } else {
      pool = certQuestions.filter(
        (q) => targetTopicIds.has(q.topicId) && q.scope === options.scope
      );
    }
  } else if (isCoreScope(options.scope)) {
    pool = certQuestions.filter((q) => q.scope === options.scope);
  } else {
    pool = [...certQuestions];
  }

  // Preserve exact deterministic static pool when shuffle === false (e.g., count probes)
  if (options.shuffle === false) {
    const deterministic = prioritizeUnseen(pool, options.excludeIds, false);
    if (typeof options.count === 'number' && options.count >= 0) {
      return deterministic.slice(0, options.count);
    }
    return deterministic;
  }

  const rotatedStatic = prioritizeUnseen(pool, options.excludeIds, true);

  // Inject fresh procedural dynamic questions on shuffled ENARSI quiz runs
  let combined = rotatedStatic;
  if (options.includeDynamic !== false && options.certId === 'ccnp-enarsi') {
    const scopeFilter = isCoreScope(options.scope) ? options.scope : undefined;
    const targetTopicIds = options.topicId
      ? [options.topicId]
      : options.topicIds?.length
        ? options.topicIds
        : certTopics.map((t) => t.id);

    const desiredTotal =
      typeof options.count === 'number' && options.count > 0
        ? options.count
        : rotatedStatic.length;
    const dynamicCount = Math.min(
      Math.max(2, Math.round(desiredTotal * 0.25)),
      6,
      Math.max(2, targetTopicIds.length * 2)
    );

    const dynamicQuestions = generateDynamicPool(targetTopicIds, dynamicCount, scopeFilter);

    if (dynamicQuestions.length > 0) {
      const staticSliceCount =
        typeof options.count === 'number' && options.count >= 0
          ? Math.max(0, options.count - dynamicQuestions.length)
          : rotatedStatic.length;

      combined = shuffleArray([
        ...rotatedStatic.slice(0, staticSliceCount),
        ...dynamicQuestions,
      ]);
    }
  }

  const sliced =
    typeof options.count === 'number' && options.count >= 0
      ? combined.slice(0, options.count)
      : combined;

  return sliced.map(shuffleOptions);
}

/**
 * Builds a thorough, dynamically changing Section Verification Quiz (default 10 questions,
 * so 90% mastery = 9/10 exact) combining:
 * 1. Curated static questions matching (topicId, sectionId), unseen first
 * 2. Fresh procedural dynamic questions generated for (topicId, sectionId)
 * 3. Remaining static questions from the same topicId to reach targetCount
 */
export function buildSectionVerificationQuiz(
  options: BuildSectionQuizOptions
): QuizQuestion[] {
  const targetCount = options.targetCount ?? 10;
  if (targetCount <= 0) return [];

  const certQuestions = getQuestionsByCert(options.certId);
  const topicQuestions = certQuestions.filter((q) => q.topicId === options.topicId);

  const sectionStatic = topicQuestions.filter((q) => q.sectionId === options.sectionId);
  const otherTopicStatic = topicQuestions.filter((q) => q.sectionId !== options.sectionId);

  const orderedSectionStatic = prioritizeUnseen(sectionStatic, options.excludeIds, true);
  const orderedOtherStatic = prioritizeUnseen(otherTopicStatic, options.excludeIds, true);

  // Target 3-4 fresh procedural questions on every section quiz attempt
  const dynamicTarget =
    options.certId === 'ccnp-enarsi'
      ? Math.min(4, Math.max(2, Math.floor(targetCount * 0.35)))
      : 0;
  const dynamicQuestions =
    dynamicTarget > 0
      ? generateDynamicQuestionsForTopic(options.topicId, options.sectionId, dynamicTarget)
      : [];

  const selected: QuizQuestion[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (q: QuizQuestion) => {
    if (!seenIds.has(q.id) && selected.length < targetCount) {
      seenIds.add(q.id);
      selected.push(q);
    }
  };

  // 1. Primary static section questions (reserve room for dynamic questions)
  const primaryStaticBudget = Math.max(1, targetCount - dynamicQuestions.length);
  for (const q of orderedSectionStatic) {
    if (selected.length >= primaryStaticBudget) break;
    pushUnique(q);
  }

  // 2. Fresh procedural dynamic questions
  for (const q of dynamicQuestions) {
    pushUnique(q);
  }

  // 3. Fill remaining slots up to targetCount from same-topic static questions
  for (const q of orderedOtherStatic) {
    if (selected.length >= targetCount) break;
    pushUnique(q);
  }

  // 4. Fallback if pool still short (e.g., extra dynamic questions)
  if (selected.length < targetCount && options.certId === 'ccnp-enarsi') {
    const extraDynamic = generateDynamicQuestionsForTopic(
      options.topicId,
      options.sectionId,
      targetCount - selected.length
    );
    for (const q of extraDynamic) {
      pushUnique(q);
    }
  }

  return shuffleArray(selected).map(shuffleOptions);
}

/**
 * Builds a targeted Weakness Drill Quiz focused on the student's missed (topicId, conceptTag) pairs,
 * mixing matching static questions with fresh procedural questions for those weak topics/concepts.
 */
export function buildWeaknessDrillQuiz(
  certId: string,
  weakConcepts: { topicId: string; conceptTag: string }[],
  targetCount = 10
): QuizQuestion[] {
  if (weakConcepts.length === 0 || targetCount <= 0) {
    return [];
  }

  const certQuestions = getQuestionsByCert(certId);
  const weakKeys = new Set(
    weakConcepts.map(
      (item) => `${item.topicId}::${item.conceptTag.trim().toLowerCase()}`
    )
  );
  const weakTopicIds = Array.from(new Set(weakConcepts.map((item) => item.topicId)));
  const weakTopicSet = new Set(weakTopicIds);

  const exactStaticMatches = shuffleArray(
    certQuestions.filter((q) => {
      const tag = (q.conceptTag ?? '').trim().toLowerCase();
      return weakKeys.has(`${q.topicId}::${tag}`);
    })
  );

  const relatedTopicStatic = shuffleArray(
    certQuestions.filter((q) => {
      const tag = (q.conceptTag ?? '').trim().toLowerCase();
      return weakTopicSet.has(q.topicId) && !weakKeys.has(`${q.topicId}::${tag}`);
    })
  );

  // Generate fresh procedural questions for the weak topics, prioritizing matching conceptTags
  const dynamicCandidates: QuizQuestion[] = [];
  if (certId === 'ccnp-enarsi') {
    for (const topicId of weakTopicIds) {
      dynamicCandidates.push(...generateDynamicQuestionsForTopic(topicId, undefined, 3));
    }
  }

  const exactDynamicMatches = shuffleArray(
    dynamicCandidates.filter((q) => {
      const tag = (q.conceptTag ?? '').trim().toLowerCase();
      return weakKeys.has(`${q.topicId}::${tag}`);
    })
  );
  const otherDynamic = shuffleArray(
    dynamicCandidates.filter((q) => {
      const tag = (q.conceptTag ?? '').trim().toLowerCase();
      return !weakKeys.has(`${q.topicId}::${tag}`);
    })
  );

  const selected: QuizQuestion[] = [];
  const seenIds = new Set<string>();
  const pushUnique = (q: QuizQuestion) => {
    if (!seenIds.has(q.id) && selected.length < targetCount) {
      seenIds.add(q.id);
      selected.push(q);
    }
  };

  // Interleave exact static matches and exact dynamic matches first
  const maxExactLen = Math.max(exactStaticMatches.length, exactDynamicMatches.length);
  for (let i = 0; i < maxExactLen && selected.length < targetCount; i += 1) {
    if (i < exactStaticMatches.length) pushUnique(exactStaticMatches[i]);
    if (i < exactDynamicMatches.length) pushUnique(exactDynamicMatches[i]);
  }

  // Fill remaining capacity with other dynamic/static questions in the weak topics
  for (const q of otherDynamic) {
    if (selected.length >= targetCount) break;
    pushUnique(q);
  }
  for (const q of relatedTopicStatic) {
    if (selected.length >= targetCount) break;
    pushUnique(q);
  }

  return shuffleArray(selected).map(shuffleOptions);
}

/**
 * Grades a question using order-independent, deduplicated exact set equality.
 */
export function gradeQuestion(question: QuizQuestion, selectedOptionIds: string[]): boolean {
  const selectedSet = new Set(selectedOptionIds);
  const correctSet = new Set(question.correctOptionIds);

  if (selectedSet.size !== correctSet.size) {
    return false;
  }

  for (const id of correctSet) {
    if (!selectedSet.has(id)) {
      return false;
    }
  }

  return true;
}
