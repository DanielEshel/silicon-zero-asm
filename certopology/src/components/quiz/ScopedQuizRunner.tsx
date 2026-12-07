'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Filter,
  GitFork,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Terminal,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ExamDomainMeta } from '@/types/certification';
import type { Topic } from '@/types/curriculum';
import type {
  QuestionAttemptDetail,
  QuestionScope,
  QuizAttemptSummary,
  QuizQuestion,
} from '@/types/quiz';
import {
  buildQuiz,
  buildSectionVerificationQuiz,
  buildWeaknessDrillQuiz,
  getScopeQuestionCounts,
  gradeQuestion,
} from '@/lib/quiz-engine';
import { MASTERY_THRESHOLD_PERCENT, useStudyStore } from '@/lib/store';
import {
  cn,
  formatDuration,
  getDifficultyBadgeClasses,
} from '@/lib/utils';

export interface ScopedQuizRunnerProps {
  certId: string;
  topicId?: string;
  topicTitle?: string;
  topics?: Topic[];
  domains?: ExamDomainMeta[];
  initialScope?: QuestionScope;
  verificationSectionId?: string;
  verificationSectionTitle?: string;
  weaknessDrillTargets?: { topicId: string; conceptTag: string }[];
  autoStart?: boolean;
  onComplete?: (summary: QuizAttemptSummary) => void;
  onReturnToLesson?: () => void;
}

type QuizMode = 'study' | 'exam';
type QuizPhase = 'setup' | 'active' | 'results';

