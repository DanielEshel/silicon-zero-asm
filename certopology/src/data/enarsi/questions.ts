import type { QuestionCoreScope, QuizQuestion } from '@/types';
import { ENARSI_QUESTIONS_D1_D2 } from './questions-d1-d2';
import { ENARSI_QUESTIONS_D3_D4 } from './questions-d3-d4';
import { ENARSI_QUESTIONS_EXPANDED } from './questions-expanded';
import { ENARSI_QUESTIONS_EXAM_BANK } from './questions-exam-bank';

export { ENARSI_QUESTIONS_D1_D2 } from './questions-d1-d2';
export { ENARSI_QUESTIONS_D3_D4 } from './questions-d3-d4';
export { ENARSI_QUESTIONS_EXPANDED } from './questions-expanded';
export { ENARSI_QUESTIONS_EXAM_BANK } from './questions-exam-bank';

interface LegacySectionConceptMeta {
  sectionSlot: `s${number}`;
  conceptTag: string;
}

const LEGACY_QUESTION_META: Record<string, LegacySectionConceptMeta> = {
  // 1. ad-route-selection
  'enarsi-ad-01': { sectionSlot: 's1', conceptTag: 'Longest Prefix Match vs AD' },
  'enarsi-ad-02': { sectionSlot: 's1', conceptTag: 'Default AD Table Values' },
  'enarsi-ad-03': { sectionSlot: 's2', conceptTag: 'OSPF External AD Tuning' },
  'enarsi-ad-04': { sectionSlot: 's3', conceptTag: 'Redistribution AD Feedback Loop' },

  // 2. route-maps-pbr
  'enarsi-pbr-01': { sectionSlot: 's2', conceptTag: 'Route-Map Deny Fall-Back' },
  'enarsi-pbr-02': { sectionSlot: 's4', conceptTag: 'Local PBR vs Default Next-Hop' },
  'enarsi-pbr-03': { sectionSlot: 's4', conceptTag: 'PBR Track Verify-Availability' },
  'enarsi-pbr-04': { sectionSlot: 's2', conceptTag: 'Route-Map Match Boolean Logic' },

  // 3. loop-prevention
  'enarsi-loop-01': { sectionSlot: 's2', conceptTag: 'Split-Horizon vs Multi-ASBR Loops' },
  'enarsi-loop-02': { sectionSlot: 's5', conceptTag: 'Route-Tag & Prefix Loop Prevention' },
  'enarsi-loop-03': { sectionSlot: 's6', conceptTag: 'Route-Map Implicit Deny Pitfall' },
  'enarsi-loop-04': { sectionSlot: 's5', conceptTag: 'Redistribution AD Suboptimal Path' },

  // 4. route-redistribution
  'enarsi-redist-01': { sectionSlot: 's3', conceptTag: 'EIGRP Redistribution Seed Metric' },
  'enarsi-redist-02': { sectionSlot: 's2', conceptTag: 'OSPF E1 vs E2 & Forward Address' },
  'enarsi-redist-03': { sectionSlot: 's2', conceptTag: 'OSPF Redistribution Subnets Keyword' },
  'enarsi-redist-04': { sectionSlot: 's4', conceptTag: 'BGP-to-IGP Redistribution Defaults' },

  // 5. route-summarization
  'enarsi-sum-01': { sectionSlot: 's1', conceptTag: 'Summary Null0 Discard Route' },
  'enarsi-sum-02': { sectionSlot: 's4', conceptTag: 'IGP vs BGP Aggregate Scope' },
  'enarsi-sum-03': { sectionSlot: 's3', conceptTag: 'OSPF Area Range vs Summary-Address' },
  'enarsi-sum-04': { sectionSlot: 's5', conceptTag: 'EIGRP Summary Null0 AD 5 Trap' },

  // 6. eigrp-advanced
  'enarsi-eigrp-01': { sectionSlot: 's4', conceptTag: 'DUAL Feasibility Condition' },
  'enarsi-eigrp-02': { sectionSlot: 's4', conceptTag: 'EIGRP Stub & SIA Mitigation' },
  'enarsi-eigrp-03': { sectionSlot: 's4', conceptTag: 'EIGRP Variance Load Balancing' },
  'enarsi-eigrp-04': { sectionSlot: 's5', conceptTag: 'EIGRP DMVPN Next-Hop & Split-Horizon' },

  // 7. ospf-advanced
  'enarsi-ospf-01': { sectionSlot: 's6', conceptTag: 'OSPF Stub vs NSSA Area Types' },
  'enarsi-ospf-02': { sectionSlot: 's3', conceptTag: 'OSPF Adjacency & Network Mismatch' },
  'enarsi-ospf-03': { sectionSlot: 's8', conceptTag: 'OSPF EXSTART MTU Mismatch' },
  'enarsi-ospf-04': { sectionSlot: 's8', conceptTag: 'OSPF VRF-Lite DN-Bit Loop Check' },

  // 8. bgp-advanced
  'enarsi-bgp-01': { sectionSlot: 's5', conceptTag: 'BGP Best-Path Attribute Order' },
  'enarsi-bgp-02': { sectionSlot: 's6', conceptTag: 'BGP Route Reflector & Next-Hop-Self' },
  'enarsi-bgp-03': { sectionSlot: 's5', conceptTag: 'BGP AS_PATH vs eBGP Tie-Breaker' },
  'enarsi-bgp-04': { sectionSlot: 's6', conceptTag: 'BGP AS-Override & Allowas-In' },

  // 9. vrf-lite
  'enarsi-vrf-01': { sectionSlot: 's2', conceptTag: 'VRF-Lite 802.1Q Interface Isolation' },
  'enarsi-vrf-02': { sectionSlot: 's1', conceptTag: 'VRF Forwarding & Multi-AF Behavior' },
  'enarsi-vrf-03': { sectionSlot: 's5', conceptTag: 'VRF-Aware Ping & Routing Check' },
  'enarsi-vrf-04': { sectionSlot: 's4', conceptTag: 'Local VRF Route Leaking MP-BGP' },

  // 10. mpls-operations
  'enarsi-mpls-01': { sectionSlot: 's2', conceptTag: 'MPLS Penultimate Hop Popping' },
  'enarsi-mpls-02': { sectionSlot: 's3', conceptTag: 'LDP Discovery & Session Defaults' },
  'enarsi-mpls-03': { sectionSlot: 's2', conceptTag: 'LFIB Pop Label vs No Label' },
  'enarsi-mpls-04': { sectionSlot: 's4', conceptTag: 'MPLS LDP-IGP Synchronization' },

  // 11. mpls-l3vpn
  'enarsi-l3vpn-01': { sectionSlot: 's1', conceptTag: 'Route Distinguisher vs Route Target' },
  'enarsi-l3vpn-02': { sectionSlot: 's4', conceptTag: 'MPLS L3VPN Two-Label Stack' },
  'enarsi-l3vpn-03': { sectionSlot: 's6', conceptTag: 'Route-Target Import/Export Match' },
  'enarsi-l3vpn-04': { sectionSlot: 's5', conceptTag: 'OSPF Sham-Link Backdoor Fix' },

  // 12. dmvpn-architecture
  'enarsi-dmvpn-01': { sectionSlot: 's4', conceptTag: 'DMVPN Phase 2 vs Phase 3' },
  'enarsi-dmvpn-02': { sectionSlot: 's3', conceptTag: 'NHRP Registration & IPsec Mode' },
  'enarsi-dmvpn-03': { sectionSlot: 's7', conceptTag: 'DMVPN Phase 3 NHRP Shortcut' },
  'enarsi-dmvpn-04': { sectionSlot: 's5', conceptTag: 'OSPF Broadcast & DMVPN MTU/MSS' },

  // 13. device-access-aaa
  'enarsi-aaa-01': { sectionSlot: 's4', conceptTag: 'TACACS+ vs RADIUS Architecture' },
  'enarsi-aaa-02': { sectionSlot: 's2', conceptTag: 'AAA Method-List Fallback Rules' },
  'enarsi-aaa-03': { sectionSlot: 's6', conceptTag: 'AAA VTY Command Authorization Binding' },
  'enarsi-aaa-04': { sectionSlot: 's5', conceptTag: 'AAA VRF Binding & VTY Access-Class' },

  // 14. router-security-copp-urpf
  'enarsi-sec-01': { sectionSlot: 's3', conceptTag: 'uRPF Strict vs Loose Mode' },
  'enarsi-sec-02': { sectionSlot: 's4', conceptTag: 'CoPP MQC Control-Plane Protection' },
  'enarsi-sec-03': { sectionSlot: 's6', conceptTag: 'uRPF Strict Asymmetric Drop' },
  'enarsi-sec-04': { sectionSlot: 's6', conceptTag: 'CoPP Class-Default Adjacency Drop' },

  // 15. ipv6-first-hop-security
  'enarsi-fhs-01': { sectionSlot: 's3', conceptTag: 'IPv6 RA Guard ICMPv6 Filtering' },
  'enarsi-fhs-02': { sectionSlot: 's5', conceptTag: 'IPv6 Source & Destination Guard' },
  'enarsi-fhs-03': { sectionSlot: 's6', conceptTag: 'RA Guard Uplink Role Misconfig' },
  'enarsi-fhs-04': { sectionSlot: 's4', conceptTag: 'DHCPv6 Guard Relay Server Role' },

  // 16. device-management
  'enarsi-mgmt-01': { sectionSlot: 's4', conceptTag: 'Syslog Severity Filtering 0-7' },
  'enarsi-mgmt-02': { sectionSlot: 's3', conceptTag: 'SNMPv3 AuthPriv & Config Archive' },
  'enarsi-mgmt-03': { sectionSlot: 's5', conceptTag: 'NTPv4 Trusted-Key Authentication' },
  'enarsi-mgmt-04': { sectionSlot: 's1', conceptTag: 'Management VRF Telemetry Binding' },

  // 17. dhcp-ipv4-ipv6
  'enarsi-dhcp-01': { sectionSlot: 's3', conceptTag: 'DHCPv4 Relay & Giaddr Mechanics' },
  'enarsi-dhcp-02': { sectionSlot: 's4', conceptTag: 'SLAAC vs Stateless vs Stateful DHCPv6' },
  'enarsi-dhcp-03': { sectionSlot: 's4', conceptTag: 'Stateful DHCPv6 No-Autoconfig Flag' },
  'enarsi-dhcp-04': { sectionSlot: 's3', conceptTag: 'DHCPv4 VRF Relay & Option 82 Trust' },

  // 18. network-assurance-troubleshooting
  'enarsi-nat-01': { sectionSlot: 's4', conceptTag: 'ERSPAN GRE L3 Packet Mirroring' },
  'enarsi-nat-02': { sectionSlot: 's1', conceptTag: 'Conditional Debug & EPC Safety' },
  'enarsi-nat-03': { sectionSlot: 's6', conceptTag: 'IP SLA Probe Static Pinning' },
  'enarsi-nat-04': { sectionSlot: 's2', conceptTag: 'IP SLA Track & EEM Automation' },
};

