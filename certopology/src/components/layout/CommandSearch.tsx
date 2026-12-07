'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Compass,
  FileText,
  FlaskConical,
  Layers,
  Search,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { CERTIFICATIONS, ENARSI_TOPICS } from '@/data';
import { cn, getProtocolBadgeClasses } from '@/lib/utils';

export interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  kind: 'cert' | 'topic' | 'section' | 'shortcut';
  shortcutIcon?: 'overview' | 'weak-areas' | 'quiz' | 'lab';
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  tags?: string[];
  matchedCli?: string;
  matchedDoc?: string;
  disabled?: boolean;
}

const ENARSI_SHORTCUTS: SearchResultItem[] = [
  {
    id: 'shortcut-enarsi-overview',
    kind: 'shortcut',
    shortcutIcon: 'overview',
    title: 'ENARSI Overview',
    subtitle: '300-410 ENARSI mastery dashboard across 4 domains & 18 topics',
    href: '/certs/ccnp-enarsi',
    badge: 'Active',
  },
  {
    id: 'shortcut-weak-areas',
    kind: 'shortcut',
    shortcutIcon: 'weak-areas',
    title: 'Weak Areas Diagnostics',
    subtitle: 'Concept-level weakness radar, missed counts, and targeted drills',
    href: '/certs/ccnp-enarsi/weak-areas',
    badge: 'Radar',
  },
  {
    id: 'shortcut-enarsi-quiz',
    kind: 'shortcut',
    shortcutIcon: 'quiz',
    title: 'Custom Exam Quiz',
    subtitle: 'Scoped protocol, CLI, and multi-domain practice assessments',
    href: '/certs/ccnp-enarsi/quiz',
    badge: 'Quiz',
  },
  {
    id: 'shortcut-lab-builder',
    kind: 'shortcut',
    shortcutIcon: 'lab',
    title: 'Cumulative Lab Builder',
    subtitle: 'Dynamic multi-protocol labs layered by your 90%+ mastered topics',
    href: '/certs/ccnp-enarsi/lab-builder',
    badge: 'Lab',
  },
];

function renderResultIcon(item: SearchResultItem) {
  if (item.kind === 'cert') {
    return <Compass className="h-3.5 w-3.5" />;
  }
  if (item.kind === 'shortcut') {
    if (item.shortcutIcon === 'weak-areas') {
      return <Activity className="h-3.5 w-3.5" />;
    }
    if (item.shortcutIcon === 'quiz') {
      return <FlaskConical className="h-3.5 w-3.5" />;
    }
    if (item.shortcutIcon === 'lab') {
      return <Wrench className="h-3.5 w-3.5" />;
    }
    return <BookOpen className="h-3.5 w-3.5" />;
  }
  if (item.kind === 'section') {
    return <Layers className="h-3.5 w-3.5" />;
  }
  if (item.matchedCli) {
    return <Terminal className="h-3.5 w-3.5" />;
  }
  if (item.matchedDoc) {
    return <FileText className="h-3.5 w-3.5" />;
  }
  return <BookOpen className="h-3.5 w-3.5" />;
}

