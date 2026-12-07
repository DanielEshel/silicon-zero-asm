import type { Topic } from '@/types/curriculum';

export const mplsL3vpnTopic: Topic = {
  id: 'mpls-l3vpn',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d2',
  blueprintCode: '2.2',
  title: 'MPLS Layer 3 VPN & MP-BGP',
  subtitle: 'Architecture, RD/RT Encodings, MP-BGP VPNv4, Two-Label Forwarding, PE-CE Routing & Troubleshooting',
  summary:
    'Master MPLS Layer 3 VPNs from packet headers upward: CE, PE, P, and RR roles, VRF isolation, 8-byte Route Distinguishers and Route Target extended communities, MP-BGP VPNv4 signaling, two-label forwarding, PE-CE routing loop prevention, and troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 65,
  protocolTags: ['MPLS', 'BGP', 'VRF', 'OSPF', 'EIGRP', 'Routing'],
  rfcReferences: ['RFC 4364', 'RFC 4577', 'RFC 4760', 'RFC 4360', 'RFC 4576'],
  officialDocs: [
    {
      title: 'MPLS: Layer 3 VPNs Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/mpls/vpn/config_guide/17-xe/mp-l3-vpn-xe-17-book.html',
      note: 'Covers VRF definitions, MP-BGP VPNv4/VPNv6, OSPF Sham-Link, EIGRP SoO, and BGP as-override.',
    },
    {
      title: 'RFC 4364 — BGP/MPLS IP Virtual Private Networks (VPNs)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4364',
    },
    {
      title: 'RFC 4577 — OSPF as the Provider/Customer Edge Protocol for BGP/MPLS IP VPNs',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4577',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Customer Edge (CE) Router',
      roleInDomain:
        'Runs standard IPv4/IPv6 routing (eBGP, OSPF, EIGRP, or Static) toward the PE without any MPLS awareness.',
      protocolExchange:
        'Exchanges customer routes with its local PE VRF interface; remains unaware of RDs, RTs, or MPLS labels.',
      failureImpact:
        'Same-ASN eBGP rejection without `as-override`/`allowas-in` or OSPF backdoor preference drops/suboptimizes site reachability.',
    },
    {
      equipmentType: 'Provider Edge (PE) Router',
      roleInDomain:
        'Isolates tenants in VRFs, allocates inner VPN labels via MP-BGP VPNv4, translates PE-CE routing attributes, and imposes/disposes the 2-label stack.',
      protocolExchange:
        'Peers PE-CE inside VRF address-families, runs MP-BGP VPNv4 (`update-source Loopback0`) with peer PEs/RRs, and resolves BGP next-hops over LDP.',
      failureImpact:
        'Mismatched Route Targets, missing `send-community extended`, or missing outer LDP label blackholes customer traffic.',
    },
    {
      equipmentType: 'Provider Core (P) Router',
      roleInDomain:
        'Maintains a BGP-free core, forwarding VPN packets exclusively by swapping the outer LDP transport label.',
      protocolExchange:
        'Runs IGP + LDP only; holds zero VRF or MP-BGP customer prefixes.',
      failureImpact:
        'P router unawareness keeps core tables small, but any LDP failure or MTU <1508 bytes drops encapsulated VPN traffic.',
    },
    {
      equipmentType: 'VPNv4 Route Reflector (RR)',
      roleInDomain:
        'Scales MP-BGP VPNv4/VPNv6 peering across large SP cores without full-mesh PE sessions.',
      protocolExchange:
        'Reflects VPNv4 prefixes with Extended Communities (RTs, OSPF Domain-ID, EIGRP Cost Community) and preserves `NEXT_HOP` (`next-hop-unchanged`).',
      failureImpact:
        'If `bgp default route-target filter` stays active on a dedicated RR with no local VRFs, the RR silently drops all incoming VPNv4 updates.',
    },
  ],
  prerequisites: ['mpls-operations', 'bgp-advanced', 'vrf-lite'],
  relatedTopicIds: [
    'mpls-operations',
    'bgp-advanced',
    'vrf-lite',
    'ospf-advanced',
    'loop-prevention',
  ],
  sections: [
    {
      id: 'mpls-l3vpn-s1',
      heading: 'MPLS L3VPN Architecture & Tenant Separation',
      summary:
        'Define CE, PE, P, and Route Reflector roles, isolate tenants inside PE VRFs, and distinguish why both Route Distinguishers and Route Targets exist.',
      content: [
        'MPLS Layer 3 VPNs allow a service provider to carry routing tables for thousands of isolated customers across one shared backbone without placing customer routes on core routers. This part establishes the physical and logical roles across the provider network, how Provider Edge VRFs isolate overlapping tenant subnets locally, and why MP-BGP requires separate Route Distinguisher and Route Target identifiers.',
      ],
      equipmentDiagram: {
        id: 'eq-mpls-l3vpn-e2e',
        title: 'End-to-End MPLS L3VPN Control & Data Plane Equipment Flow',
        caption:
          'CE1 and CE2 run standard IP routing toward PE VRF interfaces; PE1 and PE2 exchange MP-BGP VPNv4 updates between Loopback0 addresses; P1 switches the two-label stack purely by outer LDP transport labels.',
        nodes: [
          { id: 'ce1', label: 'CE1 (AS 65101)', role: 'Site 1 Customer Edge', x: 10, y: 55, tone: 'zinc' },
          { id: 'pe1', label: 'PE1', role: 'VRF CUST_A + MP-BGP', x: 30, y: 55, tone: 'blue' },
          { id: 'p1', label: 'P1 (BGP-Free)', role: 'LDP Swap + PHP Pop', x: 50, y: 55, tone: 'amber' },
          { id: 'pe2', label: 'PE2', role: 'VRF CUST_A + MP-BGP', x: 70, y: 55, tone: 'emerald' },
          { id: 'ce2', label: 'CE2 (AS 65101)', role: 'Site 2 Customer Edge', x: 90, y: 55, tone: 'zinc' },
        ],
        links: [
          { fromId: 'ce1', toId: 'pe1', label: 'PE-CE eBGP/OSPF', protocol: 'VRF CUST_A', bidirectional: true },
          { fromId: 'pe1', toId: 'p1', label: 'Outer LDP + Inner VPN', protocol: '2-Label Stack', bidirectional: true },
          { fromId: 'p1', toId: 'pe2', label: 'PHP Pop -> Inner VPN', protocol: 'LDP + VPN Label', bidirectional: true },
          { fromId: 'pe2', toId: 'ce2', label: 'PE-CE eBGP/OSPF', protocol: 'VRF CUST_A', bidirectional: true },
          { fromId: 'pe1', toId: 'pe2', label: 'VPNv4 NLRI + RT (via Lo0)', protocol: 'MP-BGP', bidirectional: true },
        ],
      },
      lessons: [
        {
          id: 'mpls-l3vpn-s1-l1',
          heading: 'CE, PE, P & Route Reflector Roles in a BGP-Free Core',
          summary: 'Separate customer edge, provider edge, core transport, and route-reflection functions across an MPLS L3VPN.',
          content: [
            'Traditional overlay VPNs force customer routers to manage full meshes of point-to-point tunnels, while VRF-Lite requires every transit device to replicate every tenant routing table. MPLS Layer 3 VPN (RFC 4364) uses a peer-to-peer model where customer routers peer directly with the provider edge and core transit routers stay completely unaware of customer subnets.',
            'Each device plays a strict role. Customer Edge (`CE`) routers run standard IPv4 or IPv6 routing—static, `eBGP`, `OSPF`, or `EIGRP`—with no MPLS awareness. Provider Edge (`PE`) routers isolate tenants in VRFs, translate PE-CE routes into MP-BGP VPNv4/VPNv6 updates (Part 3), and impose or remove a two-label MPLS stack (Part 4).',
            'Provider (`P`) routers sit inside the backbone running only an IGP (`OSPF` or `IS-IS`) and `LDP`, forwarding traffic purely by outer transport labels without holding any VRFs or BGP customer tables. Optional VPNv4 Route Reflectors (`RR`) scale MP-BGP control-plane peering across large cores without sitting in the data path.',
          ],
          sequence: [
            {
              label: 'CE Advertises IP Prefix',
              detail: 'Site 1 `CE1` sends standard IPv4 or IPv6 routes to its local `PE1` VRF interface with no MPLS labels, Route Distinguishers (Part 2), or Route Targets (Part 2).',
            },
            {
              label: 'PE Exports via MP-BGP',
              detail: '`PE1` converts VRF prefixes into labeled VPNv4 updates carrying Route Targets and sends them across `Loopback0` MP-BGP peering (Part 3).',
            },
            {
              label: 'P Core Switches Transport Labels',
              detail: 'Transit `P` routers swap only the outer `LDP` label toward the egress `PE` loopback without inspecting customer headers (Part 4).',
            },
            {
              label: 'Egress PE Delivers Native IP',
              detail: 'Egress `PE2` removes the inner VPN label and forwards an unlabeled IP packet to `CE2` inside the target VRF.',
            },
          ],
          comparisonTable: {
            headers: ['Role', 'MPLS Aware?', 'Routing Tables Held', 'Primary Responsibility'],
            rows: [
              ['`CE` (Customer Edge)', 'No', 'Local customer site IP RIB/FIB', 'Peers IP routing (`eBGP`, `OSPF`, `EIGRP`, static) with local `PE`'],
              ['`PE` (Provider Edge)', 'Yes', 'Core IGP/LDP + per-tenant VRF RIBs + MP-BGP VPNv4', 'Isolates VRFs, signals MP-BGP, pushes/pops two-label stack'],
              ['`P` (Provider Core)', 'Yes', 'Core IGP + `LDP` LFIB only (no VRFs, no BGP)', 'Swaps outer `LDP` transport label and performs PHP'],
              ['`RR` (VPNv4 Route Reflector)', 'Control plane', 'Core IGP + MP-BGP VPNv4 table (typically no VRFs)', 'Reflects VPNv4 updates while preserving originating `PE` next hops'],
            ],
          },
          callout: {
            type: 'architecture',
            title: 'Why Core P Routers Remain BGP-Free',
            body: 'Because `PE` routers tunnel customer traffic inside an outer `LDP` transport label bound to the egress `PE` `/32` `Loopback0`, core `P` routers need only IGP and `LDP` reachability for provider loopbacks—scaling independently of tenant route count.',
          },
          keyTakeaways: [
            '`CE` routers remain standard IP routers unaware of MPLS labels or VPN attributes (`RD`/`RT`, Part 2).',
            '`PE` routers host all tenant VRFs, MP-BGP VPNv4 sessions, and two-label imposition/disposition.',
            '`P` routers hold zero customer routes and switch traffic exclusively via outer `LDP` transport labels.',
          ],
        },
        {
          id: 'mpls-l3vpn-s1-l2',
          heading: 'PE VRF Isolation & Dual-Stack Interface Binding',
          summary: 'Understand how Virtual Routing and Forwarding tables isolate overlapping customer addressing on a PE router.',
          content: [
            'Multiple enterprise customers routinely assign identical RFC 1918 subnets such as `10.1.0.0/24` inside their sites. If a `PE` router placed every customer interface into the Global Routing Table, overlapping prefixes would collide and break tenant isolation.',
            'To separate tenants on shared hardware, the `PE` creates a Virtual Routing and Forwarding (`VRF`) instance per customer VPN using `vrf definition <name>`. Each VRF maintains an independent IPv4/IPv6 RIB, CEF FIB table ID, ARP/ND cache, and PE-CE routing process isolated from sibling VRFs and the provider’s Global Routing Table.',
            'Cisco IOS-XE recommends `vrf definition <name>` with explicit `address-family ipv4` and `address-family ipv6` submodes instead of legacy IPv4-only `ip vrf <name>`. Binding a PE-CE port with `vrf forwarding <name>` immediately strips any pre-existing IPv4 or IPv6 addresses on that interface to prevent accidental global-to-VRF route leakage, so IP addresses must always be configured afterward.',
          ],
          comparisonTable: {
            headers: ['Feature', 'Global Routing Table', 'Legacy `ip vrf`', 'Modern `vrf definition`'],
            rows: [
              ['Address Families Supported', 'IPv4 and IPv6', 'IPv4 only', 'Dual-stack IPv4 and IPv6'],
              ['Interface Binding Command', 'Default (no command)', '`ip vrf forwarding <name>`', '`vrf forwarding <name>`'],
              ['Route Overlap Across Tenants', 'Collides in one RIB', 'Isolated per VRF RIB/FIB', 'Isolated per VRF RIB/FIB'],
              ['`RD` / `RT` Placement (Part 2)', 'Not applicable', 'Directly under `ip vrf`', '`rd` global in VRF; `route-target` per AF'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Order of Operations for VRF Interface Binding',
            body: 'Always create the VRF and activate its `address-family` first, apply `vrf forwarding <name>` on the PE-CE interface second, and configure `ip address` or `ipv6 address` last so IOS-XE does not purge interface addressing.',
          },
          keyTakeaways: [
            'Each PE VRF creates a private RIB, CEF FIB, and ARP/ND table so overlapping tenant prefixes coexist safely.',
            '`vrf definition <name>` supports both IPv4 and IPv6, whereas legacy `ip vrf` supports IPv4 only.',
            'Applying `vrf forwarding <name>` automatically removes pre-existing interface IP addresses.',
          ],
        },
        {
          id: 'mpls-l3vpn-s1-l3',
          heading: 'Why Both Route Distinguishers and Route Targets Are Needed',
          summary: 'Contrast prefix disambiguation (RD) against VRF import/export policy (RT) across a shared MP-BGP backbone.',
          content: [
            'Local PE VRFs isolate interfaces on one router, yet `PE1` and `PE2` still advertise all customer prefixes across a single shared MP-BGP control-plane table. Two distinct problems therefore arise: keeping overlapping prefixes unique inside MP-BGP, and deciding which VRFs on remote PEs are allowed to import each prefix.',
            'The Route Distinguisher (`RD`, Part 2) solves prefix uniqueness alone. By prepending a 64-bit `RD` to each 32-bit IPv4 subnet inside a VRF, MP-BGP turns identical prefixes such as `10.1.0.0/24` from Customer A and Customer B into distinct 96-bit `VPNv4` prefixes that never overwrite one another in BGP.',
            'Prefix uniqueness does not express VPN membership policy—for example, whether a site receives full-mesh reachability, hub-and-spoke isolation, or shared-service extranet routes. The Route Target (`RT`, Part 2) solves policy separately as a BGP Extended Community attached on export (`route-target export`) and matched on import (`route-target import`).',
          ],
          comparisonTable: {
            headers: ['Property', 'Route Distinguisher (`RD`)', 'Route Target (`RT`)'],
            rows: [
              ['Problem Solved', 'Disambiguates overlapping customer prefixes in MP-BGP', 'Controls which VRFs export and import a prefix'],
              ['Packet / NLRI Location', 'Prepended inside `MP_REACH_NLRI` prefix (Part 2–3)', 'Carried in Path Attribute `16` Extended Communities (Part 2)'],
              ['Governs VRF Import?', 'No (never decides which VRF receives a route)', 'Yes (`route-target import` matches exported `RT` values)'],
              ['Values per VRF', 'Exactly one `rd` per VRF per PE', 'One or multiple `export`/`import` RTs per address family'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'RD Uniqueness Never Grants VRF Reachability',
            body: 'Configuring identical `rd` values on `PE1` and `PE2` does not import routes between VRFs, and configuring different `rd` values on `PE1` and `PE2` does not block communication. Only matching `RT` extended communities control VRF import.',
          },
          keyTakeaways: [
            '`RD` has one purpose: making overlapping customer IP prefixes globally unique inside MP-BGP.',
            '`RT` is a BGP Extended Community governing export/import policy across VRFs.',
            'Separating `RD` from `RT` lets engineers build full-mesh, hub-and-spoke, and extranet VPNs cleanly.',
          ],
        },
      ],
      keyTakeaways: [
        'MPLS L3VPN splits forwarding across `CE` (unaware IP), `PE` (VRF + MP-BGP + label push/pop), and `P` (BGP-free `LDP` core).',
        'PE VRFs created with `vrf definition` isolate overlapping IPv4/IPv6 tenant tables; `vrf forwarding` strips pre-existing interface IPs.',
        '`RD` disambiguates overlapping prefixes in MP-BGP, while `RT` controls which VRFs import or export routes.',
      ],
    },
    {
      id: 'mpls-l3vpn-s2',
      heading: 'Route Distinguishers, VPNv4 Addresses & Route Targets',
      summary:
        'Decode the 8-byte Route Distinguisher formats, 96-bit labeled VPNv4 address construction, and 8-byte Route Target extended communities.',
      content: [
        'Every prefix exchanged across an MPLS Layer 3 VPN backbone carries wire-level metadata that isolates overlapping customer address space and enforces membership policy. This part inspects the three 8-byte Route Distinguisher encodings, the labeled VPN-IPv4 and VPN-IPv6 address structure, and the 8-byte Route Target Extended Community format.',
      ],
      lessons: [
        {
          id: 'mpls-l3vpn-s2-l1',
          heading: 'Route Distinguisher (RD) Formats: Types 0, 1 & 2',
          summary: 'Examine the 8-byte RFC 4364 Route Distinguisher wire layout and valid Cisco IOS-XE syntax formats.',
          content: [
            'To allow multiple service providers and customers to allocate Route Distinguishers independently without global collisions, RFC 4364 structures every `RD` as an 8-byte (64-bit) identifier divided into a 2-byte `Type` field and a 6-byte `Value` field. The `Type` field dictates how the remaining 6 bytes split into an Administrator subfield and an Assigned Number subfield.',
            'RFC 4364 defines exactly three valid encodings: Type `0` pairs a 2-byte Autonomous System Number (`ASN:nn`, such as `65000:101`) with a 4-byte integer; Type `1` pairs a 4-byte IPv4 unicast address (`IP:nn`, such as `10.255.0.1:101`) with a 2-byte integer; and Type `2` pairs a 4-byte ASN (`4BASN:nn`, such as `4200000001:101`) with a 2-byte integer.',
            'Cisco IOS-XE accepts those three formats under `vrf definition <name>` via `rd <value>` and rejects unsupported notations such as a MAC address (`MAC:nn`). Because the `RD` only disambiguates prefixes, assigning unique per-PE Type `1` RDs (`<PE-Loopback0>:<VRF-ID>`) allows a Route Reflector (Part 3) to advertise multiple PE paths for dual-homed customer sites.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-rd',
              title: 'Route Distinguisher (8 Bytes, RFC 4364 Section 4.2)',
              subtitle: '64-bit prefix qualifier prepended to customer IPv4 or IPv6 prefixes inside MP-BGP VPNv4/VPNv6 updates',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'MP_REACH_NLRI (AFI 1, SAFI 128)',
                'Route Distinguisher (8 B)',
              ],
              totalOverheadBytes: '8 bytes (prepended to each IPv4/IPv6 NLRI prefix)',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0000 (Type 0)',
                  description: 'Selects Administrator/Assigned subfield widths: 0x0000 = 2-byte ASN + 4-byte number, 0x0001 = 4-byte IPv4 + 2-byte number, 0x0002 = 4-byte ASN + 2-byte number.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Administrator Subfield',
                  bits: '16 or 32 bits',
                  offset: 'Bytes 2–3 (Type 0) / Bytes 2–5 (Types 1–2)',
                  valueExample: '65000 (Type 0) / 10.255.0.1 (Type 1)',
                  description: 'Provider-owned identifier: a 2-byte ASN (Type 0), an IPv4 unicast address such as PE Loopback0 (Type 1), or a 4-byte ASN (Type 2).',
                  colorTone: 'blue',
                },
                {
                  name: 'Assigned Number Subfield',
                  bits: '32 or 16 bits',
                  offset: 'Bytes 4–7 (Type 0) / Bytes 6–7 (Types 1–2)',
                  valueExample: '101',
                  description: 'Locally allocated integer identifying a specific VRF instance under the Administrator domain.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['RD Type', 'Type Field', 'Administrator Subfield', 'Assigned Number', 'IOS-XE CLI Example & Validity'],
            rows: [
              ['Type `0`', '`0x0000` (2 B)', '2-byte ASN (`16 bits`)', '4-byte integer (`32 bits`)', '`rd 65000:101` (Valid)'],
              ['Type `1`', '`0x0001` (2 B)', 'IPv4 address (`32 bits`)', '2-byte integer (`16 bits`)', '`rd 10.255.0.1:101` (Valid)'],
              ['Type `2`', '`0x0002` (2 B)', '4-byte ASN (`32 bits`)', '2-byte integer (`16 bits`)', '`rd 4200000001:101` (Valid)'],
              ['MAC Format', 'Not defined', 'Not applicable', 'Not applicable', '`MAC:nn` (Invalid in RFC 4364 and IOS-XE)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Unique Per-PE RDs Preserve Route Reflector Path Diversity',
            body: 'If `PE1` and `PE2` share the same `RD` (`65000:101`) for a dual-homed site, a VPNv4 Route Reflector sees both advertisements as the same NLRI and reflects only one best path. Assigning unique per-PE Type `1` RDs (`10.255.0.1:101` and `10.255.0.3:101`) keeps both exit paths visible.',
          },
          keyTakeaways: [
            'RFC 4364 defines three 8-byte RD types: Type `0` (`2B ASN:4B`), Type `1` (`IPv4:2B`), and Type `2` (`4B ASN:2B`).',
            'Notations outside those three formats—such as `MAC:nn`—are invalid in RFC 4364 and Cisco IOS-XE.',
            'Using unique per-PE-per-VRF Type `1` RDs preserves multi-path visibility across VPNv4 Route Reflectors.',
          ],
        },
        {
          id: 'mpls-l3vpn-s2-l2',
          heading: '96-Bit VPN-IPv4 & 192-Bit VPN-IPv6 Labeled Addresses',
          summary: 'Trace how an 8-byte RD and 3-byte VPN label combine with a customer IP prefix inside MP-BGP NLRIs.',
          content: [
            'Inside MP-BGP, an MPLS L3VPN route is never carried as a bare 32-bit IPv4 or 128-bit IPv6 prefix. Instead, the advertising PE prepends the VRF’s 64-bit `RD` directly ahead of the customer prefix, forming a 96-bit `VPN-IPv4` (`VPNv4`) address or a 192-bit `VPN-IPv6` (`VPNv6`) address.',
            'Because MP-BGP must also convey the inner VPN label allocated by the egress PE (Part 3), each NLRI entry inside `MP_REACH_NLRI` uses RFC 3107 labeled-prefix framing: a 1-byte `Length` field counting total bits, a 3-byte (24-bit) MPLS label entry (`20-bit Label + 3-bit Exp + 1-bit S`), the 8-byte `RD`, and the minimal octet-aligned customer prefix.',
            'As a result, the 1-byte `Length` field on the wire equals `24 + 64 + prefix_mask`. For example, customer subnet `172.16.2.0/24` carries a wire `Length` of `112` bits (`24` label + `64` RD + `24` prefix) followed by 3 prefix bytes (`172.16.2`).',
          ],
          sequence: [
            {
              label: 'Receive Customer Prefix',
              detail: 'Egress `PE2` learns `172.16.2.0/24` inside VRF `CUST_A` from `CE2`.',
            },
            {
              label: 'Prepend 64-Bit RD',
              detail: '`PE2` prepends `65000:101` (`8 bytes`), creating the 96-bit VPNv4 prefix `65000:101:172.16.2.0/24`.',
            },
            {
              label: 'Allocate 24-Bit VPN Label',
              detail: '`PE2` assigns inner label `24` (`20 bits`), sets `S=1`, and packs `Length = 112` ahead of Label, `RD`, and `172.16.2`.',
            },
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-vpnv4-nlri',
              title: 'Labeled VPN-IPv4 NLRI Tuple (RFC 4364 / RFC 3107)',
              subtitle: 'Encoded inside MP_REACH_NLRI (AFI 1, SAFI 128); prefix Length covers Label (24 b) + RD (64 b) + IPv4 mask bits',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'MP_REACH_NLRI (AFI 1, SAFI 128)',
                'Labeled VPNv4 NLRI Tuple',
              ],
              totalOverheadBytes: '12 bytes fixed (1 B Length + 3 B Label + 8 B RD) + 0–4 bytes IPv4 prefix',
              fields: [
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '112 (24b Label + 64b RD + 24b Prefix)',
                  description: 'Total bit length of the MPLS label stack entry, 64-bit RD, and customer IPv4 prefix combined.',
                  colorTone: 'zinc',
                },
                {
                  name: 'MPLS VPN Label',
                  bits: '20 bits',
                  offset: 'Bytes 1–3 (bits 0–19)',
                  valueExample: '24',
                  description: 'Inner VPN label allocated by the advertising egress PE; on MP_UNREACH_NLRI withdrawals, RFC 3107 sets the full 3-octet label entry to compatibility value 0x800000 (or 0x000000 per RFC 8277).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Experimental / Reserved',
                  bits: '3 bits',
                  offset: 'Byte 3, bits 4–6',
                  valueExample: '0',
                  description: 'Three control-plane bits corresponding to the shim TC/EXP position; transmitted as 0 in BGP NLRI.',
                  colorTone: 'zinc',
                },
                {
                  name: 'S (Bottom of Stack)',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 7 (0x01)',
                  valueExample: '1',
                  description: 'Set to 1 to mark the end of the BGP label stack entry inside the NLRI.',
                  colorTone: 'amber',
                },
                {
                  name: 'Route Distinguisher (RD)',
                  bits: '64 bits',
                  offset: 'Bytes 4–11',
                  valueExample: '65000:101',
                  description: '8-byte disambiguator from VRF configuration keeping overlapping customer subnets distinct.',
                  colorTone: 'blue',
                },
                {
                  name: 'Customer IPv4 Prefix',
                  bits: '0–32 bits (octet-aligned)',
                  offset: 'Bytes 12–15 (Bytes 12–14 for /24)',
                  valueExample: '172.16.2 (3 B for /24)',
                  description: 'Significant prefix bytes rounded up to the nearest octet (for /24, 3 bytes; for /32, 4 bytes).',
                  colorTone: 'cyan',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Address Family', 'AFI / SAFI', 'Full Address Width', 'Labeled NLRI Prefix Length Example'],
            rows: [
              ['IPv4 Unicast', '`1 / 1`', '`32 bits`', '`24` bits for `/24` (no label, no `RD`)'],
              ['VPN-IPv4 (`VPNv4`)', '`1 / 128`', '`96 bits` (`64b RD + 32b IPv4`)', '`112` bits (`24 + 64 + 24`) for `/24`'],
              ['VPN-IPv6 (`VPNv6`)', '`2 / 128`', '`192 bits` (`64b RD + 128b IPv6`)', '`152` bits (`24 + 64 + 64`) for `/64`'],
            ],
          },
          keyTakeaways: [
            'Prepending a 64-bit `RD` turns IPv4 into 96-bit `VPNv4` and IPv6 into 192-bit `VPNv6` addresses.',
            'The `VPNv4` NLRI `Length` field counts the 24-bit label plus 64-bit `RD` plus customer prefix mask.',
            'Egress PE allocates the 20-bit inner VPN label inside the NLRI (`S=1`) rather than in Extended Communities.',
          ],
        },
        {
          id: 'mpls-l3vpn-s2-l3',
          heading: 'Route Target (RT) Extended Community & VPN Topologies',
          summary: 'Inspect the 8-byte RFC 4360 Route Target encoding and build full-mesh, hub-and-spoke, and extranet VPNs.',
          content: [
            'While the `RD` travels inside `MP_REACH_NLRI`, VRF membership policy is signaled separately by Route Targets (`RT`) inside BGP Path Attribute `16` (`EXTENDED_COMMUNITIES`, RFC 4360). Each `RT` is an 8-byte community marked by `Type Low = 0x02` and tagged with `T=0` so it propagates transitively across Autonomous Systems.',
            'Under `vrf definition <name>` and its `address-family` stanza, `route-target export <rt>` attaches one or more RTs when the PE advertises local VRF routes into MP-BGP, while `route-target import <rt>` admits received VPNv4 routes carrying at least one matching RT. Configuring `route-target both <rt>` automatically enters both statements.',
            'Varying export and import RTs—optionally refined with `export map <rm>` or `import map <rm>`—constructs any VPN topology cleanly. Full-mesh intranets share one RT (`both 65000:101`), hub-and-spoke topologies decouple hub and spoke RTs so spoke traffic transits the hub CE, and extranets leak shared DNS or Internet services selectively across customers.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-rt-extcomm',
              title: 'Route Target Extended Community (8 Bytes, RFC 4360 / RFC 5668)',
              subtitle: '64-bit Extended Community carried inside BGP Path Attribute 16 to govern PE VRF export and import policy',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2)',
                'BGP UPDATE Body',
                'Path Attribute 16 (EXTENDED_COMMUNITIES, Flags 0xC0)',
                'Route Target Extended Community (8 B)',
              ],
              totalOverheadBytes: '8 bytes per Route Target (plus 3–4 B Attribute 16 header)',
              fields: [
                {
                  name: 'Type High: I-bit (Authority)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (IANA assigned)',
                  description: 'Indicates whether the structure is IANA-assigned (0) or experimental/private (1); standard Route Targets use 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type High: T-bit (Transitivity)',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '0 (Transitive)',
                  description: 'Transitivity across AS boundaries: 0 = Transitive across ASes, 1 = Non-transitive. Standard Route Targets set T=0.',
                  colorTone: 'amber',
                },
                {
                  name: 'Type High: Format Encoding',
                  bits: '6 bits',
                  offset: 'Byte 0, bits 2–7',
                  valueExample: '0x00 (2-Byte AS)',
                  description: 'Selects Global/Local Administrator split: 0x00 = 2-byte AS, 0x01 = IPv4 address, 0x02 = 4-byte AS (RFC 5668).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Type Low (Sub-Type)',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x02 (Route Target)',
                  description: 'Identifies community function: 0x02 marks a Route Target (RT), whereas 0x03 marks Site of Origin (SoO, Part 5).',
                  colorTone: 'violet',
                },
                {
                  name: 'Global Administrator',
                  bits: '16 or 32 bits',
                  offset: 'Bytes 2–3 (0x00) / Bytes 2–5 (0x01, 0x02)',
                  valueExample: '65000',
                  description: '2-byte ASN (0x00), 4-byte IPv4 address (0x01), or 4-byte ASN (0x02) identifying the administrative owner.',
                  colorTone: 'blue',
                },
                {
                  name: 'Local Administrator',
                  bits: '32 or 16 bits',
                  offset: 'Bytes 4–7 (0x00) / Bytes 6–7 (0x01, 0x02)',
                  valueExample: '101',
                  description: 'Locally assigned integer matched against PE VRF `route-target import` lists.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['VPN Topology', 'VRF / Role', '`route-target export`', '`route-target import`'],
            rows: [
              ['Full-Mesh Intranet', 'All Sites (`CUST_A`)', '`65000:101`', '`65000:101` (`route-target both 65000:101`)'],
              ['Hub-and-Spoke', 'Hub VRF', '`65000:100` (Hub RT)', '`65000:200` (Spoke RT)'],
              ['Hub-and-Spoke', 'Spoke VRFs', '`65000:200` (Spoke RT)', '`65000:100` (Hub RT only)'],
              ['Shared-Services Extranet', 'Shared Server VRF / Tenant VRF', 'Shared exports `65000:999`; Tenant exports `65000:101`', 'Shared imports `65000:101`; Tenant imports `65000:999` + `import map`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'import map Does Not Replace route-target import',
            body: 'If an engineer configures `import map <rm>` under a VRF without a matching `route-target import <rt>`, zero remote prefixes enter the VRF. `route-target import` admits candidate routes first, and `import map` filters them second.',
          },
          keyTakeaways: [
            'Route Targets are 8-byte BGP Extended Communities (Attribute `16`, Sub-Type `0x02`, `T=0` transitive).',
            'Any-to-any, hub-and-spoke, and extranet VPNs are built strictly by matching `route-target export` and `import` values.',
            '`import map` and `export map` refine prefixes only in conjunction with configured Route Targets.',
          ],
        },
      ],
      keyTakeaways: [
        '8-byte Route Distinguishers use Types `0` (`2B ASN:4B`), `1` (`IPv4:2B`), and `2` (`4B ASN:2B`); `MAC:nn` is invalid.',
        'Labeled VPNv4 NLRIs carry `Length` (`24 + 64 + mask`), 24-bit inner VPN label (`S=1`), 64-bit `RD`, and IPv4 prefix.',
        '8-byte Route Target Extended Communities (Sub-Type `0x02`) enforce full-mesh, hub-and-spoke, and extranet policies.',
      ],
    },
    {
      id: 'mpls-l3vpn-s3',
      heading: 'MP-BGP VPNv4 Control Plane & Route Distribution',
      summary:
        'Examine MP_REACH_NLRI (AFI 1, SAFI 128) wire framing, PE Loopback next-hop and send-community extended rules, VPNv4 Route Reflectors, and VRF export/import processing.',
      content: [
        'Provider Edge routers exchange customer VPN routes across the backbone using Multiprotocol BGP (RFC 4760) rather than standard IPv4 BGP. This part dissects `MP_REACH_NLRI` framing for `AFI 1 / SAFI 128`, explains PE Loopback peering and extended-community propagation, shows why dedicated Route Reflectors drop updates without disabling route-target filtering, and traces the VRF export-to-import pipeline.',
      ],
      lessons: [
        {
          id: 'mpls-l3vpn-s3-l1',
          heading: 'MP_REACH_NLRI (AFI 1, SAFI 128) & MP_UNREACH_NLRI Framing',
          summary: 'Inspect the MP_REACH_NLRI Path Attribute wire layout carrying labeled VPNv4 prefixes and 12-byte VPNv4 next hops.',
          content: [
            'Classic BGP-4 Path Attribute `3` (`NEXT_HOP`) and the trailing IPv4 `NLRI` field only encode 32-bit IPv4 unicast prefixes. To advertise 96-bit labeled `VPNv4` (`AFI 1 / SAFI 128`) or 192-bit labeled `VPNv6` (`AFI 2 / SAFI 128`) routes, peers negotiate Multiprotocol Extensions Capability (`Code 1`) in `OPEN` and carry prefixes inside Path Attribute `14` (`MP_REACH_NLRI`, RFC 4760).',
            'Inside `MP_REACH_NLRI` (`Optional Non-Transitive`, `O=1, T=0`), `AFI 1` and `SAFI 128` identify MPLS-labeled VPNv4 updates. Next comes a 12-byte `Network Address of Next Hop`: per RFC 4364, an 8-byte all-zero `RD` followed by the 4-byte IPv4 address of the advertising egress `PE` (`Loopback0`), then a 1-byte `Reserved` (`0`) field and one or more Labeled VPNv4 NLRI tuples (Part 2).',
            'When a customer prefix disappears, the egress `PE` revokes it using Path Attribute `15` (`MP_UNREACH_NLRI`), which omits next-hop fields and lists `AFI 1`, `SAFI 128`, and the withdrawn labeled VPNv4 NLRI tuples.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-mp-reach-nlri',
              title: 'MP_REACH_NLRI Path Attribute for VPNv4 (Type 14, RFC 4760 / RFC 4364)',
              subtitle: 'Optional Non-Transitive attribute carrying AFI 1 / SAFI 128, a 12-byte VPNv4 Next Hop (8 B zero RD + PE IPv4), and labeled VPNv4 NLRIs',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2 UPDATE)',
                'BGP UPDATE Body',
                'Path Attribute 14 (MP_REACH_NLRI)',
              ],
              totalOverheadBytes: '20 bytes fixed (3 B attr header [4 if E=1] + 4 B AFI/SAFI/NH-Len + 12 B VPNv4 Next Hop + 1 B Reserved) + variable NLRIs',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (O=1, T=0, P=0, E=0)',
                  description: 'Optional Non-Transitive flags; E=1 expands Attr. Length to 16 bits when payload exceeds 255 octets.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '14 (MP_REACH_NLRI)',
                  description: 'Identifies Multiprotocol Reachable NLRI (Type 15 identifies MP_UNREACH_NLRI withdrawals).',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '32 (17 B fixed fields + 15 B /24 NLRI)',
                  description: 'Byte length of the attribute value excluding the 3-byte (or 4-byte) attribute header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AFI',
                  bits: '16 bits',
                  offset: 'Bytes 3–4 (if E=0)',
                  valueExample: '1 (IPv4) / 2 (IPv6)',
                  description: 'Address Family Identifier: 1 for VPNv4, 2 for VPNv6.',
                  colorTone: 'emerald',
                },
                {
                  name: 'SAFI',
                  bits: '8 bits',
                  offset: 'Byte 5 (if E=0)',
                  valueExample: '128 (MPLS-Labeled VPN)',
                  description: 'Subsequent Address Family Identifier; 128 designates MPLS L3VPN labeled VPN prefixes.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Length of Next Hop',
                  bits: '8 bits',
                  offset: 'Byte 6 (if E=0)',
                  valueExample: '12 (VPNv4) / 24 (VPNv6)',
                  description: 'Byte length of Network Address of Next Hop (12 = 8-byte zero RD + 4-byte IPv4 PE; 24 = 8-byte zero RD + 16-byte IPv6 PE).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Next Hop: Zero RD',
                  bits: '64 bits',
                  offset: 'Bytes 7–14 (if E=0, NH-Len 12)',
                  valueExample: '0:0 (8 zero octets)',
                  description: 'VPNv4 next hops carry an 8-byte all-zero Route Distinguisher prepended to the advertising PE IPv4 address.',
                  colorTone: 'amber',
                },
                {
                  name: 'Next Hop: PE IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 15–18 (if E=0, NH-Len 12)',
                  valueExample: '10.255.0.3 (PE2 Loopback0)',
                  description: 'IPv4 address of the egress PE used by the ingress PE to resolve the outer LDP transport LSP.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved (Legacy SNPA Count)',
                  bits: '8 bits',
                  offset: 'Byte 19 (if E=0, NH-Len 12)',
                  valueExample: '0',
                  description: 'Reserved octet replacing deprecated Subnetwork Points of Attachment count; transmitted as 0 and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'NLRI (Labeled VPNv4 Prefix Tuple)',
                  bits: 'Variable',
                  offset: 'Bytes 20+ (if E=0, NH-Len 12)',
                  valueExample: 'Len 112 | Label 24 | 65000:101 | 172.16.2.0/24',
                  description: 'One or more Labeled VPNv4 tuples encoding Prefix Length, 24-bit inner VPN label, 64-bit RD, and IPv4 prefix.',
                  colorTone: 'violet',
                },
              ],
            },
            {
              id: 'hdr-l3vpn-mp-unreach-nlri',
              title: 'MP_UNREACH_NLRI Path Attribute for VPNv4 (Type 15, RFC 4760 / RFC 3107)',
              subtitle: 'Optional Non-Transitive attribute withdrawing AFI 1 / SAFI 128 labeled VPNv4 prefixes without Next Hop fields',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Common Header (19 B, Type 2 UPDATE)',
                'BGP UPDATE Body',
                'Path Attribute 15 (MP_UNREACH_NLRI)',
              ],
              totalOverheadBytes: '6 bytes fixed (3 B attr header [4 if E=1] + 2 B AFI + 1 B SAFI) + variable Withdrawn NLRIs',
              fields: [
                {
                  name: 'Attr. Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (O=1, T=0, P=0, E=0)',
                  description: 'Optional Non-Transitive flags; E=1 expands Attr. Length to 16 bits when payload exceeds 255 octets.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '15 (MP_UNREACH_NLRI)',
                  description: 'Attribute Type Code 15 identifies Multiprotocol Unreachable NLRI prefix withdrawals.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 bits if E=1)',
                  offset: 'Byte 2 (Bytes 2–3 if E=1)',
                  valueExample: '18 (3 B AFI/SAFI + 15 B /24 NLRI)',
                  description: 'Byte length of AFI, SAFI, and all Withdrawn Routes excluding the 3-byte (or 4-byte) attribute header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'AFI',
                  bits: '16 bits',
                  offset: 'Bytes 3–4 (if E=0)',
                  valueExample: '1 (IPv4) / 2 (IPv6)',
                  description: 'Address Family Identifier matching the withdrawn VPN prefixes (1 for VPNv4, 2 for VPNv6).',
                  colorTone: 'emerald',
                },
                {
                  name: 'SAFI',
                  bits: '8 bits',
                  offset: 'Byte 5 (if E=0)',
                  valueExample: '128 (MPLS-Labeled VPN)',
                  description: 'Subsequent Address Family Identifier; 128 designates MPLS L3VPN labeled VPN prefixes.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Withdrawn Routes (Labeled VPNv4 NLRI)',
                  bits: 'Variable',
                  offset: 'Bytes 6+ (if E=0)',
                  valueExample: 'Len 112 | Label 0x800000 | 65000:101 | 172.16.2 (/24)',
                  description: 'One or more withdrawn Labeled VPNv4 tuples carrying Prefix Length, 3-octet 0x800000 compatibility label (or 0x000000), 64-bit RD, and prefix.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`MP_REACH_NLRI` (`Type 14`) carries `AFI 1 / SAFI 128` (`VPNv4`) or `AFI 2 / SAFI 128` (`VPNv6`) after negotiating Capability `1`.',
            'For `VPNv4`, `Length of Next Hop` is `12` bytes: an 8-byte zero `RD` plus the 4-byte egress `PE` IPv4 address.',
            '`MP_UNREACH_NLRI` (`Type 15`) withdraws labeled `VPNv4` NLRIs using the same `AFI`/`SAFI` without Next Hop fields.',
          ],
        },
        {
          id: 'mpls-l3vpn-s3-l2',
          heading: 'MP-BGP Peering, Next-Hop Resolution & Extended Communities',
          summary: 'Configure Loopback0 MP-BGP peering so VPNv4 next hops resolve over LDP and Extended Communities propagate intact.',
          content: [
            'To establish an MP-BGP `VPNv4` session on Cisco IOS-XE, define the neighbor globally under `router bgp <asn>` with `remote-as` and `update-source Loopback0`, then enter `address-family vpnv4` and run `neighbor <pe-lo0> activate`. Optional `no bgp default ipv4-unicast` prevents IOS-XE from automatically activating plain IPv4 unicast sessions between PEs.',
            'Peering between `/32` `Loopback0` interfaces matching `LDP` Transport Addresses is vital because `MP_REACH_NLRI` sets the `NEXT_HOP` to the BGP peering source. If `PE1` and `PE2` peer over physical transit interfaces instead of `Loopback0`, `NEXT_HOP` points to a transit link IP that may lack an exact `/32` `LDP` FEC or break on a single interface flap.',
            'Every Route Target (`0x02`), Site of Origin (`0x03`), `OSPF` Domain-ID, and `EIGRP` metric travels inside BGP Extended Communities (`Type 16`). When activating a neighbor under `address-family vpnv4`, IOS-XE automatically inserts `neighbor <ip> send-community extended`; removing it strips all Extended Communities outbound and halts VRF route import.',
          ],
          comparisonTable: {
            headers: ['IOS-XE Behavior', '`address-family ipv4 unicast`', '`address-family vpnv4`'],
            rows: [
              ['Activated by `neighbor <ip> remote-as`', 'Yes (unless `no bgp default ipv4-unicast`)', 'No (requires explicit `neighbor <ip> activate`)'],
              ['`send-community extended` Default', 'Disabled (must configure explicitly)', 'Enabled automatically upon `activate`'],
              ['Next-Hop Encoding', '4-byte IPv4 (`NEXT_HOP`, Type 3)', '12-byte VPNv4 (`MP_REACH_NLRI`, Type 14)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Extended Community Propagation Is Mandatory for VPNv4',
            body: 'Because Route Targets travel as BGP Extended Communities (`Type 16`), disabling `send-community extended` under `address-family vpnv4` (or omitting `send-community both` across inter-AS/hybrid sessions) causes remote PEs to receive VPNv4 prefixes with no RTs and drop them.',
          },
          keyTakeaways: [
            'Always peer MP-BGP `vpnv4` between `/32` `Loopback0` addresses (`update-source Loopback0`) matching `LDP` Transport Addresses.',
            'IOS-XE enables `send-community extended` automatically when activating a `vpnv4` neighbor; it must stay active for `RT`, `OSPF`, and `EIGRP` attributes.',
            'Peering over physical link IPs ties `MP_REACH_NLRI` next hops to transit interfaces rather than loopbacks.',
          ],
        },
        {
          id: 'mpls-l3vpn-s3-l3',
          heading: 'VPNv4 Route Reflectors & Automatic Route-Target Filtering',
          summary: 'Scale MP-BGP peering with dedicated Route Reflectors while disabling default Route-Target filtering and preserving next hops.',
          content: [
            'A full mesh of `iBGP` `vpnv4` sessions across `N` Provider Edge routers requires `N(N - 1) / 2` sessions. Production service-provider cores deploy dedicated VPNv4 Route Reflectors (`RR`) configured with `neighbor <pe-lo0> route-reflector-client` under `address-family vpnv4` so every `PE` peers only with redundant RRs.',
            'By default on Cisco IOS-XE, `bgp default route-target filter` enforces Automatic Route Filtering: a router discards any incoming `VPNv4` update whose Route Targets match zero local VRF `route-target import` statements. While this saves memory on PEs hosting a subset of customers, a dedicated `RR` typically configures zero customer VRFs and therefore silently drops every incoming `VPNv4` prefix.',
            'Configuring `no bgp default route-target filter` on dedicated RRs disables local VRF RT filtering so the `RR` accepts and reflects all `VPNv4` NLRIs (`show bgp vpnv4 unicast all`). In larger cores, Route Target Constraint (`address-family rtfilter unicast`, RFC 4684) lets PEs signal only needed RTs upstream. Always keep `NEXT_HOP` unchanged across the `RR`.',
          ],
          sequence: [
            {
              label: 'PE1 Sends VPNv4 UPDATE to RR',
              detail: '`PE1` advertises `65000:101:172.16.1.0/24` with `RT 65000:101`, inner label `21`, and Next Hop `PE1 Loopback0`.',
            },
            {
              label: 'RR Checks Route-Target Filter',
              detail: 'With `no bgp default route-target filter`, the VRF-less `RR` accepts the update instead of discarding it.',
            },
            {
              label: 'RR Reflects Preserving Next Hop',
              detail: 'The `RR` adds `ORIGINATOR_ID` and `CLUSTER_LIST`, preserves `PE1 Loopback0` as Next Hop, and reflects the update to `PE2`.',
            },
            {
              label: 'PE2 Filters by Local VRF RTs',
              detail: '`PE2` compares `RT 65000:101` against local VRFs and imports the route into `CUST_A` while keeping `PE1 Loopback0` as Next Hop.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Two RR Pitfalls: Route-Target Filter & Next-Hop-Self',
            body: 'A VRF-less Route Reflector discards all incoming `VPNv4` routes—leaving `show bgp vpnv4 unicast all` empty—unless `no bgp default route-target filter` is configured. Conversely, never apply `next-hop-self` on a VPNv4 `RR` toward clients, or customer traffic detours through the `RR` instead of going `PE`-to-`PE`.',
          },
          keyTakeaways: [
            'Default `bgp default route-target filter` causes a dedicated VRF-less `RR` to discard all `VPNv4` updates.',
            'Configure `no bgp default route-target filter` on dedicated VPNv4 Route Reflectors (or deploy RFC 4684 `rtfilter`).',
            'Preserve originating `PE` `Loopback0` next hops across Route Reflectors; never apply `next-hop-self` on an `RR`.',
          ],
        },
        {
          id: 'mpls-l3vpn-s3-l4',
          heading: 'PE Export, VPN Label Allocation & VRF Import Process',
          summary: 'Follow the complete PE control-plane workflow from VRF route learning through MP-BGP advertisement and remote VRF installation.',
          content: [
            'Putting the control-plane components together clarifies how a single customer route moves from `CE2` to `CE1`. Every `PE` acts simultaneously as a VRF-aware IP router toward its CEs and a `VPNv4` speaker toward remote PEs.',
            'On the exporting `PE`, routes learned inside `VRF CUST_A` (connected, static, or PE-CE dynamic routing) enter BGP under `address-family ipv4 vrf CUST_A` (via PE-CE `eBGP`, `network`, or `redistribute`). The `PE` prepends the VRF `RD`, allocates a local inner VPN label in its LFIB pointing toward the `CE` or VRF, attaches `route-target export` (plus any PE-CE extended communities), and transmits `MP_REACH_NLRI` with Next Hop set to its own `Loopback0`.',
            'On the receiving `PE`, Automatic Route Filtering discards updates matching no local `route-target import` rule. Matching routes undergo optional `import map` filtering, have their `RD` stripped, and install into the target VRF’s RIB (`show ip route vrf CUST_A`) and CEF FIB with the inner VPN label and recursive Next Hop pointing to the remote `PE` `Loopback0`.',
          ],
          sequence: [
            {
              label: '1. Learn PE-CE Prefix on Egress PE2',
              detail: '`PE2` installs `172.16.2.0/24` into VRF `CUST_A` RIB via connected, static, `eBGP`, `OSPF`, or `EIGRP` (Part 5).',
            },
            {
              label: '2. Export Into MP-BGP Table',
              detail: 'Under `address-family ipv4 vrf CUST_A`, `PE2` prepends `RD 65000:101`, allocates VPN label `24` in its LFIB, and sets Next Hop `PE2 Lo0`.',
            },
            {
              label: '3. Attach Extended Communities & Transmit',
              detail: '`PE2` attaches `RT 65000:101` (and `OSPF`/`EIGRP`/`SoO` attributes if used) and sends `MP_REACH_NLRI` (`AFI 1/SAFI 128`) to `PE1`.',
            },
            {
              label: '4. Filter by RT on Ingress PE1',
              detail: '`PE1` matches `RT 65000:101` against VRF `CUST_A` `route-target import` (and optional `import map`); unmatched updates are discarded.',
            },
            {
              label: '5. Install Into VRF RIB & Resolve LSP',
              detail: '`PE1` strips the `RD`, installs `172.16.2.0/24` into `CUST_A` RIB as `B`, and resolves `PE2 Lo0` recursively to an outer `LDP` label (Part 4).',
            },
          ],
          keyTakeaways: [
            'The exporting `PE` allocates the inner VPN label, prepends `RD`, and attaches `route-target export` extended communities.',
            'The importing `PE` discards unmatched RTs via Automatic Route Filtering before installing routes into VRF RIB/CEF.',
            'Imported routes install with a recursive BGP `NEXT_HOP` (`PE2 Lo0`) that must resolve to an `LDP` transport LSP (Part 4).',
          ],
        },
      ],
      keyTakeaways: [
        '`MP_REACH_NLRI` (`Type 14`) carries `AFI 1 / SAFI 128`, a 12-byte VPNv4 Next Hop (`0:0` + `PE` IPv4), and labeled VPNv4 tuples.',
        'Peer `vpnv4` sessions between `/32` `Loopback0` interfaces and keep `send-community extended` active.',
        'Dedicated VRF-less Route Reflectors require `no bgp default route-target filter` and must preserve originating `PE` next hops.',
        'PEs export VRF routes with `RD`, VPN label, and `RT`; receiving PEs import matching RTs and resolve `BGP NEXT_HOP` over `LDP`.',
      ],
    },
    {
      id: 'mpls-l3vpn-s4',
      heading: 'MPLS L3VPN Two-Label Data Plane & Label Allocation',
      summary:
        'Trace the two-label MPLS forwarding stack across ingress PE push, core P swap/PHP, and egress PE disposition, and compare per-prefix, per-ce, and per-vrf label modes.',
      content: [
        'While MP-BGP exchanges customer prefixes across the control plane, actual tenant packets traverse the backbone inside a two-label MPLS shim stack. This part dissects the 8-byte label stack on the wire, walks step by step through ingress imposition, core `LDP` switching with Penultimate Hop Popping, and egress disposition, and compares VPN label allocation modes on IOS-XE.',
      ],
      lessons: [
        {
          id: 'mpls-l3vpn-s4-l1',
          heading: 'Two-Label MPLS Stack (Transport vs. VPN Label)',
          summary: 'Inspect every field of the 8-byte outer LDP plus inner MP-BGP shim stack on Ethernet.',
          content: [
            'Because core `P` routers hold zero VRF tables and zero BGP customer prefixes, a single label cannot deliver a customer packet both across the core and into the right tenant VRF. MPLS L3VPNs solve this by pushing two stacked 32-bit shim headers (RFC 3032) after Ethernet II EtherType `0x8847`.',
            'The outer label (`S=0`) is a transport label distributed by `LDP` for the egress `PE` `/32` `Loopback0` (`BGP NEXT_HOP`). Core `P` routers inspect and swap only this outer header. Immediately beneath it sits the inner VPN label (`S=1`), allocated by the egress `PE` via MP-BGP (Part 3) to identify the destination VRF or `CE` adjacency.',
            'Together, the two 4-byte shim headers add `8` bytes of MPLS overhead ahead of the customer IP packet. Standard `1500`-byte IP packets therefore expand to `1508` bytes on transit core links, requiring `mpls mtu 1508` or higher across core interfaces.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-two-label-stack',
              title: 'MPLS L3VPN Two-Label Data-Plane Stack (8 Bytes, RFC 3032 / RFC 4364)',
              subtitle: 'Outer LDP transport label (S=0) guides packets to egress PE Loopback0; inner MP-BGP VPN label (S=1) selects the target VRF/CE',
              encapsulationStack: [
                'Ethernet II (EtherType 0x8847)',
                'Two-Label MPLS Stack (8 B)',
              ],
              totalOverheadBytes: '8 bytes (two 4-byte shim headers; expands 1500 B IPv4 packet to 1508 B)',
              fields: [
                {
                  name: 'Outer Label (Transport)',
                  bits: '20 bits',
                  offset: 'Bytes 0–2 (bits 0–19)',
                  valueExample: '18',
                  description: 'LDP transport label bound to egress PE /32 Loopback0; swapped at each P router and popped via PHP before egress PE.',
                  colorTone: 'blue',
                },
                {
                  name: 'Outer TC (EXP)',
                  bits: '3 bits',
                  offset: 'Byte 2, bits 4–6 (0x0E)',
                  valueExample: '0',
                  description: 'Traffic Class bits carrying DiffServ QoS markings across transit P routers.',
                  colorTone: 'amber',
                },
                {
                  name: 'Outer S (Bottom of Stack)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 7 (0x01)',
                  valueExample: '0 (Stacked)',
                  description: 'Set to 0 on the outer transport label to indicate another 4-byte MPLS shim header follows underneath.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Outer TTL',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '63',
                  description: 'Transport hop counter decremented by 1 at each P router; initialized from IP TTL or 255 if propagate-ttl is disabled.',
                  colorTone: 'violet',
                },
                {
                  name: 'Inner Label (VPN)',
                  bits: '20 bits',
                  offset: 'Bytes 4–6 (bits 0–19)',
                  valueExample: '24',
                  description: 'MP-BGP VPNv4 label allocated by egress PE2; untouched by core P routers and popped at egress PE2.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Inner TC (EXP)',
                  bits: '3 bits',
                  offset: 'Byte 6, bits 4–6 (0x0E)',
                  valueExample: '0',
                  description: 'Inner Traffic Class bits preserved beneath the outer transport header across the core.',
                  colorTone: 'amber',
                },
                {
                  name: 'Inner S (Bottom of Stack)',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 7 (0x01)',
                  valueExample: '1 (Bottom)',
                  description: 'Set to 1 on the inner VPN label, signaling that the customer IPv4 or IPv6 packet begins immediately afterward.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Inner TTL',
                  bits: '8 bits',
                  offset: 'Byte 7',
                  valueExample: '64',
                  description: 'Shielded while encapsulated under the outer transport label; processed when exposed at the egress PE.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Property', 'Outer Transport Label (`S=0`)', 'Inner VPN Label (`S=1`)'],
            rows: [
              ['Signaling Protocol', '`LDP` (or `RSVP-TE`)', 'MP-BGP `VPNv4` / `VPNv6` (`MP_REACH_NLRI`)'],
              ['Bound Target (`FEC`)', 'Egress `PE` `/32` `Loopback0` (`BGP NEXT_HOP`)', 'Destination VRF prefix, `CE` next hop, or VRF'],
              ['Core `P` Router Handling', 'Swapped hop-by-hop in LFIB; popped via PHP', 'Ignored and carried untouched across core'],
              ['Egress `PE` Handling', 'Already popped by PHP (unless Explicit Null)', 'Matched in LFIB, popped, forwarded to `CE`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: '1508-Byte MPLS MTU Requirement for Two-Label Stacks',
            body: 'Standard `1500`-byte Ethernet transit interfaces drop `1500`-byte DF=1 customer packets once an `8`-byte two-label L3VPN stack pushes the L3 payload to `1508` bytes. Configure `mpls mtu 1508` (or higher when stacking Traffic Engineering labels) across core interfaces.',
          },
          keyTakeaways: [
            'Ingress `PE` pushes an outer `LDP` label (`S=0`) over an inner MP-BGP VPN label (`S=1`), adding `8` bytes of overhead.',
            'Core `P` routers inspect and swap only the outer transport label, keeping the core BGP-free and VRF-free.',
            'Transit links must support at least `1508` bytes of MPLS MTU to pass full-size `1500`-byte customer IP packets.',
          ],
        },
        {
          id: 'mpls-l3vpn-s4-l2',
          heading: 'End-to-End Packet Walk & Penultimate Hop Popping (PHP)',
          summary: 'Follow a customer packet hop by hop from CE1 through PE1, P1, P2 (PHP), and PE2 to CE2.',
          content: [
            'To verify how control-plane tables drive data-plane forwarding, trace a packet along `CE1 -> PE1 -> P1 -> P2 -> PE2 -> CE2`. Suppose `PE2` advertised `172.16.2.0/24` with inner VPN label `512` and Next Hop `PE2 Loopback0`, while `LDP` built transport labels `240` (`PE1 -> P1`), `310` (`P1 -> P2`), and `imp-null` (`PE2 -> P2`).',
            'When `PE1` receives an unlabeled IPv4 packet from `CE1` inside `VRF CUST_A`, its VRF CEF entry (`show ip cef vrf CUST_A`) pushes inner label `512` (`S=1`) and outer label `240` (`S=0`). `P1` swaps `240` to `310`. At the penultimate hop `P2`, `Implicit Null` (`3`) instructs `P2` to pop outer label `310` (`Pop Label`), forwarding the packet to `PE2` with only inner VPN label `512` (`S=1`) remaining.',
            '`PE2` performs a single LFIB lookup on label `512`, pops it, and delivers the native IPv4 packet to `CE2`. If `mpls ldp explicit-null` is configured on `PE2` to preserve outer `TC` QoS bits, `P2` instead swaps `310` to Explicit Null (`0` for IPv4 or `2` for IPv6), delivering a two-label stack (`0` + `512`) to `PE2`.',
          ],
          sequence: [
            {
              label: '1. CE1 -> PE1 (Native IPv4)',
              detail: '`CE1` sends an unlabeled IPv4 packet toward `172.16.2.1` to `PE1`’s VRF `CUST_A` interface.',
            },
            {
              label: '2. PE1 Imposition (2-Label Push)',
              detail: '`PE1` matches `172.16.2.0/24` in VRF CEF and pushes inner VPN label `512` (`S=1`) plus outer `LDP` label `240` (`S=0`).',
            },
            {
              label: '3. P1 Transit (Outer Swap)',
              detail: '`P1` looks up `240` in its LFIB, swaps it to `310`, leaves inner label `512` untouched, and forwards to `P2`.',
            },
            {
              label: '4. P2 Penultimate Pop (PHP)',
              detail: 'Because `PE2` signaled `imp-null` (`3`), `P2` pops outer label `310` and sends only inner label `512` (`S=1`) toward `PE2`.',
            },
            {
              label: '5. PE2 Disposition -> CE2',
              detail: '`PE2` looks up `512` in its LFIB, pops it, and transmits native IPv4 to `CE2`.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'PHP Strips Only the Outer Transport Label',
            body: 'Penultimate Hop Popping (`Pop Label` from `imp-null`) removes only the outer transport label at `P2`. The inner MP-BGP VPN label (`S=1`) remains on the packet between `P2` and `PE2` so `PE2` can identify the destination VRF or `CE` adjacency in one lookup.',
          },
          keyTakeaways: [
            'Ingress `PE1` pushes both labels (`show ip cef vrf <name>`); core `P` routers swap only the outer transport label.',
            'With default PHP (`imp-null`), the penultimate `P` router pops the outer label, leaving only the inner VPN label (`S=1`) entering `PE2`.',
            '`mpls ldp explicit-null` on `PE2` replaces the penultimate pop with Label `0` (IPv4) or `2` (IPv6) to preserve outer `TC` bits.',
          ],
        },
        {
          id: 'mpls-l3vpn-s4-l3',
          heading: 'VPN Label Allocation Modes: Per-Prefix, Per-CE & Per-VRF',
          summary: 'Compare per-prefix, per-ce, and per-vrf inner label allocation trade-offs between LFIB scale and egress PE lookups.',
          content: [
            'Every `PE` assigns inner VPN labels locally before exporting routes into MP-BGP. On large service-provider PEs hosting dozens of VRFs and tens of thousands of prefixes, how those inner labels are allocated directly controls LFIB memory consumption and egress forwarding lookups.',
            'By default on Cisco IOS-XE, BGP uses `per-prefix` allocation, giving each VRF prefix its own dedicated inner VPN label (`show mpls forwarding-table` maps that label directly to the next-hop `CE` adjacency rewrite). Configuring `mpls label mode vrf <name> protocol bgp-vpnv4 per-ce` allocates one shared label per unique next-hop `CE` interface/adjacency, cutting LFIB entries dramatically while preserving single-lookup forwarding.',
            'Configuring `per-vrf` (`mpls label mode vrf <name> protocol bgp-vpnv4 per-vrf`, displayed as `Aggregate` in the LFIB) allocates a single inner label for the entire VRF. While `per-vrf` yields maximum label conservation, egress `PE2` must pop that VRF label and run a second IPv4/IPv6 RIB/CEF lookup inside the VRF table to reach the `CE` (multi-access connected prefixes use `Aggregate` behavior even in `per-ce` mode for ARP resolution).',
          ],
          comparisonTable: {
            headers: ['Allocation Mode', 'IOS-XE Default?', 'Labels Allocated', 'Egress PE Lookups', 'LFIB Output Indicator'],
            rows: [
              ['`per-prefix`', 'Yes', 'One label per VRF prefix', 'Single LFIB lookup -> `CE` adjacency', 'Explicit `CE` next hop & interface'],
              ['`per-ce`', 'No', 'One label per next-hop `CE` adjacency', 'Single LFIB lookup -> `CE` adjacency', 'Explicit `CE` next hop (connected uses `Aggregate`)'],
              ['`per-vrf`', 'No', 'One label for the entire VRF', 'Two lookups (LFIB pop + VRF IP CEF lookup)', '`Aggregate` (`VRF` table lookup)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Choosing Per-CE vs. Per-VRF Label Mode',
            body: 'Use `per-ce` when a customer site advertises thousands of BGP/IGP routes over one `CE` link and you want to save LFIB memory without adding an extra egress VRF IP lookup. Reserve `per-vrf` for extreme label-table pressure.',
          },
          keyTakeaways: [
            'Cisco IOS-XE defaults to `per-prefix` inner VPN label allocation.',
            '`per-ce` allocates one label per `CE` next hop while maintaining single-lookup egress forwarding.',
            '`per-vrf` allocates one label per VRF (`Aggregate` in LFIB), requiring an extra VRF IP lookup on egress.',
          ],
        },
      ],
      keyTakeaways: [
        'MPLS L3VPN pushes an `8`-byte two-label stack: outer `LDP` transport (`S=0`) over inner MP-BGP VPN (`S=1`), requiring `>=1508` B MTU.',
        'Default PHP (`imp-null`) pops the outer label on the penultimate `P` router, leaving only the inner VPN label arriving at egress `PE2`.',
        'IOS-XE supports `per-prefix` (default), `per-ce` (one label per `CE`), and `per-vrf` (`Aggregate`, extra egress IP lookup) label allocation.',
      ],
    },
    {
      id: 'mpls-l3vpn-s5',
      heading: 'PE-CE Routing Protocols & Loop Prevention',
      summary:
        'Integrate static, eBGP, OSPF, and EIGRP PE-CE routing across MP-BGP while preventing routing loops and backdoor suboptimality using AS-Override, SoO, OSPF Domain-IDs, DN-Bit/Route Tags, Sham-Links, and EIGRP Cost Communities.',
      content: [
        'While core routers remain isolated from customer routing, each Provider Edge router exchanges routes with attached Customer Edge devices using standard IP protocols inside the tenant VRF. This part covers static and `eBGP` PE-CE designs, `OSPF` superbackbone translation (`Domain-ID`, `DN`-bit, and `Sham-Link`), and `EIGRP` Cost Community plus Site of Origin (`SoO`) loop protection.',
      ],
      lessons: [
        {
          id: 'mpls-l3vpn-s5-l1',
          heading: 'Static and eBGP PE-CE Routing (as-override, allowas-in & SoO)',
          summary: 'Configure static or eBGP PE-CE peering, resolve duplicate customer ASN rejection, and stop loops with Site of Origin.',
          content: [
            'Static PE-CE routing configures `ip route vrf <name> <prefix> <mask> <ce-ip>` on the `PE` and redistributes static routes under `router bgp` `address-family ipv4 vrf <name>`, paired with a default or static route on the `CE`. When sites scale or require dynamic failover, enterprises run `eBGP` toward the `PE` inside `address-family ipv4 vrf <name>`.',
            'If Site 1 and Site 2 reuse the same private customer ASN (for example, `AS 65101`), `PE2` advertises Site 1’s prefix with `AS_PATH` `65000 65101` toward `CE2`. Because BGP drops updates containing its own ASN in `AS_PATH`, `CE2` rejects the routes unless `PE2` configures `neighbor <ce2-ip> as-override` (rewriting `65101` to provider `AS 65000`) or `CE2` configures `neighbor <pe2-ip> allowas-in`.',
            'Disabling `AS_PATH` loop checks exposes dual-homed or backdoor-linked customer sites to PE-CE-PE routing loops. Configuring Site of Origin (`SoO`, BGP Extended Community Sub-Type `0x03`) via `neighbor <ce-ip> soo <asn>:<site>` stamps inbound routes from that site so peer PEs attached to the same site refuse to advertise those prefixes back into it.',
          ],
          comparisonTable: {
            headers: ['Mechanism', 'Configured On', 'Protocol Action', 'Dual-Homed Loop Risk'],
            rows: [
              ['`neighbor <ce> as-override`', '`PE` (`address-family ipv4 vrf`)', 'Replaces customer ASN in outbound `AS_PATH` with provider ASN', 'High without `SoO` (weakens `AS_PATH` loop check)'],
              ['`neighbor <pe> allowas-in`', '`CE` (`router bgp <cust-asn>`)', 'Permits accepting updates containing local ASN (`1–10` times)', 'High without `SoO` (permits site-originated routes back in)'],
              ['`neighbor <ce> soo <asn:site>`', '`PE` (`address-family ipv4 vrf`)', 'Stamps `SoO` (`0x03`) inbound; suppresses advertising matching `SoO` to `CE`', 'Prevents PE-CE-PE loops when `as-override` or `allowas-in` is active'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Pair AS-Override or Allowas-In With Site of Origin',
            body: 'Replacing or permitting the customer’s own ASN in `AS_PATH` disables BGP’s native loop safeguard across dual-homed sites. Always stamp the same `SoO` value on all `PE` interfaces serving a dual-homed site so routes never loop back into their origin site.',
          },
          keyTakeaways: [
            'Customer sites sharing an ASN across `eBGP` PE-CE require `as-override` on the `PE` or `allowas-in` on the `CE`.',
            '`as-override` rewrites the customer ASN in `AS_PATH` to the provider ASN before sending updates to remote CEs.',
            '`SoO` (Extended Community `0x03`) prevents PE-CE-PE routing loops on dual-homed sites using `as-override` or `allowas-in`.',
          ],
        },
        {
          id: 'mpls-l3vpn-s5-l2',
          heading: 'OSPF PE-CE Superbackbone, Domain-ID & Route-Type Translation',
          summary: 'Understand how MP-BGP operates as an OSPF superbackbone and why mismatched Domain-IDs convert O IA routes into O E2.',
          content: [
            'Per RFC 4577, when customer sites run `OSPF` toward `PE` routers (`router ospf <pid> vrf <name>`), the MP-BGP backbone behaves as an `OSPF` superbackbone logically above Area `0`. Mutual redistribution between VRF `OSPF` and MP-BGP encodes `OSPF` attributes—including `Domain-ID`, Route Type, Metric, and Router ID—into BGP Extended Communities.',
            'Each VRF `OSPF` process defaults its `Domain-ID` to its local process ID formatted as a 4-byte IPv4 value (such as `0.0.0.10` for `ospf 10`) unless explicitly set with `domain-id <ip-or-type>`. On the receiving `PE`, matching `Domain-ID` values translate Site 1 intra-area (`O`) and inter-area (`O IA`) routes into Type 3 Summary (`O IA`) LSAs, even when both sites use Area `0`.',
            'If `PE1` and `PE2` run different `OSPF` process numbers (such as `ospf 10` on `PE1` and `ospf 20` on `PE2`) without an explicit matching `domain-id`, their default `Domain-ID` values differ (`0.0.0.10` vs. `0.0.0.20`). The receiving `PE` then treats Site 1 as a separate `OSPF` domain and injects remote routes as Type 5 External (`O E2`) LSAs.',
          ],
          comparisonTable: {
            headers: ['Originating Site 1 Route', 'PE1 vs. PE2 Domain-ID', 'Generated LSA at PE2', 'Installed Code on Site 2 CE'],
            rows: [
              ['Intra-Area (`O`) / Inter-Area (`O IA`)', 'Match (explicit or same PID)', 'Type 3 Summary LSA', '`O IA` (Inter-Area)'],
              ['Intra-Area (`O`) / Inter-Area (`O IA`)', 'Mismatch (different PID without `domain-id`)', 'Type 5 AS-External LSA (Type 7 in NSSA)', '`O E2` (External Type 2)'],
              ['External (`O E1` / `O E2` / `O N1` / `O N2`)', 'Any (match or mismatch)', 'Type 5 AS-External LSA (Type 7 in NSSA, preserving metric type)', '`O E1`, `O E2`, `O N1`, or `O N2`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Local OSPF Process IDs Set the Default Domain-ID',
            body: 'Although `OSPF` process IDs are normally locally significant, IOS-XE sets a VRF process’s default `Domain-ID` to `0.0.0.<pid>`. Using `ospf 10` on `PE1` and `ospf 20` on `PE2` without configuring matching `domain-id` commands causes Site 1 routes to appear at Site 2 as `O E2` instead of `O IA`.',
          },
          keyTakeaways: [
            'MP-BGP acts as an `OSPF` superbackbone carrying `OSPF` attributes inside BGP Extended Communities.',
            'Matching `Domain-ID` values translate remote `O` and `O IA` routes into Type 3 `O IA` routes at the remote site.',
            'Mismatched `Domain-ID` values (often from differing VRF `OSPF` process IDs) convert `O IA` routes into Type 5 `O E2` routes.',
          ],
        },
        {
          id: 'mpls-l3vpn-s5-l3',
          heading: 'OSPF PE-CE Loop Prevention: DN-Bit, VPN Tag & capability vrf-lite',
          summary: 'Inspect the 20-byte LSA Header DN-bit and 32-bit VPN Route Tag safeguards, and understand when CEs need capability vrf-lite.',
          content: [
            'When a customer site is dual-homed to `PE1` and `PE2` via `OSPF`, a route redistributed from MP-BGP into `OSPF` on `PE1` could be advertised through the customer site to `PE2` and redistributed back into MP-BGP, forming a routing loop. RFC 4576 blocks this loop directly inside the 20-byte `OSPFv2` LSA Header `Options` byte using the Down (`DN`) bit (`Byte 2, bit 0`, `0x80`).',
            'Whenever a `PE` translates an MP-BGP route into a Type 3, 5, or 7 LSA toward a `CE`, it sets `DN=1`. Any receiving `PE` skips Type 3, 5, or 7 LSAs with `DN=1` during SPF calculation so the route never re-enters MP-BGP. For Type 5 and 7 LSAs crossing legacy CEs, PEs also stamp a 32-bit `VPN Route Tag` (`0xD0000000 + BGP ASN`, configurable via `domain-tag`) so receiving PEs suppress re-redistribution.',
            'Because any VRF-aware `OSPF` process (`router ospf <pid> vrf <name>`) enables `DN`-bit and `VPN Route Tag` checks by default on IOS-XE, a non-PE VRF-Lite `CE` router will ignore PE-originated LSAs unless `capability vrf-lite` is configured under its VRF `OSPF` process.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-l3vpn-ospf-lsa-dn',
              title: 'OSPFv2 20-Byte LSA Header & DN-Bit Options Byte (RFC 2328 / RFC 4576)',
              subtitle: 'MP-BGP-to-OSPF PE routers set DN=1 (0x80) in Byte 2 on Type 3, 5, and 7 LSAs to prevent PE-CE-PE routing loops',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU LSA Count (4 B)',
                'OSPFv2 LSA Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (OSPFv2 LSA Header)',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '15',
                  description: 'Seconds elapsed since LSA origination (0–3600); high bit (0x8000) denotes DoNotAge.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: DN (Down)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 0 (0x80)',
                  valueExample: '1 (PE->CE)',
                  description: 'Down bit (RFC 4576). Set to 1 by MPLS PE on Type 3/5/7 LSAs sent to CEs; receiving PEs skip any LSA with DN=1 during SPF.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options: O / DC / EA / N-P / MC / E / MT',
                  bits: '7 bits',
                  offset: 'Byte 2, bits 1–7',
                  valueExample: '0x02 (E=1 standard area)',
                  description: 'Remaining LSA capability bits: O (0x40 Opaque), DC (0x20 Demand), EA (0x10 Ext Attr), N/P (0x08 NSSA Propagate), MC (0x04), E (0x02 External), MT (0x01 Multi-Topo).',
                  colorTone: 'amber',
                },
                {
                  name: 'LS Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '3 (Summary) / 5 (External)',
                  description: 'Identifies LSA type; DN-bit loop prevention applies to Type 3, Type 5, and Type 7 LSAs.',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '172.16.2.0',
                  description: 'Prefix address (Types 3, 5, 7), DR interface IP (Type 2), or Router ID (Types 1, 4).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.3 (PE2 RID)',
                  description: '32-bit OSPF Router ID of the PE or CE originating the LSA.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x80000001',
                  description: 'Signed linear sequence counter identifying newer LSA revisions.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x4b12',
                  description: 'Fletcher-16 checksum computed over the LSA header and body excluding LS Age.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '28 (Type 3) / 36 (Type 5)',
                  description: 'Total length in bytes of the 20-byte LSA header plus its type-specific body.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Configure capability vrf-lite Only on Non-PE Routers',
            body: 'Adding `capability vrf-lite` disables `DN`-bit and `VPN Route Tag` loop checks. Use it solely on downstream VRF-Lite `CE` routers that receive `DN=1` LSAs from an MPLS `PE`; enabling it on an actual `PE` reopens PE-CE-PE routing loops.',
          },
          keyTakeaways: [
            'PE routers set `DN=1` (`0x80`) in LSA Header Byte 2 on Type 3, 5, and 7 LSAs to prevent PE-CE-PE loops.',
            'For Type 5 and 7 LSAs, PEs also stamp a 32-bit `VPN Route Tag` (`0xD0000000 + BGP ASN`) to block re-redistribution.',
            'Non-PE VRF-Lite CEs require `capability vrf-lite` so they install `DN=1` LSAs sent by an upstream `PE`.',
          ],
        },
        {
          id: 'mpls-l3vpn-s5-l4',
          heading: 'OSPF Sham-Links for Intra-Area Backdoor Paths',
          summary: 'Resolve OSPF backdoor path preference over the MPLS superbackbone by building an intra-area Sham-Link.',
          content: [
            'Because `OSPF` always prefers intra-area (`O`) paths over inter-area (`O IA`) paths regardless of link cost, a slow Area `0` backdoor link directly connecting `CE1` and `CE2` overrides the `O IA` MPLS superbackbone. Even when the provider backbone offers higher bandwidth and a lower metric, `CE` routers forward all traffic across the slower backdoor link.',
            'To let `OSPF` compare the MPLS path against the backdoor link purely by metric, `PE1` and `PE2` establish an `OSPF` Sham-Link (`area <id> sham-link <src-lo> <dst-lo> [cost <c>]`, default cost `1` on Cisco IOS-XE). The Sham-Link creates a virtual point-to-point intra-area adjacency across MPLS between `/32` VRF loopbacks on both PEs, flooding Type 1 Router LSAs so remote prefixes appear as intra-area (`O`).',
            'Data packets never ride a GRE or IP tunnel over a Sham-Link; the Sham-Link exchanges only `OSPF` control packets unicast between the PE VRF loopbacks while user traffic continues riding the normal two-label MPLS LSP. Those `/32` VRF loopbacks must be advertised exclusively via MP-BGP (`address-family ipv4 vrf`), never into the VRF `OSPF` process.',
          ],
          sequence: [
            {
              label: '1. Create & Export VRF /32 Loopbacks',
              detail: 'Assign dedicated `/32` loopbacks inside the customer VRF on `PE1` and `PE2` and advertise them solely via MP-BGP `VPNv4` (never `OSPF`).',
            },
            {
              label: '2. Form Unicast Sham-Link Adjacency',
              detail: 'Configure `area 0 sham-link <pe1-lo> <pe2-lo> cost <c>` under VRF `OSPF`; `PE1` and `PE2` exchange `OSPF` packets unicast across the MPLS LSP.',
            },
            {
              label: '3. Compare Intra-Area OSPF Metrics',
              detail: 'Customer sites learn remote routes as intra-area `O` across both MPLS and the backdoor link, selecting the lower total `OSPF` cost.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Advertise Sham-Link Loopbacks Only in MP-BGP',
            body: 'The `/32` VRF loopbacks configured for `area <id> sham-link` must be advertised solely into MP-BGP (`address-family ipv4 vrf`), never into the VRF `OSPF` process. If learned via `OSPF` over the backdoor link, the Sham-Link rides the backdoor or flaps continuously.',
          },
          keyTakeaways: [
            '`OSPF` prefers intra-area (`O`) backdoor links over inter-area (`O IA`) MPLS superbackbone routes regardless of cost.',
            'An `OSPF` Sham-Link creates a virtual intra-area adjacency across MPLS (`default cost 1`) while data traffic uses normal MPLS labels.',
            'Advertise `/32` Sham-Link loopbacks exclusively in MP-BGP (`address-family ipv4 vrf`), never in VRF `OSPF`.',
          ],
        },
        {
          id: 'mpls-l3vpn-s5-l5',
          heading: 'EIGRP PE-CE Routing, Cost Community & SoO',
          summary: 'Preserve EIGRP metrics across MP-BGP with pre-bestpath Cost Communities and block backdoor loops using ip vrf sitemap SoO.',
          content: [
            'When customer sites run `EIGRP` toward `PE` routers inside a VRF (`router eigrp` `address-family ipv4 [unicast] vrf <name> autonomous-system <cust-as>`), mutual redistribution with MP-BGP encodes the native `EIGRP` composite metric (`bandwidth`, `delay`, `reliability`, `load`, `MTU`, `hop count`), `AS` number, and route type into `EIGRP` BGP Extended Communities.',
            'To compare `EIGRP` paths over the MPLS core fairly against an `EIGRP` backdoor link, the exporting `PE` also attaches a BGP Cost Community using the `pre-bestpath` Point of Insertion (`Cost:pre-bestpath:128:<metric>` for internal routes, `129` for external). BGP evaluates this `pre-bestpath` Cost Community ahead of all standard best-path steps—including `Weight` and `LOCAL_PREF`—and the remote `PE` restores matching-AS routes as internal `D` routes (or mismatched-AS routes as `D EX`).',
            'On dual-homed sites with an internal `EIGRP` backdoor link between `CE1` and `CE2`, internal `EIGRP` (`AD 90`) can override `iBGP` (`AD 200`) and cause PE-CE-PE loops. Applying `ip vrf sitemap <route-map>` (`set extcommunity soo <asn>:<site>`) on PE-CE VRF interfaces tags inbound routes so sibling PEs suppress advertising matching `SoO` routes back into that site.',
          ],
          comparisonTable: {
            headers: ['PE-CE Protocol', 'Core Attribute Preservation', 'Backdoor Preference Handling', 'Dual-Homed Loop Prevention'],
            rows: [
              ['Static', 'None (standard `VPNv4` attributes)', 'Static AD vs. backdoor protocol AD', 'Manual route filtering / AD tuning'],
              ['`eBGP`', 'Standard `AS_PATH`, `MED`, Communities', '`as-override` / `allowas-in` for shared ASN', '`neighbor <ce> soo <asn:site>` (`0x03`)'],
              ['`OSPF`', 'Domain-ID (`0x0005`), Route Type, RID', '`area <id> sham-link` (`/32` via MP-BGP only)', '`DN`-bit (`0x80`) + `VPN Route Tag`'],
              ['`EIGRP`', '`EIGRP` metric Ext-Comms + Cost Community (`pre-bestpath` `128`/`129`)', '`pre-bestpath` Cost Community preserves `D` metric comparison', '`ip vrf sitemap` (`set extcommunity soo`)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Interface SoO Configuration Differs Between eBGP and EIGRP',
            body: 'For `eBGP` PE-CE, apply `SoO` under BGP (`neighbor <ce-ip> soo <asn:site>` or neighbor `route-map`). For `EIGRP` PE-CE, apply `SoO` on the PE-CE VRF interface using `ip vrf sitemap <route-map>` matching `set extcommunity soo`.',
          },
          keyTakeaways: [
            'MP-BGP carries native `EIGRP` metrics in Extended Communities plus the `pre-bestpath` BGP Cost Community (`128` internal / `129` external), evaluated ahead of `Weight`.',
            'Matching `EIGRP` AS numbers across sites restore remote MPLS prefixes as internal `D` routes rather than `D EX`.',
            'Dual-homed `EIGRP` sites use `ip vrf sitemap` with `SoO` on PE-CE VRF interfaces to prevent backdoor loops.',
          ],
        },
      ],
      keyTakeaways: [
        '`eBGP` PE-CE sharing a customer ASN needs `as-override` (`PE`) or `allowas-in` (`CE`), plus `SoO` when dual-homed.',
        '`OSPF` PE-CE matches `Domain-ID` to inject `O IA` instead of `O E2`, uses `DN`-bit/`VPN Route Tag` for loop prevention, and uses `sham-link` against backdoors.',
        '`EIGRP` PE-CE preserves metrics via `pre-bestpath` BGP Cost Community (`128`/`129`) and prevents backdoor loops via `ip vrf sitemap` `SoO`.',
      ],
    },
    {
      id: 'mpls-l3vpn-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate MPLS L3VPN control-plane filtering, Route Reflector omissions, and PE-CE anomalies from data-plane LDP label blackholes and MTU drops.',
      content: [
        'Because MPLS Layer 3 VPNs span independent PE-CE routing, MP-BGP control-plane signaling, and `LDP` data-plane transport, symptoms frequently split into two classes: prefixes failing to enter the VRF RIB, or healthy VRF RIB entries that drop packets across the core. This part provides a layered verification sequence for both control and data planes followed by high-frequency failure modes.',
      ],
      lessons: [
        {
          id: 'mpls-l3vpn-s6-l1',
          heading: 'Control-Plane Isolation: VRF, Route-Target, RR & PE-CE Checks',
          summary: 'Diagnose why customer prefixes vanish between PE1 and PE2 or install with unexpected OSPF/BGP attributes.',
          content: [
            'When a site cannot reach remote subnets and `show ip route vrf <name>` on the local `PE` omits the remote prefix, troubleshoot the control plane from the originating `CE` toward the receiving VRF. Never assume an established MP-BGP session guarantees VRF route installation.',
            'Start on the originating `PE` by confirming the VRF interface binding (`show vrf detail`) and verifying the prefix enters `show ip route vrf <name>` and `show bgp vpnv4 unicast vrf <name>`. Next inspect `show bgp vpnv4 unicast all` on intermediate Route Reflectors and the receiving `PE`: an empty RR table indicates `bgp default route-target filter` is active without local VRFs (Part 3), whereas missing Extended Communities indicate `send-community extended` was stripped.',
            'Finally, compare exported and imported Route Targets plus any `import map` filters (Part 2), verify `BGP NEXT_HOP` reachability in the Global Routing Table, and audit PE-CE protocol rules such as `as-override`, `domain-id`, `DN`-bit checks, and `SoO` (Part 5).',
          ],
          sequence: [
            {
              label: '1. Audit VRF & Originating PE Export',
              detail: 'Run `show vrf detail` and `show bgp vpnv4 unicast vrf <name>` on egress `PE2` to verify `RD`, local VPN label allocation, and `route-target export` attachment (Parts 1–3).',
            },
            {
              label: '2. Inspect RR & Receiving PE BGP Table',
              detail: 'Check `show bgp vpnv4 unicast all <prefix>` on the `RR` and `PE1`; verify Extended Communities arrive intact and `no bgp default route-target filter` is set on VRF-less RRs (Part 3).',
            },
            {
              label: '3. Verify RT Match & Next-Hop Validity',
              detail: 'Confirm `PE1` `route-target import` matches `PE2` export `RT`, `import map` permits the prefix, and `BGP NEXT_HOP` is reachable in the global RIB (Parts 2–3).',
            },
            {
              label: '4. Check PE-CE Protocol Safeguards',
              detail: 'Inspect `as-override`/`allowas-in`/`SoO` for `eBGP`, `domain-id`/`DN`-bit/`sham-link` for `OSPF`, and `ip vrf sitemap` for `EIGRP` (Part 5).',
            },
          ],
          comparisonTable: {
            headers: ['Control-Plane Symptom', 'Diagnostic Command', 'Likely Root Cause & Fix'],
            rows: [
              ['`RR` `show bgp vpnv4 unicast all` is empty', '`show running-config | section router bgp`', 'VRF-less `RR` has default RT filtering; add `no bgp default route-target filter` (Part 3)'],
              ['Prefix on `PE2` VRF, missing from `PE1` VRF RIB', '`show bgp vpnv4 unicast all` / `show vrf detail`', 'Mismatched `route-target import`, restrictive `import map`, or missing `send-community extended` (Parts 2–3)'],
              ['Remote `eBGP` routes missing on `CE2`', '`debug bgp ipv4 unicast updates` on `CE2`', 'Duplicate customer ASN rejected in `AS_PATH`; configure `as-override` or `allowas-in` (Part 5)'],
              ['`OSPF` routes appear as `O E2` instead of `O IA`', '`show ip ospf <pid>` on both PEs', 'Different VRF `OSPF` process IDs without matching `domain-id` configured (Part 5)'],
            ],
          },
          keyTakeaways: [
            'Compare `show bgp vpnv4 unicast all` against `show ip route vrf <name>` to separate BGP transport failures from local RT filtering.',
            'An empty `VPNv4` table on a VRF-less `RR` points immediately to missing `no bgp default route-target filter`.',
            'Always inspect `BGP NEXT_HOP` reachability and PE-CE Extended Communities when valid BGP entries fail to reach CEs.',
          ],
        },
        {
          id: 'mpls-l3vpn-s6-l2',
          heading: 'Data-Plane Blackhole Isolation: CEF Label Stack, LDP & MTU',
          summary: 'Pinpoint why healthy VRF RIB entries still drop traffic due to broken outer LDP LSPs or insufficient core MTU.',
          content: [
            'One of the hardest ENARSI scenarios occurs when `show bgp vpnv4 unicast vrf <name>` and `show ip route vrf <name>` display all remote prefixes cleanly, yet `ping vrf <name>` fails completely across the backbone. Because MP-BGP exchanges routes over TCP while customer packets rely on `LDP` LSPs, a broken core LSP blackholes forwarding without clearing the VRF RIB.',
            'Begin data-plane isolation on ingress `PE1` with `show ip cef vrf <name> <remote-prefix>`. A healthy entry prints two stacked labels—for example, `label 18-(local:18) 24(el)`—showing the outer `LDP` label and inner VPN label. If CEF displays only a single inner VPN label (no outer `LDP` label) or `untagged`, `PE1` lacks a valid `LDP` transport label for `PE2`’s `BGP NEXT_HOP`.',
            'Verify `show mpls forwarding-table <pe2-lo0>` and `show mpls ldp neighbor` hop by hop toward `PE2`, ensuring `PE2` `Loopback0` stays `/32` without IGP summarization. If small `ping vrf` packets succeed while `ping vrf <name> <dest> size 1500 df-bit` drops, core transit links lack `mpls mtu 1508`+ for the `8`-byte two-label stack (Part 4).',
          ],
          sequence: [
            {
              label: '1. Inspect VRF CEF Label Stack',
              detail: 'Run `show ip cef vrf <name> <prefix>` on `PE1` to confirm both an outer `LDP` label and inner `VPN` label `(el)` are pushed (Part 4).',
            },
            {
              label: '2. Verify Outer LDP LSP to BGP NEXT_HOP',
              detail: 'Check `show mpls forwarding-table <pe2-lo0>` and `show mpls ldp neighbor` on `PE1` and `P` routers; verify `/32` loopback advertisement (Part 3).',
            },
            {
              label: '3. Probe Core LSP & VRF MTU',
              detail: 'Run `ping mpls ipv4 <pe2-lo0>/32` for core LSP integrity and `ping vrf <name> <ce2-ip> size 1500 df-bit` to expose `<1508`-byte MTU drops (Part 4).',
            },
          ],
          comparisonTable: {
            headers: ['Data-Plane Clue', 'Observed Output', 'Root Cause & Remediation'],
            rows: [
              ['Missing outer label in `show ip cef vrf`', 'Single label or `untagged` (`No Label` on `P`)', 'Broken `LDP` session, missing `mpls ip`, or `Loopback0` not `/32`; restore `LDP` + `/32` IGP route (Part 3–4)'],
              ['`PE1` peers `vpnv4` to `PE2` physical IP', '`BGP NEXT_HOP` is `/30` transit IP', 'Re-peer MP-BGP using `update-source Loopback0` `/32` so `LDP` FEC matches (Part 3)'],
              ['Small pings work; `size 1500 df-bit` fails', '100% packet loss on 1500-B DF=1 probes', 'Transit link `mpls mtu` < `1508` bytes; set `mpls mtu 1508`+ and switch jumbo MTU (Part 4)'],
              ['Egress `PE2` drops or misroutes `per-vrf` traffic', '`Aggregate` label with missing ARP/route', 'Verify `PE2` VRF RIB/ARP resolution or switch label mode to `per-ce` / `per-prefix` (Part 4)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Verify VRF CEF, Not Just the VRF RIB',
            body: 'A valid route in `show ip route vrf <name>` confirms only that MP-BGP control-plane import succeeded. Always check `show ip cef vrf <name> <prefix>` to confirm two labels (`outer LDP + inner VPN(el)`) exist before clearing the data plane.',
          },
          keyTakeaways: [
            '`show ip cef vrf <name> <prefix>` must show two labels (outer `LDP` + inner VPN) for healthy MPLS L3VPN forwarding.',
            'A missing outer label with a valid VRF RIB indicates broken `LDP`, physical-IP MP-BGP peering, or summarized `/32` loopbacks.',
            'Small pings passing while `1500`-byte `df-bit` pings fail points to transit `mpls mtu` below `1508` bytes.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Route-Target Mismatch (Absent from VRF RIB Despite MP-BGP Session)',
          triggerCondition: 'Egress `PE2` exports `RT 65000:100`, while ingress `PE1` imports `RT 65000:200` (or defines `import map` without `route-target import`), regardless of matching or differing `RD` values.',
          behavior:
            'Automatic Route Filtering discards updates matching no local `route-target import` rule, so prefixes never install in `show ip route vrf` (see Part 2 and Part 3).',
          remediation:
            'Align `route-target export` and `route-target import` values across participating VRFs and confirm `send-community extended` is active.',
          relatedProtocol: 'MP-BGP VPNv4 (Parts 2–3)',
        },
        {
          title: 'VPNv4 Route Reflector Dropping Updates Without Local VRFs',
          triggerCondition: 'A dedicated VPNv4 Route Reflector (`RR`) has no customer VRFs configured locally.',
          behavior:
            'IOS-XE enables `bgp default route-target filter` by default, causing the VRF-less `RR` to discard every incoming VPNv4 update so `show bgp vpnv4 unicast all` remains empty (see Part 3).',
          remediation:
            'Configure `no bgp default route-target filter` under `router bgp` on dedicated VPNv4 Route Reflectors (or deploy RFC 4684 `rtfilter`).',
          relatedProtocol: 'BGP Route Reflector (Part 3)',
        },
        {
          title: 'MP-BGP Peering Over Physical IP or RR Next-Hop-Self',
          triggerCondition: 'PE routers peer `address-family vpnv4` via physical transit IPs instead of `Loopback0`, or an `RR` sets `next-hop-self` toward clients.',
          behavior:
            'Physical-IP `BGP NEXT_HOP` values may lack `/32` `LDP` FECs or break on link flaps, while `next-hop-self` on an `RR` forces all tenant data traffic to detour through the `RR` (see Part 3).',
          remediation:
            'Always peer MP-BGP between `/32` `Loopback0` addresses (`update-source Loopback0`) and preserve `NEXT_HOP` unchanged across Route Reflectors.',
          relatedProtocol: 'MP-BGP / LDP (Part 3)',
        },
        {
          title: 'Silent Data-Plane Blackhole Despite Healthy VRF RIB',
          triggerCondition: 'MP-BGP `VPNv4` control plane is up and `show ip route vrf` displays remote subnets, but `LDP` fails on a core hop or `PE2` `Loopback0` is summarized.',
          behavior:
            '`show ip cef vrf <name>` shows only a single label or `untagged` (`No Label` on `P`), causing core `P` routers without VRFs to drop customer packets silently (see Part 4).',
          remediation:
            'Verify `mpls ip`, `show mpls ldp neighbor`, and `show mpls forwarding-table <pe2-lo0>` along the full IGP path, keeping PE loopbacks `/32`.',
          relatedProtocol: 'MPLS LDP (Part 4)',
        },
        {
          title: 'Two-Label Stack Exceeding 1500-Byte Ethernet MTU',
          triggerCondition: 'Customer hosts send `1500`-byte `DF=1` IP packets across core Ethernet interfaces left at `1500`-byte MTU.',
          behavior:
            'Pushing the `8`-byte two-label stack creates a `1508`-byte MPLS payload that exceeds default `1500`-byte link MTU and drops silently in the core (see Part 4).',
          remediation:
            'Configure `mpls mtu 1508` (or higher for TE/CsC) on core router interfaces and `system mtu jumbo` on intermediate switches.',
          relatedProtocol: 'MPLS Data Plane (Part 4)',
        },
        {
          title: 'OSPF Sham-Link Loopback Advertised Into OSPF Instead of MP-BGP',
          triggerCondition: 'Engineer creates `/32` VRF loopbacks for `area 0 sham-link` and accidentally advertises them via `OSPF` `network` statements.',
          behavior:
            'When the remote Sham-Link `/32` endpoint is reachable via `OSPF` over the customer backdoor link instead of MP-BGP, the Sham-Link routes across the backdoor or flaps continuously (see Part 5).',
          remediation:
            'Advertise Sham-Link `/32` loopbacks solely into MP-BGP (`redistribute connected` or `network` under `address-family ipv4 vrf`), never into VRF `OSPF`.',
          relatedProtocol: 'OSPF PE-CE (Part 5)',
        },
        {
          title: 'OSPF Domain-ID Mismatch (O E2) & Missing capability vrf-lite',
          triggerCondition: 'PE1 and PE2 use different VRF `OSPF` process IDs without explicit `domain-id`, or a non-PE VRF-Lite `CE` runs `router ospf <pid> vrf <name>` without `capability vrf-lite`.',
          behavior:
            'Mismatched default `Domain-ID` values (`0.0.0.10` vs. `0.0.0.20`) inject routes as `O E2` instead of `O IA`, while a VRF-Lite `CE` without `capability vrf-lite` drops PE Type 3/5/7 LSAs carrying `DN=1` (see Part 5).',
          remediation:
            'Configure identical explicit `domain-id` values across PEs when `O IA` translation is desired, and add `capability vrf-lite` only on non-PE VRF-Lite CE routers.',
          relatedProtocol: 'OSPF PE-CE (Part 5)',
        },
        {
          title: 'Duplicate-ASN eBGP or Dual-Homed EIGRP Loops Without SoO',
          triggerCondition: 'Dual-homed customer sites use `as-override`/`allowas-in` for `eBGP` or run an `EIGRP` backdoor link between `CE1` and `CE2` without Site of Origin (`SoO`).',
          behavior:
            'Disabling `AS_PATH` checks or allowing `EIGRP` (`AD 90`) to beat `iBGP` (`AD 200`) lets `PE2` advertise Site 1’s own prefixes back into `CE2` and around the backdoor to `PE1`, forming a PE-CE-PE loop (see Part 5).',
          remediation:
            'Tag all PE-CE links of a multi-homed site with a matching `SoO` extended community (`neighbor <ce> soo` for `eBGP`, `ip vrf sitemap` for `EIGRP`).',
          relatedProtocol: 'eBGP / EIGRP PE-CE (Part 5)',
        },
      ],
      keyTakeaways: [
        'Separate control-plane failures (`show bgp vpnv4 unicast all` vs. `show ip route vrf`) from data-plane failures (`show ip cef vrf`).',
        'Missing `no bgp default route-target filter` empties VRF-less RRs; mismatched RTs block VRF RIB import.',
        'Missing outer `LDP` labels and `<1508`-byte core MTU blackhole traffic even when VRF RIB tables look complete.',
        'Audit `SoO`, `domain-id`, `DN`-bit/`capability vrf-lite`, and MP-BGP-only Sham-Link loopbacks across PE-CE boundaries.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-mpls-l3vpn-pe-config',
      title: 'Configure MPLS L3VPN VRF & MP-BGP VPNv4 on PE',
      mode: 'Router Config',
      syntax: 'address-family vpnv4 -> neighbor <pe-lo0> activate',
      purpose:
        'Define customer VRF with RD/RT, peer MP-BGP VPNv4 between PE Loopbacks, and redistribute PE-CE routes.',
      exampleConfig: `vrf definition CUST_A
 rd 65000:101
 !
 address-family ipv4
route-target export 65000:101
route-target import 65000:101
 exit-address-family
!
interface GigabitEthernet0/2
 vrf forwarding CUST_A
 ip address 192.168.1.1 255.255.255.252
!
router bgp 65000
 bgp log-neighbor-changes
 neighbor 10.255.0.3 remote-as 65000
 neighbor 10.255.0.3 update-source Loopback0
 !
 address-family vpnv4
neighbor 10.255.0.3 activate
neighbor 10.255.0.3 send-community extended
 exit-address-family
 !
 address-family ipv4 vrf CUST_A
neighbor 192.168.1.2 remote-as 65101
neighbor 192.168.1.2 activate
neighbor 192.168.1.2 as-override
 exit-address-family`,
      sampleOutput: `PE1# show bgp vpnv4 unicast vrf CUST_A
BGP table version is 12, local router ID is 10.255.0.1
 Network          Next Hop            Metric LocPrf Weight Path
Route Distinguisher: 65000:101 (default for vrf CUST_A)
 *>  172.16.1.0/24    192.168.1.2              0             0 65101 i
 *>i 172.16.2.0/24    10.255.0.3               0    100      0 65101 i`,
      annotations: [
        {
          token: 'rd 65000:101',
          explanation: 'Uniquely identifies CUST_A prefixes inside the MP-BGP VPNv4 table.',
        },
        {
          token: 'address-family vpnv4',
          explanation: 'Exchanges labeled VPNv4 prefixes with PE2 (10.255.0.3).',
        },
        {
          token: 'as-override',
          explanation: 'Rewrites CE AS 65101 to 65000 so remote CE sites in AS 65101 accept the update.',
        },
      ],
    },
    {
      id: 'cmd-mpls-l3vpn-labels-verify',
      title: 'Verify VPNv4 Inner Labels & VRF CEF Stack',
      mode: 'Privileged EXEC',
      syntax: 'show bgp vpnv4 unicast all labels / show ip cef vrf <name> <prefix>',
      purpose:
        'Confirm both the inner VPN label from MP-BGP and the outer LDP transport label in VRF CEF.',
      exampleConfig: `PE1# show ip cef vrf CUST_A 172.16.2.0 255.255.255.0`,
      sampleOutput: `172.16.2.0/24
nexthop 10.0.12.2 GigabitEthernet0/1 label 18-(local:18) 24(el)`,
      annotations: [
        {
          token: 'label 18',
          explanation: 'Outer LDP transport label toward PE2 (10.255.0.3) via P1.',
        },
        {
          token: '24(el)',
          explanation: 'Inner VPN label 24 assigned by PE2 for VRF CUST_A (el = explicit/end-of-stack).',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'mpls-operations',
      targetTitle: 'MPLS Operations & LDP',
      relationship: 'depends-on',
      explanation:
        'MPLS L3VPN cannot forward data-plane traffic unless LDP builds an unbroken outer LSP between PE Loopback0 addresses.',
      examScenario:
        'show bgp vpnv4 unicast shows valid routes and show ip cef vrf shows only a single VPN label (no outer LDP label) because LDP failed on an interface.',
    },
    {
      targetTopicId: 'vrf-lite',
      targetTitle: 'VRF-Lite & Route Leaking',
      relationship: 'depends-on',
      explanation:
        'MPLS L3VPN uses the same VRF definition and Route Target import/export model as VRF-Lite extranet leaking.',
      examScenario:
        'Configure overlapping Route Targets across CUST_A and SHARED_SVC VRFs on PEs to provide centralized DNS/Internet access.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF v2 & v3 Advanced Operations',
      relationship: 'interacts-with',
      explanation:
        'OSPF PE-CE interactions rely on Domain ID matching, DN-bit loop prevention, and Sham-Links over MPLS.',
      examScenario:
        'Customer traffic takes a 10 Mbps backdoor link instead of the 1 Gbps MPLS VPN because OSPF intra-area routes beat O IA superbackbone routes.',
    },
  ],
  labGuide: {
    title: 'Deploying End-to-End MPLS L3VPN with MP-BGP & Dual-Label Verification',
    estimatedMinutes: 50,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-mpls-vpn',
    objectives: [
      'Configure VRF CUST_A with RD and RT on PE1 and PE2 without touching P1 routing.',
      'Establish MP-BGP VPNv4 between PE1 and PE2 Loopback0 addresses.',
      'Run eBGP PE-CE with as-override for identical customer ASNs and verify the 2-label stack.',
    ],
    devices: [
      {
        name: 'PE1',
        role: 'Ingress/Egress Provider Edge 1',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (192.168.1.1/30 VRF CUST_A)', 'Lo0 (10.255.0.1/32)'],
      },
      {
        name: 'P1',
        role: 'BGP-Free MPLS Core LSR',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.23.1/30)', 'Lo0 (10.255.0.2/32)'],
      },
      {
        name: 'PE2',
        role: 'Ingress/Egress Provider Edge 2',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.23.2/30)', 'Gi2 (192.168.2.1/30 VRF CUST_A)', 'Lo0 (10.255.0.3/32)'],
      },
      {
        name: 'CE1',
        role: 'Customer Edge Site 1 (AS 65101)',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (192.168.1.2/30)', 'Lo1 (172.16.1.1/24)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Create VRF CUST_A on PE1 and PE2',
        instruction:
          'Configure vrf definition CUST_A with rd 65000:101 and matching route-target export/import 65000:101, then bind PE-CE interfaces.',
        verificationCommand: 'show vrf CUST_A',
        expectedResult: 'PE1 Gi2 and PE2 Gi2 appear under VRF CUST_A.',
      },
      {
        stepNumber: 2,
        title: 'Peer MP-BGP VPNv4 & Enable PE-CE eBGP',
        instruction:
          'Activate PE1-PE2 Loopback0 peering under address-family vpnv4 and configure PE-CE eBGP with as-override under address-family ipv4 vrf CUST_A.',
        cliHint: 'neighbor 10.255.0.3 activate -> under address-family vpnv4',
        verificationCommand: 'show bgp vpnv4 unicast all summary',
        expectedResult: 'MP-BGP VPNv4 session is Established with prefixes exchanged.',
      },
      {
        stepNumber: 3,
        title: 'Verify 2-Label Stack & End-to-End CE Reachability',
        instruction:
          'Check VRF CEF label stack on PE1 and run traceroute from CE1 to remote site prefix 172.16.2.1.',
        verificationCommand: 'show ip cef vrf CUST_A 172.16.2.0',
        expectedResult: 'PE1 pushes two labels (outer LDP + inner VPN); traceroute displays MPLS labels on P1.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'PE1 receives remote CE2 routes in show bgp vpnv4 unicast all, yet those prefixes do not appear in show ip route vrf CUST_A.',
        rootCause:
          'route-target import on PE1 VRF CUST_A does not match route-target export configured on PE2 VRF CUST_A.',
        fix: 'Align route-target import 65000:101 on PE1 with PE2 export RT.',
      },
      {
        symptom:
          'Remote CE2 prefix is in PE1 VRF CUST_A RIB, but CE1 pings to CE2 drop silently inside P1.',
        rootCause:
          'MP-BGP session was peered using physical link IPs instead of Loopback0, or LDP is missing on P1 toward PE2.',
        fix: 'Peer MP-BGP using update-source Loopback0 /32 and verify show mpls forwarding-table on P1 shows a valid label for PE2 Loopback0.',
      },
    ],
  },
};
