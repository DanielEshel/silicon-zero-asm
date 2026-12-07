'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  FlaskConical,
} from 'lucide-react';
import type { CertificationMeta, ExamDomainMeta } from '@/types/certification';
import type { Topic } from '@/types/curriculum';
import { getIntegrationsForTopic } from '@/lib/lab-builder';
import { useStudyStore } from '@/lib/store';
import {
  cn,
  getDifficultyBadgeClasses,
  getProtocolBadgeClasses,
} from '@/lib/utils';
import { DynamicLabBuilder } from '@/components/lab/DynamicLabBuilder';
import { ScopedQuizRunner } from '@/components/quiz/ScopedQuizRunner';
import { DeepDiveView } from './DeepDiveView';

export type WorkspaceTab = 'deep-dive' | 'quiz' | 'lab';

export interface SubjectWorkspaceProps {
  cert: CertificationMeta;
  domain?: ExamDomainMeta;
  topic: Topic;
  allTopics: Topic[];
  relatedTopics: Topic[];
  initialTab?: WorkspaceTab;
  initialSectionId?: string;
}

export function SubjectWorkspace({
  cert,
  domain,
  topic,
  allTopics,
  relatedTopics,
  initialTab = 'deep-dive',
  initialSectionId,
}: SubjectWorkspaceProps) {
  const {
    hydrated,
    masteredTopicIds,
    bookmarkedTopicIds,
    toggleTopicBookmarked,
    getTopicStatus,
  } = useStudyStore();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [verificationTarget, setVerificationTarget] = useState<{
    sectionId: string;
    sectionTitle: string;
  } | null>(null);
  const [weaknessDrillTargets, setWeaknessDrillTargets] = useState<
    { topicId: string; conceptTag: string }[] | null
  >(null);
  const [returnSectionId, setReturnSectionId] = useState<string | undefined>(
    initialSectionId
  );

  const sectionIds = useMemo(
    () => topic.sections.map((s) => s.id),
    [topic.sections]
  );

  const topicStatus = useMemo(
    () =>
      hydrated
        ? getTopicStatus(topic.id, sectionIds)
        : {
            status: 'not-started' as const,
            masteredSections: 0,
            partialSections: 0,
            unfinishedSections: 0,
            totalSections: sectionIds.length,
            averageBestScore: null,
          },
    [hydrated, getTopicStatus, topic.id, sectionIds]
  );

  const activeIntegrationsCount = useMemo(() => {
    if (!hydrated) return 0;
    const masteredSet = new Set(masteredTopicIds);
    return getIntegrationsForTopic(topic.id).filter((mod) =>
      masteredSet.has(mod.requiredMasteredTopicId)
    ).length;
  }, [hydrated, masteredTopicIds, topic.id]);

  const isBookmarked = hydrated && bookmarkedTopicIds.includes(topic.id);

  const currentIdx = allTopics.findIndex((t) => t.id === topic.id);
  const prevTopic = currentIdx > 0 ? allTopics[currentIdx - 1] : null;
  const nextTopic =
    currentIdx >= 0 && currentIdx < allTopics.length - 1
      ? allTopics[currentIdx + 1]
      : null;

  const updateUrlTab = (nextTab: WorkspaceTab) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextTab === 'deep-dive') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', nextTab);
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleTabChange = (nextTab: WorkspaceTab) => {
    setVerificationTarget(null);
    setWeaknessDrillTargets(null);
    setActiveTab(nextTab);
    updateUrlTab(nextTab);
  };

  const handleVerifySection = (sectionId: string, sectionHeading: string) => {
    setWeaknessDrillTargets(null);
    setVerificationTarget({ sectionId, sectionTitle: sectionHeading });
    setActiveTab('quiz');
    updateUrlTab('quiz');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartWeaknessDrill = (
    targets: { topicId: string; conceptTag: string }[]
  ) => {
    if (targets.length === 0) return;
    setVerificationTarget(null);
    setWeaknessDrillTargets(targets);
    setActiveTab('quiz');
    updateUrlTab('quiz');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReturnToLesson = () => {
    const targetSection = verificationTarget?.sectionId;
    setVerificationTarget(null);
    setWeaknessDrillTargets(null);
    if (targetSection) {
      setReturnSectionId(targetSection);
    }
    setActiveTab('deep-dive');
    updateUrlTab('deep-dive');
  };

  const masteryPill = useMemo(() => {
    const total = topicStatus.totalSections;
    switch (topicStatus.status) {
      case 'mastered':
        return {
          label: 'Mastered (90%+)',
          classes:
            'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:border-emerald-600/60 dark:bg-emerald-950/50 dark:text-emerald-300',
          Icon: Award,
        };
      case 'partially-finished':
        return {
          label: `Partially Finished (${topicStatus.masteredSections}/${total} sections)`,
          classes:
            'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:border-amber-600/60 dark:bg-amber-950/50 dark:text-amber-300',
          Icon: Clock,
        };
      case 'unfinished':
        return {
          label: `Unfinished (${topicStatus.masteredSections}/${total} sections)`,
          classes:
            'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-300',
          Icon: AlertTriangle,
        };
      case 'not-started':
      default:
        return {
          label: `Not Started (0/${total} sections)`,
          classes:
            'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
          Icon: Circle,
        };
    }
  }, [topicStatus]);

  return (
    <div className="min-h-screen">
      {/* Sticky Subject Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Breadcrumb + Prev/Next Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-zinc-500 dark:text-zinc-400"
            >
              <Link
                href={`/certs/${cert.id}`}
                className="font-semibold text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
              >
                {cert.track} {cert.shortName}
              </Link>
              {domain && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                  <Link
                    href={`/certs/${cert.id}`}
                    className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {domain.number} {domain.title}
                  </Link>
                </>
              )}
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                {topic.blueprintCode} {topic.title}
              </span>
            </nav>

            <div className="flex items-center gap-1.5">
              {prevTopic && (
                <Link
                  href={`/certs/${cert.id}/topics/${prevTopic.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {prevTopic.blueprintCode}
                  </span>
                  <span>Prev</span>
                </Link>
              )}
              {nextTopic && (
                <Link
                  href={`/certs/${cert.id}/topics/${nextTopic.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <span>Next</span>
                  <span className="hidden sm:inline">
                    {nextTopic.blueprintCode}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Subject Title + Metadata + Verified Mastery Pill */}
          <div className="mt-2.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                  {topic.blueprintCode}
                </span>
                <h1 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-xl">
                  {topic.title}
                </h1>
                <span
                  className={cn(
                    'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                    getDifficultyBadgeClasses(topic.difficulty)
                  )}
                >
                  {topic.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                  <Clock className="h-3 w-3" />
                  {topic.estimatedMinutes}m
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">
                {topic.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleTopicBookmarked(topic.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                  isBookmarked
                    ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                )}
              >
                <Bookmark
                  className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')}
                />
                <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              {/* Verified Mastery Status Pill */}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold',
                  masteryPill.classes
                )}
              >
                <masteryPill.Icon className="h-3.5 w-3.5" />
                <span>{masteryPill.label}</span>
              </span>
            </div>
          </div>

          {/* Protocol Tags + 3-Tab Switcher */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center gap-1.5">
              {topic.protocolTags.map((tag) => (
                <span
                  key={tag}
                  className={cn(
                    'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                    getProtocolBadgeClasses(tag)
                  )}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div
              className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
              role="tablist"
              aria-label="Subject workspace views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'deep-dive'}
                onClick={() => handleTabChange('deep-dive')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  activeTab === 'deep-dive'
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Deep Dive</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'quiz'}
                onClick={() => handleTabChange('quiz')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  activeTab === 'quiz'
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                <span>Scoped Quiz</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'lab'}
                onClick={() => handleTabChange('lab')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  activeTab === 'lab'
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                )}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Lab Builder</span>
                {activeIntegrationsCount > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    +{activeIntegrationsCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Tab Panel */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'deep-dive' && (
          <DeepDiveView
            topic={topic}
            allTopics={allTopics}
            relatedTopics={relatedTopics}
            initialSectionId={returnSectionId}
            onVerifySection={handleVerifySection}
            onStartWeaknessDrill={handleStartWeaknessDrill}
          />
        )}

        {activeTab === 'quiz' && (
          <ScopedQuizRunner
            certId={cert.id}
            topicId={topic.id}
            topicTitle={topic.title}
            verificationSectionId={verificationTarget?.sectionId}
            verificationSectionTitle={verificationTarget?.sectionTitle}
            weaknessDrillTargets={weaknessDrillTargets ?? undefined}
            autoStart={Boolean(verificationTarget || weaknessDrillTargets)}
            onReturnToLesson={
              verificationTarget || weaknessDrillTargets
                ? handleReturnToLesson
                : undefined
            }
          />
        )}

        {activeTab === 'lab' && (
          <DynamicLabBuilder topic={topic} allTopics={allTopics} />
        )}
      </main>
    </div>
  );
}