const TOPIC_SCOPE_CONCEPT_FALLBACK: Record<string, Record<QuestionCoreScope, string>> = {
  'ad-route-selection': {
    'protocol-mechanics': 'AD & Longest Prefix Match',
    'cli-commands': 'AD Tuning & RIB Verification',
    'cross-topic-interactions': 'AD Redistribution Interaction',
  },
  'route-maps-pbr': {
    'protocol-mechanics': 'Route-Map Evaluation Logic',
    'cli-commands': 'PBR Policy & Track CLI',
    'cross-topic-interactions': 'PBR & Routing Interaction',
  },
  'loop-prevention': {
    'protocol-mechanics': 'Native Protocol Loop Checks',
    'cli-commands': 'Route-Tag Loop Filtering',
    'cross-topic-interactions': 'Multi-ASBR Loop & AD Tuning',
  },
  'route-redistribution': {
    'protocol-mechanics': 'Redistribution Seed Metrics',
    'cli-commands': 'Redistribution Subnets & Maps',
    'cross-topic-interactions': 'Multi-Protocol Redistribution',
  },
  'route-summarization': {
    'protocol-mechanics': 'Prefix Aggregation & Null0',
    'cli-commands': 'IGP & BGP Summary Commands',
    'cross-topic-interactions': 'Summary AD & Leak-Map Effects',
  },
  'eigrp-advanced': {
    'protocol-mechanics': 'EIGRP DUAL & Wide Metrics',
    'cli-commands': 'EIGRP Variance & Stub CLI',
    'cross-topic-interactions': 'EIGRP Overlay & Query Scope',
  },
  'ospf-advanced': {
    'protocol-mechanics': 'OSPF LSAs & Special Areas',
    'cli-commands': 'OSPF Neighbor & Cost CLI',
    'cross-topic-interactions': 'OSPF VRF & NSSA Interactions',
  },
  'bgp-advanced': {
    'protocol-mechanics': 'BGP Best-Path Selection',
    'cli-commands': 'BGP Communities & Policies',
    'cross-topic-interactions': 'BGP RR & MPLS Interactions',
  },
  'vrf-lite': {
    'protocol-mechanics': 'VRF-Lite Table Isolation',
    'cli-commands': 'VRF Interface & Ping CLI',
    'cross-topic-interactions': 'Inter-VRF Route Leaking',
  },
  'mpls-operations': {
    'protocol-mechanics': 'MPLS Label Stack & PHP',
    'cli-commands': 'LFIB & LDP Verification',
    'cross-topic-interactions': 'LDP-IGP Synchronization',
  },
  'mpls-l3vpn': {
    'protocol-mechanics': 'VPNv4 RD & Route Targets',
    'cli-commands': 'PE-CE & MP-BGP CLI',
    'cross-topic-interactions': 'PE-CE Loop & Sham-Link',
  },
  'dmvpn-architecture': {
    'protocol-mechanics': 'DMVPN Phases & NHRP',
    'cli-commands': 'DMVPN Tunnel & Shortcut CLI',
    'cross-topic-interactions': 'DMVPN Routing & FVRF',
  },
  'device-access-aaa': {
    'protocol-mechanics': 'TACACS+ vs RADIUS Mechanics',
    'cli-commands': 'AAA Method-List & CLI Views',
    'cross-topic-interactions': 'AAA VRF & VTY Hardening',
  },
  'router-security-copp-urpf': {
    'protocol-mechanics': 'CoPP & uRPF Inspection',
    'cli-commands': 'MQC CoPP & uRPF CLI',
    'cross-topic-interactions': 'Control-Plane Protection',
  },
  'ipv6-first-hop-security': {
    'protocol-mechanics': 'IPv6 RA & DHCPv6 Guard',
    'cli-commands': 'IPv6 Snooping & Guard CLI',
    'cross-topic-interactions': 'IPv6 FHS Trust Boundaries',
  },
  'device-management': {
    'protocol-mechanics': 'Syslog, SNMPv3 & NTP',
    'cli-commands': 'SSHv2, SNMPv3 & Archive CLI',
    'cross-topic-interactions': 'Management VRF Telemetry',
  },
  'dhcp-ipv4-ipv6': {
    'protocol-mechanics': 'DHCPv4 Relay & SLAAC Flags',
    'cli-commands': 'DHCPv4 Option 82 & DHCPv6 CLI',
    'cross-topic-interactions': 'VRF DHCP Relay & PD',
  },
  'network-assurance-troubleshooting': {
    'protocol-mechanics': 'IP SLA, NetFlow & ERSPAN',
    'cli-commands': 'Track, EPC & Debug CLI',
    'cross-topic-interactions': 'Assurance & EEM Failover',
  },
};

