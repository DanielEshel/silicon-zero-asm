'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  GitBranch,
  Info,
  Layers,
  Network,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Target,
  Zap,
} from 'lucide-react';
import type {
  OfficialDocLink,
  StudySection,
  Topic,
  TopicInteraction,
} from '@/types/curriculum';
import type { SectionMasteryStatus } from '@/types/quiz';
import { MASTERY_THRESHOLD_PERCENT, useStudyStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { CliCommandExplorer } from './CliCommandExplorer';
import {
  EquipmentInteractionDiagramCard,
  PacketHeaderDiagramCard,
} from './ProtocolDiagrams';

export interface DeepDiveViewProps {
  topic: Topic;
  allTopics: Topic[];
  relatedTopics: Topic[];
  initialSectionId?: string;
  onVerifySection?: (sectionId: string, sectionHeading: string) => void;
  onStartWeaknessDrill?: (
    targets: { topicId: string; conceptTag: string }[]
  ) => void;
}

function getCalloutStyles(type: NonNullable<StudySection['callout']>['type']) {
  switch (type) {
    case 'exam-trap':
      return {
        wrapper:
          'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/25',
        iconWrap: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
        title: 'text-rose-900 dark:text-rose-200',
        badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
        label: 'Exam Trap',
        Icon: AlertTriangle,
      };
    case 'rfc-note':
      return {
        wrapper:
          'border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/25',
        iconWrap: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
        title: 'text-blue-900 dark:text-blue-200',
        badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
        label: 'RFC & Standard Note',
        Icon: Info,
      };
    case 'best-practice':
      return {
        wrapper:
          'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/25',
        iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        title: 'text-emerald-900 dark:text-emerald-200',
        badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        label: 'Production Best Practice',
        Icon: ShieldCheck,
      };
    case 'architecture':
    default:
      return {
        wrapper:
          'border-violet-200 bg-violet-50/70 dark:border-violet-900/60 dark:bg-violet-950/25',
        iconWrap: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
        title: 'text-violet-900 dark:text-violet-200',
        badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
        label: 'Architecture Insight',
        Icon: Layers,
      };
  }
}

function getRelationshipBadge(relationship: TopicInteraction['relationship']) {
  switch (relationship) {
    case 'depends-on':
      return {
        label: 'Depends On',
        classes:
          'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      };
    case 'redistributes-into':
      return {
        label: 'Redistributes Into',
        classes:
          'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
      };
    case 'secures':
      return {
        label: 'Secures',
        classes:
          'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      };
    case 'monitors':
      return {
        label: 'Monitors',
        classes:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      };
    case 'transports':
      return {
        label: 'Transports',
        classes:
          'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
      };
    case 'interacts-with':
    default:
      return {
        label: 'Interacts With',
        classes:
          'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
      };
  }
}

function getSectionMasteryBadge(
  status: SectionMasteryStatus | undefined,
  bestScorePercent: number | undefined
) {
  switch (status) {
    case 'mastered':
      return {
        label: `Mastered · ${bestScorePercent ?? 100}%`,
        dot: '✓',
        dotClass: 'text-emerald-600 dark:text-emerald-400',
        badgeClass:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      };
    case 'partially-finished':
      return {
        label: `Partially Finished · ${bestScorePercent ?? 0}%`,
        dot: '◐',
        dotClass: 'text-amber-600 dark:text-amber-400',
        badgeClass:
          'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      };
    case 'unfinished':
      return {
        label: `Unfinished · ${bestScorePercent ?? 0}%`,
        dot: '✕',
        dotClass: 'text-rose-600 dark:text-rose-400',
        badgeClass:
          'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      };
    case 'not-started':
    default:
      return {
        label: 'Not Started',
        dot: '○',
        dotClass: 'text-zinc-400 dark:text-zinc-500',
        badgeClass:
          'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      };
  }
}

function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[13px] text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

function ComparisonTableBlock({
  idPrefix,
  table,
}: {
  idPrefix: string;
  table: NonNullable<StudySection['comparisonTable']>;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/70">
              {table.headers.map((header, hIdx) => (
                <th
                  key={`${idPrefix}-th-${hIdx}`}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {table.rows.map((row, rIdx) => (
              <tr
                key={`${idPrefix}-tr-${rIdx}`}
                className="bg-white transition-colors hover:bg-zinc-50/70 dark:bg-zinc-900/40 dark:hover:bg-zinc-800/40"
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={`${idPrefix}-td-${rIdx}-${cIdx}`}
                    className={cn(
                      'px-4 py-2.5 text-[13px] leading-relaxed',
                      cIdx === 0
                        ? 'font-medium text-zinc-900 dark:text-zinc-100'
                        : 'text-zinc-600 dark:text-zinc-300'
                    )}
                  >
                    <RichText text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CalloutBlock({
  callout,
}: {
  callout: NonNullable<StudySection['callout']>;
}) {
  const calloutMeta = getCalloutStyles(callout.type);
  return (
    <div className={cn('rounded-lg border p-4', calloutMeta.wrapper)}>
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
            calloutMeta.iconWrap
          )}
        >
          <calloutMeta.Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                calloutMeta.badge
              )}
            >
              {calloutMeta.label}
            </span>
            <h4 className={cn('text-sm font-semibold', calloutMeta.title)}>
              {callout.title}
            </h4>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            <RichText text={callout.body} />
          </p>
        </div>
      </div>
    </div>
  );
}

function getDocSourceBadgeClasses(source: OfficialDocLink['source']): string {
  switch (source) {
    case 'Cisco IOS XE 17 Config Guide':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300';
    case 'Cisco Design Guide':
      return 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300';
    case 'Cisco TechNote':
      return 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300';
    case 'IETF RFC':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'Cisco Exam Blueprint':
    default:
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  }
}

export function DeepDiveView({
  topic,
  allTopics,
  relatedTopics,
  initialSectionId,
  onVerifySection,
  onStartWeaknessDrill,
}: DeepDiveViewProps) {
  const {
    hydrated,
    notesByTopic,
    saveTopicNote,
    getSectionStatus,
    getWeakConcepts,
  } = useStudyStore();

  const [noteDraft, setNoteDraft] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);
  const initializedTopicRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (initializedTopicRef.current !== topic.id) {
      setNoteDraft(notesByTopic[topic.id] ?? '');
      setSaveState('idle');
      initializedTopicRef.current = topic.id;
    }
  }, [hydrated, topic.id, notesByTopic]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Smoothly scroll to initialSectionId on mount / update
  useEffect(() => {
    if (!initialSectionId) return;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(initialSectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [initialSectionId, topic.id]);

  const handleNoteChange = (value: string) => {
    setNoteDraft(value);
    setSaveState('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTopicNote(topic.id, value);
      setSaveState('saved');
    }, 350);
  };

  const handleNoteBlur = () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    saveTopicNote(topic.id, noteDraft);
    setSaveState('saved');
  };

  const topicLookup = new Map(allTopics.map((t) => [t.id, t]));
  const prerequisiteTopics = topic.prerequisites
    .map((id) => topicLookup.get(id))
    .filter((item): item is Topic => Boolean(item));

  const nonPrereqRelated = relatedTopics.filter(
    (rel) => !topic.prerequisites.includes(rel.id)
  );

  const weakConcepts = hydrated ? getWeakConcepts(topic.id) : [];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_310px]">
      {/* Main Editorial Study Column */}
      <div className="min-w-0 space-y-10">
        {/* Executive Summary Card */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-6">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Subject Briefing</span>
          </div>
          <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
            {topic.summary}
          </p>
        </section>

        {/* Deep Study Parts */}
        {topic.sections.map((section, idx) => {
          const progress = hydrated ? getSectionStatus(section.id) : null;
          const masteryMeta = getSectionMasteryBadge(
            progress?.status,
            progress?.bestScorePercent
          );
          const hasAttempted = Boolean(progress && progress.attempts > 0);
          const isMastered = progress?.status === 'mastered';

          return (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-28 space-y-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-7"
            >
              {/* Part Header + Live Mastery Badge */}
              <div className="border-b border-zinc-100 pb-4 dark:border-zinc-800">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    Part {idx + 1} of {topic.sections.length}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                      masteryMeta.badgeClass
                    )}
                  >
                    <span className="font-mono">{masteryMeta.dot}</span>
                    <span>{masteryMeta.label}</span>
                  </span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {section.heading}
                </h2>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  <RichText text={section.summary} />
                </p>
              </div>

              {/* Part Intro Prose Content */}
              <div className="space-y-4">
                {section.content.map((paragraph, pIdx) => (
                  <p
                    key={`${section.id}-p-${pIdx}`}
                    className="text-[15px] leading-7 text-zinc-700 dark:text-zinc-300"
                  >
                    <RichText text={paragraph} />
                  </p>
                ))}
              </div>

              {/* Focused Lessons inside this Part */}
              {section.lessons && section.lessons.length > 0 && (
                <div className="space-y-5">
                  {section.lessons.map((lesson, lIdx) => (
                    <div
                      key={lesson.id}
                      id={lesson.id}
                      className="scroll-mt-28 space-y-4 rounded-lg border border-zinc-200/90 bg-zinc-50/40 p-4 dark:border-zinc-800 dark:bg-zinc-950/35 sm:p-5"
                    >
                      <div className="border-b border-zinc-200/70 pb-3 dark:border-zinc-800">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                            {idx + 1}.{lIdx + 1}
                          </span>
                          <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                            {lesson.heading}
                          </h3>
                        </div>
                        {lesson.summary && (
                          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                            <RichText text={lesson.summary} />
                          </p>
                        )}
                      </div>

                      {lesson.content.length > 0 && (
                        <div className="space-y-3">
                          {lesson.content.map((paragraph, lpIdx) => (
                            <p
                              key={`${lesson.id}-p-${lpIdx}`}
                              className="text-[14.5px] leading-7 text-zinc-700 dark:text-zinc-300"
                            >
                              <RichText text={paragraph} />
                            </p>
                          ))}
                        </div>
                      )}

                      {lesson.sequence && lesson.sequence.length > 0 && (
                        <div className="rounded-lg border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/70">
                          <ol className="space-y-3">
                            {lesson.sequence.map((step, sIdx) => (
                              <li
                                key={`${lesson.id}-step-${sIdx}`}
                                className="flex items-start gap-3"
                              >
                                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 font-mono text-[11px] font-bold text-white dark:bg-blue-500">
                                  {sIdx + 1}
                                </span>
                                <div className="min-w-0 flex-1 text-xs leading-relaxed">
                                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                    {step.label}
                                  </span>
                                  <p className="mt-0.5 text-zinc-600 dark:text-zinc-300">
                                    <RichText text={step.detail} />
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {lesson.headerDiagrams &&
                        lesson.headerDiagrams.map((diagram) => (
                          <PacketHeaderDiagramCard
                            key={diagram.id}
                            diagram={diagram}
                          />
                        ))}

                      {lesson.comparisonTable && (
                        <ComparisonTableBlock
                          idPrefix={lesson.id}
                          table={lesson.comparisonTable}
                        />
                      )}

                      {lesson.callout && <CalloutBlock callout={lesson.callout} />}

                      {lesson.keyTakeaways && lesson.keyTakeaways.length > 0 && (
                        <div className="rounded-lg border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                          <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                            <Sparkles className="h-3 w-3 text-emerald-500" />
                            Key Points
                          </h4>
                          <ul className="space-y-1.5">
                            {lesson.keyTakeaways.map((tk, tkIdx) => (
                              <li
                                key={`${lesson.id}-tk-${tkIdx}`}
                                className="flex items-start gap-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300"
                              >
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <span>
                                  <RichText text={tk} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Packet Header Diagram */}
              {section.headerDiagram && (
                <PacketHeaderDiagramCard diagram={section.headerDiagram} />
              )}

              {/* Equipment Interaction SVG Diagram */}
              {section.equipmentDiagram && (
                <EquipmentInteractionDiagramCard
                  diagram={section.equipmentDiagram}
                />
              )}

              {/* Comparison Table */}
              {section.comparisonTable && (
                <ComparisonTableBlock
                  idPrefix={section.id}
                  table={section.comparisonTable}
                />
              )}

              {/* Callout Card */}
              {section.callout && <CalloutBlock callout={section.callout} />}

              {/* Protocol Edge Cases & Failure Modes */}
              {section.edgeCases && section.edgeCases.length > 0 && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/15 sm:p-5">
                  <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    <AlertOctagon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    Protocol Edge Cases & Failure Modes
                  </h4>
                  <div className="space-y-3">
                    {section.edgeCases.map((edge, eIdx) => (
                      <div
                        key={`${section.id}-edge-${eIdx}`}
                        className="rounded-lg border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/90"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h5 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {edge.title}
                          </h5>
                          {edge.relatedProtocol && (
                            <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {edge.relatedProtocol}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 grid gap-2.5 text-xs leading-relaxed sm:grid-cols-3">
                          <div className="rounded-md border border-zinc-100 bg-zinc-50/80 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                              Trigger
                            </span>
                            <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                              <RichText text={edge.triggerCondition} />
                            </p>
                          </div>
                          <div className="rounded-md border border-rose-100 bg-rose-50/60 p-2.5 dark:border-rose-900/40 dark:bg-rose-950/20">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                              Observed Behavior
                            </span>
                            <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                              <RichText text={edge.behavior} />
                            </p>
                          </div>
                          <div className="rounded-md border border-emerald-100 bg-emerald-50/60 p-2.5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              Remediation
                            </span>
                            <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                              <RichText text={edge.remediation} />
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Takeaways Checklist */}
              {section.keyTakeaways.length > 0 && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
                  <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                    Key Engineering Takeaways
                  </h4>
                  <ul className="space-y-2">
                    {section.keyTakeaways.map((takeaway, tIdx) => (
                      <li
                        key={`${section.id}-tk-${tIdx}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>
                          <RichText text={takeaway} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Part Verification Gate (90%+ Required) */}
              <div
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center',
                  isMastered
                    ? 'border-emerald-300/80 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                    : 'border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/25'
                )}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'text-xs font-bold uppercase tracking-wider',
                        isMastered
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-blue-800 dark:text-blue-300'
                      )}
                    >
                      Part Verification Gate ({MASTERY_THRESHOLD_PERCENT}%+ Required)
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300">
                    {hasAttempted && progress ? (
                      <>
                        Best Score:{' '}
                        <strong className="font-mono">
                          {progress.bestScorePercent}%
                        </strong>{' '}
                        ({progress.attempts}{' '}
                        {progress.attempts === 1 ? 'attempt' : 'attempts'}) ·{' '}
                        {isMastered
                          ? 'Threshold met — part mastered.'
                          : `Score ${MASTERY_THRESHOLD_PERCENT}%+ on a fresh 10-question dynamic pool to master this part.`}
                      </>
                    ) : (
                      `Pass a 10-question dynamic verification pool at ${MASTERY_THRESHOLD_PERCENT}%+ (9/10) to master this part and unlock cumulative labs.`
                    )}
                  </p>
                </div>

                {onVerifySection && (
                  <button
                    type="button"
                    onClick={() => onVerifySection(section.id, section.heading)}
                    className={cn(
                      'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors',
                      isMastered
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    )}
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>
                      {hasAttempted
                        ? 'Retake Fresh Pool'
                        : 'Verify Part Mastery (10-Question Dynamic Pool)'}
                    </span>
                  </button>
                )}
              </div>
            </section>
          );
        })}

        {/* Equipment-to-Equipment Matrix */}
        {topic.equipmentInteractions && topic.equipmentInteractions.length > 0 && (
          <section id="equipment-matrix" className="scroll-mt-28 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                <Network className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                Equipment-to-Equipment Interaction Matrix
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Hardware roles, control/data-plane protocol exchanges, and operational failure impacts across devices
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/70">
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Equipment Type
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Role
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Protocol Exchange
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                        Failure Impact
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {topic.equipmentInteractions.map((item, idx) => (
                      <tr
                        key={`eq-row-${idx}`}
                        className="align-top transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-4 py-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.equipmentType}
                        </td>
                        <td className="px-4 py-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                          {item.roleInDomain}
                        </td>
                        <td className="px-4 py-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                          {item.protocolExchange}
                        </td>
                        <td className="px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                          {item.failureImpact}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* CLI Command Explorer */}
        <section id="cli-explorer" className="scroll-mt-28">
          <CliCommandExplorer commands={topic.cliCommands} />
        </section>

        {/* Cross-Subject Interactions */}
        {topic.interactions.length > 0 && (
          <section id="cross-interactions" className="scroll-mt-28 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  <GitBranch className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Cross-Subject Interactions
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  How {topic.title} interacts with neighboring protocols and exam domains
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {topic.interactions.map((interaction, idx) => {
                const relBadge = getRelationshipBadge(interaction.relationship);
                return (
                  <div
                    key={`${interaction.targetTopicId}-${idx}`}
                    className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                            relBadge.classes
                          )}
                        >
                          {relBadge.label}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                        {interaction.targetTitle}
                      </h3>

                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                        {interaction.explanation}
                      </p>

                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          Exam Scenario
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                          {interaction.examScenario}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                      <Link
                        href={`/certs/${topic.certId}/topics/${interaction.targetTopicId}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <span>Open {interaction.targetTitle}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Official Cisco Documentation & IETF RFCs */}
        {topic.officialDocs && topic.officialDocs.length > 0 && (
          <section id="official-docs" className="scroll-mt-28 space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                <FileText className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                Official Cisco Documentation & IETF RFCs
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Primary Cisco IOS XE 17 configuration guides, design references, and authoritative IETF standards
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {topic.officialDocs.map((doc, idx) => (
                <a
                  key={`official-doc-${idx}`}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-blue-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-blue-700"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold',
                          getDocSourceBadgeClasses(doc.source)
                        )}
                      >
                        {doc.source}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-zinc-900 group-hover:text-blue-700 dark:text-zinc-100 dark:group-hover:text-blue-300">
                      {doc.title}
                    </h3>
                    {doc.note && (
                      <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {doc.note}
                      </p>
                    )}
                  </div>
                  <span className="mt-3 truncate font-mono text-[10px] text-zinc-400">
                    {doc.url}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Right Sticky Sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
        {/* Quick Part & Lesson Jump Links with Live Mastery Dots */}
        <div className="max-h-[calc(100vh-9rem)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <Compass className="h-3.5 w-3.5" />
            On This Subject
          </h3>
          <nav className="space-y-1">
            {topic.sections.map((section, idx) => {
              const progress = hydrated ? getSectionStatus(section.id) : null;
              const masteryMeta = getSectionMasteryBadge(
                progress?.status,
                progress?.bestScorePercent
              );
              return (
                <div key={`jump-${section.id}`} className="space-y-0.5">
                  <a
                    href={`#${section.id}`}
                    className="flex items-start justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    <span className="flex items-start gap-2">
                      <span
                        className={cn(
                          'mt-0.5 font-mono text-xs font-bold leading-none',
                          masteryMeta.dotClass
                        )}
                        title={masteryMeta.label}
                      >
                        {masteryMeta.dot}
                      </span>
                      <span className="leading-snug">
                        <span className="mr-1 font-mono text-[10px] text-zinc-400">
                          0{idx + 1}
                        </span>
                        {section.heading}
                      </span>
                    </span>
                    {progress && progress.attempts > 0 && (
                      <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                        {progress.bestScorePercent}%
                      </span>
                    )}
                  </a>
                  {section.lessons && section.lessons.length > 0 && (
                    <div className="ml-5 space-y-0.5 border-l border-zinc-200 pl-2 dark:border-zinc-800">
                      {section.lessons.map((lesson, lIdx) => (
                        <a
                          key={`jump-${lesson.id}`}
                          href={`#${lesson.id}`}
                          className="block rounded px-2 py-1 text-[11px] leading-snug text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        >
                          <span className="mr-1 font-mono text-[10px] text-zinc-400">
                            {idx + 1}.{lIdx + 1}
                          </span>
                          {lesson.heading}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {topic.equipmentInteractions &&
              topic.equipmentInteractions.length > 0 && (
                <a
                  href="#equipment-matrix"
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <span className="font-mono text-[10px] text-zinc-400">EQP</span>
                  <span>Equipment Matrix</span>
                </a>
              )}
            <a
              href="#cli-explorer"
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <span className="font-mono text-[10px] text-zinc-400">CLI</span>
              <span>CLI Command Explorer</span>
            </a>
            {topic.interactions.length > 0 && (
              <a
                href="#cross-interactions"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <span className="font-mono text-[10px] text-zinc-400">MAP</span>
                <span>Cross-Subject Interactions</span>
              </a>
            )}
            {topic.officialDocs && topic.officialDocs.length > 0 && (
              <a
                href="#official-docs"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <span className="font-mono text-[10px] text-zinc-400">DOC</span>
                <span>Official Cisco & RFCs</span>
              </a>
            )}
          </nav>
        </div>

        {/* Weak Concepts Detected */}
        {weakConcepts.length > 0 && (
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/20">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                Weak Concepts Detected
              </h3>
              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                {weakConcepts.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {weakConcepts.slice(0, 5).map((concept) => (
                <div
                  key={concept.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-rose-200/70 bg-white px-2.5 py-1.5 text-xs dark:border-rose-900/40 dark:bg-zinc-900/80"
                >
                  <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                    {concept.conceptTag}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                    {concept.lastScorePercent}% ({concept.missedCount} miss
                    {concept.missedCount === 1 ? '' : 'es'})
                  </span>
                </div>
              ))}
            </div>
            {onStartWeaknessDrill && (
              <button
                type="button"
                onClick={() =>
                  onStartWeaknessDrill(
                    weakConcepts.map((c) => ({
                      topicId: c.topicId,
                      conceptTag: c.conceptTag,
                    }))
                  )
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
              >
                <Zap className="h-3.5 w-3.5" />
                Drill Weak Concepts
              </button>
            )}
          </div>
        )}

        {/* Prerequisites & Related Subjects */}
        {(prerequisiteTopics.length > 0 || nonPrereqRelated.length > 0) && (
          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
            {prerequisiteTopics.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Prerequisites
                </h3>
                <div className="space-y-1.5">
                  {prerequisiteTopics.map((pre) => (
                    <Link
                      key={pre.id}
                      href={`/certs/${topic.certId}/topics/${pre.id}`}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-blue-800"
                    >
                      <span className="truncate pr-2">
                        {pre.blueprintCode} {pre.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {nonPrereqRelated.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Related Subjects
                </h3>
                <div className="space-y-1.5">
                  {nonPrereqRelated.map((rel) => (
                    <Link
                      key={rel.id}
                      href={`/certs/${topic.certId}/topics/${rel.id}`}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-blue-800"
                    >
                      <span className="truncate pr-2">
                        {rel.blueprintCode} {rel.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RFC References */}
        {topic.rfcReferences && topic.rfcReferences.length > 0 && (
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <FileText className="h-3.5 w-3.5" />
              Standards & RFCs
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {topic.rfcReferences.map((rfc) => (
                <span
                  key={rfc}
                  className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                >
                  {rfc}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Persisted Study Notes */}
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <StickyNote className="h-3.5 w-3.5 text-amber-500" />
              Personal Study Notes
            </h3>
            <span className="text-[11px] font-medium text-zinc-400">
              {!hydrated
                ? 'Loading...'
                : saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'saved'
                    ? 'Saved'
                    : 'Auto-saved'}
            </span>
          </div>
          <textarea
            value={noteDraft}
            onChange={(e) => handleNoteChange(e.target.value)}
            onBlur={handleNoteBlur}
            disabled={!hydrated}
            rows={6}
            placeholder="Jot down IOS-XE syntax traps, timers, or lab observations for this subject..."
            className="w-full resize-y rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:focus:border-blue-500 dark:focus:bg-zinc-950"
          />
        </div>
      </aside>
    </div>
  );
}
