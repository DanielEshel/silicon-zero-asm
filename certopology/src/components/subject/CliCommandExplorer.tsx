'use client';

import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Terminal,
  Sparkles,
} from 'lucide-react';
import type { CliCommandReference } from '@/types/curriculum';
import { cn } from '@/lib/utils';

interface CliCommandExplorerProps {
  commands: CliCommandReference[];
}

function getModePillClasses(mode: CliCommandReference['mode']): string {
  switch (mode) {
    case 'Global Config':
      return 'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300';
    case 'Router Config':
      return 'bg-indigo-500/10 text-indigo-700 border-indigo-500/25 dark:text-indigo-300';
    case 'Interface Config':
      return 'bg-teal-500/10 text-teal-700 border-teal-500/25 dark:text-teal-300';
    case 'Privileged EXEC':
      return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300';
    case 'Debug':
      return 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300';
    default:
      return 'bg-zinc-500/10 text-zinc-700 border-zinc-500/25 dark:text-zinc-300';
  }
}

export function CliCommandExplorer({ commands }: CliCommandExplorerProps) {
  const [selectedId, setSelectedId] = useState<string>(commands[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openOutputs, setOpenOutputs] = useState<Record<string, boolean>>({});
  const [activeTokenIndex, setActiveTokenIndex] = useState<number | null>(null);

  if (commands.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
        No CLI command references are defined for this subject yet.
      </div>
    );
  }

  const activeCmd =
    commands.find((cmd) => cmd.id === selectedId) ?? commands[0];

  const isOutputOpen = openOutputs[activeCmd.id] ?? true;

  const handleSelectCommand = (id: string) => {
    setSelectedId(id);
    setActiveTokenIndex(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const toggleOutput = (id: string) => {
    setOpenOutputs((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const activeToken =
    activeTokenIndex !== null ? activeCmd.annotations[activeTokenIndex] : null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80">
      {/* Header & Command Tabs */}
      <div className="border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 dark:bg-zinc-800">
              <Terminal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                IOS-XE CLI Command Explorer
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Inspect syntax, annotated tokens, production config, and verification output
              </p>
            </div>
          </div>
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {commands.length} {commands.length === 1 ? 'command' : 'commands'}
          </span>
        </div>

        <div
          className="mt-3 flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="CLI command reference tabs"
        >
          {commands.map((cmd, idx) => {
            const isSelected = cmd.id === activeCmd.id;
            return (
              <button
                key={cmd.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectCommand(cmd.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                  isSelected
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm dark:border-blue-500 dark:bg-blue-600'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
                )}
              >
                <span
                  className={cn(
                    'font-mono text-[10px]',
                    isSelected ? 'text-blue-100' : 'text-zinc-400'
                  )}
                >
                  0{idx + 1}
                </span>
                <span>{cmd.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Command Body */}
      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {activeCmd.title}
              </h4>
              <span
                className={cn(
                  'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                  getModePillClasses(activeCmd.mode)
                )}
              >
                {activeCmd.mode}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {activeCmd.purpose}
            </p>
          </div>
        </div>

        {/* Syntax Block */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Command Syntax
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`${activeCmd.id}-syntax`, activeCmd.syntax)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              {copiedId === `${activeCmd.id}-syntax` ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy syntax</span>
                </>
              )}
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3 font-mono text-xs text-sky-300 sm:text-[13px]">
            <code>{activeCmd.syntax}</code>
          </div>
        </div>

        {/* Example Configuration */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              IOS-XE Example Configuration
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`${activeCmd.id}-cfg`, activeCmd.exampleConfig)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              {copiedId === `${activeCmd.id}-cfg` ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy config</span>
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
            <code>
              {activeCmd.exampleConfig.split('\n').map((line, i) => {
                const isHighlighted =
                  activeToken &&
                  line.toLowerCase().includes(activeToken.token.toLowerCase());
                return (
                  <span
                    key={`${activeCmd.id}-line-${i}`}
                    className={cn(
                      'block rounded px-1 -mx-1',
                      isHighlighted && 'bg-blue-500/20 text-blue-200'
                    )}
                  >
                    {line || ' '}
                  </span>
                );
              })}
            </code>
          </pre>
        </div>

        {/* Token-by-Token Annotations */}
        {activeCmd.annotations.length > 0 && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive Token Breakdown (click token to highlight)
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {activeCmd.annotations.map((ann, idx) => {
                const isActive = activeTokenIndex === idx;
                return (
                  <button
                    key={`${activeCmd.id}-ann-${idx}`}
                    type="button"
                    onClick={() =>
                      setActiveTokenIndex((prev) => (prev === idx ? null : idx))
                    }
                    className={cn(
                      'flex flex-col items-start rounded-lg border p-3 text-left transition-all',
                      isActive
                        ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30 dark:border-blue-500/70 dark:bg-blue-950/30'
                        : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700'
                    )}
                  >
                    <code className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-xs font-medium text-emerald-300 dark:bg-zinc-800">
                      {ann.token}
                    </code>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {ann.explanation}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Collapsible Sample Output */}
        {activeCmd.sampleOutput && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => toggleOutput(activeCmd.id)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
            >
              <span className="flex items-center gap-2">
                {isOutputOpen ? (
                  <ChevronDown className="h-4 w-4 text-zinc-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                )}
                <span>Sample Verification Output</span>
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {isOutputOpen ? 'Hide' : 'Show'}
              </span>
            </button>
            {isOutputOpen && (
              <div className="border-t border-zinc-200 bg-zinc-950 p-4 dark:border-zinc-800 rounded-b-lg">
                <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-300/90">
                  <code>{activeCmd.sampleOutput}</code>
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
