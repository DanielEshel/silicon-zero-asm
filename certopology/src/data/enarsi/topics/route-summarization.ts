import type { Topic } from '@/types/curriculum';

export const routeSummarizationTopic: Topic = {
  id: 'route-summarization',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.5',
  title: 'Route Summarization',
  subtitle: 'CIDR Aggregation, Null0 Loop Prevention, EIGRP Interface Summaries, OSPF ABR/ASBR Ranges & BGP Aggregate-Address',
  summary:
    'Master route summarization from binary CIDR boundaries and Null0 loop prevention through protocol-specific aggregation: EIGRP per-interface summaries and DUAL query bounding, OSPF ABR area ranges and ASBR/NSSA external summaries, BGP aggregate-address with ATOMIC_AGGREGATE and AGGREGATOR attributes and route-maps, and systematic troubleshooting of blackholes and suboptimal paths.',
  difficulty: 'Intermediate',
  estimatedMinutes: 50,
  protocolTags: ['Routing', 'EIGRP', 'OSPF', 'BGP'],
  rfcReferences: ['RFC 791', 'RFC 4632', 'RFC 2328', 'RFC 3101', 'RFC 4271', 'RFC 6793', 'RFC 7868'],
  officialDocs: [
    {
      title: 'RFC 4632 — Classless Inter-domain Routing (CIDR): Address Assignment and Aggregation',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4632',
      note: 'Defines binary prefix aggregation boundaries and hierarchical routing table reduction.',
    },
    {
      title: 'RFC 2328 — OSPF Version 2 (Area Ranges & Type 3/5 Summarization)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2328',
      note: 'Specifies ABR area range aggregation and external ASBR summary behavior.',
    },
    {
      title: 'RFC 4271 — A Border Gateway Protocol 4 (ATOMIC_AGGREGATE & AGGREGATOR)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4271',
      note: 'Defines BGP route aggregation semantics, AS_SET, and loop avoidance.',
    },
    {
      title: 'IP Routing: Protocol-Independent Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_pi/configuration/xe-17/iri-xe-17-book.html',
      note: 'Covers prefix-list matching, Null0 discard routes, and summarization controls.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Distribution L3 Switch (EIGRP Stub/Summary Boundary)',
      roleInDomain: 'Aggregates access VLAN /24 subnets into /21 or /22 blocks northbound toward the campus core.',
      protocolExchange: 'Installs local Null0 discard route (AD 5) and sends EIGRP summary updates, bounding DUAL Query scope.',
      failureImpact: 'If a summary is accidentally configured too broadly (overlapping another building), the AD 5 Null0 route blackholes traffic or hijacks remote subnets.',
    },
    {
      equipmentType: 'OSPF ABR / NSSA Translator (Core Router)',
      roleInDomain: 'Aggregates intra-area Type 1/2 routes via area range or translated Type-7/5 externals via summary-address.',
      protocolExchange: 'Originates a single Type-3 Summary LSA into Area 0 and installs an AD 110 Null0 discard entry.',
      failureImpact: 'Overlapping OSPF summaries across two ABRs split traffic unpredictably, and configuring area range on the wrong ABR (not connected to the source area) fails silently.',
    },
    {
      equipmentType: 'Internet / MPLS Edge Router + Firewall',
      roleInDomain: 'Originates BGP aggregate-address blocks toward upstream ISPs while holding Null0 discard and default routes.',
      protocolExchange: 'Suppresses component /24s with summary-only or leaks specific blocks via suppress-map / unsuppress-map.',
      failureImpact: 'Without a Null0 discard route on the summarizing edge router, packets for unallocated IPs inside the aggregate bounce repeatedly against an upstream default route (0.0.0.0/0).',
    },
  ],
  prerequisites: ['ad-route-selection'],
  relatedTopicIds: [
    'eigrp-advanced',
    'ospf-advanced',
    'bgp-advanced',
    'loop-prevention',
  ],
  sections: [
    {
      id: 'route-summarization-s1',
      heading: 'Summarization Fundamentals, Binary Math & Null0 Discard Routes',
      summary:
        'Calculate power-of-two CIDR summary boundaries, evaluate scaling benefits, and understand how automatic Null0 discard routes prevent forwarding loops.',
      content: [
        'Route summarization replaces multiple contiguous subnets with a single shorter CIDR prefix, reducing routing table footprint and shielding upstream networks from local link flaps. This part establishes the architectural benefits, binary prefix math (RFC 4632), and Longest Prefix Match (`LPM`) `Null0` loop-prevention mechanics shared across EIGRP (Part 2), OSPF (Part 3), and BGP (Part 4).',
      ],
      lessons: [
        {
          id: 'route-summarization-s1-l1',
          heading: 'Aggregation Principles, Benefits & Architectural Prerequisites',
          summary: 'Understand why routers aggregate routes, what control-plane churn shrinks, and what addressing rules apply.',
          content: [
            'Route summarization (route aggregation) advertises one covering prefix in place of many more-specific component subnets. Instead of storing and updating dozens of `/24` entries across every core router, upstream devices hold a single `/22` or `/21` prefix in the RIB, FIB, and hardware TCAM.',
            'Beyond table compression, summarization isolates topology instability and bounds control-plane scope. When one component `/24` inside a summarized `/22` flaps, the summary remains active as long as at least one other component route is reachable, keeping upstream routing tables stable and bounding EIGRP DUAL queries (Part 2) or OSPF Type 3/5 LSA updates (Part 3).',
            'Effective summarization requires contiguous, hierarchical IP addressing per site or area and trades fine-grained path visibility for stability. Each dynamic protocol enforces distinct boundaries for where summaries can originate, which local Administrative Distance (`AD`) applies, and how component routes behave.',
          ],
          comparisonTable: {
            headers: ['Protocol', 'Summarization Scope', 'Primary Boundary', 'Activation Requirement', 'Default Null0 AD'],
            rows: [
              ['EIGRP (Part 2)', 'Any egress interface', 'Per interface (`ip summary-address` / `af-interface`)', 'At least one component in local EIGRP topology table', '`5` (Cisco IOS-XE)'],
              ['OSPF ABR (Part 3)', 'Intra-area Type 1/2 to Type 3', 'ABR attached to source area (`area range`)', 'At least one intra-area component in source area', '`110`'],
              ['OSPF ASBR (Part 3)', 'External Type 5/7 routes', 'ASBR or NSSA translator (`summary-address`)', 'At least one matching external route on ASBR/ABR', '`110`'],
              ['BGP (Part 4)', 'BGP Loc-RIB prefixes', 'BGP address-family (`aggregate-address`)', 'At least one component prefix in BGP Loc-RIB', '`200` (local aggregate)'],
            ],
          },
          keyTakeaways: [
            'Summarization shrinks RIB and FIB/TCAM size while hiding downstream link flaps behind a stable aggregate.',
            'A summary stays advertised as long as at least one valid component prefix remains active.',
            'Contiguous, hierarchical IP addressing is required so summaries do not overlap neighboring sites (Part 5).',
          ],
        },
        {
          id: 'route-summarization-s1-l2',
          heading: 'Binary Prefix Aggregation Math & Power-of-2 Boundaries',
          summary: 'Calculate the tightest non-overlapping CIDR prefix and dotted-decimal mask using RFC 4632 bit alignment.',
          content: [
            'Per RFC 4632, a single IPv4 CIDR summary must align on a power-of-two boundary where all covered component subnets share the exact same high-order prefix bits. Choosing an arbitrary block or misaligned starting octet either omits intended subnets or overlaps adjacent address allocations.',
            'Consider aggregating the four contiguous subnets `172.16.40.0/24`, `172.16.41.0/24`, `172.16.42.0/24`, and `172.16.43.0/24` without touching `172.16.44.0/24`. Writing the third octet in binary (`40 = 00101000`, `41 = 00101001`, `42 = 00101010`, `43 = 00101011`) shows the first `6` bits (`001010`) match across all four networks, while `44` (`00101100`) diverges at the 6th bit.',
            'Because the first two octets (`16` bits) plus `6` bits of the third octet match, the tightest prefix is `172.16.40.0/22` (`255.255.252.0`). Notice that `40` is an exact multiple of the block size `4` (`2^(24 - 22)`), covering `.40` through `.43`. By contrast, `172.16.42.0/24` through `172.16.45.0/24` cannot form a `/22` because `42` is not divisible by `4`, requiring either two `/23` summaries or a `/21` covering `.40–.47`.',
          ],
          sequence: [
            {
              label: 'Align Varying Octets in Binary',
              detail: 'Identify the first octet where the component network addresses differ and expand the lowest and highest subnets into 8-bit binary.',
            },
            {
              label: 'Count Common High-Order Bits',
              detail: 'Count consecutive matching bits from left to right; add this count to the preceding identical octets to determine the prefix length (`/n`).',
            },
            {
              label: 'Verify Power-of-2 Base Alignment',
              detail: 'Check that the block size `2^(24 - n)` (for `/24` components) evenly divides the starting third-octet value (`base % block_size == 0`).',
            },
            {
              label: 'Derive Subnet Mask & Upper Bound',
              detail: 'Convert the `/n` prefix length to dotted-decimal mask (for example, `/22` = `255.255.252.0`) and confirm `base + block_size - 1` excludes adjacent sites.',
            },
          ],
          comparisonTable: {
            headers: ['Summary Prefix Length', 'Dotted-Decimal Mask', 'Contiguous /24s Covered', 'Valid Third-Octet Base Multiples'],
            rows: [
              ['`/23`', '`255.255.254.0`', '`2` (`2^1`)', '`0, 2, 4, 6, ..., 254`'],
              ['`/22`', '`255.255.252.0`', '`4` (`2^2`)', '`0, 4, 8, 12, ..., 40, ..., 252`'],
              ['`/21`', '`255.255.248.0`', '`8` (`2^3`)', '`0, 8, 16, ..., 40, ..., 64, ..., 248`'],
              ['`/20`', '`255.255.240.0`', '`16` (`2^4`)', '`0, 16, 32, ..., 96, ..., 240`'],
            ],
          },
          keyTakeaways: [
            'Count matching left-to-right binary bits to find the CIDR prefix length (`/n`).',
            'A `/22` aggregates `4` contiguous `/24`s (`255.255.252.0`), a `/21` aggregates `8` (`255.255.248.0`), and a `/20` aggregates `16` (`255.255.240.0`).',
            'The starting octet value must be an exact multiple of the block size to avoid misaligned overlap.',
          ],
        },
        {
          id: 'route-summarization-s1-l3',
          heading: 'Longest Prefix Match, TTL Loops & Null0 Discard Routes',
          summary: 'Trace how CEF Longest Prefix Match resolves active specifics over Null0 and breaks default-route TTL bounce loops.',
          content: [
            'Whenever EIGRP, OSPF, or BGP activates a summary route on Cisco IOS-XE, the router automatically installs a local discard route pointing to `Null0` in its RIB and CEF FIB by default. That `Null0` entry exists solely to prevent forwarding loops for unallocated or downed component subnets inside the summarized range.',
            'When a packet arrives for an active subnet such as `172.16.0.10`, CEF Longest Prefix Match (`LPM`) selects the specific `/24` route over the less-specific `/22` `Null0` entry and forwards the packet normally. If `172.16.3.0/24` goes down while the `/22` summary stays active, packets destined to `172.16.3.50` no longer match a `/24`—instead, they match `/22 -> Null0` rather than falling through to a `0.0.0.0/0` default route pointing back upstream.',
            'Without that `Null0` route, the summarizing router would forward `172.16.3.50` back to the edge firewall or ISP via `0.0.0.0/0`, which holds the `/22` summary pointing back down, looping the packet at wire speed until its IPv4 `TTL` decrements to `0`. Cisco IOS-XE defaults the `Null0` route AD to `5` in EIGRP (Part 2), `110` in OSPF (Part 3), and `200` in BGP (Part 4).',
          ],
          headerDiagrams: [
            {
              id: 'sum-ipv4-lpm-ttl-header',
              title: 'IPv4 Packet Header (RFC 791, 20 Bytes)',
              subtitle: 'Destination Address drives CEF LPM (/24 vs /22 Null0 vs 0.0.0.0/0) while TTL caps forwarding loops if Null0 is absent',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 Header (20 B, RFC 791)',
              ],
              totalOverheadBytes: '20 bytes (IPv4 header without options)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '4',
                  description: 'IP protocol version (4 for IPv4). Routers discard packets with unsupported version values.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IHL',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '5 (20 bytes)',
                  description: 'Internet Header Length in 32-bit words (minimum 5 = 20 bytes when no IP options are present).',
                  colorTone: 'zinc',
                },
                {
                  name: 'DSCP / ECN',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x00',
                  description: 'Differentiated Services Code Point (6 bits) and Explicit Congestion Notification (2 bits) for QoS and congestion marking.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Total Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '84',
                  description: 'Total IPv4 datagram length in octets including the header and payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Identification',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x1A2B',
                  description: 'Packet identifier shared across fragments belonging to the same original datagram.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags (R / DF / MF)',
                  bits: '3 bits',
                  offset: 'Byte 6, bits 0–2',
                  valueExample: '0x2 (DF=1)',
                  description: 'Bit 0 Reserved (0); Bit 1 Don’t Fragment (DF); Bit 2 More Fragments (MF).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Bytes 6–7, bits 3–15',
                  valueExample: '0',
                  description: 'Offset in 8-octet units of this fragment relative to the original unfragmented payload.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Time to Live (TTL)',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '64',
                  description: 'Decremented by 1 at each L3 hop; packet is dropped with ICMP Time Exceeded at 0. Caps ping-pong loops if a Null0 discard route is disabled.',
                  colorTone: 'rose',
                },
                {
                  name: 'Protocol',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '6 (TCP)',
                  description: 'Upper-layer payload protocol (e.g., 1=ICMP, 6=TCP, 17=UDP, 88=EIGRP, 89=OSPF).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Header Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0x7C4F',
                  description: 'One’s-complement checksum over the IPv4 header, recomputed at each hop after TTL decrement.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Source Address',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '198.51.100.10',
                  description: '32-bit IPv4 source address of the originating host.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination Address',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '172.16.3.50',
                  description: '32-bit target IPv4 address evaluated by CEF LPM: active /24s forward downstream, while dead or unallocated /24s hit the /22 Null0 entry before 0.0.0.0/0.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          callout: {
            type: 'architecture',
            title: 'Null0 Discard vs. Edge Firewall Default-Route Bounce',
            body: 'An edge firewall holding `172.16.0.0/22` toward `Core-L3` forwards packets for unallocated `172.16.3.50` to `Core-L3`. If `Core-L3` lacks `172.16.0.0/22 -> Null0`, `Core-L3` matches `0.0.0.0/0` back to the firewall, creating a wire-speed `TTL` exhaustion loop.',
          },
          keyTakeaways: [
            '`Null0` discard routes drop unallocated or downed sub-prefixes before they can match an upstream `0.0.0.0/0` default route.',
            'Active specific routes (`/24`) always win over the summary `Null0` route (`/22`) via Longest Prefix Match.',
            'Cisco IOS-XE defaults local `Null0` AD to `5` (EIGRP), `110` (OSPF), and `200` (BGP).',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'summary-null0-firewall-diagram',
        title: 'Summarization Null0 Discard vs. Edge Firewall Default-Route Loop',
        caption: 'Core L3 Switch advertises 172.16.0.0/22 to Edge Firewall and installs Null0 locally so unallocated /24 probes drop cleanly instead of bouncing to 0.0.0.0/0.',
        nodes: [
          { id: 'isp', label: 'Upstream ISP / WAN', role: 'Sends Scan to 172.16.3.50', x: 70, y: 120, tone: 'violet' },
          { id: 'fw', label: 'Edge Firewall', role: 'Route: 172.16.0.0/22 -> Core', x: 245, y: 120, tone: 'amber' },
          { id: 'core', label: 'Core L3 Switch (ABR)', role: '0.0.0.0/0 -> FW | /22 -> Null0', x: 430, y: 120, tone: 'blue' },
          { id: 'access', label: 'Access Area 10', role: '172.16.0-2.0/24 (.3 Down)', x: 585, y: 55, tone: 'emerald' },
          { id: 'null0', label: 'Null0 Discard Engine', role: 'Drops 172.16.3.50 (No Loop)', x: 585, y: 190, tone: 'rose' },
        ],
        links: [
          { fromId: 'isp', toId: 'fw', label: 'Dst 172.16.3.50', protocol: 'IPv4' },
          { fromId: 'fw', toId: 'core', label: 'Matches /22 Summary', protocol: 'Summary /22' },
          { fromId: 'core', toId: 'access', label: 'Active /24s via LPM', protocol: 'Specific /24s', bidirectional: true },
          { fromId: 'core', toId: 'null0', label: 'Dead .3.0/24 -> Drop', protocol: 'Null0 Discard' },
        ],
      },
      keyTakeaways: [
        'Route summarization compresses RIB/FIB entries and isolates upstream domains from downstream link flaps.',
        'Exact CIDR summaries require power-of-two block sizes aligned on divisible base octets per RFC 4632.',
        'CEF Longest Prefix Match selects active `/24`s over the local `/22 -> Null0` entry while dropping unused space before `0.0.0.0/0` loops occur.',
        'Never suppress or delete `Null0` discard routes when an upstream default route points back toward the summarizing router.',
      ],
    },
    {
      id: 'route-summarization-s2',
      heading: 'EIGRP Manual Summarization & Query Bounding',
      summary:
        'Configure per-interface EIGRP summaries in Classic and Named modes, compute summary metrics, handle AD 5 Null0 routes, and leak specifics with leak-maps.',
      content: [
        'Because EIGRP operates as an advanced distance-vector protocol without a link-state database, engineers can summarize prefixes on any egress interface across the topology. This part covers Classic and Named mode summary configuration, DUAL `Query` bounding, composite summary metric calculation, Administrative Distance `5` `Null0` behavior, and selective leaking via `leak-map`.',
      ],
      lessons: [
        {
          id: 'route-summarization-s2-l1',
          heading: 'Per-Interface Summarization & DUAL Query Bounding',
          summary: 'Deploy EIGRP interface summaries in Classic and Named modes and isolate DUAL query domains.',
          content: [
            'Unlike OSPF (Part 3), EIGRP imposes no area-border restriction and permits manual summarization on any interface facing upstream peers. Since Cisco IOS 15.0 and throughout IOS-XE, classful `auto-summary` defaults to disabled (`no auto-summary`), so summarization happens only where explicitly configured.',
            'In Classic mode, summarization is configured directly under interface configuration with `ip summary-address eigrp <as> <net> <mask>`. In Named mode, the equivalent `summary-address <net> <mask>` command lives under `router eigrp <name>` inside `address-family ipv4 unicast` and `af-interface <intf>`. Both modes advertise the summary prefix inside standard EIGRP `Update` TLVs (see Topic 1.6 `eigrp-advanced` for Classic `0x0102` and Wide `0x0602` TLV formats) while suppressing covered component routes outbound on that interface.',
            'EIGRP summarization also bounds DUAL `Query` propagation. When a downstream `/24` fails without a Feasible Successor, an upstream peer holding only the `/22` summary has no matching `/24` entry in its topology table, so it immediately returns an unreachable `Reply` instead of forwarding the `Query` further upstream—or if a peer queries the `/22`, the summarizing router replies immediately while another component keeps the summary alive, preventing Stuck-in-Active (`SIA`) resets across WAN links.',
          ],
          sequence: [
            {
              label: 'Verify Active Component Prefix',
              detail: 'The router confirms at least one more-specific prefix matching the summary range exists in the local EIGRP topology table.',
            },
            {
              label: 'Install Local Null0 Discard Entry',
              detail: 'IOS-XE installs the summary pointing to `Null0` in the RIB at default `AD 5` to drop unused addresses within the block (Part 1).',
            },
            {
              label: 'Suppress Specifics & Advertise Summary',
              detail: 'All matching component routes are withheld outbound on the configured interface, and only the summary prefix is transmitted.',
            },
            {
              label: 'Bound Downstream DUAL Queries',
              detail: 'Peers holding only the summary answer component `Query` packets with an immediate unreachable `Reply` without flooding further upstream, and the summarizing router answers `/22` queries while any component stays active.',
            },
          ],
          comparisonTable: {
            headers: ['Mode', 'Configuration Hierarchy', 'Command Syntax', 'Auto-Summary Default'],
            rows: [
              ['EIGRP Classic', '`interface <type/num>`', '`ip summary-address eigrp <as> <net> <mask> [leak-map <rm>]`', 'Disabled (`no auto-summary`)'],
              ['EIGRP Named', '`router eigrp <name> -> af-interface <intf>`', '`summary-address <net> <mask> [leak-map <rm>]`', 'Disabled (`no auto-summary`)'],
            ],
          },
          keyTakeaways: [
            'EIGRP supports manual summarization on any egress interface (`ip summary-address eigrp` in Classic mode or `summary-address` under `af-interface` in Named mode).',
            'A summary activates only when at least one more-specific component route exists in the local EIGRP topology table.',
            'Summarization bounds DUAL `Query` propagation at the interface boundary, preventing `SIA` resets across WAN links.',
          ],
        },
        {
          id: 'route-summarization-s2-l2',
          heading: 'Summary Metric Calculation & the AD 5 Null0 Rule',
          summary: 'Trace how EIGRP derives summary metrics from component routes and why AD 5 overrides other protocols.',
          content: [
            'EIGRP does not assign a static metric to a manual summary route. Instead, the router inspects every active component route falling inside the summarized range and advertises the summary with the lowest composite metric among those active components.',
            'If the lowest-metric component link goes down while higher-metric component subnets remain valid, EIGRP recalculates the summary metric to match the new lowest active component and sends an updated metric outbound. The summary prefix is withdrawn only when the final component route disappears from the topology table.',
            'Locally, Cisco IOS-XE installs the EIGRP summary discard route (`Null0`) with an Administrative Distance (`AD`) of `5` by default (`D ... is a summary, ..., Null0`, showing `distance 5` in `show ip route <prefix>`). Because `AD 5` beats eBGP (`AD 20`), internal EIGRP (`AD 90`), OSPF (`AD 110`), and external EIGRP (`AD 170`), an overly broad summary matching a prefix learned from another protocol overrides that remote route and drops traffic (Part 5).',
          ],
          callout: {
            type: 'exam-trap',
            title: 'EIGRP AD 5 Null0 Preempts Remote eBGP and OSPF Routes',
            body: 'If a router summarizes local subnets `10.20.0.0/24` and `10.20.1.0/24` using `10.20.0.0/16` while learning `10.20.0.0/16` from eBGP (`AD 20`) or OSPF (`AD 110`) for remote branches, the `AD 5` EIGRP `Null0` route wins the RIB and blackholes remote branch traffic.',
          },
          keyTakeaways: [
            'EIGRP sets the advertised summary metric equal to the lowest metric among active component routes.',
            'The summary stays up until the last matching component route is withdrawn.',
            'Cisco IOS-XE installs the local EIGRP `Null0` route at `AD 5`, beating `eBGP` (`20`), internal `EIGRP` (`90`), and `OSPF` (`110`).',
          ],
        },
        {
          id: 'route-summarization-s2-l3',
          heading: 'Selective Leaking with EIGRP Leak-Maps',
          summary: 'Advertise a broad EIGRP summary alongside specific sub-prefixes for multihomed ingress traffic steering.',
          content: [
            'In dual-homed campus or WAN topologies, advertising only a broad `/21` or `/22` summary across every uplink can force inbound traffic across a suboptimal path. Appending `leak-map <route-map>` to the EIGRP summary command lets the router advertise the summary for resilience while explicitly leaking one or more component subnets.',
            'To build a `leak-map`, define an IP `prefix-list` matching the specific `/24` subnet(s) to expose, reference it inside a `route-map` `permit` sequence, and attach `leak-map <route-map>` to `ip summary-address eigrp` (or `summary-address` in Named mode). On the receiving peer, Longest Prefix Match draws traffic for the leaked `/24` to the preferred gateway while retaining the `/22` backup path.',
            'Remember the polarity rule of an EIGRP `leak-map`: every prefix matched by a `permit` statement inside the referenced route-map is leaked alongside the summary, whereas unmatched or `deny`-matched prefixes remain suppressed. This is the exact opposite of a BGP `suppress-map` (Part 4), where `permit` suppresses the matched prefix.',
          ],
          keyTakeaways: [
            'Attach `leak-map <route-map>` to advertise both the summary and selected component prefixes for ingress traffic engineering.',
            'In an EIGRP `leak-map`, a `permit` clause in the route-map leaks the matched component prefix.',
            'Only the specified component prefixes and the summary leave the interface; all other components remain suppressed.',
          ],
        },
      ],
      keyTakeaways: [
        'EIGRP summarizes per interface in Classic (`ip summary-address eigrp`) and Named (`af-interface` `summary-address`) modes and bounds DUAL `Query` scope.',
        'Summary metric tracks the lowest metric among active component routes and withdraws only when all components fail.',
        'Local `Null0` discard routes install at `AD 5`, requiring tight CIDR boundaries to avoid preempting `eBGP` or `OSPF` routes.',
        'EIGRP `leak-map` leaks any component prefix matched by a `permit` statement in the referenced route-map.',
      ],
    },
    {
      id: 'route-summarization-s3',
      heading: 'OSPF Inter-Area & External Summarization',
      summary:
        'Summarize intra-area prefixes at ABRs with area range, aggregate external routes at ASBRs and NSSA translators with summary-address, and control cost, suppression, and discard routes.',
      content: [
        'Because every router inside an OSPF area must maintain an identical Link-State Database (`LSDB`) to compute loop-free SPF trees, OSPF prohibits summarization within an area. Aggregation occurs strictly at Area Border Routers (`ABRs`) for inter-area routes and at Autonomous System Boundary Routers (`ASBRs`) or NSSA translators for external routes.',
      ],
      lessons: [
        {
          id: 'route-summarization-s3-l1',
          heading: 'ABR Inter-Area Summarization (area range) & Type 3 LSAs',
          summary: 'Aggregate Type 1 and Type 2 intra-area prefixes at an ABR into Type 3 Summary LSAs and filter inter-area ranges.',
          content: [
            'An ABR summarizes intra-area prefixes originating inside an attached source area using `area <source-area-id> range <net> <mask> [advertise | not-advertise] [cost <val>]` under `router ospf <pid>`. Summarization applies strictly to Type 1 and Type 2 routes native to that source area before the ABR originates Type 3 Network Summary LSAs into Area 0 or other connected areas.',
            'The ABR originates the single Type 3 Summary LSA only while at least one intra-area component subnet exists in `<source-area-id>`. It never summarizes Type 3 routes received from another area and never summarizes redistributed Type 5 or Type 7 external LSAs (next lesson).',
            'By default on Cisco IOS-XE (`compatible rfc1583` enabled), the Type 3 Summary LSA inherits the lowest cost among active intra-area components, whereas `no compatible rfc1583` enforces RFC 2328 and uses the highest component cost unless `cost <0–16777215>` overrides it. Appending `not-advertise` suppresses all covered component prefixes and withholds the Type 3 Summary LSA itself, serving as an effective ABR inter-area prefix filter.',
          ],
          headerDiagrams: [
            {
              id: 'sum-ospf-type3-summary-lsa',
              title: 'OSPFv2 Type 3 Network Summary-LSA Body (RFC 2328 Appendix A.4.4)',
              subtitle: 'ABR-originated inter-area summary payload carrying the aggregate subnet mask and lowest-component cost',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89, TTL 1)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B, Link State ID = Summary Net)',
                'Type 3 Network Summary Body (8 B)',
              ],
              totalOverheadBytes: '8 bytes body (+ 20 bytes LSA header = 28 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.252.0',
                  description: 'Subnet mask of the summarized inter-area prefix whose base network address sits in Link State ID of the 20-byte LSA Header.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved (0)',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '0x00',
                  description: 'Unused TOS field for standard TOS 0 summary routing; set to zero on transmission.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '2',
                  description: '24-bit summary cost from this ABR to the summarized range. Cisco IOS-XE uses the lowest active component cost by default unless overridden with cost.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`area <src-area> range <net> <mask>` must be configured on the ABR attached to `<src-area>` and summarizes only intra-area Type 1/2 routes.',
            'Cisco IOS-XE assigns the Type 3 Summary LSA the lowest cost among active components unless `cost <val>` is configured.',
            'Appending `not-advertise` suppresses both the component routes and the Type 3 Summary LSA from leaving the source area.',
          ],
        },
        {
          id: 'route-summarization-s3-l2',
          heading: 'ASBR & NSSA External Summarization (summary-address) & Type 5/7 LSAs',
          summary: 'Aggregate redistributed Type 5 and NSSA Type 7 external routes using summary-address on ASBRs and translator ABRs.',
          content: [
            'External routes redistributed into OSPF enter the domain as Type 5 AS-External LSAs (in normal areas) or Type 7 NSSA External LSAs (in Not-So-Stubby Areas, RFC 3101). Because `area range` ignores external prefixes, external summarization requires `summary-address <net> <mask> [not-advertise] [tag <val>] [nssa-only]` under `router ospf <pid>`.',
            'In a standard area, configure `summary-address` on the ASBR performing redistribution to inject a single Type 5 summary LSA. Inside an NSSA, configuring `summary-address` on the NSSA ASBR aggregates Type 7 LSAs locally (so the translator ABR emits one Type 5 into Area 0), whereas configuring `summary-address` on the NSSA Translator ABR aggregates translated routes directly into a single Type 5 LSA for Area 0.',
            'Appending `not-advertise` suppresses redistributed component routes before Type 5 or Type 7 LSA origination, while `tag <val>` populates the 32-bit `External Route Tag` and `nssa-only` clears the `P` (propagate) bit in the Type 7 LSA header so the summary stays inside the NSSA. In unified OSPFv3 (`router ospfv3 <pid>`), `area range` summarizes into Type `0x2003` LSAs and `summary-prefix <prefix>/<len>` replaces `summary-address`.',
          ],
          headerDiagrams: [
            {
              id: 'sum-ospf-type5-7-external-lsa',
              title: 'OSPFv2 Type 5 AS-External / Type 7 NSSA LSA Body (RFC 2328 / RFC 3101)',
              subtitle: 'External summary payload encoding mask, E1/E2 type bit, metric, Forwarding Address, and External Route Tag',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B, P-bit in Options for Type 7)',
                'Type 5 / Type 7 External Body (16 B)',
              ],
              totalOverheadBytes: '16 bytes body (+ 20 bytes LSA header = 36 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.252.0',
                  description: 'Subnet mask of the summarized external prefix whose base network address is carried in the LSA Header Link State ID.',
                  colorTone: 'blue',
                },
                {
                  name: 'E (External Type) Bit',
                  bits: '1 bit',
                  offset: 'Byte 4, bit 0 (0x80)',
                  valueExample: '1 (E2)',
                  description: '0 selects External Type 1 (E1, adding internal OSPF path cost); 1 selects External Type 2 (E2, comparing external metric first).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved (0)',
                  bits: '7 bits',
                  offset: 'Byte 4, bits 1–7',
                  valueExample: '0000000',
                  description: 'Unused TOS bits for standard TOS 0 external routing; set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '20',
                  description: '24-bit external summary metric, inheriting the lowest metric among active external component routes (E1 beats E2 if mixed).',
                  colorTone: 'amber',
                },
                {
                  name: 'Forwarding Address',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0',
                  description: 'Set to 0.0.0.0 on summarized Type 5 translations (directing traffic to the summarizing ASBR/translator) or an active NSSA address in native Type 7 LSAs.',
                  colorTone: 'rose',
                },
                {
                  name: 'External Route Tag',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '100',
                  description: '32-bit administrative tag preserved across OSPF domains and configurable via summary-address ... tag <val> for redistribution loop control.',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Feature', 'OSPF `area range`', 'OSPF `summary-address`'],
            rows: [
              ['Configured On', 'ABR attached to source area', 'ASBR or NSSA Type 7-to-5 Translator ABR'],
              ['Routes Summarized', 'Intra-area Type 1 and Type 2 LSAs', 'Redistributed External Type 5 and NSSA Type 7 LSAs'],
              ['Resulting LSA', 'Type 3 Network Summary LSA', 'Type 5 AS-External or Type 7 NSSA LSA'],
              ['Suppression Keyword', '`not-advertise` (filters range from other areas)', '`not-advertise` (blocks external LSA origination)'],
              ['OSPFv3 AF Syntax', '`area <id> range <prefix>/<len>`', '`summary-prefix <prefix>/<len>`'],
            ],
          },
          keyTakeaways: [
            'Use `summary-address` on ASBRs for Type 5 external summaries and on NSSA ASBRs or NSSA Translator ABRs for Type 7-to-Type-5 summaries.',
            'Adding `nssa-only` keeps a Type 7 summary inside the NSSA by clearing the `P` bit so the ABR does not translate it to Type 5.',
            'In OSPFv3 address-family mode, `summary-prefix` replaces `summary-address` for external aggregation.',
          ],
        },
        {
          id: 'route-summarization-s3-l3',
          heading: 'OSPF Discard Routes (AD 110) & Area-Boundary Rules',
          summary: 'Understand Cisco IOS-XE OSPF discard-route defaults and why area range never summarizes redistributed external LSAs.',
          content: [
            'By default on Cisco IOS-XE, OSPF installs a local `Null0` discard route at Administrative Distance `110` for every active summary created by `area range` (`O ... is a summary, ..., Null0`) or `summary-address` (`O E2 ... is a summary, ..., Null0`). As shown in Part 1, this entry catches traffic destined to downed or unallocated component subnets inside the aggregate before it can loop along a default route.',
            'IOS-XE allows disabling these discard routes individually with `no discard-route internal` (for ABR `area range` summaries) or `no discard-route external` (for ASBR `summary-address` summaries) under `router ospf <pid>`. When an upstream `0.0.0.0/0` default route points toward the summarizing router, removing `discard-route` eliminates `Null0` protection and causes dead subnets to bounce until `TTL` expires (Part 5).',
            'OSPF also enforces strict LSA-type isolation at area and domain boundaries even when one router performs multiple roles. An ABR that also acts as an ASBR never aggregates redistributed prefixes with `area range`, because external routes enter as Type 5 or Type 7 LSAs rather than Type 1 or Type 2 intra-area LSAs.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'area range Does Not Summarize Redistributed Routes on an ABR/ASBR',
            body: 'When a single router acts as both an ABR (Area 0/Area 1) and an ASBR redistributing EIGRP into Area 1, `area 1 range` cannot summarize those redistributed `/24` prefixes because they exist as Type 5/7 external LSAs rather than Type 1/2 intra-area LSAs. Configure `summary-address` on the ASBR or NSSA translator instead.',
          },
          keyTakeaways: [
            'Cisco IOS-XE enables `discard-route internal` and `discard-route external` by default, installing `Null0` entries at `AD 110`.',
            'Configuring `no discard-route internal` or `no discard-route external` removes `Null0` protection and risks default-route loops.',
            'Even on a combined ABR/ASBR, `area range` summarizes only Type 1/2 intra-area LSAs; redistributed externals require `summary-address`.',
          ],
        },
      ],
      keyTakeaways: [
        'OSPF summarizes only at ABRs (`area range` for Type 1/2 -> Type 3) and ASBRs/NSSA translators (`summary-address` for Type 5/7).',
        'IOS-XE Type 3 summary cost defaults to the lowest active component cost unless `cost <val>` is explicitly configured.',
        '`area <id> range ... not-advertise` and `summary-address ... not-advertise` filter ranges from crossing OSPF area or AS boundaries.',
        'Both `discard-route internal` and `discard-route external` install local `Null0` routes at `AD 110` by default.',
      ],
    },
    {
      id: 'route-summarization-s4',
      heading: 'BGP Aggregation, Path Attributes & Maps',
      summary:
        'Originate BGP aggregates with aggregate-address, preserve AS loop data with AS_SET, ATOMIC_AGGREGATE, and AGGREGATOR, and tune component visibility with route-maps.',
      content: [
        'BGP generates aggregate routes from prefixes inside its own BGP Loc-RIB rather than directly from the global IP routing table. This part explains `aggregate-address` activation, `summary-only` suppression, the RFC 4271 and RFC 6793 attributes (`AS_SET`, `ATOMIC_AGGREGATE`, and `AGGREGATOR`), and granular policy control with `suppress-map`, `unsuppress-map`, `advertise-map`, and `attribute-map`.',
      ],
      lessons: [
        {
          id: 'route-summarization-s4-l1',
          heading: 'aggregate-address Activation & summary-only Mechanics',
          summary: 'Understand BGP Loc-RIB activation triggers, default dual-advertisement behavior, and summary-only component suppression.',
          content: [
            'Under `router bgp <asn>` (`address-family ipv4 unicast` or `ipv6 unicast`), `aggregate-address <net> <mask>` originates a summary prefix only when at least one valid, more-specific component prefix already exists inside the BGP Loc-RIB (`show bgp ipv4 unicast`). A matching component present solely in the IP RIB via an IGP or static route does not trigger BGP aggregation until injected with `network` or `redistribute`.',
            'By default, running `aggregate-address <net> <mask>` without optional keywords advertises the aggregate alongside every matching specific component prefix. Appending `summary-only` suppresses all more-specific components from outbound BGP updates—marking them with `s>` (`suppressed`) in `show bgp ipv4 unicast`—so peers receive only the aggregate.',
            'Whenever a BGP aggregate becomes active, Cisco IOS-XE installs a local discard route pointing to `Null0` (`Next Hop 0.0.0.0`). This entry uses the default local BGP Administrative Distance of `200` to prevent forwarding loops across unallocated component blocks (Part 1).',
          ],
          keyTakeaways: [
            '`aggregate-address` requires at least one valid component prefix inside the BGP Loc-RIB, not merely in the IP RIB.',
            'Without `summary-only`, BGP advertises both the aggregate and all component prefixes.',
            'Adding `summary-only` marks suppressed component routes `s>` in the BGP table and advertises only the aggregate.',
            'IOS-XE installs the local BGP aggregate `Null0` discard route at default `AD 200`.',
          ],
        },
        {
          id: 'route-summarization-s4-l2',
          heading: 'AS_SET, ATOMIC_AGGREGATE & AGGREGATOR Attributes',
          summary: 'Inspect the RFC 4271 and RFC 6793 wire attributes used to signal lost path detail, identify the aggregator, and prevent AS loops.',
          content: [
            'When `aggregate-address` combines prefixes from multiple origin ASNs without `as-set`, BGP discards their individual `AS_PATH` attributes, leaving an empty `AS_PATH` locally (`iBGP`) and prepending only the aggregating speaker’s ASN on `eBGP` updates (`ORIGIN igp`). Because downstream ASes lose visibility into those discarded ASNs, RFC 4271 requires `ATOMIC_AGGREGATE` (`Type Code 6`) as a warning flag, and Cisco IOS-XE also attaches the optional `AGGREGATOR` (`Type Code 7`) attribute recording the aggregating ASN and BGP Identifier.',
            'Appending `as-set` instructs BGP to build an unordered `AS_SET` segment (`Segment Type 1`) inside `AS_PATH` containing every ASN present in the aggregated components. Because no ASNs are dropped, `ATOMIC_AGGREGATE` is omitted while `AGGREGATOR` remains attached, and the entire `AS_SET` counts as `1` AS hop in BGP best-path length comparisons while preserving inter-AS loop detection.',
            'Using `as-set` introduces an important inheritance rule: the aggregate takes the union of component `ORIGIN` values (`Incomplete` over `EGP` over `IGP`) and `COMMUNITY` attributes. If even one component carries `NO_EXPORT` or `NO_ADVERTISE`, the aggregate inherits that community and stops propagating to `eBGP` peers (or all peers for `NO_ADVERTISE`) unless cleared with an `attribute-map` (next lesson).',
          ],
          headerDiagrams: [
            {
              id: 'sum-bgp-as-path-set',
              title: 'BGP AS_PATH Attribute with AS_SET Segment (Type Code 2, RFC 4271 / RFC 6793)',
              subtitle: 'Path segment carrying an unordered AS_SET of contributing ASNs when as-set is enabled',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6, TCP)',
                'TCP (Port 179)',
                'BGP UPDATE Message',
                'AS_PATH Attribute (Type 2)',
              ],
              totalOverheadBytes: '3–4 B attribute header + 2 B segment header + 2/4 B per ASN',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-known mandatory flags: O=0 (well-known), T=1 (transitive), P=0 (complete), E=0 (1-octet length; E=1 uses 2-octet length).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attribute Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (AS_PATH)',
                  description: 'BGP Path Attribute Type Code 2 identifies AS_PATH per RFC 4271 Section 4.3.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attribute Length',
                  bits: '8 bits (16 if E=1)',
                  offset: 'Byte 2',
                  valueExample: '6 (or 10 for 4B AS)',
                  description: 'Length in octets of all AS_PATH segments following this length field.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Path Segment Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '1 (AS_SET)',
                  description: '1 indicates AS_SET (unordered set generated by aggregate-address as-set); 2 indicates AS_SEQUENCE (ordered list of traversed ASNs).',
                  colorTone: 'amber',
                },
                {
                  name: 'Path Segment Length',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '2',
                  description: 'Count of ASNs inside this segment. Regardless of how many ASNs sit in an AS_SET, BGP counts the AS_SET as 1 hop in best-path comparison.',
                  colorTone: 'emerald',
                },
                {
                  name: 'ASN List',
                  bits: 'Variable (16 or 32 bits each)',
                  offset: 'Bytes 5+',
                  valueExample: '{65101, 65102}',
                  description: 'Unordered list of contributing AS numbers encoded as 2 octets each (legacy) or 4 octets each when RFC 6793 4-byte AS capability is negotiated.',
                  colorTone: 'violet',
                },
              ],
            },
            {
              id: 'sum-bgp-atomic-aggregate',
              title: 'BGP ATOMIC_AGGREGATE Attribute (Type Code 6, RFC 4271 Section 5.1.6)',
              subtitle: 'Well-known discretionary flag emitted when aggregation discards component AS_PATH information',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6, TCP)',
                'TCP (Port 179)',
                'BGP UPDATE Message',
                'ATOMIC_AGGREGATE (Type 6)',
              ],
              totalOverheadBytes: '3 bytes total (0-octet value)',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x40 (O=0, T=1, P=0, E=0)',
                  description: 'Well-known discretionary flags: O=0 (well-known), T=1 (transitive), P=0, E=0 (1-octet length).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attribute Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '6 (ATOMIC_AGGREGATE)',
                  description: 'Type Code 6 informs downstream speakers that path attributes from specific components were omitted. Attached when as-set is omitted.',
                  colorTone: 'amber',
                },
                {
                  name: 'Attribute Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '0',
                  description: 'Always 0 octets; the attribute carries no payload value and signals loss of path specificity by its presence alone.',
                  colorTone: 'rose',
                },
              ],
            },
            {
              id: 'sum-bgp-aggregator',
              title: 'BGP AGGREGATOR Attribute (Type Code 7, RFC 4271 / Type 18 RFC 6793)',
              subtitle: 'Optional transitive attribute identifying the Autonomous System and BGP Router ID that originated the aggregate',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6, TCP)',
                'TCP (Port 179)',
                'BGP UPDATE Message',
                'AGGREGATOR (Type 7)',
              ],
              totalOverheadBytes: '9 bytes (2-byte AS) or 11 bytes (4-byte AS)',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0xC0 (O=1, T=1, P=0, E=0)',
                  description: 'Optional transitive flags: O=1 (optional), T=1 (transitive), P=0 (set to 1 if propagated by a speaker that does not recognize the attribute), E=0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attribute Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '7 (or 18 AS4_AGGREGATOR)',
                  description: 'Type Code 7 for AGGREGATOR per RFC 4271; Type Code 18 for AS4_AGGREGATOR when a 4-byte speaker interoperates with a legacy 2-byte peer.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attribute Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '6 (or 8 for 4-byte AS)',
                  description: '6 octets for 2-byte AS plus 4-byte IPv4 ID, or 8 octets when carrying a 4-byte AS number per RFC 6793.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Aggregating AS',
                  bits: '16 bits (or 32 bits RFC 6793)',
                  offset: 'Bytes 3–4 (or 3–6)',
                  valueExample: '65001 (or 23456 AS_TRANS)',
                  description: 'AS number of the BGP speaker that formed the aggregate (set to AS_TRANS 23456 in Type 7 when pairing with AS4_AGGREGATOR Type 18).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Aggregating Speaker IP',
                  bits: '32 bits',
                  offset: 'Bytes 5–8 (or 7–10)',
                  valueExample: '10.255.0.1',
                  description: '4-octet IPv4 BGP Identifier (Router ID) of the speaker that performed the aggregation.',
                  colorTone: 'cyan',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'AS_SET Drops ATOMIC_AGGREGATE and Inherits Communities',
            body: 'Enabling `as-set` preserves all contributing ASNs in `AS_PATH` (`Segment Type 1`), so BGP omits `ATOMIC_AGGREGATE`. However, the aggregate inherits any `NO_EXPORT` or `NO_ADVERTISE` community and `ORIGIN` attribute present on any contributing component.',
          },
          keyTakeaways: [
            'Without `as-set`, BGP attaches `ATOMIC_AGGREGATE` (`Type 6`) and `AGGREGATOR` (`Type 7`) and drops component ASNs.',
            'With `as-set`, BGP creates an unordered `AS_SET` (`Segment Type 1`) counting as `1` AS hop and omits `ATOMIC_AGGREGATE`.',
            '`as-set` inherits component `ORIGIN` and `COMMUNITY` tags (`NO_EXPORT` can block eBGP advertisement unless cleared).',
            '`AGGREGATOR` (`Type 7` / `AS4_AGGREGATOR` `Type 18`) identifies the ASN and BGP RID of the aggregating speaker.',
          ],
        },
        {
          id: 'route-summarization-s4-l3',
          heading: 'Granular Control with suppress-map, unsuppress-map, advertise-map & attribute-map',
          summary: 'Control which components trigger, leak, suppress, or stamp attributes on BGP aggregates per neighbor and globally.',
          content: [
            'When `summary-only` is too coarse, BGP provides four route-map modifiers with distinct scopes. On `aggregate-address`, `suppress-map <rm>` suppresses only component prefixes matched by a `permit` clause in `<rm>` while advertising unmatched components alongside the aggregate (avoid combining `summary-only` with `suppress-map`, because `summary-only` suppresses every component).',
            'To leak suppressed components selectively to a single BGP peer while keeping them suppressed everywhere else, apply `neighbor <ip> unsuppress-map <rm>` under the BGP address family. Any suppressed prefix matched by a `permit` clause in `<rm>` is advertised to that neighbor alongside the aggregate, provided any outbound neighbor `route-map` or `prefix-list` also permits it.',
            'Two additional clauses govern the aggregate itself rather than leaking specifics. `advertise-map <rm>` restricts which component prefixes in the BGP Loc-RIB may activate the aggregate and feed its `AS_SET` attributes, whereas `attribute-map <rm>` sets or clears attributes (such as `set community none` or `set origin igp`) directly on the generated aggregate.',
          ],
          comparisonTable: {
            headers: ['Feature / Clause', 'Configuration Location', 'Permit Clause Action', 'Primary Use Case'],
            rows: [
              ['`summary-only`', '`aggregate-address`', 'N/A (suppresses all specifics)', 'Advertise only the aggregate (`s>` on all components)'],
              ['`suppress-map <rm>`', '`aggregate-address`', 'Suppresses matched component', 'Globally leak unmatched components alongside aggregate'],
              ['`unsuppress-map <rm>`', '`neighbor <ip>`', 'Leaks suppressed component to peer', 'Per-neighbor traffic engineering override for `summary-only`'],
              ['`advertise-map <rm>`', '`aggregate-address`', 'Selects eligible trigger components', 'Control which components activate aggregate and feed `AS_SET`'],
              ['`attribute-map <rm>`', '`aggregate-address`', 'Sets attributes on aggregate', 'Strip inherited `NO_EXPORT` or set `ORIGIN` / `LOCAL_PREF`'],
              ['EIGRP `leak-map <rm>`', 'EIGRP interface (Part 2)', 'Leaks matched component', 'Opposite polarity to BGP `suppress-map`'],
            ],
          },
          keyTakeaways: [
            'In BGP `suppress-map`, a `permit` clause suppresses that component; in `unsuppress-map`, `permit` leaks a suppressed component to one neighbor.',
            '`advertise-map` controls which Loc-RIB components trigger the aggregate and supply `AS_SET` attributes, not outbound leaking.',
            'Use `attribute-map` (`set community none`) to remove unwanted communities inherited via `as-set`.',
          ],
        },
      ],
      keyTakeaways: [
        '`aggregate-address` activates only from BGP Loc-RIB components; `summary-only` suppresses all components (`s>`).',
        '`as-set` replaces `ATOMIC_AGGREGATE` with an unordered `AS_SET` (`Segment Type 1`) and preserves loop checks while inheriting component communities.',
        '`AGGREGATOR` (`Type 7` / `AS4_AGGREGATOR` `Type 18`) records the aggregating ASN and BGP Router ID.',
        'Combine `suppress-map`, `neighbor unsuppress-map`, `advertise-map`, and `attribute-map` for per-peer leaking and attribute cleanup.',
      ],
    },
    {
      id: 'route-summarization-s5',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Diagnose and resolve summarization blackholes, Null0 AD overrides, suboptimal dual-homed paths, missing BGP triggers, and map-polarity faults.',
      content: [
        'Summarization faults almost always surface as silent packet blackholes, forwarding loops, missing aggregates, or asymmetric routing across redundant uplinks. This final part maps every failure symptom back to the LPM/Null0 mechanics, EIGRP AD rules, OSPF LSA boundaries, and BGP route-map controls covered in Parts 1–4.',
      ],
      lessons: [
        {
          id: 'route-summarization-s5-l1',
          heading: 'Blackholes, Null0 Loops & AD Overrides',
          summary: 'Isolate EIGRP AD 5 hijacks, disabled OSPF discard-route loops, loopback-pinned stale summaries, and inactive BGP aggregates.',
          content: [
            'The most severe summarization blackhole happens when an overly broad summary overlaps prefixes learned from another protocol. Because Cisco IOS-XE installs EIGRP interface summaries to `Null0` at `AD 5` (Part 2), a loose EIGRP `/16` summary preempts `eBGP` (`AD 20`) or `OSPF` (`AD 110`) routes for remote branches, silently dropping traffic into `Null0`.',
            'Conversely, removing `Null0` protection with `no discard-route internal` or `no discard-route external` in OSPF (Part 3) leaves unallocated subnets inside an active summary unhandled. When a `0.0.0.0/0` default route points toward an upstream firewall or core, packets bounce across the link until IPv4 `TTL` reaches `0` (Part 1).',
            'Two additional silent failures affect availability and origination: placing a local management loopback inside a summarized user `/21` keeps the summary alive after every user link dies, pulling traffic into `Null0`. In BGP, `aggregate-address` fails to originate when components sit only in the IP RIB (`show ip route`) rather than the BGP Loc-RIB, or stops propagating to eBGP peers when `as-set` inherits `NO_EXPORT` (Part 4).',
          ],
          sequence: [
            {
              label: 'Inspect Protocol Table & Loc-RIB',
              detail: 'Run `show ip eigrp topology`, `show ip ospf database`, or `show bgp ipv4 unicast` to confirm valid component prefixes exist and verify `s>` suppression or `NO_EXPORT` communities.',
            },
            {
              label: 'Check RIB Summary & Null0 AD',
              detail: 'Run `show ip route <summary>` to verify whether a local `Null0` entry (`AD 5`, `110`, or `200`) is active or unintentionally overriding another protocol’s remote route.',
            },
            {
              label: 'Verify CEF LPM Forwarding Entry',
              detail: 'Run `show ip cef <destination-ip>` to confirm whether traffic matches a specific `/24`, hits `Null0`, or loops back toward `0.0.0.0/0`.',
            },
            {
              label: 'Audit Outbound Peer Advertisements',
              detail: 'Inspect `show bgp neighbors <ip> advertised-routes` or downstream `show ip ospf database summary` / `external` to confirm expected aggregates and leaked specifics appear.',
            },
          ],
          keyTakeaways: [
            'Always check `show ip route <summary>` for EIGRP `AD 5` `Null0` overrides whenever remote `eBGP` or `OSPF` subnets disappear.',
            'Keep OSPF `discard-route` enabled and exclude management loopbacks from summarized user blocks.',
            'Confirm at least one component exists inside `show bgp ipv4 unicast` and strip unwanted `NO_EXPORT` tags via `attribute-map`.',
          ],
        },
        {
          id: 'route-summarization-s5-l2',
          heading: 'Suboptimal Dual-Homed Paths & Policy Traps',
          summary: 'Prevent 50% ECMP blackholes on disjoint distribution pairs, steer ingress paths with leak/unsuppress maps, and fix OSPF/BGP map traps.',
          content: [
            'When two distribution switches or redundant WAN routers summarize the same `/22` block northbound without an intra-distribution L3 peer link, a single downstream `/24` outage behind Dist-1 creates a `50%` blackhole. Upstream core routers keep ECMP load-balancing `/22` traffic across both Dist-1 and Dist-2, and Dist-1 drops its share into `Null0` because it lacks a peer path to reach the `/24` via Dist-2.',
            'Even when all links are up, uniform `/22` summaries across active/standby WAN links can pull ingress traffic asymmetrically through a suboptimal hub. Leaking the preferred `/24` out the primary path with an EIGRP `leak-map` (Part 2) or per-peer BGP `unsuppress-map` (Part 4) lets Longest Prefix Match steer ingress traffic deterministically.',
            'Configuration mistakes also break boundary and leaking intent: applying OSPF `area range` on an ABR/ASBR leaves redistributed external routes unsummarized because they require `summary-address` (Part 3). Likewise, reversing route-map polarity between BGP `suppress-map` (`permit` suppresses) and EIGRP `leak-map` (`permit` leaks), or letting an outbound neighbor `route-map` deny prefixes released by `unsuppress-map`, blocks expected leaks.',
          ],
          comparisonTable: {
            headers: ['Symptom', 'Root Cause', 'Verification Command', 'Remediation'],
            rows: [
              ['Remote `eBGP` / `OSPF` branch drops after EIGRP summary', 'Broad EIGRP `/16` `Null0` (`AD 5`) preempts `eBGP` (`20`) / `OSPF` (`110`)', '`show ip route <prefix>`', 'Tighten EIGRP CIDR mask (Part 1) or adjust summary AD'],
              ['Ping-pong TTL loop on edge firewall / core', '`no discard-route` removed `Null0` while `0.0.0.0/0` points upstream', '`show ip cef <unused-ip>`', 'Re-enable OSPF `discard-route` (`internal` / `external`)'],
              ['`50%` packet loss after one access VLAN disconnects', 'Disjoint dual-homed routers lack L3 peer link for `/24` reroute', '`show ip route <specific-/24>`', 'Add intra-distribution L3 peering so Dist-1 reaches `/24` via Dist-2'],
              ['OSPF redistributed `/24`s leak past `area range`', '`area range` ignores Type 5/7 external LSAs', '`show ip ospf database external`', 'Configure `summary-address` on ASBR or NSSA translator ABR'],
              ['BGP aggregate missing or blocked outbound', 'No component in BGP Loc-RIB, or `as-set` inherited `NO_EXPORT`', '`show bgp ipv4 unicast <net>`', 'Inject component via `network`/`redistribute` or clear via `attribute-map`'],
              ['`unsuppress-map` fails to leak `/24` to peer', 'Outbound neighbor `route-map`/`prefix-list` denies specific `/24`', '`show bgp neighbors <ip> advertised-routes`', 'Permit the leaked `/24` in the outbound neighbor policy'],
            ],
          },
          keyTakeaways: [
            'Interconnect dual-homed summarizing switches/ABRs with an L3 peer link so each can reach displaced `/24`s via its peer instead of dropping to `Null0`.',
            'Use EIGRP `leak-map` or BGP `neighbor unsuppress-map` to fix suboptimal ingress paths without abandoning summarization.',
            'Remember that BGP `unsuppress-map` runs before outbound neighbor `route-map` or `prefix-list` filters.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'EIGRP AD 5 Null0 Route Hijacks Remote eBGP or OSPF Subnets',
          triggerCondition: 'Configuring `ip summary-address eigrp 100 10.20.0.0 255.255.0.0` on a router that also learns `10.20.0.0/16` via `eBGP` (`AD 20`) or `OSPF` (`AD 110`).',
          behavior: 'Because the EIGRP summary installs `10.20.0.0/16 -> Null0` at `AD 5` (see Part 2), it preempts `eBGP` (`20`) and `OSPF` (`110`) for that exact prefix and silently drops packets to remote `10.20.x.x` subnets not present as more-specifics.',
          remediation: 'Tighten the summary to exact CIDR boundaries covering only local subnets (Part 1), or raise the EIGRP summary AD if overlap cannot be avoided.',
          relatedProtocol: 'EIGRP / AD (Part 2)',
        },
        {
          title: 'OSPF ABR or ASBR Disables Null0 Discard Route (no discard-route)',
          triggerCondition: 'Configuring `no discard-route internal` or `no discard-route external` under `router ospf` while a `0.0.0.0/0` default route points upstream.',
          behavior: 'When a component `/24` fails or traffic probes unallocated space inside the summary, the ABR/ASBR lacks `Null0` (see Parts 1 and 3) and bounces packets back toward the default gateway until IPv4 `TTL` reaches `0`.',
          remediation: 'Keep OSPF `discard-route internal` and `discard-route external` enabled (default) on all summarizing ABRs and ASBRs.',
          relatedProtocol: 'OSPF (Parts 1 & 3)',
        },
        {
          title: 'Disjoint Dual-Homed Distribution Pair Creates 50% Blackhole',
          triggerCondition: 'Two distribution routers summarize `10.10.0.0/22` northbound without an L3 peer link between them, and `10.10.3.0/24` disconnects from Dist-1 while remaining active on Dist-2.',
          behavior: 'Upstream core routers continue ECMP load-balancing `10.10.3.0/24` across Dist-1 and Dist-2 via the `/22` summary; lacking a specific `/24` path, Dist-1 drops `50%` of packets into its `/22 -> Null0` entry (see Part 1).',
          remediation: 'Maintain an intra-distribution L3 link between redundant summarizing routers so Dist-1 learns `10.10.3.0/24` from Dist-2 and overrides `Null0` via LPM.',
          relatedProtocol: 'OSPF / EIGRP (Part 1)',
        },
        {
          title: 'OSPF area range Applied to Redistributed or NSSA External Routes',
          triggerCondition: 'Configuring `area 1 range 172.16.8.0 255.255.254.0` on an ABR/ASBR expecting it to summarize redistributed EIGRP prefixes or NSSA Type 7 externals.',
          behavior: 'Individual `/24` external LSAs continue flooding into Area 0 because `area range` summarizes only Type 1/2 intra-area LSAs (see Part 3).',
          remediation: 'Configure `summary-address` on the ASBR for standard Type 5 externals, or on the NSSA Translator ABR for Type 7-to-Type-5 translation.',
          relatedProtocol: 'OSPF LSA Types 3/5/7 (Part 3)',
        },
        {
          title: 'BGP aggregate-address Missing or Blocked by Inherited NO_EXPORT',
          triggerCondition: 'Configuring `aggregate-address` when components exist only in the IP RIB, or enabling `as-set` when one component carries community `NO_EXPORT`.',
          behavior: 'Without a BGP Loc-RIB component, the aggregate never originates; with `as-set`, the aggregate inherits `NO_EXPORT` from the component and stops advertising to every eBGP peer (see Part 4).',
          remediation: 'Ensure at least one component enters BGP via `network` or `redistribute`, and attach an `attribute-map` (`set community none`) to strip inherited communities.',
          relatedProtocol: 'BGP (Part 4)',
        },
        {
          title: 'BGP unsuppress-map Blocked by Outbound Neighbor Policy or Map Polarity Error',
          triggerCondition: 'Applying `neighbor <ip> unsuppress-map` alongside an outbound neighbor `route-map` denying specifics, or writing `deny` instead of `permit` inside `unsuppress-map` / EIGRP `leak-map`.',
          behavior: '`unsuppress-map` only releases suppressed prefixes back to candidate outbound processing, where an outbound neighbor `route-map` or `prefix-list` still drops them (see Part 4); reversed polarity leaks or suppresses the wrong subnets (see Parts 2 and 4).',
          remediation: 'Match leaked prefixes with `permit` in `unsuppress-map` or EIGRP `leak-map` (and `permit` in `suppress-map` only for prefixes to hide), and permit them in outbound neighbor policies.',
          relatedProtocol: 'BGP / EIGRP (Parts 2 & 4)',
        },
      ],
      keyTakeaways: [
        'Trace blackholes systematically across protocol tables (`show ip bgp` / `eigrp` / `ospf`), RIB (`AD 5` / `110` / `200` `Null0`), and CEF LPM.',
        'Always maintain an L3 peering path between dual-homed summarizing switches/ABRs and keep local loopbacks outside user summary blocks.',
        'Match OSPF `area range` to Type 1/2 intra-area prefixes and `summary-address` to Type 5/7 externals.',
        'Audit `attribute-map`, `suppress-map`, `unsuppress-map`, and outbound neighbor policies whenever BGP aggregates or leaked prefixes behave unexpectedly.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-sum-eigrp-leak',
      title: 'EIGRP Summary with Leak-Map',
      mode: 'Interface Config',
      syntax: 'ip summary-address eigrp <as> <net> <mask> [leak-map <route-map>]',
      purpose:
        'Advertise a /21 summary out an interface while selectively leaking one /24 prefix for optimal ingress routing.',
      exampleConfig: `ip prefix-list PL_LEAK_SUBNET seq 10 permit 10.10.2.0/24
!
route-map RM_EIGRP_LEAK permit 10
 match ip address prefix-list PL_LEAK_SUBNET
!
interface GigabitEthernet0/1
 ip summary-address eigrp 100 10.10.0.0 255.255.248.0 leak-map RM_EIGRP_LEAK`,
      sampleOutput: `R2# show ip route eigrp
D        10.10.0.0/21 [90/130816] via 10.0.12.1, 00:05:11, GigabitEthernet0/1
D        10.10.2.0/24 [90/130816] via 10.0.12.1, 00:05:11, GigabitEthernet0/1`,
      annotations: [
        {
          token: '10.10.0.0 255.255.248.0',
          explanation: 'Aggregates 10.10.0.0/24 through 10.10.7.0/24 into 10.10.0.0/21.',
        },
        {
          token: 'leak-map RM_EIGRP_LEAK',
          explanation: 'Permits 10.10.2.0/24 to be advertised alongside the /21 summary.',
        },
      ],
    },
    {
      id: 'cmd-sum-ospf-abr',
      title: 'OSPF ABR Inter-Area Summarization',
      mode: 'Router Config',
      syntax: 'area <source-area-id> range <net> <mask> [advertise | not-advertise] [cost <val>]',
      purpose:
        'Summarize intra-area prefixes at an ABR boundary into Area 0 (or suppress the range with not-advertise).',
      exampleConfig: `router ospf 1
 area 10 range 172.16.0.0 255.255.252.0`,
      sampleOutput: `R1# show ip route 172.16.0.0
Routing entry for 172.16.0.0/22
Known via "ospf 1", distance 110, metric 2, type intra area
Routing Descriptor Blocks:
* directly connected, via Null0`,
      annotations: [
        {
          token: 'area 10 range',
          explanation: 'Summarizes routes originating inside Area 10 before Type 3 LSA creation.',
        },
        {
          token: 'via Null0',
          explanation: 'Automatic discard route installed on the ABR to prevent forwarding loops.',
        },
      ],
    },
    {
      id: 'cmd-sum-bgp-aggregate',
      title: 'BGP Aggregate-Address with Summary-Only & AS-SET',
      mode: 'Router Config',
      syntax:
        'aggregate-address <net> <mask> [as-set] [summary-only] [suppress-map <rm>]',
      purpose:
        'Originate a BGP aggregate while suppressing specifics and retaining component ASNs.',
      exampleConfig: `router bgp 65001
 address-family ipv4 unicast
aggregate-address 198.51.100.0 255.255.252.0 as-set summary-only`,
      sampleOutput: `R1# show bgp ipv4 unicast
   Network          Next Hop            Metric LocPrf Weight Path
 s>  198.51.100.0/24  10.0.12.2                0             0 65002 i
 s>  198.51.101.0/24  10.0.13.2                0             0 65003 i
 *>  198.51.100.0/22  0.0.0.0                            32768 {65002,65003} i`,
      annotations: [
        {
          token: 's>',
          explanation: 'Indicates component routes are suppressed from outbound BGP updates.',
        },
        {
          token: '{65002,65003}',
          explanation: 'Unordered AS_SET generated by as-set for inter-AS loop prevention.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'eigrp-advanced',
      targetTitle: 'EIGRP Classic & Named Mode',
      relationship: 'interacts-with',
      explanation:
        'EIGRP summarization bounds DUAL Query scope: if a summarized subnet fails, the upstream neighbor responds immediately to any query or never receives one.',
      examScenario:
        'Mitigate Stuck in Active (SIA) events across a WAN link by configuring summary-address on the distribution router.',
    },
    {
      targetTopicId: 'ospf-advanced',
      targetTitle: 'OSPF v2 & v3 Advanced Operations',
      relationship: 'interacts-with',
      explanation:
        'OSPF area range on ABRs reduces Type 3 Summary LSA churn across Area 0 during access-layer link flaps.',
      examScenario:
        'Configure area 20 range ... not-advertise to filter an entire internal area block from entering Area 0.',
    },
    {
      targetTopicId: 'bgp-advanced',
      targetTitle: 'BGP Path Selection & Scaling',
      relationship: 'interacts-with',
      explanation:
        'BGP aggregate-address requires at least one valid component prefix in the BGP Loc-RIB and interacts with suppress-map/unsuppress-map for multihomed TE.',
      examScenario:
        'A BGP aggregate vanishes because the sole component network was withdrawn; traffic falls back to Null0 or drops.',
    },
  ],
  labGuide: {
    title: 'Implementing EIGRP, OSPF ABR, and BGP Aggregation with Leak Control',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Configure EIGRP manual summarization with a leak-map.',
      'Aggregate OSPF Area 10 routes at an ABR and verify the Null0 discard entry.',
      'Create a BGP summary-only aggregate with as-set and verify component suppression.',
    ],
    devices: [
      {
        name: 'R1',
        role: 'OSPF ABR & BGP Edge',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)'],
      },
      {
        name: 'R2',
        role: 'BGP Peer',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)'],
      },
      {
        name: 'R3',
        role: 'OSPF Area 10 Leaf',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.13.2/30)', 'Lo10-13 (172.16.0.1-3.1/24)'],
      },
      {
        name: 'R4',
        role: 'EIGRP Leaf',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.24.2/30)', 'Lo20-23 (10.10.0.1-3.1/24)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Summarize EIGRP on R4 Toward R2',
        instruction:
          'Summarize 10.10.0.0/24–10.10.3.0/24 into 10.10.0.0/22 on R4 Gi1 while leaking 10.10.2.0/24.',
        cliHint: 'ip summary-address eigrp 100 10.10.0.0 255.255.252.0 leak-map RM_LEAK',
        verificationCommand: 'show ip route eigrp',
        expectedResult: 'R2 receives 10.10.0.0/22 and 10.10.2.0/24 only.',
      },
      {
        stepNumber: 2,
        title: 'Summarize OSPF Area 10 on R1',
        instruction:
          'Configure area 10 range 172.16.0.0 255.255.252.0 under R1 OSPF 1.',
        verificationCommand: 'show ip route 172.16.0.0',
        expectedResult: 'R1 installs 172.16.0.0/22 via Null0 and advertises a single Type 3 LSA to Area 0.',
      },
      {
        stepNumber: 3,
        title: 'Verify BGP Suppression',
        instruction:
          'Aggregate component BGP prefixes on R1 using aggregate-address with summary-only and check R2 BGP table.',
        verificationCommand: 'show bgp ipv4 unicast',
        expectedResult: 'R1 marks specifics with s> and R2 receives only the aggregate.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'After configuring area 10 range on an OSPF router, specific /24 LSAs still flood into Area 0.',
        rootCause:
          'The prefixes were redistributed into Area 10 as Type 5/7 external LSAs rather than intra-area Type 1/2 routes; area range only aggregates Type 1/2 routes.',
        fix: 'Use summary-address on the ASBR/translator for external routes or advertise interfaces natively in Area 10.',
      },
      {
        symptom:
          'BGP fails to advertise the configured aggregate-address.',
        rootCause:
          'No component prefix matching the aggregate range exists in the local BGP table (show bgp ipv4 unicast).',
        fix: 'Inject at least one component prefix into BGP via network or redistribute.',
      },
    ],
  },
};
