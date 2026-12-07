export type TopicDifficulty = 'Foundational' | 'Intermediate' | 'Advanced' | 'Exam-Critical';
export type ProtocolTag =
  | 'OSPF'
  | 'EIGRP'
  | 'BGP'
  | 'MPLS'
  | 'DMVPN'
  | 'VRF'
  | 'PBR'
  | 'Redistribution'
  | 'Security'
  | 'IPv6'
  | 'AAA'
  | 'DHCP'
  | 'Services'
  | 'Troubleshooting'
  | 'Routing';

export type DiagramTone = 'blue' | 'emerald' | 'amber' | 'violet' | 'cyan' | 'rose' | 'zinc';

export interface OfficialDocLink {
  title: string;
  source:
    | 'Cisco IOS XE 17 Config Guide'
    | 'Cisco TechNote'
    | 'Cisco Design Guide'
    | 'IETF RFC'
    | 'Cisco Exam Blueprint';
  url: string;
  note?: string;
}

export interface EdgeCaseItem {
  title: string;
  triggerCondition: string;
  behavior: string;
  remediation: string;
  relatedProtocol?: string;
}

export interface HeaderField {
  name: string;
  bits: string;
  offset?: string;
  valueExample?: string;
  description: string;
  colorTone?: DiagramTone;
}

export interface PacketHeaderDiagram {
  id: string;
  title: string;
  subtitle: string;
  encapsulationStack: string[];
  totalOverheadBytes?: string;
  fields: HeaderField[];
}

export interface EquipmentNodeBox {
  id: string;
  label: string;
  role: string;
  x: number;
  y: number;
  tone?: DiagramTone;
}

export interface EquipmentFlowArrow {
  fromId: string;
  toId: string;
  label: string;
  protocol: string;
  bidirectional?: boolean;
}

export interface EquipmentInteractionDiagram {
  id: string;
  title: string;
  caption: string;
  nodes: EquipmentNodeBox[];
  links: EquipmentFlowArrow[];
}

export interface EquipmentInteraction {
  equipmentType: string;
  roleInDomain: string;
  protocolExchange: string;
  failureImpact: string;
}

export interface LessonStep {
  label: string;
  detail: string;
}

export interface StudyLesson {
  id: string;
  heading: string;
  summary?: string;
  content: string[];
  sequence?: LessonStep[];
  headerDiagrams?: PacketHeaderDiagram[];
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  callout?: StudySection['callout'];
  keyTakeaways?: string[];
}

export interface StudySection {
  id: string;
  heading: string;
  summary: string;
  content: string[];
  lessons?: StudyLesson[];
  keyTakeaways: string[];
  callout?: {
    type: 'exam-trap' | 'rfc-note' | 'best-practice' | 'architecture';
    title: string;
    body: string;
  };
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  edgeCases?: EdgeCaseItem[];
  headerDiagram?: PacketHeaderDiagram;
  equipmentDiagram?: EquipmentInteractionDiagram;
}

export interface CliCommandReference {
  id: string;
  title: string;
  mode: 'Global Config' | 'Router Config' | 'Interface Config' | 'Privileged EXEC' | 'Debug';
  syntax: string;
  exampleConfig: string;
  sampleOutput?: string;
  annotations: { token: string; explanation: string }[];
  purpose: string;
}

export interface TopicInteraction {
  targetTopicId: string;
  targetTitle: string;
  relationship: 'depends-on' | 'interacts-with' | 'redistributes-into' | 'secures' | 'monitors' | 'transports';
  explanation: string;
  examScenario: string;
}

export interface LabStep {
  stepNumber: number;
  title: string;
  instruction: string;
  cliHint?: string;
  verificationCommand: string;
  expectedResult: string;
}

export interface LabGuide {
  title: string;
  estimatedMinutes: number;
  difficulty: TopicDifficulty;
  topologyPresetId: string;
  objectives: string[];
  devices: { name: string; role: string; platform: string; interfaces: string[] }[];
  steps: LabStep[];
  troubleshootingChallenges: { symptom: string; rootCause: string; fix: string }[];
}

export interface Topic {
  id: string;
  certId: string;
  domainId: string;
  blueprintCode: string;
  title: string;
  subtitle: string;
  summary: string;
  difficulty: TopicDifficulty;
  estimatedMinutes: number;
  protocolTags: ProtocolTag[];
  rfcReferences?: string[];
  officialDocs?: OfficialDocLink[];
  equipmentInteractions?: EquipmentInteraction[];
  prerequisites: string[];
  relatedTopicIds: string[];
  sections: StudySection[];
  cliCommands: CliCommandReference[];
  interactions: TopicInteraction[];
  labGuide: LabGuide;
}
