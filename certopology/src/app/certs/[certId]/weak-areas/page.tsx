import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { WeakAreasView } from '@/components/cert/WeakAreasView';
import { getCertificationById, getTopicsForCert } from '@/data';

interface WeakAreasPageProps {
  params: Promise<{ certId: string }>;
}

export async function generateMetadata({
  params,
}: WeakAreasPageProps): Promise<Metadata> {
  const { certId } = await params;
  const cert = getCertificationById(certId);

  if (!cert) {
    return {
      title: 'Weak Areas Not Found',
    };
  }

  return {
    title: `${cert.shortName} Weak Areas Diagnostics`,
    description: `Concept-level weakness radar, mastery blockers below 90%, and targeted drills for ${cert.code} ${cert.name}.`,
  };
}

export default async function WeakAreasPage({ params }: WeakAreasPageProps) {
  const { certId } = await params;
  const cert = getCertificationById(certId);

  if (!cert) {
    notFound();
  }

  const topics = getTopicsForCert(cert.id);

  return <WeakAreasView cert={cert} topics={topics} />;
}
