export type VendorId = 'cisco' | 'juniper' | 'arista' | 'aws' | 'comptia';
export type CertificationLevel = 'Associate' | 'Professional' | 'Expert' | 'Specialty';
export type CertificationStatus = 'active' | 'preview' | 'planned';

export interface ExamDomainMeta {
  id: string;
  number: string;
  title: string;
  weightPercent: number;
  description: string;
  topicIds: string[];
}

export interface CertificationMeta {
  id: string;
  code: string;
  shortName: string;
  name: string;
  vendor: VendorId;
  vendorLabel: string;
  track: string;
  level: CertificationLevel;
  status: CertificationStatus;
  examVersion: string;
  durationMinutes: number;
  questionCountRange: string;
  description: string;
  accentColor: string;
  tags: string[];
  domains: ExamDomainMeta[];
}