export function CommandSearch({ open, onClose }: CommandSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim().toLowerCase();

    if (!trimmed) {
      const featuredTopics: SearchResultItem[] = ENARSI_TOPICS.slice(0, 6).map(
        (topic) => ({
          id: `topic-${topic.id}`,
          kind: 'topic',
          title: topic.title,
          subtitle: topic.subtitle,
          href: `/certs/ccnp-enarsi/topics/${topic.id}`,
          badge: topic.blueprintCode,
          tags: topic.protocolTags.slice(0, 3),
        })
      );

      return [...ENARSI_SHORTCUTS, ...featuredTopics];
    }

    const shortcutMatches = ENARSI_SHORTCUTS.filter((shortcut) =>
      `${shortcut.title} ${shortcut.subtitle} ${shortcut.badge ?? ''}`
        .toLowerCase()
        .includes(trimmed)
    );

    const certMatches: SearchResultItem[] = CERTIFICATIONS.filter((cert) => {
      const haystack = [
        cert.code,
        cert.shortName,
        cert.name,
        cert.vendorLabel,
        cert.track,
        cert.level,
        cert.description,
        ...cert.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    }).map((cert) => ({
      id: `cert-${cert.id}`,
      kind: 'cert',
      title: `${cert.code} — ${cert.name}`,
      subtitle: `${cert.vendorLabel} · ${cert.track} · ${cert.level}`,
      href: cert.status === 'planned' ? '/' : `/certs/${cert.id}`,
      badge:
        cert.status === 'active'
          ? 'Active'
          : cert.status === 'preview'
          ? 'Preview'
          : 'Planned',
      tags: cert.tags.slice(0, 3),
      disabled: cert.status === 'planned',
    }));

    const topicMatches: SearchResultItem[] = [];
    const sectionMatches: SearchResultItem[] = [];

    for (const topic of ENARSI_TOPICS) {
      const matchedCommand = topic.cliCommands.find((cmd) => {
        const cmdText = [
          cmd.title,
          cmd.syntax,
          cmd.exampleConfig,
          cmd.purpose,
        ]
          .join(' ')
          .toLowerCase();
        return cmdText.includes(trimmed);
      });

      const matchedDoc = (topic.officialDocs ?? []).find((doc) => {
        const docText = [doc.title, doc.source, doc.note ?? '']
          .join(' ')
          .toLowerCase();
        return docText.includes(trimmed);
      });

      const topicText = [
        topic.blueprintCode,
        topic.title,
        topic.subtitle,
        topic.summary,
        ...topic.protocolTags,
        ...(topic.rfcReferences ?? []),
      ]
        .join(' ')
        .toLowerCase();

      if (topicText.includes(trimmed) || matchedCommand || matchedDoc) {
        topicMatches.push({
          id: `topic-${topic.id}`,
          kind: 'topic',
          title: topic.title,
          subtitle: topic.subtitle,
          href: `/certs/ccnp-enarsi/topics/${topic.id}`,
          badge: topic.blueprintCode,
          tags: topic.protocolTags.slice(0, 3),
          matchedCli: matchedCommand ? matchedCommand.syntax : undefined,
          matchedDoc: matchedDoc
            ? `${matchedDoc.source}: ${matchedDoc.title}`
            : undefined,
        });
      }

      for (const section of topic.sections) {
        const sectionHeading = section.heading.toLowerCase();
        const sectionSummary = section.summary.toLowerCase();
        if (sectionHeading.includes(trimmed) || sectionSummary.includes(trimmed)) {
          sectionMatches.push({
            id: `section-${topic.id}-${section.id}`,
            kind: 'section',
            title: section.heading,
            subtitle: `${topic.blueprintCode} ${topic.title} — ${section.summary}`,
            href: `/certs/ccnp-enarsi/topics/${topic.id}?section=${section.id}`,
            badge: 'Part',
            tags: topic.protocolTags.slice(0, 2),
          });
        }
        for (const lesson of section.lessons ?? []) {
          const lessonHeading = lesson.heading.toLowerCase();
          const lessonSummary = (lesson.summary ?? '').toLowerCase();
          if (lessonHeading.includes(trimmed) || lessonSummary.includes(trimmed)) {
            sectionMatches.push({
              id: `lesson-${topic.id}-${lesson.id}`,
              kind: 'section',
              title: lesson.heading,
              subtitle: `${topic.blueprintCode} ${topic.title} · ${section.heading}`,
              href: `/certs/ccnp-enarsi/topics/${topic.id}?section=${lesson.id}`,
              badge: 'Lesson',
              tags: topic.protocolTags.slice(0, 2),
            });
          }
        }
      }
    }

    return [
      ...shortcutMatches,
      ...certMatches,
      ...topicMatches.slice(0, 8),
      ...sectionMatches.slice(0, 6),
    ].slice(0, 16);
  }, [query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [results.length, query]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length === 0 ? 0 : (prev + 1) % results.length
        );
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length === 0
            ? 0
            : (prev - 1 + results.length) % results.length
        );
        return;
      }

      if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        const target = results[selectedIndex];
        if (!target.disabled) {
          onClose();
          router.push(target.href);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, results, selectedIndex, router]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command search"
    >
      <div
        className="fixed inset-0 bg-zinc-950/45 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#111113]">
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search certifications, ENARSI topics, sections, CLI commands, or Cisco docs..."
            className="w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-500"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <kbd className="hidden rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 sm:inline-block dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No matching topics, sections, certifications, or CLI commands
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Try searching for &ldquo;OSPF&rdquo;, &ldquo;BGP&rdquo;,
                &ldquo;show ip route&rdquo;, &ldquo;DMVPN&rdquo;, or
                &ldquo;CoPP&rdquo;.
              </p>
            </div>
          ) : (
            <ul className="space-y-1" role="listbox">
              {results.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <li key={item.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      disabled={item.disabled}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        if (item.disabled) return;
                        onClose();
                        router.push(item.href);
                      }}
                      className={cn(
                        'flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                        item.disabled
                          ? 'cursor-not-allowed opacity-60'
                          : isSelected
                          ? 'bg-blue-50/90 text-zinc-950 dark:bg-blue-950/40 dark:text-zinc-50'
                          : 'text-zinc-800 hover:bg-zinc-100/80 dark:text-zinc-200 dark:hover:bg-zinc-800/60'
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={cn(
                            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                            isSelected
                              ? 'border-blue-200 bg-white text-blue-600 dark:border-blue-800 dark:bg-zinc-900 dark:text-blue-400'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                          )}
                        >
                          {renderResultIcon(item)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.badge ? (
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                {item.badge}
                              </span>
                            ) : null}
                            <span className="truncate text-sm font-medium text-zinc-950 dark:text-zinc-50">
                              {item.title}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                            {item.subtitle}
                          </p>
                          {item.matchedCli ? (
                            <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300">
                              <Terminal className="h-3 w-3 shrink-0 text-blue-600 dark:text-blue-400" />
                              <span className="truncate">{item.matchedCli}</span>
                            </div>
                          ) : null}
                          {item.matchedDoc ? (
                            <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded border border-blue-200 bg-blue-50/70 px-2 py-0.5 text-[11px] text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-300">
                              <FileText className="h-3 w-3 shrink-0" />
                              <span className="truncate">{item.matchedDoc}</span>
                            </div>
                          ) : null}
                          {item.tags && item.tags.length > 0 ? (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {item.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className={cn(
                                    'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                    getProtocolBadgeClasses(tag)
                                  )}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      {!item.disabled ? (
                        <ArrowRight
                          className={cn(
                            'mt-1.5 h-3.5 w-3.5 shrink-0 transition-opacity',
                            isSelected
                              ? 'text-blue-600 opacity-100 dark:text-blue-400'
                              : 'text-zinc-400 opacity-0'
                          )}
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/80 px-4 py-2 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="font-mono font-semibold">↑↓</kbd> navigate
            </span>
            <span>
              <kbd className="font-mono font-semibold">↵</kbd> open
            </span>
          </div>
          <span>18 ENARSI topics · Sections, CLI, RFC &amp; Cisco Docs</span>
        </div>
      </div>
    </div>
  );
}
