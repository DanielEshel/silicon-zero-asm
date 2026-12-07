'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  FileText,
  FlaskConical,
  HelpCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ENCOR_PREVIEW_DOMAINS } from '@/data';
import { useStudyStore } from '@/lib/store';
import {
  cn,
  formatDuration,
  getDifficultyBadgeClasses,
  getProtocolBadgeClasses,
} from '@/lib/utils';
import type { CertificationMeta } from '@/types/certification';
import type { Topic } from '@/types/curriculum';
import type { TopicMasteryStatus } from '@/types/quiz';

export interface ExamBlueprintViewProps {
  cert: CertificationMeta;
  topics: Topic[];
}

type StatusFilter = 'all' | TopicMasteryStatus;

const DOMAIN_SEGMENT_COLORS = [
  'bg-blue-600 dark:bg-blue-500',
  'bg-cyan-500 dark:bg-cyan-400',
  'bg-rose-500 dark:bg-rose-400',
  'bg-sky-500 dark:bg-sky-400',
  'bg-amber-500 dark:bg-amber-400',
  'bg-violet-500 dark:bg-violet-400',
];

const DOMAIN_DOT_COLORS = [
  'bg-blue-600 dark:bg-blue-500',
  'bg-cyan-500 dark:bg-cyan-400',
  'bg-rose-500 dark:bg-rose-400',
  'bg-sky-500 dark:bg-sky-400',
  'bg-amber-500 dark:bg-amber-400',
  'bg-violet-500 dark:bg-violet-400',
];

const STATUS_FILTER_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mastered', label: 'Mastered' },
  { id: 'partially-finished', label: 'Partial' },
  { id: 'unfinished', label: 'Unfinished' },
  { id: 'not-started', label: 'Not Started' },
];

function getTopicStatusBadge(status: TopicMasteryStatus) {
  switch (status) {
    case 'mastered':
      return (
        <Badge variant="emerald" size="sm">
          Mastered 90%+
        </Badge>
      );
    case 'partially-finished':
      return (
        <Badge variant="amber" size="sm">
          Partially Finished
        </Badge>
      );
    case 'unfinished':
      return (
        <Badge variant="rose" size="sm">
          Unfinished
        </Badge>
      );
    case 'not-started':
    default:
      return (
        <Badge variant="muted" size="sm">
          Not Started
        </Badge>
      );
  }
}

function renderTopicStatusIcon(status: TopicMasteryStatus) {
  switch (status) {
    case 'mastered':
      return (
        <CheckCircle2
          className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
          aria-label="Mastered 90%+"
        />
      );
    case 'partially-finished':
      return (
        <CircleDot
          className="h-5 w-5 text-amber-500 dark:text-amber-400"
          aria-label="Partially finished"
        />
      );
    case 'unfinished':
      return (
        <AlertCircle
          className="h-5 w-5 text-rose-500 dark:text-rose-400"
          aria-label="Unfinished (<50%)"
        />
      );
    case 'not-started':
    default:
      return (
        <Circle
          className="h-5 w-5 text-zinc-300 dark:text-zinc-700"
          aria-label="Not started"
        />
      );
  }
}

