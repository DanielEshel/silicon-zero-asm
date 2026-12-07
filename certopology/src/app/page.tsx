import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Layers,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { CertSelectorGrid } from '@/components/cert/CertSelectorGrid';

const PILLARS = [
  {
    icon: BookOpen,
    title: 'Deep Protocol Lessons & Diagrams',
    description:
      'Packet headers, edge cases, inter-equipment flows, and official Cisco docs across all 18 ENARSI subjects.',
  },
  {
    icon: ShieldCheck,
    title: '90%+ Section Mastery & Weakness Radar',
    description:
      'Dynamic randomized pools where progress unlocks only at ≥90% with exact weak concept tracking and targeted drills.',
  },
  {
    icon: Layers,
    title: 'Dynamic Cumulative Lab Builder',
    description:
      'Subject labs automatically layer in your ≥90% mastered prerequisite protocols for realistic multi-domain topologies.',
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white px-6 py-10 shadow-sm dark:border-zinc-800 dark:bg-[#111113] sm:px-10 sm:py-14">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/90 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-900/70 dark:bg-blue-950/60 dark:text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
            Built for Verified 90%+ Protocol Mastery &amp; Cumulative Labs
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Master Enterprise Networking from Packet Header to Verified Lab.
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
            Certopology pairs exhaustive Cisco IOS-XE protocol engineering
            lessons and packet diagrams with 90%+ gated section verification
            quizzes, concept-level weakness diagnostics, and cumulative
            multi-protocol lab building.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/certs/ccnp-enarsi"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <span>Enter ENARSI 300-410 Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/certs/ccnp-enarsi/lab-builder"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
            >
              <Wrench className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Open Cumulative Lab Builder</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Modular Certification Selector */}
      <div className="mt-12">
        <CertSelectorGrid />
      </div>

      {/* 3-Pillar Feature Strip */}
      <section
        aria-label="Platform capabilities"
        className="mt-14 border-t border-zinc-200 pt-10 dark:border-zinc-800"
      >
        <div className="grid gap-5 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111113]"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-blue-400">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="mt-3.5 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {pillar.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
