'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ENARSI_TOPICS } from '@/data/enarsi';
import { DEFAULT_EMULATOR_CONFIG } from '@/lib/emulator';
import type {
  ConceptPerformance,
  QuizAttemptSummary,
  SectionMasteryStatus,
  SectionProgressRecord,
  TopicMasteryStatus,
} from '@/types/quiz';
import type { EmulatorConnectionConfig } from '@/types/topology';

const STORAGE_KEY = 'certopology-study-v2';
const LEGACY_STORAGE_KEY = 'certopology-study-v1';

export const MASTERY_THRESHOLD_PERCENT = 90;
const MAX_RECENT_QUESTION_IDS = 24;

export function scoreToSectionStatus(scorePercent: number): SectionMasteryStatus {
  if (scorePercent >= MASTERY_THRESHOLD_PERCENT) {
    return 'mastered';
  }
  if (scorePercent >= 50) {
    return 'partially-finished';
  }
  return 'unfinished';
}

const TOPIC_SECTION_IDS = new Map<string, string[]>(
  ENARSI_TOPICS.map((topic) => [topic.id, topic.sections.map((section) => section.id)])
);

interface PersistedStudyState {
  sectionProgress: Record<string, SectionProgressRecord>;
  conceptPerformance: Record<string, ConceptPerformance>;
  recentQuestionIdsByKey: Record<string, string[]>;
  bookmarkedTopicIds: string[];
  notesByTopic: Record<string, string>;
  quizAttempts: QuizAttemptSummary[];
  emulatorConfig: EmulatorConnectionConfig;
}

const DEFAULT_STUDY_STATE: PersistedStudyState = {
  sectionProgress: {},
  conceptPerformance: {},
  recentQuestionIdsByKey: {},
  bookmarkedTopicIds: [],
  notesByTopic: {},
  quizAttempts: [],
  emulatorConfig: DEFAULT_EMULATOR_CONFIG,
};

export interface TopicStatusSummary {
  status: TopicMasteryStatus;
  masteredSections: number;
  partialSections: number;
  unfinishedSections: number;
  totalSections: number;
  averageBestScore: number | null;
}

export interface CertProgressSummary {
  completed: number;
  total: number;
  percent: number;
  masteredCount: number;
  partialCount: number;
  unfinishedCount: number;
}

export interface StudyStoreContextValue {
  hydrated: boolean;
  masteredTopicIds: string[];
  completedTopicIds: string[];
  bookmarkedTopicIds: string[];
  notesByTopic: Record<string, string>;
  quizAttempts: QuizAttemptSummary[];
  sectionProgress: Record<string, SectionProgressRecord>;
  conceptPerformance: Record<string, ConceptPerformance>;
  emulatorConfig: EmulatorConnectionConfig;
  toggleTopicBookmarked: (topicId: string) => void;
  saveTopicNote: (topicId: string, note: string) => void;
  recordQuizAttempt: (attempt: QuizAttemptSummary) => void;
  setEmulatorConfig: (config: EmulatorConnectionConfig) => void;
  getSectionStatus: (sectionId: string) => SectionProgressRecord | null;
  getTopicStatus: (topicId: string, sectionIds?: string[]) => TopicStatusSummary;
  getWeakConcepts: (topicId?: string) => ConceptPerformance[];
  getRecentQuestionIds: (key: string) => string[];
  getTopicBestScore: (topicId: string) => number | null;
  getCertProgress: (topicIds: string[]) => CertProgressSummary;
  resetProgress: () => void;
}

const StudyStoreContext = createContext<StudyStoreContextValue | undefined>(
  undefined
);

function filterStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseStoredState(raw: string | null): PersistedStudyState | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedStudyState>;
    const recentQuestionIdsByKey: Record<string, string[]> = {};
    if (isPlainObject(parsed.recentQuestionIdsByKey)) {
      for (const [key, ids] of Object.entries(parsed.recentQuestionIdsByKey)) {
        recentQuestionIdsByKey[key] = filterStringArray(ids).slice(-MAX_RECENT_QUESTION_IDS);
      }
    }

    return {
      sectionProgress: isPlainObject(parsed.sectionProgress)
        ? (parsed.sectionProgress as Record<string, SectionProgressRecord>)
        : {},
      conceptPerformance: isPlainObject(parsed.conceptPerformance)
        ? (parsed.conceptPerformance as Record<string, ConceptPerformance>)
        : {},
      recentQuestionIdsByKey,
      bookmarkedTopicIds: filterStringArray(parsed.bookmarkedTopicIds),
      notesByTopic: isPlainObject(parsed.notesByTopic)
        ? (parsed.notesByTopic as Record<string, string>)
        : {},
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      emulatorConfig: isPlainObject(parsed.emulatorConfig)
        ? { ...DEFAULT_EMULATOR_CONFIG, ...parsed.emulatorConfig }
        : DEFAULT_EMULATOR_CONFIG,
    };
  } catch {
    return null;
  }
}

function migrateLegacyV1State(rawV1: string | null): PersistedStudyState {
  if (!rawV1) {
    return DEFAULT_STUDY_STATE;
  }

  try {
    const parsed = JSON.parse(rawV1) as {
      bookmarkedTopicIds?: unknown;
      notesByTopic?: unknown;
      emulatorConfig?: unknown;
    };
    return {
      ...DEFAULT_STUDY_STATE,
      bookmarkedTopicIds: filterStringArray(parsed.bookmarkedTopicIds),
      notesByTopic: isPlainObject(parsed.notesByTopic)
        ? (parsed.notesByTopic as Record<string, string>)
        : {},
      emulatorConfig: isPlainObject(parsed.emulatorConfig)
        ? {
            ...DEFAULT_EMULATOR_CONFIG,
            ...(parsed.emulatorConfig as Partial<EmulatorConnectionConfig>),
          }
        : DEFAULT_EMULATOR_CONFIG,
    };
  } catch {
    return DEFAULT_STUDY_STATE;
  }
}

