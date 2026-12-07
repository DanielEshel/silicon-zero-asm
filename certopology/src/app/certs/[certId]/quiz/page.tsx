import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpenCheck, ChevronRight } from 'lucide-react';
import { getCertificationById, getTopicsForCert } from '@/data';
import { ScopedQuizRunner } from '@/components/quiz/ScopedQuizRunner';

interface CertQuizPageProps {
  params: Promise<{ certId: string }>;
}

export async function generateMetadata({
  params,
}: CertQuizPageProps): Promise<Metadata> {
  const { certId } = await params;
  const cert = getCertificationById(certId);
  if (!cert) {
    return { title: 'Exam Builder Not Found' };
  }
  return {
    title: `${cert.shortName} Custom Exam & Quiz Builder`,
    description: `Build custom domain- and scope-filtered practice quizzes for ${cert.code} ${cert.name}.`,
  };
}

export default async function CertQuizPage({ params }: CertQuizPageProps) {
  const { certId } = await params;
  const cert = getCertificationById(certId);

  if (!cert) {
    notFound();
  }

  const topics = getTopicsForCert(certId);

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
            Custom Exam Builder
          </span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-600/10 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                <BookOpenCheck className="h-3.5 w-3.5" />
                {cert.code}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {cert.durationMinutes} min official • {cert.questionCountRange}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {cert.shortName} Multi-Domain Quiz & Exam Builder
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {cert.name} — scope by exam domain, individual subject, protocol mechanics, or CLI analysis.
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

      {topics.length > 0 ? (
        <ScopedQuizRunner
          certId={cert.id}
          topics={topics}
          domains={cert.domains}
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Question Bank Coming Soon for {cert.code}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            This certification track is currently in blueprint preview. Explore the active CCNP ENARSI 300-410 exam builder for full scoped assessments.
          </p>
          <Link
            href="/certs/ccnp-enarsi/quiz"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Open ENARSI 300-410 Exam Builder
          </Link>
        </div>
      )}
    </div>
  );
}
