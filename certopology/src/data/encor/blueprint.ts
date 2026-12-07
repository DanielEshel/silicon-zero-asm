import type { CertificationMeta } from '@/types/certification';

export interface PreviewBlueprintItem {
  code: string;
  title: string;
  summary: string;
  tags: string[];
}

export interface PreviewDomainOutline {
  id: string;
  number: string;
  title: string;
  weightPercent: number;
  description: string;
  items: PreviewBlueprintItem[];
}

export interface PreviewTopicSummary extends PreviewBlueprintItem {
  domainId: string;
  domainNumber: string;
  domainTitle: string;
}

export const ENCOR_PREVIEW_DOMAINS: PreviewDomainOutline[] = [
  {
    id: 'encor-d1',
    number: '1.0',
    title: 'Architecture',
    weightPercent: 15,
    description:
      'Enterprise campus, WAN, SD-Access, SD-WAN, QoS, and switching hardware forwarding architectures.',
    items: [
      {
        code: '1.1',
        title: 'Enterprise Network Design Principles',
        summary:
          'Two-tier collapsed core and three-tier hierarchical campus designs, Spine-Leaf fabrics, high availability (NSF/SSO, HSRP/VRRP), and WAN topologies.',
        tags: ['Architecture', 'High Availability', 'Campus Design'],
      },
      {
        code: '1.2',
        title: 'Cloud & On-Premises Wireless Principles',
        summary:
          'WLAN deployment models (centralized, FlexConnect, embedded wireless), RF fundamentals, channel bonding, roaming, and AP discovery via DNS/DHCP/broadcast.',
        tags: ['Wireless', 'CAPWAP', 'FlexConnect'],
      },
      {
        code: '1.3',
        title: 'SD-WAN & SD-Access Working Principles',
        summary:
          'SD-WAN control/data plane separation (vManage, vSmart, vBond, WAN Edge OMP) and SD-Access fabric underlay/overlay roles (LISP, VXLAN, Cisco TrustSec SGT).',
        tags: ['SD-WAN', 'SD-Access', 'LISP', 'VXLAN'],
      },
      {
        code: '1.4',
        title: 'QoS Concepts & Enterprise Policies',
        summary:
          'Differentiated Services (DiffServ) DSCP/CoS markings, congestion management (CBWFQ, LLQ), congestion avoidance (WRED), policing, and shaping.',
        tags: ['QoS', 'DiffServ', 'LLQ'],
      },
      {
        code: '1.5',
        title: 'Hardware & Software Switching Mechanisms',
        summary:
          'Process switching vs. Cisco Express Forwarding (CEF) FIB and adjacency tables, MAC address table learning, and TCAM lookup behavior.',
        tags: ['CEF', 'TCAM', 'Switching'],
      },
    ],
  },
  {
    id: 'encor-d2',
    number: '2.0',
    title: 'Virtualization',
    weightPercent: 10,
    description:
      'Hypervisor networking, VRF segmentation, and overlay tunneling protocols used across enterprise cores.',
    items: [
      {
        code: '2.1',
        title: 'Device Virtualization & Hypervisors',
        summary:
          'Type-1 vs. Type-2 hypervisors, virtual switches (vSwitch), virtual machines, and NFV deployment on Cisco Catalyst 8000V / ENCS platforms.',
        tags: ['Virtualization', 'NFV', 'Hypervisor'],
      },
      {
        code: '2.2',
        title: 'Data Path Virtualization (VRF, GRE, IPsec)',
        summary:
          'Layer 3 control- and data-plane isolation with VRF-Lite, GRE point-to-point encapsulation, and IPsec crypto maps vs. Virtual Tunnel Interfaces (VTI).',
        tags: ['VRF', 'GRE', 'IPsec'],
      },
      {
        code: '2.3',
        title: 'Network Virtualization Overlays (LISP & VXLAN)',
        summary:
          'LISP EID-to-RLOC mapping via Map-Server/Map-Resolver and VXLAN MAC-in-UDP encapsulation bridging Layer 2 segments over Layer 3 underlays.',
        tags: ['LISP', 'VXLAN', 'Overlay'],
      },
    ],
  },
  {
    id: 'encor-d3',
    number: '3.0',
    title: 'Infrastructure',
    weightPercent: 30,
    description:
      'Core Layer 2 switching, Layer 3 routing (OSPF, eBGP), wireless connectivity, and IP services.',
    items: [
      {
        code: '3.1',
        title: 'Layer 2 Trunking, EtherChannel & Spanning Tree',
        summary:
          '802.1Q trunking, DTP/VTP, LACP/PAgP EtherChannel load balancing, and RSTP (802.1w) / MSTP (802.1s) loop-free topology convergence.',
        tags: ['STP', 'RSTP', 'MSTP', 'LACP'],
      },
      {
        code: '3.2',
        title: 'Layer 3 Routing: OSPF & eBGP Fundamentals',
        summary:
          'Multi-area OSPFv2/v3 adjacency states, network types, route summarization, and eBGP neighbor establishment, best-path selection, and prefix filtering.',
        tags: ['OSPF', 'BGP', 'Routing'],
      },
      {
        code: '3.3',
        title: 'Enterprise Wireless Connectivity & Roaming',
        summary:
          'Layer 2 vs. Layer 3 inter-controller roaming, mobility groups, FlexConnect local switching, and 802.11ax/Wi-Fi 6 scheduling concepts.',
        tags: ['Wireless', 'Roaming', 'Wi-Fi 6'],
      },
      {
        code: '3.4',
        title: 'IP Services: NTP, NAT/PAT, FHRP & Multicast',
        summary:
          'NTP stratum hierarchy and authentication, static/dynamic PAT, HSRP/VRRP/GLBP first-hop redundancy, and PIM Sparse Mode / IGMPv2/v3 multicast forwarding.',
        tags: ['FHRP', 'NAT', 'NTP', 'Multicast'],
      },
    ],
  },
  {
    id: 'encor-d4',
    number: '4.0',
    title: 'Network Assurance',
    weightPercent: 10,
    description:
      'Diagnostic tooling, telemetry streaming, NetFlow, IP SLA, and centralized assurance workflows.',
    items: [
      {
        code: '4.1',
        title: 'Device Diagnostics & Packet Capture',
        summary:
          'Targeted debugging, conditional debugs, traceroute/ping diagnostics, Syslog severity levels, SNMPv3 traps/informs, and Embedded Packet Capture (EPC).',
        tags: ['Assurance', 'Syslog', 'SNMPv3'],
      },
      {
        code: '4.2',
        title: 'SPAN, RSPAN & ERSPAN Traffic Mirroring',
        summary:
          'Local switchport mirroring, Layer 2 VLAN-based RSPAN across trunks, and GRE-encapsulated ERSPAN across routed Layer 3 backbones.',
        tags: ['SPAN', 'ERSPAN', 'Telemetry'],
      },
      {
        code: '4.3',
        title: 'Flexible NetFlow & IP SLA',
        summary:
          'Flow records, exporters, and monitors in Flexible NetFlow alongside active synthetic probes (ICMP jitter, UDP echo, HTTP) with IP SLA and object tracking.',
        tags: ['NetFlow', 'IP SLA', 'Monitoring'],
      },
      {
        code: '4.4',
        title: 'Cisco Catalyst Center Assurance & Path Trace',
        summary:
          'Client/network health scores, streaming telemetry insights, and hop-by-hop ACL/QoS/routing verification via Catalyst Center Path Trace.',
        tags: ['Catalyst Center', 'Assurance', 'Telemetry'],
      },
    ],
  },
  {
    id: 'encor-d5',
    number: '5.0',
    title: 'Security',
    weightPercent: 20,
    description:
      'Device hardening, AAA, ACLs, wireless authentication, and enterprise security architecture.',
    items: [
      {
        code: '5.1',
        title: 'Device Access Control & Infrastructure Security',
        summary:
          'Local/AAA authentication with TACACS+ and RADIUS, role-based CLI views, CoPP, standard/extended/time-based ACLs, and management plane hardening.',
        tags: ['AAA', 'CoPP', 'ACLs', 'Security'],
      },
      {
        code: '5.2',
        title: 'REST API & Endpoint Security Integration',
        summary:
          'Token/certificate-based API authentication, Cisco Secure Endpoint / ISE posture, and TrustSec SGT enforcement across campus switches.',
        tags: ['Security', 'ISE', 'TrustSec'],
      },
      {
        code: '5.3',
        title: 'Wireless Security: 802.1X, EAP & WPA3',
        summary:
          'WPA2/WPA3-Enterprise with 802.1X/EAP-TLS/PEAP, WebAuth guest portals, and rogue AP detection/containment.',
        tags: ['802.1X', 'WPA3', 'Wireless Security'],
      },
      {
        code: '5.4',
        title: 'Network Security Design & Threat Defense',
        summary:
          'NGFW perimeter/segmentation concepts, Umbrella DNS security, Stealthwatch/Secure Network Analytics flow telemetry, and MACsec 802.1AE link encryption.',
        tags: ['NGFW', 'MACsec', 'Threat Defense'],
      },
    ],
  },
  {
    id: 'encor-d6',
    number: '6.0',
    title: 'Automation',
    weightPercent: 15,
    description:
      'Data formats, programmability APIs, Python scripting, model-driven telemetry, and orchestration tools.',
    items: [
      {
        code: '6.1',
        title: 'Python, JSON, XML & YANG Data Models',
        summary:
          'Parsing structured JSON/XML payloads in Python, IETF vs. OpenConfig vs. native Cisco YANG schemas, and XPath node addressing.',
        tags: ['Python', 'JSON', 'YANG'],
      },
      {
        code: '6.2',
        title: 'NETCONF, RESTCONF & gNMI Programmability',
        summary:
          'Transport, encoding, and CRUD operations across NETCONF (SSH/XML), RESTCONF (HTTPS/JSON), and gRPC/gNMI dial-out telemetry.',
        tags: ['NETCONF', 'RESTCONF', 'Automation'],
      },
      {
        code: '6.3',
        title: 'Catalyst Center, vManage & Meraki APIs',
        summary:
          'Consuming controller REST APIs with token auth, intent workflows, and webhook event notifications for automated provisioning.',
        tags: ['REST API', 'vManage', 'Catalyst Center'],
      },
      {
        code: '6.4',
        title: 'EEM Applets & Configuration Management Tools',
        summary:
          'IOS-XE Embedded Event Manager (EEM) applets for on-box automation and agentless vs. agent-based orchestration (Ansible, Terraform, Puppet, Chef).',
        tags: ['EEM', 'Ansible', 'Terraform'],
      },
    ],
  },
];