interface ScopeCardMeta {
  scope: QuestionScope;
  title: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SCOPE_CARDS: ScopeCardMeta[] = [
  {
    scope: 'protocol-mechanics',
    title: 'Protocol Mechanics & Internals',
    description:
      'Timers, state machines, LSA/packet behavior, and path selection rules.',
    Icon: Cpu,
  },
  {
    scope: 'cli-commands',
    title: 'CLI & Command Syntax',
    description:
      'IOS-XE configurations, show/debug output interpretation, and syntax.',
    Icon: Terminal,
  },
  {
    scope: 'cross-topic-interactions',
    title: 'Cross-Subject Interactions',
    description:
      'Redistribution boundaries, VRFs, DMVPN overlays, and security couplings.',
    Icon: GitFork,
  },
  {
    scope: 'related-topics',
    title: 'Related Subject Cluster',
    description:
      'Pulls across this subject plus its prerequisites and tightly coupled topics.',
    Icon: Layers,
  },
  {
    scope: 'all',
    title: 'Full Subject Mix',
    description:
      'Comprehensive mix of mechanics, CLI analysis, and cross-topic scenarios.',
    Icon: Sparkles,
  },
];

function formatScopeLabel(scope: QuestionScope): string {
  switch (scope) {
    case 'protocol-mechanics':
      return 'Protocol Mechanics';
    case 'cli-commands':
      return 'CLI & Commands';
    case 'cross-topic-interactions':
      return 'Cross-Subject';
    case 'related-topics':
      return 'Related Cluster';
    case 'all':
    default:
      return 'Full Mix';
  }
}

export function ScopedQuizRunner({
  certId,
  topicId,
  topicTitle,
  topics = [],
  domains = [],
  initialScope = 'all',
  verificationSectionId,
  verificationSectionTitle,
  weaknessDrillTargets,
  autoStart = false,
  onComplete,
  onReturnToLesson,
}: ScopedQuizRunnerProps) {
  const {
    recordQuizAttempt,
    getTopicBestScore,
    getSectionStatus,
    getRecentQuestionIds,
    hydrated,
  } = useStudyStore();

  const isSectionVerification = Boolean(verificationSectionId && topicId);
  const isWeaknessDrill =
    !isSectionVerification &&
    Boolean(weaknessDrillTargets && weaknessDrillTargets.length > 0);
  const isSingleTopic = Boolean(topicId);

  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(() =>
    topics.map((t) => t.id)
  );
  const [scope, setScope] = useState<QuestionScope>(initialScope);
  const [mode, setMode] = useState<QuizMode>('study');
  const [questionLimit, setQuestionLimit] = useState<number>(
    isSingleTopic ? 0 : 15
  );
  const [showTopicPicker, setShowTopicPicker] = useState(false);

  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersById, setAnswersById] = useState<Record<string, string[]>>({});
  const [checkedById, setCheckedById] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastAttemptSummary, setLastAttemptSummary] =
    useState<QuizAttemptSummary | null>(null);

  const autoStartedKeyRef = useRef<string | null>(null);

  // Sync selectedTopicIds if topics prop arrives
  useEffect(() => {
    if (!isSingleTopic && topics.length > 0 && selectedTopicIds.length === 0) {
      setSelectedTopicIds(topics.map((t) => t.id));
    }
  }, [isSingleTopic, topics, selectedTopicIds.length]);

  // Live timer only during active quiz
  useEffect(() => {
    if (phase !== 'active') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  const scopeCounts = useMemo<Record<QuestionScope, number>>(() => {
    if (topicId) {
      return getScopeQuestionCounts(certId, topicId);
    }
    const ids =
      selectedTopicIds.length > 0
        ? selectedTopicIds
        : topics.map((t) => t.id);
    if (ids.length === 0) {
      return {
        'protocol-mechanics': 0,
        'cli-commands': 0,
        'cross-topic-interactions': 0,
        'related-topics': 0,
        all: 0,
      };
    }
    return {
      'protocol-mechanics': buildQuiz({
        certId,
        topicIds: ids,
        scope: 'protocol-mechanics',
        shuffle: false,
      }).length,
      'cli-commands': buildQuiz({
        certId,
        topicIds: ids,
        scope: 'cli-commands',
        shuffle: false,
      }).length,
      'cross-topic-interactions': buildQuiz({
        certId,
        topicIds: ids,
        scope: 'cross-topic-interactions',
        shuffle: false,
      }).length,
      'related-topics': buildQuiz({
        certId,
        topicIds: ids,
        scope: 'related-topics',
        shuffle: false,
      }).length,
      all: buildQuiz({
        certId,
        topicIds: ids,
        scope: 'all',
        shuffle: false,
      }).length,
    };
  }, [certId, topicId, selectedTopicIds, topics]);

  const availableCount = scopeCounts[scope] ?? 0;
  const bestScore = hydrated && topicId ? getTopicBestScore(topicId) : null;
  const sectionRecord =
    hydrated && verificationSectionId
      ? getSectionStatus(verificationSectionId)
      : null;

  const launchBuiltQuiz = useCallback((built: QuizQuestion[]) => {
    if (built.length === 0) return;
    setQuestions(built);
    setCurrentIndex(0);
    setAnswersById({});
    setCheckedById({});
    setElapsedSeconds(0);
    setLastAttemptSummary(null);
    setPhase('active');
  }, []);

  const handleStartQuiz = useCallback(
    (extraExcludeIds: string[] = []) => {
      if (isSectionVerification && verificationSectionId && topicId) {
        const recentKey = `${topicId}:${verificationSectionId}`;
        const excludeIds = Array.from(
          new Set([...getRecentQuestionIds(recentKey), ...extraExcludeIds])
        );
        const built = buildSectionVerificationQuiz({
          certId,
          topicId,
          sectionId: verificationSectionId,
          targetCount: 10,
          excludeIds,
        });
        launchBuiltQuiz(built);
        return;
      }

      if (isWeaknessDrill && weaknessDrillTargets) {
        const built = buildWeaknessDrillQuiz(
          certId,
          weaknessDrillTargets,
          10
        );
        launchBuiltQuiz(built);
        return;
      }

      const recentKey = topicId ? `${topicId}:all` : `${certId}:custom`;
      const excludeIds = Array.from(
        new Set([...getRecentQuestionIds(recentKey), ...extraExcludeIds])
      );
      const built = buildQuiz({
        certId,
        topicId,
        topicIds: topicId ? undefined : selectedTopicIds,
        scope,
        count: questionLimit > 0 ? questionLimit : undefined,
        shuffle: true,
        includeDynamic: true,
        excludeIds,
      });
      launchBuiltQuiz(built);
    },
    [
      isSectionVerification,
      verificationSectionId,
      topicId,
      isWeaknessDrill,
      weaknessDrillTargets,
      certId,
      selectedTopicIds,
      scope,
      questionLimit,
      getRecentQuestionIds,
      launchBuiltQuiz,
    ]
  );

  // Auto-start support for section verification & weakness drills
  const drillKey = useMemo(
    () =>
      (weaknessDrillTargets ?? [])
        .map((t) => `${t.topicId}:${t.conceptTag}`)
        .sort()
        .join('|'),
    [weaknessDrillTargets]
  );

  useEffect(() => {
    if (!autoStart) {
      autoStartedKeyRef.current = null;
      return;
    }
    const launchKey = `${certId}::${topicId ?? ''}::${verificationSectionId ?? ''}::${drillKey}`;
    if (autoStartedKeyRef.current === launchKey) return;
    autoStartedKeyRef.current = launchKey;
    handleStartQuiz();
  }, [autoStart, certId, topicId, verificationSectionId, drillKey, handleStartQuiz]);

  const handleRetakeFreshPool = () => {
    const currentStaticIds = questions
      .filter((q) => !q.isDynamic)
      .map((q) => q.id);
    handleStartQuiz(currentStaticIds);
  };

  const toggleDomainSelection = (domain: ExamDomainMeta) => {
    const domainIds = domain.topicIds.filter((id) =>
      topics.some((t) => t.id === id)
    );
    const allSelected = domainIds.every((id) => selectedTopicIds.includes(id));
    if (allSelected) {
      setSelectedTopicIds((prev) => prev.filter((id) => !domainIds.includes(id)));
    } else {
      setSelectedTopicIds((prev) => Array.from(new Set([...prev, ...domainIds])));
    }
  };

  const toggleSingleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const currentQuestion = questions[currentIndex];
  const currentSelected = currentQuestion
    ? answersById[currentQuestion.id] ?? []
    : [];
  const isCurrentChecked = currentQuestion
    ? Boolean(checkedById[currentQuestion.id])
    : false;

  const handleSelectOption = (question: QuizQuestion, optionId: string) => {
    if (mode === 'study' && checkedById[question.id]) return;

    const isMulti =
      question.format === 'multi-select' ||
      question.correctOptionIds.length > 1;

    setAnswersById((prev) => {
      const existing = prev[question.id] ?? [];
      if (isMulti) {
        const next = existing.includes(optionId)
          ? existing.filter((id) => id !== optionId)
          : [...existing, optionId];
        return { ...prev, [question.id]: next };
      }
      return { ...prev, [question.id]: [optionId] };
    });
  };

  const handleCheckCurrent = () => {
    if (!currentQuestion) return;
    setCheckedById((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleFinishQuiz = () => {
    const total = questions.length;
    const questionResults: QuestionAttemptDetail[] = questions.map((q) => ({
      questionId: q.id,
      topicId: q.topicId,
      sectionId: q.sectionId ?? verificationSectionId,
      conceptTag: q.conceptTag ?? q.scope,
      correct: gradeQuestion(q, answersById[q.id] ?? []),
    }));

    const correctCount = questionResults.filter((r) => r.correct).length;
    const scorePercent =
      total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const passedMastery = scorePercent >= MASTERY_THRESHOLD_PERCENT;
    const missedConcepts = Array.from(
      new Set(
        questionResults.filter((r) => !r.correct).map((r) => r.conceptTag)
      )
    );

    const summary: QuizAttemptSummary = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      certId,
      topicId:
        topicId ??
        weaknessDrillTargets?.[0]?.topicId ??
        'custom-exam',
      ...(verificationSectionId ? { sectionId: verificationSectionId } : {}),
      scope: isSectionVerification || isWeaknessDrill ? 'all' : scope,
      timestamp: Date.now(),
      totalQuestions: total,
      correctCount,
      durationSeconds: elapsedSeconds,
      scorePercent,
      passedMastery,
      missedConcepts,
      questionResults,
    };

    recordQuizAttempt(summary);
    setLastAttemptSummary(summary);
    onComplete?.(summary);
    setPhase('results');
  };

  const dynamicQuestionCount = useMemo(
    () => questions.filter((q) => q.isDynamic).length,
    [questions]
  );

  // =========================================================================
  // PHASE 1: SETUP / SCOPE SELECTOR
  // =========================================================================
  if (phase === 'setup') {
    if (isSectionVerification) {
      return (
        <div className="space-y-6">
          <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm dark:border-blue-900/60 dark:bg-zinc-900/70">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  <Target className="h-4 w-4" />
                  <span>
                    Section Verification · {MASTERY_THRESHOLD_PERCENT}%+ Required to Master
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-semibold normal-case text-violet-700 dark:text-violet-300">
                    <Sparkles className="h-3 w-3" />
                    Dynamic Pool (10 Questions)
                  </span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {verificationSectionTitle ?? verificationSectionId}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {topicTitle ? `${topicTitle} — ` : ''}
                  Score at least {MASTERY_THRESHOLD_PERCENT}% (9/10) on this freshly synthesized pool to mark this section Mastered and unlock cumulative labs.
                </p>
              </div>

              {sectionRecord && sectionRecord.attempts > 0 && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                  <span className="block text-zinc-500 dark:text-zinc-400">
                    Current Best
                  </span>
                  <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {sectionRecord.bestScorePercent}% ({sectionRecord.attempts}{' '}
                    {sectionRecord.attempts === 1 ? 'try' : 'tries'})
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('study')}
                className={cn(
                  'rounded-lg border p-3.5 text-left transition-all',
                  mode === 'study'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-200 bg-zinc-50/60 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/40'
                )}
              >
                <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Study Grading
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Verify each question immediately with full RFC & CLI explanations
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={cn(
                  'rounded-lg border p-3.5 text-left transition-all',
                  mode === 'exam'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-200 bg-zinc-50/60 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/40'
                )}
              >
                <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Exam Grading
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Answer all 10 questions under timer and grade at completion
                </span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              {onReturnToLesson ? (
                <button
                  type="button"
                  onClick={onReturnToLesson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Section
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => handleStartQuiz()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                <Play className="h-4 w-4" />
                Start 10-Question Verification
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (isWeaknessDrill && weaknessDrillTargets) {
      return (
        <div className="space-y-6">
          <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/60 dark:bg-zinc-900/70">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <Zap className="h-4 w-4" />
                <span>Targeted Weakness Drill</span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Remediate Missed Engineering Concepts
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Generates a focused 10-question drill across your weak concept tags, combining curated items and freshly parameterized scenarios.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {weaknessDrillTargets.map((t, idx) => (
                <span
                  key={`${t.topicId}-${t.conceptTag}-${idx}`}
                  className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {t.conceptTag}
                </span>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              {onReturnToLesson ? (
                <button
                  type="button"
                  onClick={onReturnToLesson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Lesson
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => handleStartQuiz()}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700"
              >
                <Play className="h-4 w-4" />
                Start Weakness Drill (10 Qs)
              </button>
            </div>
          </div>
        </div>
      );
    }

    const visibleScopeCards = isSingleTopic
      ? SCOPE_CARDS
      : SCOPE_CARDS.filter((c) => c.scope !== 'related-topics');

    return (
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <BookOpenCheck className="h-4 w-4" />
                <span>
                  {isSingleTopic
                    ? `Scoped Assessment • ${topicTitle ?? topicId}`
                    : 'Custom Certification Exam Builder'}
                </span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Configure Your Quiz Scope & Mode
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {isSingleTopic
                  ? 'Isolate protocol internals, CLI verification, cross-subject interactions, or related topic clusters with dynamic procedural questions.'
                  : 'Filter across exam domains, specific subjects, and question scopes to simulate targeted exam scenarios.'}
              </p>
            </div>

            {bestScore !== null && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div className="text-xs">
                  <span className="block text-zinc-500 dark:text-zinc-400">
                    Best Subject Score
                  </span>
                  <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    {bestScore}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Multi-Topic Domain & Subject Selector */}
          {!isSingleTopic && topics.length > 0 && (
            <div className="mt-5 border-t border-zinc-100 pt-5 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-zinc-500" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    Included Domains & Subjects ({selectedTopicIds.length}/
                    {topics.length})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicIds(topics.map((t) => t.id))}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    Select all
                  </button>
                  <span className="text-zinc-300 dark:text-zinc-700">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedTopicIds([])}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTopicPicker((prev) => !prev)}
                    className="ml-2 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    {showTopicPicker ? 'Hide subjects' : 'Pick subjects'}
                  </button>
                </div>
              </div>

              {/* Domain Quick Pills */}
              {domains.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {domains.map((domain) => {
                    const validIds = domain.topicIds.filter((id) =>
                      topics.some((t) => t.id === id)
                    );
                    if (validIds.length === 0) return null;
                    const selectedCount = validIds.filter((id) =>
                      selectedTopicIds.includes(id)
                    ).length;
                    const isFull = selectedCount === validIds.length;
                    const isPartial = selectedCount > 0 && !isFull;

                    return (
                      <button
                        key={domain.id}
                        type="button"
                        onClick={() => toggleDomainSelection(domain)}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                          isFull
                            ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500'
                            : isPartial
                              ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400'
                        )}
                      >
                        <span className="font-mono text-[11px] opacity-80">
                          {domain.number}
                        </span>
                        <span>{domain.title}</span>
                        <span className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/10">
                          {selectedCount}/{validIds.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Granular Subject Checkboxes */}
              {showTopicPicker && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {topics.map((t) => {
                    const checked = selectedTopicIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleSingleTopic(t.id)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors',
                          checked
                            ? 'border-blue-500/60 bg-blue-50/70 text-zinc-900 dark:border-blue-500/50 dark:bg-blue-950/30 dark:text-zinc-100'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-400'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            checked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-zinc-300 dark:border-zinc-700'
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate font-medium">
                          <span className="mr-1.5 font-mono text-[11px] text-zinc-400">
                            {t.blueprintCode}
                          </span>
                          {t.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Scope Selection Cards */}
        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            1. Select Question Scope
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleScopeCards.map((card) => {
              const count = scopeCounts[card.scope] ?? 0;
              const isSelected = scope === card.scope;
              const disabled = count === 0;
              return (
                <button
                  key={card.scope}
                  type="button"
                  disabled={disabled}
                  onClick={() => setScope(card.scope)}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-4 text-left transition-all',
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700',
                    disabled && 'cursor-not-allowed opacity-50'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-lg',
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                        )}
                      >
                        <card.Icon className="h-4 w-4" />
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold',
                          isSelected
                            ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                        )}
                      >
                        {count} {count === 1 ? 'Q' : 'Qs'}
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {card.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {card.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode & Question Count */}
        <div className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 md:grid-cols-2">
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              2. Assessment Mode
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('study')}
                className={cn(
                  'rounded-lg border p-3 text-left transition-all',
                  mode === 'study'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-200 bg-zinc-50/60 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/40'
                )}
              >
                <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Study Mode
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Check each answer immediately with RFC & CLI explanations
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={cn(
                  'rounded-lg border p-3 text-left transition-all',
                  mode === 'exam'
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-200 bg-zinc-50/60 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/40'
                )}
              >
                <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Exam Mode
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Answer all questions under timer, grade at completion
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                3. Question Count
              </h3>
              <div className="flex flex-wrap gap-2">
                {(isSingleTopic ? [5, 10, 0] : [10, 15, 25, 0]).map(
                  (limit) => {
                    const label =
                      limit === 0 ? `All (${availableCount})` : `${limit} Qs`;
                    const isActive = questionLimit === limit;
                    return (
                      <button
                        key={limit}
                        type="button"
                        onClick={() => setQuestionLimit(limit)}
                        className={cn(
                          'rounded-lg border px-3.5 py-2 font-mono text-xs font-medium transition-colors',
                          isActive
                            ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300'
                        )}
                      >
                        {label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end">
              <button
                type="button"
                disabled={availableCount === 0}
                onClick={() => handleStartQuiz()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Play className="h-4 w-4" />
                Start {mode === 'study' ? 'Study Session' : 'Timed Exam'} (
                {questionLimit > 0
                  ? Math.min(questionLimit, availableCount)
                  : availableCount}{' '}
                Questions)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: RESULTS & BREAKDOWN
  // =========================================================================
  if (phase === 'results') {
    const total = questions.length;
    const correctCount =
      lastAttemptSummary?.correctCount ??
      questions.reduce(
        (sum, q) => sum + (gradeQuestion(q, answersById[q.id] ?? []) ? 1 : 0),
        0
      );
    const scorePercent =
      lastAttemptSummary?.scorePercent ??
      (total > 0 ? Math.round((correctCount / total) * 100) : 0);

    const missedConcepts =
      lastAttemptSummary?.missedConcepts ??
      Array.from(
        new Set(
          questions
            .filter((q) => !gradeQuestion(q, answersById[q.id] ?? []))
            .map((q) => q.conceptTag ?? q.scope)
        )
      );

    const isMastered = scorePercent >= MASTERY_THRESHOLD_PERCENT;
    const isPartial = scorePercent >= 50 && scorePercent < MASTERY_THRESHOLD_PERCENT;

    return (
      <div className="space-y-6">
        {/* Outcome Banner */}
        <div
          className={cn(
            'rounded-xl border p-6 shadow-sm',
            isSectionVerification
              ? isMastered
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                : isPartial
                  ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                  : 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30'
              : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/70'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2">
              {isSectionVerification ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                    isMastered
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      : isPartial
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-200'
                  )}
                >
                  {isMastered ? (
                    <Award className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {isMastered
                    ? 'Section Mastered'
                    : isPartial
                      ? 'Partially Finished'
                      : 'Unfinished'}
                </span>
              ) : (
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                    scorePercent >= 80
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : scorePercent >= 60
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  )}
                >
                  <Award className="h-3.5 w-3.5" />
                  {isWeaknessDrill
                    ? 'Weakness Drill Complete'
                    : scorePercent >= 90
                      ? 'Exam-Ready Mastery (90%+)'
                      : scorePercent >= 60
                        ? 'Solid Foundation — Review Misses'
                        : 'Needs Focused Deep Dive'}
                </span>
              )}

              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {scorePercent}% ({correctCount} of {total} correct)
              </h2>

              {isSectionVerification ? (
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {isMastered
                    ? `>= ${MASTERY_THRESHOLD_PERCENT}% threshold met — progress updated and cumulative lab modules unlocked!`
                    : isPartial
                      ? `Scored ${scorePercent}% — ${MASTERY_THRESHOLD_PERCENT}%+ required to master this section.`
                      : `Scored ${scorePercent}% — Review the missed concepts below before retaking.`}
                </p>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Scope:{' '}
                  {isWeaknessDrill
                    ? 'Targeted Weakness Drill'
                    : formatScopeLabel(scope)}{' '}
                  • Mode: {mode === 'study' ? 'Study Mode' : 'Exam Mode'} •
                  Duration: {formatDuration(elapsedSeconds)}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onReturnToLesson && (
                <button
                  type="button"
                  onClick={onReturnToLesson}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Return to Lesson Section
                </button>
              )}
              <button
                type="button"
                onClick={handleRetakeFreshPool}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isSectionVerification
                  ? 'Retake Fresh Dynamic Pool'
                  : isWeaknessDrill
                    ? 'Drill Again'
                    : 'Retake Scope'}
              </button>
              {!isSectionVerification && !isWeaknessDrill && (
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Change Scope
                </button>
              )}
            </div>
          </div>

          {/* Exact Weak Concepts Missed */}
          {missedConcepts.length > 0 && (
            <div className="mt-5 rounded-xl border border-rose-200/80 bg-white/90 p-4 dark:border-rose-900/50 dark:bg-zinc-900/80">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                <span>Exact Weak Concepts Missed ({missedConcepts.length})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {missedConcepts.map((concept) => (
                  <span
                    key={concept}
                    className="rounded-md border border-rose-300/80 bg-rose-50 px-2.5 py-1 font-mono text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    {concept}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Detailed Question Review
          </h3>
          {questions.map((q, idx) => {
            const selected = answersById[q.id] ?? [];
            const isCorrect = gradeQuestion(q, selected);

            return (
              <div
                key={q.id}
                className={cn(
                  'rounded-xl border bg-white p-5 shadow-sm dark:bg-zinc-900/70',
                  isCorrect
                    ? 'border-emerald-200 dark:border-emerald-900/50'
                    : 'border-rose-200 dark:border-rose-900/50'
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    )}
                    <span className="font-mono text-xs font-semibold text-zinc-500">
                      Question {idx + 1}
                    </span>
                    <span
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                        getDifficultyBadgeClasses(q.difficulty)
                      )}
                    >
                      {q.difficulty}
                    </span>
                    {q.isDynamic && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Dynamic
                      </span>
                    )}
                    {q.conceptTag && (
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {q.conceptTag}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {formatScopeLabel(q.scope)}
                  </span>
                </div>

                <p className="mt-3 text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                  {q.prompt}
                </p>

                {q.cliSnippet && (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-100">
                    <code>{q.cliSnippet}</code>
                  </pre>
                )}

                <div className="mt-3 space-y-1.5">
                  {q.options.map((opt) => {
                    const wasSelected = selected.includes(opt.id);
                    const isAnswer = q.correctOptionIds.includes(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          'rounded-lg border px-3.5 py-2 text-xs',
                          isAnswer
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : wasSelected
                              ? 'border-rose-300 bg-rose-50/70 text-rose-900 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                              : 'border-zinc-200 bg-zinc-50/50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/30 dark:text-zinc-400'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span>
                            <strong className="mr-1.5 uppercase">
                              {opt.id}.
                            </strong>
                            {opt.text}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] font-semibold uppercase">
                            {isAnswer
                              ? wasSelected
                                ? 'Correct (Selected)'
                                : 'Correct Answer'
                              : wasSelected
                                ? 'Your Selection'
                                : ''}
                          </span>
                        </div>
                        {q.optionBreakdown?.[opt.id] && (
                          <p className="mt-1 text-[11px] opacity-85">
                            {q.optionBreakdown[opt.id]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-300">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Explanation:{' '}
                  </span>
                  {q.explanation}
                  {q.commandOrRfcRef && (
                    <div className="mt-2 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                      Ref: {q.commandOrRfcRef}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: ACTIVE QUIZ RUNNER
  // =========================================================================
  if (!currentQuestion) {
    return null;
  }

  const isMulti =
    currentQuestion.format === 'multi-select' ||
    currentQuestion.correctOptionIds.length > 1;
  const progressPercent = Math.round(
    ((currentIndex + 1) / questions.length) * 100
  );
  const currentIsCorrect = isCurrentChecked
    ? gradeQuestion(currentQuestion, currentSelected)
    : false;
  const answeredCount = questions.filter(
    (q) => (answersById[q.id] ?? []).length > 0
  ).length;
  const hasAnyChecked = Object.values(checkedById).some(Boolean);

  return (
    <div className="space-y-5">
      {/* Verification / Drill Context Header */}
      {(isSectionVerification || isWeaknessDrill) && (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3',
            isSectionVerification
              ? 'border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/25'
              : 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/25'
          )}
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              {isSectionVerification ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  <Target className="h-3.5 w-3.5" />
                  Section Verification · {MASTERY_THRESHOLD_PERCENT}%+ Required to Master
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <Zap className="h-3.5 w-3.5" />
                  Targeted Weakness Drill
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                <Sparkles className="h-2.5 w-2.5" />
                {dynamicQuestionCount > 0
                  ? `${dynamicQuestionCount} Dynamic Pool`
                  : 'Dynamic Pool'}
              </span>
            </div>
            {verificationSectionTitle && (
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {verificationSectionTitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!hasAnyChecked && answeredCount === 0 && (
              <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 text-[11px] dark:border-zinc-700 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setMode('study')}
                  className={cn(
                    'rounded-md px-2 py-1 font-semibold transition-colors',
                    mode === 'study'
                      ? 'bg-blue-600 text-white'
                      : 'text-zinc-600 dark:text-zinc-300'
                  )}
                >
                  Study
                </button>
                <button
                  type="button"
                  onClick={() => setMode('exam')}
                  className={cn(
                    'rounded-md px-2 py-1 font-semibold transition-colors',
                    mode === 'exam'
                      ? 'bg-blue-600 text-white'
                      : 'text-zinc-600 dark:text-zinc-300'
                  )}
                >
                  Exam
                </button>
              </div>
            )}

            {onReturnToLesson && (
              <button
                type="button"
                onClick={onReturnToLesson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Section
              </button>
            )}
          </div>
        </div>
      )}

      {/* Progress & Timer Header */}
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Question {currentIndex + 1} / {questions.length}
            </span>
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {mode === 'study' ? 'Study Mode' : 'Exam Mode'}
            </span>
            <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
              {formatScopeLabel(currentQuestion.scope)}
            </span>
            {currentQuestion.isDynamic && (
              <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                <Sparkles className="h-2.5 w-2.5" />
                Dynamic
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-600 dark:text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
              {formatDuration(elapsedSeconds)}
            </span>
            <button
              type="button"
              onClick={() =>
                onReturnToLesson && (isSectionVerification || isWeaknessDrill)
                  ? onReturnToLesson()
                  : setPhase('setup')
              }
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Exit Quiz
            </button>
          </div>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Question Jump Strip */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const hasAns = (answersById[q.id] ?? []).length > 0;
            const checked = Boolean(checkedById[q.id]);
            const correct =
              checked && gradeQuestion(q, answersById[q.id] ?? []);
            const isCurrent = idx === currentIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={cn(
                  'h-7 min-w-[28px] rounded-md border px-1.5 font-mono text-[11px] font-medium transition-colors',
                  isCurrent
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : checked
                      ? correct
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                      : hasAns
                        ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400'
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'rounded-md border px-2 py-0.5 text-[11px] font-medium',
              getDifficultyBadgeClasses(currentQuestion.difficulty)
            )}
          >
            {currentQuestion.difficulty}
          </span>
          <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            {isMulti
              ? `Multi-Select (Choose ${currentQuestion.correctOptionIds.length})`
              : 'Single Choice'}
          </span>
          {isCurrentChecked && currentQuestion.conceptTag && (
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              {currentQuestion.conceptTag}
            </span>
          )}
        </div>

        <h3 className="mt-4 text-base font-semibold leading-relaxed text-zinc-900 dark:text-zinc-100 sm:text-[17px]">
          {currentQuestion.prompt}
        </h3>

        {currentQuestion.cliSnippet && (
          <pre className="mt-4 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-300/95">
            <code>{currentQuestion.cliSnippet}</code>
          </pre>
        )}

        {/* Option Cards */}
        <div
          className="mt-5 space-y-2.5"
          role={isMulti ? 'group' : 'radiogroup'}
          aria-label="Quiz answer options"
        >
          {currentQuestion.options.map((option) => {
            const isSelected = currentSelected.includes(option.id);
            const isCorrectOption = currentQuestion.correctOptionIds.includes(
              option.id
            );

            let cardStyle =
              'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700';

            if (isCurrentChecked) {
              if (isCorrectOption) {
                cardStyle =
                  'border-emerald-500 bg-emerald-50/70 dark:border-emerald-600 dark:bg-emerald-950/30';
              } else if (isSelected) {
                cardStyle =
                  'border-rose-500 bg-rose-50/70 dark:border-rose-600 dark:bg-rose-950/30';
              } else {
                cardStyle =
                  'border-zinc-200 bg-zinc-50/40 opacity-75 dark:border-zinc-800 dark:bg-zinc-950/20';
              }
            } else if (isSelected) {
              cardStyle =
                'border-blue-600 bg-blue-50/70 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/30';
            }

            return (
              <button
                key={option.id}
                type="button"
                role={isMulti ? 'checkbox' : 'radio'}
                aria-checked={isSelected}
                disabled={isCurrentChecked}
                onClick={() => handleSelectOption(currentQuestion, option.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                  cardStyle
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-bold uppercase',
                    isMulti ? 'rounded' : 'rounded-full',
                    isCurrentChecked && isCorrectOption
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : isCurrentChecked && isSelected && !isCorrectOption
                        ? 'border-rose-600 bg-rose-600 text-white'
                        : isSelected
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-zinc-300 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400'
                  )}
                >
                  {isSelected || (isCurrentChecked && isCorrectOption) ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    option.id
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                    {option.text}
                  </span>
                  {isCurrentChecked &&
                    currentQuestion.optionBreakdown?.[option.id] && (
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {currentQuestion.optionBreakdown[option.id]}
                      </p>
                    )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Immediate Study Feedback */}
        {mode === 'study' && isCurrentChecked && (
          <div
            className={cn(
              'mt-5 rounded-xl border p-4',
              currentIsCorrect
                ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/25'
                : 'border-rose-200 bg-rose-50/70 dark:border-rose-900/50 dark:bg-rose-950/25'
            )}
          >
            <div className="flex items-center gap-2">
              {currentIsCorrect ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              )}
              <span
                className={cn(
                  'text-sm font-semibold',
                  currentIsCorrect
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-rose-800 dark:text-rose-300'
                )}
              >
                {currentIsCorrect ? 'Correct' : 'Incorrect'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {currentQuestion.explanation}
            </p>
            {currentQuestion.commandOrRfcRef && (
              <p className="mt-2 font-mono text-xs text-blue-700 dark:text-blue-400">
                Reference: {currentQuestion.commandOrRfcRef}
              </p>
            )}
          </div>
        )}

        {/* Footer Navigation Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === 'study' && !isCurrentChecked && (
              <button
                type="button"
                disabled={currentSelected.length === 0}
                onClick={handleCheckCurrent}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Check Answer
              </button>
            )}

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) =>
                    Math.min(questions.length - 1, prev + 1)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Next Question
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishQuiz}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                {mode === 'exam'
                  ? `Submit Exam (${answeredCount}/${questions.length} answered)`
                  : 'Complete Quiz & Save Score'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
