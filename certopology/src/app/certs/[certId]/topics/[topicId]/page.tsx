import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getCertificationById,
  getRelatedTopics,
  getTopicById,
  getTopicsForCert,
} from '@/data';
import {
  SubjectWorkspace,
  type WorkspaceTab,
} from '@/components/subject/SubjectWorkspace';

interface TopicPageProps {
  params: Promise<{ certId: string; topicId: string }>;
  searchParams?: Promise<{ tab?: string; section?: string }>;
}

export async function generateMetadata({
  params,
}: TopicPageProps): Promise<Metadata> {
  const { certId, topicId } = await params;
  const cert = getCertificationById(certId);
  const topic = getTopicById(certId, topicId);

  if (!cert || !topic) {
    return {
      title: 'Subject Not Found',
    };
  }

  return {
    title: `${topic.blueprintCode} ${topic.title} — ${cert.shortName}`,
    description: topic.summary,
  };
}

export default async function TopicPage({
  params,
  searchParams,
}: TopicPageProps) {
  const { certId, topicId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const cert = getCertificationById(certId);
  const topic = getTopicById(certId, topicId);

  if (!cert || !topic) {
    notFound();
  }

  const allTopics = getTopicsForCert(certId);
  const relatedTopics = getRelatedTopics(certId, topicId);
  const domain = cert.domains.find((d) => d.id === topic.domainId);

  const rawTab = resolvedSearchParams?.tab;
  const initialTab: WorkspaceTab =
    rawTab === 'quiz' || rawTab === 'lab' ? rawTab : 'deep-dive';
  const initialSectionId =
    typeof resolvedSearchParams?.section === 'string'
      ? resolvedSearchParams.section
      : undefined;

  return (
    <SubjectWorkspace
      cert={cert}
      domain={domain}
      topic={topic}
      allTopics={allTopics}
      relatedTopics={relatedTopics}
      initialTab={initialTab}
      initialSectionId={initialSectionId}
    />
  );
}
