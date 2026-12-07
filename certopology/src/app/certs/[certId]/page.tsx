import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamBlueprintView } from '@/components/cert/ExamBlueprintView';
import { getCertificationById, getTopicsForCert } from '@/data';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ certId: string }>;
}): Promise<Metadata> {
  const { certId } = await params;
  const cert = getCertificationById(certId);

  if (!cert) {
    return {
      title: 'Certification Not Found',
    };
  }

  return {
    title: `${cert.code} — ${cert.shortName}`,
    description: cert.description,
  };
}

export default async function CertificationOverviewPage({
  params,
}: {
  params: Promise<{ certId: string }>;
}) {
  const { certId } = await params;
  const cert = getCertificationById(certId);

  if (!cert) {
    notFound();
  }

  const topics = getTopicsForCert(cert.id);

  return <ExamBlueprintView cert={cert} topics={topics} />;
}