function deriveFallbackSectionSlot(question: QuizQuestion): `s${number}` {
  if (question.scope === 'cross-topic-interactions') return 's3';
  if (question.scope === 'cli-commands') return 's2';
  return 's1';
}

function normalizeQuestion(question: QuizQuestion): QuizQuestion {
  const legacyMeta = LEGACY_QUESTION_META[question.id];
  const sectionId =
    question.sectionId ??
    `${question.topicId}-${legacyMeta?.sectionSlot ?? deriveFallbackSectionSlot(question)}`;

  const conceptTag =
    question.conceptTag ??
    legacyMeta?.conceptTag ??
    TOPIC_SCOPE_CONCEPT_FALLBACK[question.topicId]?.[question.scope] ??
    'ENARSI Core Concept';

  return {
    ...question,
    sectionId,
    conceptTag,
  };
}

export const ENARSI_QUESTIONS: QuizQuestion[] = [
  ...ENARSI_QUESTIONS_D1_D2.map(normalizeQuestion),
  ...ENARSI_QUESTIONS_D3_D4.map(normalizeQuestion),
  ...ENARSI_QUESTIONS_EXPANDED.map(normalizeQuestion),
  ...ENARSI_QUESTIONS_EXAM_BANK.map(normalizeQuestion),
];

export function getQuestionsByTopicId(topicId: string): QuizQuestion[] {
  return ENARSI_QUESTIONS.filter((question) => question.topicId === topicId);
}