export const ENCOR_PREVIEW_TOPICS: PreviewTopicSummary[] = ENCOR_PREVIEW_DOMAINS.flatMap(
  (domain) =>
    domain.items.map((item) => ({
      ...item,
      domainId: domain.id,
      domainNumber: domain.number,
      domainTitle: domain.title,
    })),
);

export const ENCOR_CERTIFICATION: CertificationMeta = {
  id: 'ccnp-encor',
  code: '350-401 ENCOR',
  shortName: 'ENCOR',
  name: 'Implementing Cisco Enterprise Network Core Technologies',
  vendor: 'cisco',
  vendorLabel: 'Cisco',
  track: 'CCNP Enterprise',
  level: 'Professional',
  status: 'preview',
  examVersion: 'v1.1',
  durationMinutes: 120,
  questionCountRange: '90-110 questions',
  description:
    'Core CCNP Enterprise and CCIE Enterprise Infrastructure written qualifying exam covering dual-stack architecture, virtualization, infrastructure, assurance, security, and network automation.',
  accentColor: '#2563EB',
  tags: [
    'Architecture',
    'Virtualization',
    'Infrastructure',
    'Assurance',
    'Security',
    'Automation',
  ],
  domains: ENCOR_PREVIEW_DOMAINS.map((domain) => ({
    id: domain.id,
    number: domain.number,
    title: domain.title,
    weightPercent: domain.weightPercent,
    description: domain.description,
    topicIds: domain.items.map(
      (item) => `encor-${item.code.replace('.', '-')}`,
    ),
  })),
};
