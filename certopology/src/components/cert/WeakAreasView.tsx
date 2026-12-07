'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  Play,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { ScopedQuizRunner } from '@/components/quiz/ScopedQuizRunner';
import { Badge } from '@/components/ui/Badge';
import { useStudyStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { CertificationMeta, ExamDomainMeta } from '@/types/certification';
import type { StudySection, Topic } from '@/types/curriculum';
import type { ConceptPerformance, SectionProgressRecord } from '@/types/quiz';

export interface WeakAreasViewProps {
  cert: CertificationMeta;
  topics: Topic[];
}

interface ActiveDrillState {
  label: string;
  targets: { topicId: string; conceptTag: string }[];
}

interface BlockingSectionItem {
  domain: ExamDomainMeta;
  topic: Topic;
  section: StudySection;
  sectionNumber: string;
  record: SectionProgressRecord;
}

function formatLastMissed(timestamp?: number): string {
  if (!timestamp) return 'Recently';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return 'Recently';
  }
}

export function WeakAreasView({ cert, topics }: WeakAreasViewProps) {
  const {
    hydrated,
    getWeakConcepts,
    getSectionStatus,
    getTopicStatus,
    getCertProgress,
  } = useStudyStore();

  const [activeDrill, setActiveDrill] = useState<ActiveDrillState | null>(null);

  const topicMap = useMemo(() => {
    const map = new Map<string, Topic>();
    for (const topic of topics) {
      map.set(topic.id, topic);
    }
    return map;
  }, [topics]);

  const topicIds = useMemo(() => topics.map((t) => t.id), [topics]);
  const topicIdSet = useMemo(() => new Set(topicIds), [topicIds]);

  const progress = useMemo(() => {
    if (!hydrated) {
      return {
        completed: 0,
        total: topicIds.length,
        percent: 0,
        masteredCount: 0,
        partialCount: 0,
        unfinishedCount: 0,
      };
    }
    return getCertProgress(topicIds);
  }, [hydrated, getCertProgress, topicIds]);

  const weakConcepts = useMemo(() => {
    if (!hydrated) return [];
    return getWeakConcepts().filter((c) => topicIdSet.has(c.topicId));
  }, [hydrated, getWeakConcepts, topicIdSet]);

  const groupedWeakByDomain = useMemo(() => {
    const byTopic = new Map<string, ConceptPerformance[]>();
    for (const concept of weakConcepts) {
      const list = byTopic.get(concept.topicId) ?? [];
      list.push(concept);
      byTopic.set(concept.topicId, list);
    }

    return cert.domains
      .map((domain) => {
        const domainTopicGroups = domain.topicIds
          .map((topicId) => {
            const topic = topicMap.get(topicId);
            const concepts = byTopic.get(topicId);
            if (!topic || !concepts || concepts.length === 0) return null;
            return {
              topic,
              concepts,
            };
          })
          .filter(
            (
              entry
            ): entry is { topic: Topic; concepts: ConceptPerformance[] } =>
              Boolean(entry)
          );

        return {
          domain,
          topicGroups: domainTopicGroups,
        };
      })
      .filter((group) => group.topicGroups.length > 0);
  }, [cert.domains, weakConcepts, topicMap]);

  const blockingSections = useMemo<BlockingSectionItem[]>(() => {
    if (!hydrated) return [];
    const items: BlockingSectionItem[] = [];

    for (const domain of cert.domains) {
      for (const topicId of domain.topicIds) {
        const topic = topicMap.get(topicId);
        if (!topic) continue;

        topic.sections.forEach((section, idx) => {
          const record = getSectionStatus(section.id);
          if (!record || record.attempts === 0) return;
          if (record.status === 'mastered') return;

          items.push({
            domain,
            topic,
            section,
            sectionNumber: `S${idx + 1}`,
            record,
          });
        });
      }
    }

    return items.sort(
      (a, b) => a.record.bestScorePercent - b.record.bestScorePercent
    );
  }, [hydrated, cert.domains, topicMap, getSectionStatus]);

  const allWeakTargets = useMemo(
    () =>
      weakConcepts.map((c) => ({
        topicId: c.topicId,
        conceptTag: c.conceptTag,
      })),
    [weakConcepts]
  );

  if (topics.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-[#111113]">
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Weak Areas Diagnostics Unavailable for {cert.code}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            This certification track is currently in blueprint preview. Switch
            to CCNP ENARSI 300-410 for active section verification quizzes and
            concept weakness tracking.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href={`/certs/${cert.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {cert.shortName}
            </Link>
            <Link
              href="/certs/ccnp-enarsi/weak-areas"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Open ENARSI Weak Areas
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (activeDrill) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200/80 bg-rose-50/50 px-5 py-4 dark:border-rose-900/50 dark:bg-rose-950/20">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <Target className="h-4 w-4" />
              <span>Targeted Weakness Drill</span>
            </div>
            <h1 className="mt-1 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {activeDrill.label}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              Drilling {activeDrill.targets.length} targeted concept
              {activeDrill.targets.length === 1 ? '' : 's'} — pass at ≥90% to
              clear weak area flags.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveDrill(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Weak Areas
          </button>
        </div>

        <ScopedQuizRunner
          certId={cert.id}
          topics={topics}
          weaknessDrillTargets={activeDrill.targets}
          autoStart
          onReturnToLesson={() => setActiveDrill(null)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
      >
        <Link
          href="/"
          className="transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
        >
          Certifications
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
        <Link
          href={`/certs/${cert.id}`}
          className="font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-100"
        >
          {cert.code}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
        <span className="font-semibold text-rose-600 dark:text-rose-400">
          Weak Areas Diagnostics
        </span>
      </nav>

      {/* Diagnostic Header */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#111113] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="rose" size="md">
                <Activity className="h-3.5 w-3.5" />
                Weakness Radar
              </Badge>
              <Badge variant="outline" size="md">
                <span className="font-mono">{cert.code}</span>
              </Badge>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
              {cert.shortName} Weak Areas &amp; Mastery Blockers
            </h1>

            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Pinpoints exact protocol concepts missed below 90% accuracy and
              highlights any sections still blocking verified topic mastery.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Weak Concepts
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {hydrated ? weakConcepts.length : 0}
                </span>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Sections &lt;90%
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {hydrated ? blockingSections.length : 0}
                </span>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Mastered Topics
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {progress.masteredCount}/{progress.total}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {hydrated && weakConcepts.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setActiveDrill({
                      label: `All ${cert.shortName} Weak Areas (${weakConcepts.length} Concepts)`,
                      targets: allWeakTargets,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Drill All Weak Areas ({weakConcepts.length})</span>
                </button>
              ) : null}

              <Link
                href={`/certs/${cert.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Overview &amp; Progress</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      {!hydrated ? (
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#111113]">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Loading diagnostic performance records...
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Weak Concepts Grouped by Domain & Topic */}
          {weakConcepts.length === 0 ? (
            <section className="rounded-2xl border border-emerald-200/90 bg-emerald-50/40 p-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/15">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-600 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                Zero Weak Concepts Detected
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                You currently have no concepts flagged below 90% accuracy. Keep
                pushing your verified mastery by taking section verification
                quizzes inside any subject or launching a custom multi-domain
                practice exam.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href={`/certs/${cert.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Verify Next Topic Section</span>
                </Link>
                <Link
                  href={`/certs/${cert.id}/quiz`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Launch Custom Mixed Exam</span>
                </Link>
              </div>
            </section>
          ) : (
            <section className="space-y-8">
              <div className="flex flex-col gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Weak Concepts by Domain &amp; Topic
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    Each flagged concept tracks missed attempts against your
                    90% accuracy benchmark.
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-rose-600 dark:text-rose-400">
                  {weakConcepts.length} concept
                  {weakConcepts.length === 1 ? '' : 's'} to drill
                </span>
              </div>

              {groupedWeakByDomain.map(({ domain, topicGroups }) => (
                <div key={domain.id} className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                      Domain {domain.number}
                    </span>
                    <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {domain.title}
                    </h3>
                    <Badge variant="blue" size="sm">
                      {domain.weightPercent}% Weight
                    </Badge>
                  </div>

                  <div className="space-y-4">
                    {topicGroups.map(({ topic, concepts }) => {
                      const topicSummary = getTopicStatus(
                        topic.id,
                        topic.sections.map((s) => s.id)
                      );
                      const sectionById = new Map(
                        topic.sections.map((s, idx) => [
                          s.id,
                          { section: s, index: idx + 1 },
                        ])
                      );

                      return (
                        <div
                          key={topic.id}
                          className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3.5 dark:border-zinc-800/80">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {topic.blueprintCode}
                              </span>
                              <Link
                                href={`/certs/${cert.id}/topics/${topic.id}`}
                                className="text-sm font-semibold text-zinc-950 transition-colors hover:text-blue-600 dark:text-zinc-50 dark:hover:text-blue-400"
                              >
                                {topic.title}
                              </Link>
                              {topicSummary.status === 'mastered' ? (
                                <Badge variant="emerald" size="sm">
                                  Mastered 90%+
                                </Badge>
                              ) : topicSummary.status ===
                                'partially-finished' ? (
                                <Badge variant="amber" size="sm">
                                  Partially Finished
                                </Badge>
                              ) : topicSummary.status === 'unfinished' ? (
                                <Badge variant="rose" size="sm">
                                  Unfinished
                                </Badge>
                              ) : (
                                <Badge variant="muted" size="sm">
                                  Not Started
                                </Badge>
                              )}
                            </div>

                            {concepts.length > 1 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveDrill({
                                    label: `${topic.blueprintCode} ${topic.title} (${concepts.length} Weak Concepts)`,
                                    targets: concepts.map((c) => ({
                                      topicId: c.topicId,
                                      conceptTag: c.conceptTag,
                                    })),
                                  })
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Drill Topic Weaknesses</span>
                              </button>
                            ) : null}
                          </div>

                          <div className="mt-3.5 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                            {concepts.map((concept) => {
                              const accuracy =
                                concept.attempts > 0
                                  ? Math.round(
                                      (concept.correctCount /
                                        concept.attempts) *
                                        100
                                    )
                                  : 0;
                              const sectionMeta = concept.sectionId
                                ? sectionById.get(concept.sectionId)
                                : undefined;
                              const reviewHref = `/certs/${cert.id}/topics/${concept.topicId}${
                                concept.sectionId
                                  ? `?section=${concept.sectionId}`
                                  : ''
                              }`;

                              return (
                                <div
                                  key={concept.key}
                                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between"
                                >
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                                        {concept.conceptTag}
                                      </span>
                                      <Badge variant="rose" size="sm">
                                        {accuracy}% accuracy
                                      </Badge>
                                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                        {concept.missedCount} missed /{' '}
                                        {concept.attempts} attempt
                                        {concept.attempts === 1 ? '' : 's'}
                                      </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                                      {sectionMeta ? (
                                        <span>
                                          Section S{sectionMeta.index}:{' '}
                                          {sectionMeta.section.heading}
                                        </span>
                                      ) : null}
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        Last missed:{' '}
                                        {formatLastMissed(concept.lastMissedAt)}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                                    <Link
                                      href={reviewHref}
                                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                                    >
                                      <BookOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                      <span>Review Lesson Section</span>
                                    </Link>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveDrill({
                                          label: `${topic.blueprintCode} · ${concept.conceptTag}`,
                                          targets: [
                                            {
                                              topicId: concept.topicId,
                                              conceptTag: concept.conceptTag,
                                            },
                                          ],
                                        })
                                      }
                                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-rose-500 dark:hover:text-white"
                                    >
                                      <Target className="h-3.5 w-3.5" />
                                      <span>Drill This Concept</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Unfinished & Partially Finished Sections (< 90%) */}
          <section className="space-y-4">
            <div className="flex flex-col gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Unfinished &amp; Partially Finished Sections (&lt; 90%)
                </h2>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                  Attempted lesson sections that have not yet reached the ≥90%
                  verification threshold required to unlock topic mastery.
                </p>
              </div>
              <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {blockingSections.length} blocking section
                {blockingSections.length === 1 ? '' : 's'}
              </span>
            </div>

            {blockingSections.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-800 dark:bg-[#111113]">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    No attempted sections are currently stalled below 90%.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {blockingSections.map(
                  ({ topic, section, sectionNumber, record }) => {
                    const isUnfinished = record.status === 'unfinished';
                    return (
                      <div
                        key={section.id}
                        className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {topic.blueprintCode} · {sectionNumber}
                              </span>
                              {isUnfinished ? (
                                <Badge variant="rose" size="sm">
                                  <AlertCircle className="h-3 w-3" />
                                  Unfinished (&lt;50%)
                                </Badge>
                              ) : (
                                <Badge variant="amber" size="sm">
                                  Partially Finished
                                </Badge>
                              )}
                            </div>

                            <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                              Best: {record.bestScorePercent}% / 90%
                            </span>
                          </div>

                          <h3 className="mt-2.5 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            {section.heading}
                          </h3>
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {topic.title} · {record.attempts} attempt
                            {record.attempts === 1 ? '' : 's'} (last:{' '}
                            {record.lastScorePercent}%)
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
                          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all',
                                isUnfinished ? 'bg-rose-500' : 'bg-amber-500'
                              )}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(4, record.bestScorePercent)
                                )}%`,
                              }}
                            />
                          </div>

                          <Link
                            href={`/certs/${cert.id}/topics/${topic.id}?section=${section.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            <span>Review &amp; Re-verify</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
