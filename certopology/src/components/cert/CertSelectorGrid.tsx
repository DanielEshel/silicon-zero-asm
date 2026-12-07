'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { CERTIFICATIONS, getTopicsForCert } from '@/data';
import { useStudyStore } from '@/lib/store';
import { cn, formatDuration, getProtocolBadgeClasses } from '@/lib/utils';
import type { CertificationLevel, CertificationMeta, VendorId } from '@/types/certification';

const VENDOR_FILTERS: { id: 'all' | VendorId; label: string }[] = [
  { id: 'all', label: 'All Vendors' },
  { id: 'cisco', label: 'Cisco' },
  { id: 'juniper', label: 'Juniper' },
  { id: 'arista', label: 'Arista' },
  { id: 'aws', label: 'AWS' },
];

const LEVEL_FILTERS: ('All Levels' | CertificationLevel)[] = [
  'All Levels',
  'Associate',
  'Professional',
  'Expert',
  'Specialty',
];

function getStatusBadge(status: CertificationMeta['status']) {
  if (status === 'active') {
    return (
      <Badge variant="emerald" size="sm">
        <CheckCircle2 className="h-3 w-3" />
        Active &amp; Complete
      </Badge>
    );
  }
  if (status === 'preview') {
    return (
      <Badge variant="blue" size="sm">
        <Sparkles className="h-3 w-3" />
        Blueprint Preview
      </Badge>
    );
  }
  return (
    <Badge variant="muted" size="sm">
      <Lock className="h-3 w-3" />
      Planned
    </Badge>
  );
}

export function CertSelectorGrid() {
  const [selectedVendor, setSelectedVendor] = useState<'all' | VendorId>('all');
  const [selectedLevel, setSelectedLevel] = useState<
    'All Levels' | CertificationLevel
  >('All Levels');
  const { hydrated, getCertProgress } = useStudyStore();

  const filteredCertifications = useMemo(() => {
    return CERTIFICATIONS.filter((cert) => {
      const matchesVendor =
        selectedVendor === 'all' || cert.vendor === selectedVendor;
      const matchesLevel =
        selectedLevel === 'All Levels' || cert.level === selectedLevel;
      return matchesVendor && matchesLevel;
    });
  }, [selectedVendor, selectedLevel]);

  return (
    <section id="certifications" className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-2xl">
            Certification Tracks
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Select an active curriculum for full protocol deep dives, scoped
            assessments, and interactive topology labs.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:items-end">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter certifications by vendor"
          >
            {VENDOR_FILTERS.map((vendor) => {
              const active = selectedVendor === vendor.id;
              return (
                <button
                  key={vendor.id}
                  type="button"
                  onClick={() => setSelectedVendor(vendor.id)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                  )}
                >
                  {vendor.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter certifications by level"
          >
            {LEVEL_FILTERS.map((level) => {
              const active = selectedLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSelectedLevel(level)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-zinc-200 bg-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
                  )}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredCertifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#111113]">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            No certification tracks match those filters yet.
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Reset the vendor or level filter to view available and upcoming
            tracks.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedVendor('all');
              setSelectedLevel('All Levels');
            }}
            className="mt-4 inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCertifications.map((cert) => {
            const topics = getTopicsForCert(cert.id);
            const topicIds = topics.map((t) => t.id);
            const progress = hydrated
              ? getCertProgress(topicIds)
              : { completed: 0, total: topicIds.length, percent: 0 };

            const isActive = cert.status === 'active';
            const isPreview = cert.status === 'preview';
            const isPlanned = cert.status === 'planned';

            return (
              <article
                key={cert.id}
                className={cn(
                  'group flex flex-col justify-between rounded-xl border bg-white p-5 transition-all dark:bg-[#111113]',
                  isActive
                    ? 'border-zinc-200 shadow-sm hover:border-blue-500/60 hover:shadow-md dark:border-zinc-800 dark:hover:border-blue-500/50'
                    : isPreview
                    ? 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'
                    : 'border-zinc-200/80 opacity-85 dark:border-zinc-800/80'
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {cert.vendorLabel}
                      </span>
                      <span>·</span>
                      <span>{cert.track}</span>
                      <span>·</span>
                      <span>{cert.level}</span>
                    </div>
                    {getStatusBadge(cert.status)}
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block font-mono text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                        {cert.code}
                      </span>
                      <h3 className="mt-1 text-base font-semibold leading-snug tracking-tight text-zinc-950 dark:text-zinc-50">
                        {cert.name}
                      </h3>
                    </div>

                    {isActive ? (
                      <ProgressRing
                        percent={progress.percent}
                        size={52}
                        strokeWidth={4}
                        className="shrink-0"
                      />
                    ) : null}
                  </div>

                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {cert.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-zinc-400" />
                      {cert.domains.length} domains
                      {isActive && topics.length > 0
                        ? ` · ${topics.length} subjects`
                        : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" />
                      {formatDuration(cert.durationMinutes * 60)}
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {cert.tags.slice(0, 5).map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          'rounded border px-2 py-0.5 text-[11px] font-medium',
                          getProtocolBadgeClasses(tag)
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
                  {isActive ? (
                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-medium text-zinc-600 dark:text-zinc-400">
                            Curriculum Mastery
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {progress.completed}/{progress.total} topics
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-500 dark:bg-blue-500"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        href={`/certs/${cert.id}`}
                        className="inline-flex w-full items-center justify-between rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-blue-500 dark:hover:text-white"
                      >
                        <span>Open Curriculum</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  ) : isPreview ? (
                    <Link
                      href={`/certs/${cert.id}`}
                      className="inline-flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:border-blue-500/50 hover:bg-blue-50/60 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-blue-500/50 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
                    >
                      <span>View Blueprint</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  ) : (
                    <div className="inline-flex w-full items-center justify-between rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-500">
                      <span>Coming Soon · Roadmap Track</span>
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
