'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FlaskConical,
  ListChecks,
  Server,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { Topic } from '@/types/curriculum';
import { getTopologyForTopic } from '@/lib/emulator';
import { cn, getDifficultyBadgeClasses } from '@/lib/utils';
import { LiveTopologyCanvas } from '@/components/topology/LiveTopologyCanvas';

export interface SubjectLabViewProps {
  topic: Topic;
}

export function SubjectLabView({ topic }: SubjectLabViewProps) {
  const { labGuide } = topic;
  const topology = useMemo(() => getTopologyForTopic(topic.id), [topic.id]);

  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>(
    {}
  );
  const [expandedHints, setExpandedHints] = useState<Record<number, boolean>>(
    {}
  );
  const [revealedChallenges, setRevealedChallenges] = useState<
    Record<number, boolean>
  >({});

  const completedCount = labGuide.steps.filter(
    (step) => completedSteps[step.stepNumber]
  ).length;

  const toggleStepDone = (stepNumber: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  const toggleStepHint = (stepNumber: number) => {
    setExpandedHints((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  const toggleChallengeReveal = (idx: number) => {
    setRevealedChallenges((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return (
    <div className="space-y-8">
      {/* Lab Header & Objectives */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <FlaskConical className="h-4 w-4" />
                Guided Hands-On Lab
              </span>
              <span
                className={cn(
                  'rounded-md border px-2 py-0.5 text-[11px] font-medium',
                  getDifficultyBadgeClasses(labGuide.difficulty)
                )}
              >
                {labGuide.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                <Clock className="h-3 w-3" />~{labGuide.estimatedMinutes}m
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {labGuide.title}
            </h2>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="text-zinc-500 dark:text-zinc-400">Lab Progress: </span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {completedCount}/{labGuide.steps.length} steps
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* Objectives */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              <ListChecks className="h-4 w-4 text-emerald-500" />
              Lab Objectives
            </h3>
            <ul className="space-y-2">
              {labGuide.objectives.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Device Inventory */}
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              <Server className="h-4 w-4 text-blue-500" />
              Lab Device Inventory
            </h3>
            <div className="space-y-2">
              {labGuide.devices.map((dev) => (
                <div
                  key={dev.name}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {dev.name}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {dev.role} • {dev.platform}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {dev.interfaces.map((iface) => (
                      <span
                        key={iface}
                        className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        {iface}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Live Topology Workbench */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Interactive Lab Topology & CLI Console ({topology.name})
          </h3>
        </div>
        <LiveTopologyCanvas topology={topology} />
      </section>

      {/* Numbered Interactive Lab Steps */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Verification & Implementation Steps
        </h3>
        <div className="space-y-3">
          {labGuide.steps.map((step) => {
            const isDone = Boolean(completedSteps[step.stepNumber]);
            const isHintOpen = Boolean(expandedHints[step.stepNumber]);

            return (
              <div
                key={step.stepNumber}
                className={cn(
                  'rounded-xl border bg-white p-4 shadow-sm transition-colors dark:bg-zinc-900/70 sm:p-5',
                  isDone
                    ? 'border-emerald-300 dark:border-emerald-900/60'
                    : 'border-zinc-200 dark:border-zinc-800'
                )}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleStepDone(step.stepNumber)}
                    aria-label={`Mark step ${step.stepNumber} complete`}
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors',
                      isDone
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-600 hover:border-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                    )}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : step.stepNumber}
                  </button>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4
                        className={cn(
                          'text-base font-semibold',
                          isDone
                            ? 'text-emerald-800 line-through decoration-emerald-500/50 dark:text-emerald-300'
                            : 'text-zinc-900 dark:text-zinc-100'
                        )}
                      >
                        {step.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => toggleStepHint(step.stepNumber)}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        {isHintOpen ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                        CLI Hint & Expected Output
                      </button>
                    </div>

                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {step.instruction}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                        Verify:
                      </span>
                      <code className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                        {step.verificationCommand}
                      </code>
                    </div>

                    {isHintOpen && (
                      <div className="mt-2 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
                        {step.cliHint && (
                          <div>
                            <span className="mb-1 flex items-center gap-1 font-semibold text-zinc-600 dark:text-zinc-300">
                              <Terminal className="h-3.5 w-3.5 text-blue-500" />
                              CLI Hint
                            </span>
                            <pre className="overflow-x-auto rounded bg-zinc-950 p-2.5 font-mono text-[11px] text-sky-300">
                              <code>{step.cliHint}</code>
                            </pre>
                          </div>
                        )}
                        <div>
                          <span className="block font-semibold text-zinc-600 dark:text-zinc-300">
                            Expected Verification Result
                          </span>
                          <p className="mt-1 leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {step.expectedResult}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Troubleshooting Challenges */}
      {labGuide.troubleshootingChallenges.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <Wrench className="h-4 w-4 text-amber-500" />
            Troubleshooting Challenges
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {labGuide.troubleshootingChallenges.map((challenge, idx) => {
              const revealed = Boolean(revealedChallenges[idx]);
              return (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          Ticket #{idx + 1} Symptom
                        </span>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
                          {challenge.symptom}
                        </p>
                      </div>
                    </div>

                    {revealed && (
                      <div className="space-y-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/25">
                        <div>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                            Root Cause:{' '}
                          </span>
                          <span className="text-zinc-700 dark:text-zinc-300">
                            {challenge.rootCause}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                            Remediation:{' '}
                          </span>
                          <span className="text-zinc-700 dark:text-zinc-300">
                            {challenge.fix}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => toggleChallengeReveal(idx)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      {revealed ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Hide Root Cause & Fix
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Reveal Root Cause & Fix
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