export function ExamBlueprintView({ cert, topics }: ExamBlueprintViewProps) {
  const {
    hydrated,
    bookmarkedTopicIds,
    quizAttempts,
    sectionProgress,
    toggleTopicBookmarked,
    getSectionStatus,
    getTopicStatus,
    getWeakConcepts,
    getCertProgress,
  } = useStudyStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomainId, setSelectedDomainId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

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

  const notStartedCount = Math.max(
    0,
    progress.total -
      progress.masteredCount -
      progress.partialCount -
      progress.unfinishedCount
  );

  const bookmarkedSet = useMemo(
    () => new Set(hydrated ? bookmarkedTopicIds : []),
    [hydrated, bookmarkedTopicIds]
  );

  const topicMap = useMemo(() => {
    const map = new Map<string, Topic>();
    for (const topic of topics) {
      map.set(topic.id, topic);
    }
    return map;
  }, [topics]);

  const weakConcepts = useMemo(() => {
    if (!hydrated) return [];
    return getWeakConcepts().filter((c) => topicIdSet.has(c.topicId));
  }, [hydrated, getWeakConcepts, topicIdSet]);

  const weakConceptsByTopic = useMemo(() => {
    const grouped = new Map<string, typeof weakConcepts>();
    for (const item of weakConcepts) {
      const existing = grouped.get(item.topicId) ?? [];
      existing.push(item);
      grouped.set(item.topicId, existing);
    }
    return grouped;
  }, [weakConcepts]);

  const hasAnyCertAttempts = useMemo(() => {
    if (!hydrated) return false;
    const hasQuizAttempt = quizAttempts.some(
      (attempt) => attempt.certId === cert.id
    );
    const hasSectionAttempt = topics.some((topic) =>
      topic.sections.some((sec) => Boolean(sectionProgress[sec.id]))
    );
    return hasQuizAttempt || hasSectionAttempt;
  }, [hydrated, quizAttempts, cert.id, topics, sectionProgress]);

  const bookmarkedCountInCert = useMemo(
    () => topicIds.filter((id) => bookmarkedSet.has(id)).length,
    [topicIds, bookmarkedSet]
  );

  const filteredDomainsWithTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return cert.domains
      .filter(
        (domain) => selectedDomainId === 'all' || domain.id === selectedDomainId
      )
      .map((domain) => {
        const domainTopics = domain.topicIds
          .map((id) => topicMap.get(id))
          .filter((topic): topic is Topic => Boolean(topic))
          .filter((topic) => {
            if (bookmarkedOnly && !bookmarkedSet.has(topic.id)) {
              return false;
            }
            if (statusFilter !== 'all') {
              const sectionIds = topic.sections.map((s) => s.id);
              const topicStatus = hydrated
                ? getTopicStatus(topic.id, sectionIds).status
                : 'not-started';
              if (topicStatus !== statusFilter) {
                return false;
              }
            }
            if (!q) return true;
            const searchable = [
              topic.blueprintCode,
              topic.title,
              topic.subtitle,
              topic.summary,
              ...topic.protocolTags,
              ...(topic.rfcReferences ?? []),
              ...topic.cliCommands.map((c) => `${c.title} ${c.syntax}`),
            ]
              .join(' ')
              .toLowerCase();
            return searchable.includes(q);
          });

        return {
          domain,
          topics: domainTopics,
        };
      })
      .filter((entry) => entry.topics.length > 0);
  }, [
    cert.domains,
    selectedDomainId,
    topicMap,
    bookmarkedOnly,
    bookmarkedSet,
    statusFilter,
    hydrated,
    getTopicStatus,
    searchQuery,
  ]);

  const filteredPreviewDomains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ENCOR_PREVIEW_DOMAINS.filter(
      (domain) => selectedDomainId === 'all' || domain.id === selectedDomainId
    )
      .map((domain) => ({
        ...domain,
        items: domain.items.filter((item) => {
          if (!q) return true;
          const text = [item.code, item.title, item.summary, ...item.tags]
            .join(' ')
            .toLowerCase();
          return text.includes(q);
        }),
      }))
      .filter((domain) => domain.items.length > 0);
  }, [selectedDomainId, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-zinc-950 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Certifications
        </Link>
        <span>/</span>
        <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
          {cert.code}
        </span>
      </div>

      {/* Exam Command Center Header Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#111113] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue" size="md">
                {cert.vendorLabel} · {cert.track}
              </Badge>
              <Badge variant="outline" size="md">
                <span className="font-mono">{cert.code}</span>
              </Badge>
              <Badge variant="muted" size="md">
                {cert.examVersion}
              </Badge>
              {cert.status === 'active' ? (
                <Badge variant="emerald" size="md">
                  Active Curriculum
                </Badge>
              ) : cert.status === 'preview' ? (
                <Badge variant="amber" size="md">
                  <Sparkles className="h-3 w-3" />
                  Blueprint Preview
                </Badge>
              ) : (
                <Badge variant="muted" size="md">
                  Planned Track
                </Badge>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
              {cert.name}
            </h1>

            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {cert.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {formatDuration(cert.durationMinutes * 60)} exam duration
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-zinc-400" />
                {cert.questionCountRange}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-zinc-400" />
                {cert.domains.length} official domains
              </span>
            </div>
          </div>

          {cert.status === 'active' ? (
            <div className="flex flex-col gap-4 lg:items-end">
              {/* Mastery Ring + 4 Status Counters */}
              <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <ProgressRing
                    percent={progress.percent}
                    size={68}
                    strokeWidth={5}
                    sublabel="mastered"
                    indicatorClassName="stroke-emerald-600 dark:stroke-emerald-500"
                  />
                  <div>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      90%+ Verified Mastery
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                      {progress.masteredCount} / {progress.total} topics mastered
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {bookmarkedCountInCert} bookmarked
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === 'mastered' ? 'all' : 'mastered'
                      )
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
                      statusFilter === 'mastered'
                        ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/50'
                        : 'border-emerald-200/80 bg-white hover:bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-zinc-950/60 dark:hover:bg-emerald-950/30'
                    )}
                  >
                    <span className="block font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {progress.masteredCount}
                    </span>
                    <span className="block text-[10px] font-medium text-emerald-800/80 dark:text-emerald-300/80">
                      Mastered (90%+)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === 'partially-finished'
                          ? 'all'
                          : 'partially-finished'
                      )
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
                      statusFilter === 'partially-finished'
                        ? 'border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/50'
                        : 'border-amber-200/80 bg-white hover:bg-amber-50/50 dark:border-amber-900/50 dark:bg-zinc-950/60 dark:hover:bg-amber-950/30'
                    )}
                  >
                    <span className="block font-mono text-sm font-bold tabular-nums text-amber-700 dark:text-amber-400">
                      {progress.partialCount}
                    </span>
                    <span className="block text-[10px] font-medium text-amber-800/80 dark:text-amber-300/80">
                      Partially Finished
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === 'unfinished' ? 'all' : 'unfinished'
                      )
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
                      statusFilter === 'unfinished'
                        ? 'border-rose-400 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/50'
                        : 'border-rose-200/80 bg-white hover:bg-rose-50/50 dark:border-rose-900/50 dark:bg-zinc-950/60 dark:hover:bg-rose-950/30'
                    )}
                  >
                    <span className="block font-mono text-sm font-bold tabular-nums text-rose-700 dark:text-rose-400">
                      {progress.unfinishedCount}
                    </span>
                    <span className="block text-[10px] font-medium text-rose-800/80 dark:text-rose-300/80">
                      Unfinished (&lt;50%)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) =>
                        prev === 'not-started' ? 'all' : 'not-started'
                      )
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-left transition-colors',
                      statusFilter === 'not-started'
                        ? 'border-zinc-400 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:bg-zinc-900'
                    )}
                  >
                    <span className="block font-mono text-sm font-bold tabular-nums text-zinc-700 dark:text-zinc-300">
                      {notStartedCount}
                    </span>
                    <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      Not Started
                    </span>
                  </button>
                </div>
              </div>

              {/* Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/certs/${cert.id}/weak-areas`}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
                    weakConcepts.length > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70'
                      : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  )}
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>
                    Review Weak Areas ({hydrated ? weakConcepts.length : 0})
                  </span>
                </Link>

                <Link
                  href={`/certs/${cert.id}/quiz`}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>Custom Exam Quiz</span>
                </Link>

                <Link
                  href={`/certs/${cert.id}/lab-builder`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Wrench className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Cumulative Lab Builder</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <Link
                href="/certs/ccnp-enarsi"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                <span>Open Complete ENARSI 300-410</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Segmented Domain Weight Bar */}
        <div className="mt-7 border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              Official Exam Blueprint Weighting
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Click a domain to filter
            </span>
          </div>

          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
            role="group"
            aria-label="Exam domain weights"
          >
            {cert.domains.map((domain, idx) => {
              const isSelected = selectedDomainId === domain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() =>
                    setSelectedDomainId((prev) =>
                      prev === domain.id ? 'all' : domain.id
                    )
                  }
                  style={{ width: `${domain.weightPercent}%` }}
                  title={`${domain.number} ${domain.title} (${domain.weightPercent}%)`}
                  className={cn(
                    'h-full transition-opacity first:rounded-l-full last:rounded-r-full',
                    DOMAIN_SEGMENT_COLORS[idx % DOMAIN_SEGMENT_COLORS.length],
                    selectedDomainId !== 'all' && !isSelected
                      ? 'opacity-35 hover:opacity-75'
                      : 'opacity-100',
                    idx > 0 && 'border-l-2 border-white dark:border-[#111113]'
                  )}
                />
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {cert.domains.map((domain, idx) => {
              const active = selectedDomainId === domain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() =>
                    setSelectedDomainId((prev) =>
                      prev === domain.id ? 'all' : domain.id
                    )
                  }
                  className={cn(
                    'inline-flex items-center gap-2 text-xs transition-opacity',
                    selectedDomainId !== 'all' && !active
                      ? 'opacity-50 hover:opacity-90'
                      : 'opacity-100'
                  )}
                >
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      DOMAIN_DOT_COLORS[idx % DOMAIN_DOT_COLORS.length]
                    )}
                  />
                  <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                    {domain.weightPercent}%
                  </span>
                  <span className="font-medium text-zinc-600 dark:text-zinc-400">
                    {domain.number} {domain.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Focused Progress & Weak Concepts Panel (Active Cert, Hydrated) */}
      {cert.status === 'active' && hydrated ? (
        weakConcepts.length > 0 ? (
          <section
            aria-label="Weak Areas Radar"
            className="mt-6 rounded-2xl border border-rose-200/90 bg-rose-50/40 p-5 dark:border-rose-900/50 dark:bg-rose-950/15 sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 dark:border-rose-800/70 dark:bg-zinc-900 dark:text-rose-400">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    Weak Areas Radar — {weakConcepts.length} Concept
                    {weakConcepts.length === 1 ? '' : 's'} Below 90%
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    Concepts missed during section or exam quizzes. Review the
                    linked lesson section or launch a targeted weakness drill.
                  </p>
                </div>
              </div>

              <Link
                href={`/certs/${cert.id}/weak-areas`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
              >
                <span>Open Weak Areas &amp; Drill</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {weakConcepts.slice(0, 6).map((concept) => {
                const topic = topicMap.get(concept.topicId);
                if (!topic) return null;
                const sectionHref = `/certs/${cert.id}/topics/${topic.id}${
                  concept.sectionId ? `?section=${concept.sectionId}` : ''
                }`;

                return (
                  <div
                    key={concept.key}
                    className="flex flex-col justify-between rounded-xl border border-rose-200/80 bg-white p-3.5 dark:border-rose-900/50 dark:bg-[#111113]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {topic.blueprintCode}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          {concept.lastScorePercent}% accuracy ·{' '}
                          {concept.missedCount} missed
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                        {concept.conceptTag}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {topic.title}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                      <Link
                        href={sectionHref}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <span>Review Section</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                      <Link
                        href={`/certs/${cert.id}/weak-areas`}
                        className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                      >
                        Drill Concept
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : !hasAnyCertAttempts ? (
          <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/50 px-5 py-4 dark:border-blue-900/50 dark:bg-blue-950/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-white text-blue-600 dark:border-blue-800 dark:bg-zinc-900 dark:text-blue-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  90%+ Section Verification Tracks Mastery — All Labs Open Immediately
                </h2>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                  All interactive topology planners, labs, and cross-topic
                  integrations are unlocked from day one. Topics cannot be
                  checked off manually—pass every section verification quiz at{' '}
                  <span className="font-mono font-semibold">≥90%</span> to earn
                  Mastered status, populate your Weakness Radar, and auto-enable
                  those subjects in cumulative lab builds.
                </p>
              </div>
            </div>
            <Link
              href={`/certs/${cert.id}/quiz`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-800 dark:bg-zinc-900 dark:text-blue-300 dark:hover:bg-blue-950/50"
            >
              <span>Take Baseline Quiz</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        ) : null
      ) : null}

      {/* Preview Banner for ENCOR */}
      {cert.status === 'preview' ? (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4 dark:border-blue-900/60 dark:bg-blue-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <div>
              <p className="text-sm font-semibold text-blue-950 dark:text-blue-100">
                Blueprint Preview — Full Deep Dives Coming Soon
              </p>
              <p className="mt-0.5 text-xs text-blue-800/90 dark:text-blue-300/90">
                Explore the official 6-domain CCNP ENCOR 350-401 blueprint
                structure below, or switch to ENARSI 300-410 for complete
                protocol deep dives, CLI labs, and scoped quizzes.
              </p>
            </div>
          </div>
          <Link
            href="/certs/ccnp-enarsi"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <span>Jump to ENARSI 300-410</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {/* Filter Bar for Active & Preview */}
      {cert.status !== 'planned' ? (
        <div className="mt-6 space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  cert.status === 'active'
                    ? 'Filter subjects by protocol, blueprint code (1.7), RFC, or CLI...'
                    : 'Filter ENCOR blueprint items...'
                }
                className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-3 pl-9 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDomainId('all')}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  selectedDomainId === 'all'
                    ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                )}
              >
                All Domains
              </button>

              {cert.domains.map((domain) => {
                const active = selectedDomainId === domain.id;
                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() =>
                      setSelectedDomainId((prev) =>
                        prev === domain.id ? 'all' : domain.id
                      )
                    }
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                    )}
                  >
                    <span className="font-mono">{domain.number}</span>{' '}
                    <span className="hidden sm:inline">{domain.title}</span>
                  </button>
                );
              })}

              {cert.status === 'active' ? (
                <button
                  type="button"
                  onClick={() => setBookmarkedOnly((prev) => !prev)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    bookmarkedOnly
                      ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-500/70 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  )}
                >
                  <Bookmark
                    className={cn(
                      'h-3.5 w-3.5',
                      bookmarkedOnly && 'fill-current'
                    )}
                  />
                  <span>Bookmarked</span>
                  {bookmarkedCountInCert > 0 ? (
                    <span className="font-mono text-[11px]">
                      ({bookmarkedCountInCert})
                    </span>
                  ) : null}
                </button>
              ) : null}
            </div>
          </div>

          {cert.status === 'active' ? (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
              <span className="mr-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Mastery Status:
              </span>
              {STATUS_FILTER_OPTIONS.map((option) => {
                const active = statusFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatusFilter(option.id)}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-zinc-200 bg-zinc-50/70 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:bg-zinc-800'
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Active Curriculum Domain & Subject List */}
      {cert.status === 'active' ? (
        <div className="mt-8 space-y-10">
          {filteredDomainsWithTopics.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#111113]">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No subjects match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDomainId('all');
                  setStatusFilter('all');
                  setBookmarkedOnly(false);
                }}
                className="mt-3 inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            filteredDomainsWithTopics.map(({ domain, topics: domainTopics }) => {
              const domainAllTopics = domain.topicIds;
              const domainMasteredCount = hydrated
                ? domainAllTopics.filter((id) => {
                    const t = topicMap.get(id);
                    return (
                      getTopicStatus(
                        id,
                        t ? t.sections.map((s) => s.id) : undefined
                      ).status === 'mastered'
                    );
                  }).length
                : 0;

              return (
                <section key={domain.id} className="space-y-4">
                  <div className="flex flex-col gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                          Domain {domain.number}
                        </span>
                        <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                          {domain.title}
                        </h2>
                        <Badge variant="blue" size="sm">
                          {domain.weightPercent}% Exam Weight
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                        {domain.description}
                      </p>
                    </div>
                    <div className="shrink-0 font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {domainMasteredCount}/{domainAllTopics.length} mastered
                    </div>
                  </div>

                  <div className="space-y-3">
                    {domainTopics.map((topic) => {
                      const sectionIds = topic.sections.map((s) => s.id);
                      const topicSummary = hydrated
                        ? getTopicStatus(topic.id, sectionIds)
                        : {
                            status: 'not-started' as TopicMasteryStatus,
                            masteredSections: 0,
                            partialSections: 0,
                            unfinishedSections: 0,
                            totalSections: topic.sections.length,
                            averageBestScore: null,
                          };
                      const isMastered = topicSummary.status === 'mastered';
                      const isBookmarked = bookmarkedSet.has(topic.id);
                      const topicWeak = weakConceptsByTopic.get(topic.id) ?? [];

                      return (
                        <div
                          key={topic.id}
                          className={cn(
                            'group rounded-xl border bg-white p-4 transition-all dark:bg-[#111113] sm:p-5',
                            isMastered
                              ? 'border-emerald-200/90 bg-emerald-50/20 dark:border-emerald-900/50 dark:bg-emerald-950/10'
                              : 'border-zinc-200 hover:border-blue-500/50 hover:shadow-sm dark:border-zinc-800 dark:hover:border-blue-500/40'
                          )}
                        >
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="flex min-w-0 items-start gap-3.5">
                              <div
                                className="mt-0.5 shrink-0 p-0.5"
                                title={
                                  topicSummary.status === 'mastered'
                                    ? 'Verified Mastered (≥90% in all sections)'
                                    : topicSummary.status === 'partially-finished'
                                    ? 'Partially Finished (pass remaining sections at ≥90%)'
                                    : topicSummary.status === 'unfinished'
                                    ? 'Unfinished (<50% section score)'
                                    : 'Not Started — pass section quizzes at ≥90% to master'
                                }
                              >
                                {renderTopicStatusIcon(topicSummary.status)}
                              </div>

                              <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                    {topic.blueprintCode}
                                  </span>
                                  <Link
                                    href={`/certs/${cert.id}/topics/${topic.id}`}
                                    className="text-base font-semibold tracking-tight text-zinc-950 transition-colors hover:text-blue-600 dark:text-zinc-50 dark:hover:text-blue-400"
                                  >
                                    {topic.title}
                                  </Link>
                                  <span
                                    className={cn(
                                      'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                      getDifficultyBadgeClasses(topic.difficulty)
                                    )}
                                  >
                                    {topic.difficulty}
                                  </span>
                                  {getTopicStatusBadge(topicSummary.status)}
                                </div>

                                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                  {topic.subtitle}
                                </p>

                                {/* Per-section verification status pills */}
                                {topic.sections.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {topic.sections.map((section, secIdx) => {
                                      const secStatus = hydrated
                                        ? getSectionStatus(section.id)
                                        : null;
                                      const secNumber = `S${secIdx + 1}`;
                                      let pillClasses =
                                        'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700';
                                      let statusGlyph = '○';
                                      let scoreLabel = '';

                                      if (secStatus && secStatus.attempts > 0) {
                                        scoreLabel = ` ${secStatus.bestScorePercent}%`;
                                        if (secStatus.status === 'mastered') {
                                          pillClasses =
                                            'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300';
                                          statusGlyph = '✓';
                                        } else if (
                                          secStatus.status ===
                                          'partially-finished'
                                        ) {
                                          pillClasses =
                                            'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300';
                                          statusGlyph = '◐';
                                        } else {
                                          pillClasses =
                                            'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300';
                                          statusGlyph = '!';
                                        }
                                      }

                                      return (
                                        <Link
                                          key={section.id}
                                          href={`/certs/${cert.id}/topics/${topic.id}?section=${section.id}`}
                                          title={`${section.heading}${
                                            secStatus && secStatus.attempts > 0
                                              ? ` — Best: ${secStatus.bestScorePercent}%`
                                              : ' — Not attempted'
                                          }`}
                                          className={cn(
                                            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors',
                                            pillClasses
                                          )}
                                        >
                                          <span>{secNumber}</span>
                                          <span>{statusGlyph}</span>
                                          {scoreLabel ? (
                                            <span>{scoreLabel}</span>
                                          ) : null}
                                        </Link>
                                      );
                                    })}
                                  </div>
                                ) : null}

                                {/* Weak concepts detected for this topic */}
                                {topicWeak.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {topicWeak.map((weak) => (
                                      <Link
                                        key={weak.key}
                                        href={`/certs/${cert.id}/weak-areas`}
                                        className="inline-flex items-center gap-1 rounded-md border border-rose-200/80 bg-rose-50/70 px-2 py-0.5 text-[11px] font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                                      >
                                        Weak: {weak.conceptTag}
                                      </Link>
                                    ))}
                                  </div>
                                ) : null}

                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                                    <Clock className="h-3 w-3" />
                                    {topic.estimatedMinutes} min
                                  </span>
                                  <span className="text-zinc-300 dark:text-zinc-700">
                                    ·
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {topic.protocolTags.map((tag) => (
                                      <span
                                        key={tag}
                                        className={cn(
                                          'rounded border px-1.5 py-0.5 text-[11px] font-medium',
                                          getProtocolBadgeClasses(tag)
                                        )}
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pl-8 lg:shrink-0 lg:pl-0">
                              <button
                                type="button"
                                onClick={() => toggleTopicBookmarked(topic.id)}
                                className={cn(
                                  'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                                  isBookmarked
                                    ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                                    : 'border-zinc-200 bg-white text-zinc-400 hover:border-zinc-300 hover:text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500 dark:hover:border-zinc-700 dark:hover:text-zinc-300'
                                )}
                                aria-label={
                                  isBookmarked
                                    ? `Remove bookmark for ${topic.title}`
                                    : `Bookmark ${topic.title}`
                                }
                                title="Bookmark topic"
                              >
                                <Bookmark
                                  className={cn(
                                    'h-3.5 w-3.5',
                                    isBookmarked && 'fill-current'
                                  )}
                                />
                              </button>

                              <Link
                                href={`/certs/${cert.id}/quiz?topic=${topic.id}`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                              >
                                <FlaskConical className="h-3.5 w-3.5 text-zinc-400" />
                                Scoped Quiz
                              </Link>

                              <Link
                                href={`/certs/${cert.id}/topics/${topic.id}?tab=lab`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                              >
                                <Wrench className="h-3.5 w-3.5 text-zinc-400" />
                                Lab Builder
                              </Link>

                              <Link
                                href={`/certs/${cert.id}/topics/${topic.id}`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-blue-500 dark:hover:text-white"
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Study &amp; Verify
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      ) : cert.id === 'ccnp-encor' ? (
        <div className="mt-8 space-y-8">
          {filteredPreviewDomains.map((domain) => (
            <section key={domain.id} className="space-y-4">
              <div className="flex flex-col gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                      Domain {domain.number}
                    </span>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                      {domain.title}
                    </h2>
                    <Badge variant="blue" size="sm">
                      {domain.weightPercent}% Exam Weight
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    {domain.description}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {domain.items.length} blueprint objectives
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {domain.items.map((item) => (
                  <div
                    key={item.code}
                    className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111113]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {item.code}
                      </span>
                      <Badge variant="muted" size="sm">
                        Preview Outline
                      </Badge>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.summary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            'rounded border px-1.5 py-0.5 text-[11px] font-medium',
                            getProtocolBadgeClasses(tag)
                          )}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {cert.domains.map((domain) => (
            <div
              key={domain.id}
              className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Domain {domain.number}
                </span>
                <Badge variant="muted" size="sm">
                  {domain.weightPercent}% Weight
                </Badge>
              </div>
              <h2 className="mt-1.5 text-base font-semibold text-zinc-950 dark:text-zinc-50">
                {domain.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {domain.description}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
