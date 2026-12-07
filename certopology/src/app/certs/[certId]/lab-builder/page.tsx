import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronRight, FlaskConical } from 'lucide-react';
import { getCertificationById, getTopicsForCert } from '@/data';
import { DynamicLabBuilder } from '@/components/lab/DynamicLabBuilder';

interface CertLabBuilderPageProps {
  params: Promise<{ certId: string }>;
  searchParams?: Promise<{ topic?: string }>;
}

export async function generateMetadata({
  params,
}: CertLabBuilderPageProps): Promise<Metadata> {
  const { certId } = await params;
  const cert = getCertificationById(certId);
  if (!cert) {
    return { title: 'Lab Builder Not Found' };
  }
  return {
    title: `${cert.shortName} Topology Planner & Lab Builder — ${cert.code}`,
    description: `Explore interactive pan-and-zoom Step-Ladder network topologies and compose cumulative multi-protocol labs across all ${cert.code} ${cert.name} subjects.`,
  };
}

export default async function CertLabBuilderPage({
  params,
  searchParams,
}: CertLabBuilderPageProps) {
  const { certId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const cert = getCertificationById(certId);
  if (!cert) {
    notFound();
  }

  const topics = getTopicsForCert(certId);
  const requestedTopicId =
    typeof resolvedSearchParams?.topic === 'string'
      ? resolvedSearchParams.topic
      : undefined;
  const primaryTopic =
    topics.find((t) => t.id === requestedTopicId) ?? topics[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & Header */}
      <div className="mb-6 space-y-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
        >
          <Link
            href="/"
            className="transition-colors hover:text-blue-600 dark:hover:text-blue-400"
          >
            Certifications
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
          <Link
            href={`/certs/${cert.id}`}
            className="font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
          >
            {cert.code}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
          <span className="font-semibold text-blue-600 dark:text-blue-400">
            Cumulative Lab Builder
          </span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-600/10 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                <FlaskConical className="h-3.5 w-3.5" />
                {cert.code}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                All Labs &amp; Integrations Unlocked · 90%+ Auto-Layering
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {cert.shortName} Interactive Topology Planner &amp; Cumulative Lab Builder
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Use the interactive pan-and-zoom Step-Ladder topology planner for every {cert.shortName} subject. All cross-topic integrations are unlocked from day one, while topics verified at 90%+ auto-enable in your cumulative lab builds.
            </p>
          </div>

          <Link
            href={`/certs/${cert.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {cert.shortName} Blueprint
          </Link>
        </div>
      </div>

      {primaryTopic ? (
        <DynamicLabBuilder
          topic={primaryTopic}
          allTopics={topics}
          showTopicSwitcher
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Lab Modules Coming Soon for {cert.code}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            This certification track is currently in blueprint preview. Explore the active CCNP ENARSI 300-410 Cumulative Lab Builder.
          </p>
          <Link
            href="/certs/ccnp-enarsi/lab-builder"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Open ENARSI 300-410 Lab Builder
          </Link>
        </div>
      )}
    </div>
  );
}