function isStaticQuestionId(questionId: string): boolean {
  return (
    Boolean(questionId) &&
    !questionId.startsWith('dyn-') &&
    !questionId.startsWith('dynamic-')
  );
}

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<PersistedStudyState>(DEFAULT_STUDY_STATE);

  useEffect(() => {
    const v2Parsed = parseStoredState(window.localStorage.getItem(STORAGE_KEY));
    const loaded =
      v2Parsed ??
      migrateLegacyV1State(window.localStorage.getItem(LEGACY_STORAGE_KEY));
    setState(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private browsing write failures
    }
  }, [hydrated, state]);

  const masteredTopicIds = useMemo(() => {
    return ENARSI_TOPICS.filter(
      (topic) =>
        topic.sections.length > 0 &&
        topic.sections.every(
          (section) =>
            state.sectionProgress[section.id]?.status === 'mastered' &&
            (state.sectionProgress[section.id]?.bestScorePercent ?? 0) >=
              MASTERY_THRESHOLD_PERCENT
        )
    ).map((topic) => topic.id);
  }, [state.sectionProgress]);

  const toggleTopicBookmarked = useCallback((topicId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedTopicIds.includes(topicId);
      const bookmarkedTopicIds = exists
        ? prev.bookmarkedTopicIds.filter((id) => id !== topicId)
        : [...prev.bookmarkedTopicIds, topicId];
      return { ...prev, bookmarkedTopicIds };
    });
  }, []);

  const saveTopicNote = useCallback((topicId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      notesByTopic: {
        ...prev.notesByTopic,
        [topicId]: note,
      },
    }));
  }, []);

  const recordQuizAttempt = useCallback((attempt: QuizAttemptSummary) => {
    setState((prev) => {
      const quizAttempts = [attempt, ...prev.quizAttempts].slice(0, 100);

      let sectionProgress = prev.sectionProgress;
      if (attempt.sectionId) {
        const prevRecord = prev.sectionProgress[attempt.sectionId];
        const bestScorePercent = Math.max(
          prevRecord?.bestScorePercent ?? 0,
          attempt.scorePercent
        );
        const status = scoreToSectionStatus(bestScorePercent);
        sectionProgress = {
          ...prev.sectionProgress,
          [attempt.sectionId]: {
            sectionId: attempt.sectionId,
            topicId: attempt.topicId,
            bestScorePercent,
            lastScorePercent: attempt.scorePercent,
            attempts: (prevRecord?.attempts ?? 0) + 1,
            status,
            lastAttemptAt: attempt.timestamp,
          },
        };
      }

      let conceptPerformance = prev.conceptPerformance;
      let recentQuestionIdsByKey = prev.recentQuestionIdsByKey;

      if (attempt.questionResults && attempt.questionResults.length > 0) {
        const nextConceptPerformance = { ...prev.conceptPerformance };

        for (const result of attempt.questionResults) {
          const conceptTag = result.conceptTag || 'general';
          const key = `${result.topicId}::${conceptTag}`;
          const existing = nextConceptPerformance[key];
          const attempts = (existing?.attempts ?? 0) + 1;
          const correctCount =
            (existing?.correctCount ?? 0) + (result.correct ? 1 : 0);
          const missedCount =
            (existing?.missedCount ?? 0) + (result.correct ? 0 : 1);
          const lastScorePercent = Math.round((correctCount / attempts) * 100);

          nextConceptPerformance[key] = {
            key,
            topicId: result.topicId,
            sectionId: result.sectionId ?? existing?.sectionId,
            conceptTag,
            attempts,
            correctCount,
            missedCount,
            lastMissedAt: result.correct
              ? existing?.lastMissedAt
              : attempt.timestamp,
            lastScorePercent,
          };
        }
        conceptPerformance = nextConceptPerformance;

        const staticIds = attempt.questionResults
          .map((result) => result.questionId)
          .filter(isStaticQuestionId);
        if (staticIds.length > 0) {
          const recentKey = `${attempt.topicId}:${attempt.sectionId ?? 'all'}`;
          const prevRecent = prev.recentQuestionIdsByKey[recentKey] ?? [];
          const dedupedStatic = Array.from(new Set(staticIds));
          const mergedRecent = [
            ...prevRecent.filter((id) => !dedupedStatic.includes(id)),
            ...dedupedStatic,
          ].slice(-MAX_RECENT_QUESTION_IDS);
          recentQuestionIdsByKey = {
            ...prev.recentQuestionIdsByKey,
            [recentKey]: mergedRecent,
          };
        }
      }

      return {
        ...prev,
        quizAttempts,
        sectionProgress,
        conceptPerformance,
        recentQuestionIdsByKey,
      };
    });
  }, []);

  const setEmulatorConfig = useCallback((config: EmulatorConnectionConfig) => {
    setState((prev) => ({
      ...prev,
      emulatorConfig: config,
    }));
  }, []);

  const getSectionStatus = useCallback(
    (sectionId: string): SectionProgressRecord | null => {
      return state.sectionProgress[sectionId] ?? null;
    },
    [state.sectionProgress]
  );

  const getTopicStatus = useCallback(
    (topicId: string, sectionIds?: string[]): TopicStatusSummary => {
      const targetIds = sectionIds ?? TOPIC_SECTION_IDS.get(topicId) ?? [];
      const totalSections = targetIds.length;
      if (totalSections === 0) {
        return {
          status: 'not-started',
          masteredSections: 0,
          partialSections: 0,
          unfinishedSections: 0,
          totalSections: 0,
          averageBestScore: null,
        };
      }

      let masteredSections = 0;
      let partialSections = 0;
      let unfinishedSections = 0;
      let attemptedCount = 0;
      let bestScoreSum = 0;

      for (const secId of targetIds) {
        const record = state.sectionProgress[secId];
        if (!record || record.attempts === 0) {
          continue;
        }
        attemptedCount += 1;
        bestScoreSum += record.bestScorePercent;
        if (record.status === 'mastered') {
          masteredSections += 1;
        } else if (record.status === 'partially-finished') {
          partialSections += 1;
        } else {
          unfinishedSections += 1;
        }
      }

      let status: TopicMasteryStatus = 'not-started';
      if (masteredSections === totalSections) {
        status = 'mastered';
      } else if (masteredSections > 0 || partialSections > 0) {
        status = 'partially-finished';
      } else if (unfinishedSections > 0) {
        status = 'unfinished';
      }

      return {
        status,
        masteredSections,
        partialSections,
        unfinishedSections,
        totalSections,
        averageBestScore:
          attemptedCount > 0 ? Math.round(bestScoreSum / attemptedCount) : null,
      };
    },
    [state.sectionProgress]
  );

  const getWeakConcepts = useCallback(
    (topicId?: string): ConceptPerformance[] => {
      const items = Object.values(state.conceptPerformance).filter((item) => {
        if (topicId && item.topicId !== topicId) {
          return false;
        }
        if (item.missedCount <= 0) {
          return false;
        }
        const accuracy =
          item.attempts > 0 ? (item.correctCount / item.attempts) * 100 : 0;
        return (
          accuracy < MASTERY_THRESHOLD_PERCENT ||
          item.lastScorePercent < MASTERY_THRESHOLD_PERCENT
        );
      });

      return items.sort((a, b) => {
        if (b.missedCount !== a.missedCount) {
          return b.missedCount - a.missedCount;
        }
        const accA = a.attempts > 0 ? a.correctCount / a.attempts : 0;
        const accB = b.attempts > 0 ? b.correctCount / b.attempts : 0;
        return accA - accB;
      });
    },
    [state.conceptPerformance]
  );

  const getRecentQuestionIds = useCallback(
    (key: string): string[] => {
      return state.recentQuestionIdsByKey[key] ?? [];
    },
    [state.recentQuestionIdsByKey]
  );

  const getTopicBestScore = useCallback(
    (topicId: string): number | null => {
      const matching = state.quizAttempts.filter(
        (attempt) => attempt.topicId === topicId
      );
      if (matching.length === 0) {
        return null;
      }
      return Math.max(...matching.map((attempt) => attempt.scorePercent));
    },
    [state.quizAttempts]
  );

  const getCertProgress = useCallback(
    (topicIds: string[]): CertProgressSummary => {
      const total = topicIds.length;
      if (total === 0) {
        return {
          completed: 0,
          total: 0,
          percent: 0,
          masteredCount: 0,
          partialCount: 0,
          unfinishedCount: 0,
        };
      }

      let masteredCount = 0;
      let partialCount = 0;
      let unfinishedCount = 0;

      for (const topicId of topicIds) {
        const { status } = getTopicStatus(topicId);
        if (status === 'mastered') {
          masteredCount += 1;
        } else if (status === 'partially-finished') {
          partialCount += 1;
        } else if (status === 'unfinished') {
          unfinishedCount += 1;
        }
      }

      const completed = masteredCount;
      const percent = Math.round((completed / total) * 100);
      return {
        completed,
        total,
        percent,
        masteredCount,
        partialCount,
        unfinishedCount,
      };
    },
    [getTopicStatus]
  );

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      sectionProgress: {},
      conceptPerformance: {},
      recentQuestionIdsByKey: {},
      quizAttempts: [],
    }));
  }, []);

  const value = useMemo<StudyStoreContextValue>(
    () => ({
      hydrated,
      masteredTopicIds,
      completedTopicIds: masteredTopicIds,
      bookmarkedTopicIds: state.bookmarkedTopicIds,
      notesByTopic: state.notesByTopic,
      quizAttempts: state.quizAttempts,
      sectionProgress: state.sectionProgress,
      conceptPerformance: state.conceptPerformance,
      emulatorConfig: state.emulatorConfig,
      toggleTopicBookmarked,
      saveTopicNote,
      recordQuizAttempt,
      setEmulatorConfig,
      getSectionStatus,
      getTopicStatus,
      getWeakConcepts,
      getRecentQuestionIds,
      getTopicBestScore,
      getCertProgress,
      resetProgress,
    }),
    [
      hydrated,
      masteredTopicIds,
      state,
      toggleTopicBookmarked,
      saveTopicNote,
      recordQuizAttempt,
      setEmulatorConfig,
      getSectionStatus,
      getTopicStatus,
      getWeakConcepts,
      getRecentQuestionIds,
      getTopicBestScore,
      getCertProgress,
      resetProgress,
    ]
  );

  return (
    <StudyStoreContext.Provider value={value}>
      {children}
    </StudyStoreContext.Provider>
  );
}

export function useStudyStore(): StudyStoreContextValue {
  const ctx = useContext(StudyStoreContext);
  if (!ctx) {
    throw new Error('useStudyStore must be used within a StudyProvider');
  }
  return ctx;
}
