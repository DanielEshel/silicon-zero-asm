import type { Topic } from '@/types/curriculum';

export const loopPreventionTopic: Topic = {
  id: 'loop-prevention',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.3',
  title: 'Loop Prevention Mechanisms',
  subtitle: 'IPv4 TTL, uRPF, Split Horizon, DUAL, OSPF Area Rules, BGP Loop Checks, Route Tags & AD Tuning',
  summary:
    'Master data-plane and control-plane loop prevention from packet headers upward: IPv4 TTL and uRPF forwarding checks, distance-vector split horizon and EIGRP DUAL, OSPF Area 0 and MPLS DN-bit rules, BGP AS_PATH, Route Reflector, and SoO attributes, multi-ASBR route tagging and AD tuning, and systematic loop troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 60,
  protocolTags: ['Redistribution', 'Routing', 'OSPF', 'EIGRP', 'BGP'],
  rfcReferences: ['RFC 791', 'RFC 2328', 'RFC 3101', 'RFC 4271', 'RFC 4360', 'RFC 4456', 'RFC 4576', 'RFC 7868'],
  officialDocs: [
    {
      title: 'Redistributing Routing Protocols (Loop Prevention & Filtering)',
      source: 'Cisco TechNote',
      url: 'https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/8606-redist.html',
      note: 'Covers route-tagging, distribute-lists, and AD tuning to prevent redistribution loops.',
    },
    {
      title: 'RFC 2328 — OSPF Version 2 (Area 0 Topology & AS-External LSA Format)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2328',
      note: 'Defines Type-5 LSA External Route Tag (32-bit) and inter-area loop prevention rules.',
    },
    {
      title: 'RFC 4271 — A Border Gateway Protocol 4 (BGP-4 AS_PATH & iBGP Rules)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4271',
      note: 'Specifies AS_PATH loop detection and iBGP intra-AS non-readvertisement.',
    },
    {
      title: 'RFC 7868 — Cisco Enhanced Interior Gateway Routing Protocol (EIGRP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7868',
      note: 'Documents DUAL Feasibility Condition, Split Horizon, and Stuck-In-Active timers.',
    },
    {
      title: 'RFC 4456 — BGP Route Reflection: An Alternative to Full Mesh Internal BGP (IBGP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4456',
      note: 'Defines ORIGINATOR_ID and CLUSTER_LIST attributes for Route Reflector loop prevention.',
    },
    {
      title: 'RFC 4576 — Using a Link State Advertisement (LSA) Options Bit to Prevent Looping in BGP/MPLS IP VPNs',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4576',
      note: 'Specifies the OSPF Down-bit (DN) and VPN Route Tag for MPLS PE-CE loop suppression.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Dual Redistribution ASBRs (Core Routers / L3 Switches)',
      roleInDomain: 'Bridge EIGRP and OSPF domains simultaneously; primary point where routing loops originate.',
      protocolExchange: 'Stamps 32-bit route tags inside OSPF Type 5/7 LSAs and EIGRP external TLVs while filtering re-entry.',
      failureImpact: 'Without symmetric tags and AD boundaries, prefixes continuously bounce between OSPF (AD 110) and EIGRP (AD 170), causing packet TTL expiry.',
    },
    {
      equipmentType: 'DMVPN Hub Router (Catalyst 8000 / ISR 4000)',
      roleInDomain: 'Terminates multipoint GRE Tunnel0 facing dozens or hundreds of branch spokes.',
      protocolExchange: 'Runs EIGRP (no ip split-horizon eigrp) or OSPF (point-to-multipoint) to relay spoke prefixes across Tunnel0.',
      failureImpact: 'Default split horizon silently suppresses spoke-to-spoke routing; disabling split horizon without route summarization/stub risks DUAL SIA loops.',
    },
    {
      equipmentType: 'MPLS L3VPN PE Router (ASR 1000 / NCS)',
      roleInDomain: 'Interconnects dual-homed CE sites via OSPF or BGP to MP-BGP VPNv4 core.',
      protocolExchange: 'Sets OSPF DN-bit (0x80) and Domain Route Tag on PE->CE LSAs, or BGP Site of Origin (SoO) extended community.',
      failureImpact: 'If a backdoor link exists between dual-homed CEs without DN-bit or SoO checks, CE2 advertises PE1 routes back to PE2, creating a PE-CE-PE loop.',
    },
  ],
  prerequisites: ['ad-route-selection'],
  relatedTopicIds: [
    'route-redistribution',
    'ad-route-selection',
    'eigrp-advanced',
    'ospf-advanced',
    'bgp-advanced',
  ],
  sections: [
    {
      id: 'loop-prevention-s1',
      heading: 'Why Loops Form & Data-Plane Safeguards',
      summary: 'Distinguish control-plane routing loops from convergence micro-loops, trace IPv4 TTL and IPv6 Hop Limit decrementing, and apply uRPF source checks.',
      content: [
        'Routing loops occur when forwarding tables across two or more routers form a closed cycle for a destination prefix, exhausting link bandwidth and router resources. This part explains why control-plane loops arise across protocol boundaries and inspects the Layer 3 data-plane mechanisms—IPv4 `TTL`, IPv6 `Hop Limit`, and `uRPF`—that limit packet circulation.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s1-l1',
          heading: 'Control-Plane Loops, Micro-Loops & Protocol Boundaries',
          summary: 'Understand why routing loops form during asynchronous convergence and across protocol redistribution boundaries.',
          content: [
            'A routing loop forms whenever Router A believes the shortest path to a destination transits Router B, while Router B simultaneously points back to Router A. Left unchecked, packets bounce between their forwarding engines at line rate until their Layer 3 lifetime expires or interface queues overflow.',
            'Control-plane loops fall into two operational categories. Transient micro-loops appear briefly during single-protocol convergence when upstream routers install a recalculated DUAL (Part 2) or SPF (Part 3) path before downstream peers finish updating their FIBs. Permanent loops arise when misconfiguration or multi-protocol redistribution removes loop-prevention state.',
            'Every dynamic routing protocol enforces native loop-prevention safeguards inside its own domain: distance-vector split horizon and DUAL (Part 2), OSPF area-hierarchy rules (Part 3), and BGP `AS_PATH` or Route Reflector attributes (Part 4). Once a route crosses a redistribution boundary (Part 5), the originating protocol’s metadata is stripped, allowing persistent feedback unless explicit tags, filters, or administrative distance boundaries are configured.',
          ],
          comparisonTable: {
            headers: ['Loop Class', 'Typical Duration', 'Primary Cause', 'Primary Mitigation'],
            rows: [
              ['Transient micro-loop', 'Milliseconds to seconds', 'Asynchronous FIB updates during IGP topology recalculation', 'Fast IGP convergence, `TTL`/`Hop Limit` expiry'],
              ['Single-protocol misconfiguration', 'Permanent until fixed', 'Partitioned OSPF Area 0, duplicated `CLUSTER_ID`, disabled loop checks', 'Restore Area 0 continuity, unique `CLUSTER_ID`, `SoO`/`DN` bit (Parts 3–4)'],
              ['Mutual redistribution loop', 'Permanent oscillation or churn', 'Two or more ASBRs re-injecting external routes across protocols', 'Symmetric route tags, prefix filtering, AD tuning (Part 5)'],
            ],
          },
          keyTakeaways: [
            'Transient micro-loops end automatically once all routers finish FIB convergence; permanent loops require policy or topology fixes.',
            'Native loop-prevention mechanisms operate strictly within a single routing protocol domain.',
            'Redistribution strips protocol-specific loop metadata (`RD`/`FD` in Part 2, OSPF area structure in Part 3, and BGP `AS_PATH` in Part 4), requiring cross-domain controls (Part 5).',
          ],
        },
        {
          id: 'loop-prevention-s1-l2',
          heading: 'IPv4 TTL & IPv6 Hop Limit (Data-Plane Last Resort)',
          summary: 'Follow how routers decrement the 8-bit TTL or Hop Limit field, recompute the IPv4 header checksum, and emit ICMP Time Exceeded at zero.',
          content: [
            'Because transient micro-loops and broken routing configurations still happen, IP provides an 8-bit hop counter—`Time to Live` (`TTL`, RFC 791) in IPv4 and `Hop Limit` (RFC 8200) in IPv6—as a data-plane safety net. It never prevents a routing loop from forming, but caps how many Layer 3 hops a looping packet can traverse.',
            'Every router on the forwarding path treats `TTL` identically before pushing the packet onto an egress interface. Once the counter reaches zero, the forwarding engine drops the packet rather than letting it loop indefinitely and notifies the sender with an ICMP error message.',
          ],
          sequence: [
            {
              label: 'Receive & Validate Header',
              detail: 'The ingress router verifies the IPv4 `Header Checksum`, inspects `TTL`, and looks up the `Destination IP Address` in CEF.',
            },
            {
              label: 'Decrement TTL by One',
              detail: 'If the destination is not a local router IP, CEF decrements the 8-bit `TTL` field (`Byte 8`) by `1` (or `Hop Limit` at `Byte 7` in IPv6).',
            },
            {
              label: 'Drop at Zero & Notify',
              detail: 'If the decremented value equals `0`, the router discards the packet and sends ICMP `Time Exceeded` (`Type 11, Code 0` in IPv4; ICMPv6 `Type 3, Code 0`) back to the source.',
            },
            {
              label: 'Recompute Checksum & Forward',
              detail: 'If `TTL >= 1`, an IPv4 router updates the 16-bit `Header Checksum` (`Bytes 10–11`) via incremental RFC 1624 arithmetic and transmits the frame (IPv6 has no header checksum).',
            },
          ],
          headerDiagrams: [
            {
              id: 'loop-ipv4-ttl-header',
              title: 'IPv4 Header & Time to Live (TTL) Field (RFC 791)',
              subtitle: '20-byte base IPv4 header showing the 8-bit TTL counter (Byte 8) and 16-bit Header Checksum updated at each Layer 3 hop',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 Header (20 B fixed)',
              ],
              totalOverheadBytes: '20 bytes (base IPv4 header without options)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '4',
                  description: 'IP version number (`4` for IPv4).',
                  colorTone: 'zinc',
                },
                {
                  name: 'IHL (Header Length)',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '5 (20 bytes)',
                  description: 'Header length in 32-bit words (minimum `5`, representing 20 bytes).',
                  colorTone: 'zinc',
                },
                {
                  name: 'DSCP / ECN',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x00',
                  description: 'Differentiated Services Code Point (6 bits) and Explicit Congestion Notification (2 bits).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Total Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '84',
                  description: 'Total IPv4 datagram size in bytes including header and payload (up to 65535).',
                  colorTone: 'blue',
                },
                {
                  name: 'Identification',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x1a2b',
                  description: 'Datagram identifier used to reassemble IPv4 fragments.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags (R / DF / MF)',
                  bits: '3 bits',
                  offset: 'Byte 6, bits 0–2',
                  valueExample: '010 (DF=1)',
                  description: 'Fragmentation control bits: Reserved (`0`), Don’t Fragment (`DF`), and More Fragments (`MF`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Byte 6 bit 3 – Byte 7',
                  valueExample: '0',
                  description: 'Offset of this fragment relative to the original payload in 8-byte units.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Time to Live (TTL)',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '64 -> 63',
                  description: 'Maximum remaining Layer 3 hops (`0–255`). Decremented by `1` per routed hop; reaching `0` triggers packet drop and ICMP `Type 11, Code 0` (`Time Exceeded`).',
                  colorTone: 'rose',
                },
                {
                  name: 'Protocol',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '6 (TCP) / 89 (OSPF)',
                  description: 'Upper-layer protocol carried in the IPv4 payload (e.g., `6` TCP, `17` UDP, `88` EIGRP, `89` OSPF).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Header Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0x4c9e',
                  description: '16-bit one’s-complement checksum covering only the IPv4 header. Must be recomputed at every hop because `TTL` changes.',
                  colorTone: 'amber',
                },
                {
                  name: 'Source IP Address',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '10.1.10.50',
                  description: 'Originating host IPv4 address; inspected by `uRPF` (next lesson) and used as the destination for ICMP `Time Exceeded` replies.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination IP Address',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '172.16.40.10',
                  description: 'Target IPv4 address used for Longest-Prefix Match forwarding in CEF.',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Why TTL Expiry Still Causes High CPU and Saturation',
            body: 'Even though `TTL` guarantees a looping packet drops within `255` hops, a `1`-Gbps traffic flow entering with `TTL=255` and circulating across a `2`-hop loop traverses each link up to `128` times before `TTL` expires and floods router CPUs with ICMP `Time Exceeded` generation.',
          },
          keyTakeaways: [
            'IPv4 `TTL` (`Byte 8`) and IPv6 `Hop Limit` (`Byte 7`) cap packet lifetime at `255` hops but do not stop control-plane loops.',
            'Every Layer 3 hop decrements `TTL` by `1`, recomputes the IPv4 `Header Checksum`, and drops packets reaching `0`.',
            'Traceroute relies on `TTL=1, 2, 3...` expiration and ICMP `Time Exceeded` responses to map each Layer 3 hop along a path.',
          ],
        },
        {
          id: 'loop-prevention-s1-l3',
          heading: 'Unicast Reverse Path Forwarding (uRPF) in the Data Plane',
          summary: 'Apply strict and loose Unicast RPF checks against the CEF FIB to discard spoofed or abnormally looping ingress traffic.',
          content: [
            'While `TTL` limits how long a packet circulates, Unicast Reverse Path Forwarding (`uRPF`, RFC 3704) verifies whether a packet arrived on a plausible path before forwarding it. Configured per interface with `ip verify unicast source reachable-via {rx | any}`, `uRPF` reads the `Source IP Address` (`Bytes 12–15` of the IPv4 header) and queries the local CEF FIB.',
            'In `Strict` mode (`reachable-via rx`), CEF must hold an active non-`Null0` route back to the source IP whose egress interface matches the exact interface on which the packet arrived. In `Loose` mode (`reachable-via any`), CEF checks that the source IP is reachable via any active non-`Null0` path. By default both modes ignore `0.0.0.0/0` unless `allow-default` is appended.',
            'On Cisco IOS-XE, `uRPF` requires IP CEF to be active globally. Strict `uRPF` suits single-homed customer access ports, whereas multi-homed enterprise or ISP links with asymmetric ingress and egress routing must use Loose `uRPF`—otherwise legitimate return packets arriving on a backup link are silently dropped (Part 6).',
          ],
          comparisonTable: {
            headers: ['uRPF Mode', 'IOS-XE Interface Command', 'CEF Verification Rule', 'Recommended Deployment'],
            rows: [
              ['`Strict`', '`ip verify unicast source reachable-via rx`', 'Source IP must resolve in FIB via the exact ingress interface', 'Single-homed stub/access interfaces with symmetric paths'],
              ['`Loose`', '`ip verify unicast source reachable-via any`', 'Source IP must resolve in FIB via any active non-`Null0` path', 'Dual-homed WAN/ISP edges where asymmetric routing occurs'],
              ['`Allow-Default`', '`... reachable-via {rx | any} allow-default`', 'Permits `0.0.0.0/0` in the FIB to satisfy the source check (still subject to ingress-interface match in Strict mode)', 'Stub routers holding only a default route toward the core'],
              ['`ACL Exception`', '`... <acl-name>`', 'Drops matching `uRPF` failures are tested against `<acl-name>`; `permit` passes', 'Exempt specific asymmetric source subnets (e.g., `198.51.100.0/24`)'],
            ],
          },
          keyTakeaways: [
            '`uRPF` validates the packet `Source IP Address` against the local CEF FIB before forwarding.',
            'Strict `uRPF` (`rx`) requires path symmetry; Loose `uRPF` (`any`) accepts any reachable FIB entry.',
            'Never deploy Strict `uRPF` on asymmetrically routed multi-homed interfaces without an ACL exception (Part 6).',
          ],
        },
      ],
      keyTakeaways: [
        'Control-plane loops stem from asynchronous convergence micro-loops, single-protocol misconfigurations, or stripped metadata at redistribution boundaries.',
        'IPv4 `TTL` (`Byte 8`) and IPv6 `Hop Limit` (`Byte 7`) bound forwarding loops to at most `255` hops and emit ICMP `Time Exceeded` at `0`.',
        'Strict (`rx`) and Loose (`any`) `uRPF` check `Source IP Address` reachability in CEF to discard spoofed or asymmetrically looped packets.',
      ],
    },
    {
      id: 'loop-prevention-s2',
      heading: 'Distance-Vector Mechanisms & EIGRP DUAL',
      summary: 'Examine split horizon, poison reverse, route poisoning, hold-down timers, hop ceilings, and EIGRP DUAL loop-free convergence.',
      content: [
        'Distance-vector protocols advertise destination reachability and metric vectors learned from neighbors rather than building a shared topology map. Because routers lack global topology visibility, they rely on interface advertisement rules, route poisoning, hold-down timers, and—in EIGRP—DUAL mathematical invariants to prevent counting-to-infinity loops.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s2-l1',
          heading: 'Split Horizon & Poison Reverse',
          summary: 'Contrast simple split horizon with poison reverse and understand why hub-and-spoke overlays and multi-ASBR links break split horizon.',
          content: [
            'Distance-vector protocols risk immediate two-router routing loops when Router B advertises a subnet learned from Router A back toward Router A if Router A’s direct link fails. Split horizon stops this feedback by suppressing route advertisements back out the exact interface through which the current best path was learned.',
            'Poison reverse strengthens split horizon by transmitting the route back out the learning interface with an infinite metric (`16` hops in RIP; unreachable delay in EIGRP) instead of omitting it silently. Poison reverse immediately removes any ambiguity when a peer still holds stale state, at the cost of larger periodic or triggered updates.',
            'On Cisco IOS-XE, split horizon is enabled by default on Ethernet, serial, and GRE/mGRE tunnel interfaces in EIGRP (with legacy physical Frame Relay interfaces being the historical default-off exception). Because split horizon operates strictly per protocol process on individual interfaces, it provides zero protection across dual ASBRs performing mutual redistribution (Part 5), and it must be disabled manually (`no ip split-horizon eigrp <as>`) on DMVPN hub `Tunnel0` interfaces so spokes learn peer-spoke subnets.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Why Split Horizon Fails Across Two-Way Redistribution ASBRs',
            body: 'Split horizon checks only the ingress and egress interfaces of a single routing process. When ASBR1 redistributes an OSPF route into EIGRP and ASBR2 learns it via EIGRP on a different interface or re-injects it from OSPF, neither interface check sees cross-protocol origin, allowing feedback loops unless tags or filters are applied (Part 5).',
          },
          keyTakeaways: [
            'Simple split horizon omits routes out the interface where they were learned; poison reverse advertises them back with an infinite metric.',
            'EIGRP enables split horizon by default on DMVPN `Tunnel0` interfaces; disable it with `no ip split-horizon eigrp <as>` on the hub.',
            'Split horizon has no cross-protocol visibility and cannot prevent multi-ASBR mutual redistribution loops.',
          ],
        },
        {
          id: 'loop-prevention-s2-l2',
          heading: 'Route Poisoning, Hold-Down Timers & Hop-Count Ceilings',
          summary: 'Trace how classic distance-vector protocols poison failed paths, suppress stale updates via hold-down, and bound counting-to-infinity.',
          content: [
            'When a directly connected or next-hop subnet fails in classic distance-vector protocols such as RIPv2 (RFC 2453), split horizon alone cannot stop three-node or multi-path counting-to-infinity loops if another neighbor still advertises an outdated hop count. Classic distance-vector designs combine route poisoning, hold-down timers, and a hard hop-count ceiling to force convergence.',
            'Rather than waiting for periodic timers to expire, the router detecting the failure immediately poisons the route and relies on downstream hold-down timers to ignore premature alternative advertisements until every neighbor learns of the outage.',
          ],
          sequence: [
            {
              label: 'Detect Failure & Poison Route',
              detail: 'When a link goes down, the detecting router marks the prefix metric as infinite (`16` hops in RIP) and sends a triggered update immediately.',
            },
            {
              label: 'Enter Hold-Down State',
              detail: 'Neighbors receiving the poisoned metric start a hold-down timer (`180` seconds default on Cisco IOS-XE RIP) and ignore equal or worse metric advertisements for that subnet.',
            },
            {
              label: 'Send Poison Reverse Reply',
              detail: 'Receiving neighbors echo the infinite metric (`16`) back toward the sender so the poisoned state is confirmed across the link.',
            },
            {
              label: 'Expire Hold-Down or Hit Hop Limit',
              detail: 'After the hold-down timer expires, valid alternative paths are accepted; if a transient loop still increments metrics, RIP’s maximum hop ceiling (`15` valid, `16` unreachable) terminates counting-to-infinity.',
            },
          ],
          comparisonTable: {
            headers: ['Mechanism', 'Trigger Event', 'Action Taken', 'Trade-Off / Limit'],
            rows: [
              ['`Split Horizon`', 'Normal route advertisement', 'Suppresses prefix out the learning interface', 'Blocks spoke-to-spoke routing on hub-and-spoke overlays'],
              ['`Poison Reverse`', 'Normal or triggered update', 'Advertises prefix out learning interface with infinite metric', 'Overrides split horizon at cost of larger updates'],
              ['`Route Poisoning`', 'Interface or peer failure', 'Sets failing prefix metric to infinity (`16` in RIP) immediately', 'Requires reliable triggered flood or hold-down safety'],
              ['`Hold-Down Timer`', 'Receipt of poisoned/worse route', 'Freezes route acceptance (`180`s RIP default) to block stale loops', 'Slows legitimate failover when backup paths actually exist'],
              ['`Hop-Count Ceiling`', 'Path metric accumulation', 'Drops routes reaching `16` hops in RIP (`15` maximum valid)', 'Restricts network diameter to `15` routers'],
            ],
          },
          keyTakeaways: [
            'Route poisoning sets a failed prefix to infinite metric (`16` in RIP) immediately via triggered updates.',
            'Hold-down timers (`180` seconds default in Cisco IOS-XE RIP) reject equal or worse metric updates during convergence.',
            'RIP caps valid hop count at `15` (`16` unreachable) to stop slow counting-to-infinity loops.',
          ],
        },
        {
          id: 'loop-prevention-s2-l3',
          heading: 'EIGRP DUAL: Feasibility Condition & Infinite Metric',
          summary: 'Understand how EIGRP guarantees loop-free topologies via Reported Distance, Feasible Distance, and infinite-metric Query poisoning.',
          content: [
            'EIGRP (RFC 7868) eliminates slow hold-down timers by running the Diffusing Update Algorithm (`DUAL`). Instead of freezing route changes blindly, DUAL maintains mathematical loop-freedom at every instant using two values stored in the topology table: `Feasible Distance` (`FD`), the lowest total metric computed since the route last left `Active` state, and `Reported Distance` (`RD`), the neighbor’s own advertised metric to that destination.',
            'A non-successor neighbor qualifies as a `Feasible Successor` (`FS`) only if it satisfies the Feasibility Condition: its `RD` is strictly less than the local router’s current `FD` (`RD < FD`). Because the neighbor’s distance to the destination is strictly shorter than the local router’s best historical distance, that neighbor’s path cannot possibly loop back through the local router.',
            'If the primary `Successor` fails and no `FS` exists in the topology table, the prefix transitions from `Passive` to `Active` state. The router sets its local distance to the infinite unreachable metric (`Delay = 0xFFFFFFFF` in Classic TLVs, Part 5, or unreachable wide-metric encoding) in `Query` packets sent to all peers—forcing distributed loop-free synchronization via `Reply` messages before choosing a new path.',
          ],
          sequence: [
            {
              label: 'Evaluate Feasibility Condition',
              detail: 'Check `RD < FD` for backup paths in the EIGRP topology table; if a `Feasible Successor` exists, fail over locally in `Passive` state with zero `Query` traffic.',
            },
            {
              label: 'Transition to Active & Poison Metric',
              detail: 'With no `FS`, mark the prefix `Active`, set the advertised `Delay` to `0xFFFFFFFF` (infinite metric) in `Update`/`Query` messages, and send `Query` to all non-split-horizon peers.',
            },
            {
              label: 'Await Replies & SIA Protection',
              detail: 'Hold the route `Active` until every peer returns a `Reply`. On Cisco IOS-XE, the default `Active` timer is `3` minutes (`180`s), with an `SIA-Query` sent at `90` seconds (`50%`).',
            },
            {
              label: 'Install New Successor & Reset FD',
              detail: 'Once all `Reply` messages arrive, select the lowest-metric valid neighbor as `Successor`, reset `FD` to the new total metric, and return the route to `Passive`.',
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'Why Disabling Split Horizon on a DMVPN Hub Remains Loop-Free',
            body: 'Disabling split horizon (`no ip split-horizon eigrp <as>`) on a DMVPN hub `Tunnel0` interface allows Spoke1 prefixes to reflect back out `Tunnel0` to Spoke2. Even with split horizon disabled, permanent loops cannot form because DUAL enforces the Feasibility Condition (`RD < FD`) and `Active` Query/Reply synchronization across all spokes.',
          },
          keyTakeaways: [
            'The Feasibility Condition (`RD < FD` strictly) guarantees a backup `Feasible Successor` cannot loop back through the local router.',
            'When no `FS` exists, DUAL marks the route `Active`, signals infinite metric (`Delay = 0xFFFFFFFF`), and waits for `Reply` packets from all queried neighbors.',
            'DUAL keeps DMVPN hubs loop-free even when `no ip split-horizon eigrp <as>` is configured on `Tunnel0`.',
          ],
        },
      ],
      keyTakeaways: [
        'Split horizon and poison reverse prevent immediate two-hop distance-vector loops per interface, but have no cross-protocol visibility.',
        'Classic distance-vector protocols rely on route poisoning, `180`-second hold-down timers, and a `15`-hop limit to bound convergence loops.',
        'EIGRP DUAL replaces hold-down timers with the Feasibility Condition (`RD < FD`) and infinite-metric diffusing `Query`/`Reply` computation.',
      ],
    },
    {
      id: 'loop-prevention-s3',
      heading: 'Link-State Loop Prevention: OSPF Area Rules & MPLS DN-Bit',
      summary: 'Examine OSPF Area 0 topology constraints, ABR Type-3 and NSSA Type-7 translation rules, and MPLS PE-CE DN-bit and domain-tag safeguards.',
      content: [
        'Within a single OSPF area, routers prevent loops by synchronizing an identical Link-State Database (`LSDB`) and running Dijkstra SPF independently. Across area boundaries and MPLS VPN superbackbones, however, OSPF exchanges summarized distance-vector-style LSAs and must enforce strict Area `0` transit rules, NSSA translator elections, and `DN`-bit checks to stop inter-area and PE-CE-PE loops.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s3-l1',
          heading: 'OSPF Area 0 Backbone Rule & ABR Type-3 Loop Prevention',
          summary: 'Understand why inter-area traffic must transit Area 0 and how ABRs reject Type-3 Summary LSAs arriving from non-backbone areas.',
          content: [
            'Inside one OSPF area, flooding Type 1 Router LSAs and Type 2 Network LSAs gives every router the exact same topology graph, making persistent intra-area routing loops impossible once SPF finishes. Between areas, however, Area Border Routers (`ABR`s) replace full topology details with Type 3 Network Summary LSAs—converting inter-area routing into a distance-vector exchange.',
            'To prevent inter-area Type 3 routing loops, RFC 2328 enforces a strict two-tier hub-and-spoke hierarchy around backbone Area `0` (`0.0.0.0`). Every non-backbone area must connect directly to Area `0` (physically or via a virtual link), and an `ABR` only originates Type 3 summaries between Area `0` and attached non-backbone areas—never directly from one non-backbone area into another.',
            'Under RFC 2328 Section 16.2, an `ABR` holding at least one active Area `0` adjacency ignores Type 3 Summary LSAs received via a non-backbone area during inter-area route calculation. This rule prevents two ABRs attached to the same non-backbone area (such as Area `1`) from feeding an Area `0` summary through Area `1` and back into Area `0` in a routing loop.',
          ],
          comparisonTable: {
            headers: ['OSPF Scope', 'Loop-Prevention Rule', 'What Breaks When Violated'],
            rows: [
              ['Intra-area (`Type 1`/`Type 2`)', 'Identical area `LSDB` + independent Dijkstra SPF', 'Duplicate Router IDs cause continuous LSA self-origination churn'],
              ['Inter-area (`Type 3` Summary)', 'All non-backbone areas connect to Area `0`; ABRs ignore non-backbone `Type 3` LSAs', 'Discontiguous Area `0` or an ABR without an active Area `0` link creates blackholes (Part 6)'],
              ['Virtual link (`Area 0` tunnel)', 'Must traverse a standard non-stub, non-NSSA transit area using peer ABR RID', 'Configuring a Stub or NSSA transit area prevents virtual-link adjacency'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'IOS-XE ABR Definition Requires Active Area 0 Attachment',
            body: 'On Cisco IOS-XE, a router sets the `B` (border) bit and generates Type 3 Summary LSAs only when it holds at least one interface in Area `0` (whose state is not down) and one interface in a non-backbone area. Connecting Area `1` and Area `2` without Area `0` leaves both areas isolated.',
          },
          keyTakeaways: [
            'Intra-area OSPF avoids loops via identical `LSDB` topology graphs; inter-area OSPF relies on a loop-free Area `0` hub-and-spoke tree.',
            'An `ABR` with an active Area `0` adjacency ignores Type 3 Summary LSAs received across a non-backbone area.',
            'Because Type 3 LSAs behave like distance-vector summaries, breaking Area `0` connectivity causes silent blackholes (Part 6).',
          ],
        },
        {
          id: 'loop-prevention-s3-l2',
          heading: 'NSSA Type-7 P-Bit & Single-Translator Election Rules',
          summary: 'Follow how RFC 3101 elects a single NSSA translator ABR and uses the Propagate (P) bit to stop Type-7-to-Type-5 translation loops.',
          content: [
            'Not-So-Stubby Areas (`NSSA`s, RFC 3101) block Type 5 AS-External LSAs from entering from Area `0` while permitting an internal ASBR to inject redistributed external routes as Type 7 NSSA External LSAs (`N1`/`N2`). When two ABRs connect an NSSA to Area `0`, translating those Type 7 LSAs into Area `0` Type 5 LSAs introduces a risk of duplicate flooding and translation loops.',
            'RFC 3101 prevents translation loops with two mechanisms: single-translator election and the `P` (Propagate) bit (`Byte 2, bit 4`, `0x08`) inside the LSA Header `Options` field (Lesson 3). Only the elected translator ABR converts eligible Type 7 LSAs into Type 5 LSAs for Area `0`, preventing both ABRs from flooding competing translations.',
          ],
          sequence: [
            {
              label: 'Originate Type 7 with P-Bit',
              detail: 'An internal NSSA ASBR injects external prefixes as Type 7 LSAs flooded inside the NSSA with the `P`-bit set (`1`) so they can cross into Area `0`.',
            },
            {
              label: 'Elect Highest-RID Translator ABR',
              detail: 'Multiple NSSA ABRs elect a single translator based on highest OSPF `Router ID` (unless an operator overrides election with `area <id> nssa translate type7 always`).',
            },
            {
              label: 'Clear P-Bit on Dual ABR/ASBRs',
              detail: 'If an NSSA ABR is itself the ASBR originating the external route, Cisco IOS-XE injects the Type 5 LSA directly into Area `0` and clears `P=0` on the Type 7 LSA inside the NSSA so the peer ABR does not re-translate it.',
            },
            {
              label: 'Preserve Forwarding Address & Tag',
              detail: 'The elected translator generates the Area `0` Type 5 LSA preserving the 32-bit `External Route Tag` (Part 5) and carrying a non-zero `Forwarding Address` (unless `suppress-fa` is configured).',
            },
          ],
          keyTakeaways: [
            'Only the single highest-RID NSSA ABR translates Type 7 LSAs into Area `0` Type 5 LSAs by default.',
            'Only Type 7 LSAs with `P=1` in the LSA Header `Options` byte (`0x08`) are translated into Type 5 LSAs.',
            'An NSSA ABR acting also as ASBR clears `P=0` on its Type 7 LSAs to prevent redundant or looped translation by sibling ABRs.',
          ],
        },
        {
          id: 'loop-prevention-s3-l3',
          heading: 'MPLS OSPF PE-CE Loop Prevention: DN-Bit & Domain Route Tag',
          summary: 'Inspect the 20-byte OSPF LSA Header and Options byte to see how the DN-bit and VPN Domain Route Tag stop PE-CE-PE loops.',
          content: [
            'In MPLS Layer 3 VPNs (RFC 4577), the MP-BGP provider backbone acts as an OSPF superbackbone sitting above Area `0`. When a customer site is dual-homed to `PE1` and `PE2` (especially when an intra-site or backdoor OSPF link connects `CE1` and `CE2`), routes redistributed from MP-BGP into OSPF by `PE1` could be flooded across the customer site to `PE2` and re-imported into MP-BGP—forming a PE-CE-PE loop.',
            'RFC 4576 prevents this loop using the `DN` (Down) bit (`Byte 2, bit 0`, `0x80`) in the 20-byte LSA Header `Options` field. Whenever a PE originates a Type 3, Type 5, or Type 7 LSA from MP-BGP toward a CE, it sets `DN=1`; any PE receiving an LSA with `DN=1` skips that LSA during SPF and never re-imports it into MP-BGP.',
            'For Type 5 and Type 7 LSAs traversing legacy CEs that might not preserve the `DN` bit, Cisco IOS-XE PEs also stamp a 32-bit VPN Route Tag (`0xD0000000 + 16-bit BGP ASN`, or an explicit `domain-tag`) into the `External Route Tag` field (Part 5). Note that non-PE VRF-Lite CE routers running `router ospf <pid> vrf <name>` inherit these PE `DN`-bit checks by default unless configured with `capability vrf-lite` (Part 6).',
          ],
          headerDiagrams: [
            {
              id: 'loop-ospf-lsa-options',
              title: 'OSPFv2 LSA Header & Loop-Prevention Options Byte (RFC 2328 / 3101 / 4576)',
              subtitle: '20-byte LSA header highlighting every flag of the Options byte (Byte 2), including DN-bit (0x80) and N/P-bit (0x08)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU LSA Count (4 B)',
                'OSPFv2 LSA Header (20 B, Options Byte 2)',
              ],
              totalOverheadBytes: '20 bytes (OSPFv2 LSA Header)',
              fields: [
                {
                  name: 'LS Age',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '42',
                  description: 'Seconds since LSA origination (`0–3600`); high bit (`0x8000`) marks DoNotAge; `3600` triggers MaxAge flush.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: DN (Down)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 0 (0x80)',
                  valueExample: '1 (PE->CE)',
                  description: 'Down bit (RFC 4576). Set to `1` by MPLS VPN PE routers on Type 3, 5, and 7 LSAs sent toward CEs; receiving PEs ignore any LSA with `DN=1` to stop PE-CE-PE loops.',
                  colorTone: 'rose',
                },
                {
                  name: 'Options: O (Opaque)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 1 (0x40)',
                  valueExample: '0',
                  description: 'Opaque LSA capability bit (RFC 5250) indicating support for Type 9, 10, and 11 LSAs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: DC (Demand)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 2 (0x20)',
                  valueExample: '0',
                  description: 'Demand Circuit capability bit (RFC 1793) supporting DoNotAge LSAs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: EA (Ext Attr)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 3 (0x10)',
                  valueExample: '0',
                  description: 'Historical External-Attributes capability bit (RFC 1745); always `0` in modern IOS-XE.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: N/P (Propagate)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 4 (0x08)',
                  valueExample: '1 (Type 7)',
                  description: 'Propagate (`P`) bit in Type 7 NSSA LSAs (RFC 3101). `P=1` directs the elected NSSA translator ABR to convert Type 7 into Area `0` Type 5; `P=0` suppresses translation.',
                  colorTone: 'amber',
                },
                {
                  name: 'Options: MC (Multicast)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 5 (0x04)',
                  valueExample: '0',
                  description: 'Legacy MOSPF capability bit (RFC 1584); set to `0` on IOS-XE.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options: E (External)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 6 (0x02)',
                  valueExample: '1 (Standard)',
                  description: 'AS-External flooding capability (`1` in standard/Area 0 LSAs, `0` in Stub/NSSA areas).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Options: MT (Multi-Topo)',
                  bits: '1 bit',
                  offset: 'Byte 2, bit 7 (0x01)',
                  valueExample: '0',
                  description: 'Multi-Topology OSPF capability bit (RFC 4915).',
                  colorTone: 'zinc',
                },
                {
                  name: 'LS Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '3, 5, or 7',
                  description: 'Identifies LSA type (`1`=Router, `2`=Network, `3`=Summary, `4`=ASBR Summary, `5`=AS-External, `7`=NSSA External).',
                  colorTone: 'blue',
                },
                {
                  name: 'Link State ID',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '172.16.40.0',
                  description: 'Prefix address (Types 3, 5, 7), DR interface IP (Type 2), or Router ID (Types 1, 4).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Advertising Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.1',
                  description: '32-bit OSPF Router ID of the router that originated this LSA.',
                  colorTone: 'emerald',
                },
                {
                  name: 'LS Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x80000003',
                  description: 'Signed linear sequence number used to detect newer LSA instances.',
                  colorTone: 'violet',
                },
                {
                  name: 'LS Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x6a21',
                  description: 'Fletcher-16 checksum over the LSA header and body excluding `LS Age`.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '36',
                  description: 'Total LSA length in bytes including this 20-byte header.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          callout: {
            type: 'best-practice',
            title: 'Disabling PE-Only Checks on VRF-Lite CE Routers',
            body: 'Whenever a non-PE VRF-Lite customer router runs `router ospf <pid> vrf <name>` and receives `DN`-bit LSAs from an MPLS PE, IOS-XE ignores them for RIB installation until you add `capability vrf-lite` under the VRF OSPF process (Part 6).',
          },
          keyTakeaways: [
            'MPLS VPN PEs set the `DN` bit (`Byte 2, bit 0`, `0x80`) on Type 3, 5, and 7 LSAs sent to CEs so sibling PEs never re-import them.',
            'For Type 5/7 LSAs, PEs also stamp a 32-bit Domain Route Tag (`0xD0000000 + BGP ASN` by default on IOS-XE).',
            'VRF-Lite CE routers must configure `capability vrf-lite` to install LSAs arriving with `DN=1`.',
          ],
        },
      ],
      keyTakeaways: [
        'OSPF prevents inter-area loops by requiring all non-backbone areas to connect to Area `0` and making ABRs ignore non-backbone Type 3 LSAs.',
        'Multiple NSSA ABRs prevent Type-7-to-Type-5 translation loops by electing one highest-RID translator and checking the `Options` `P`-bit (`0x08`).',
        'MPLS OSPF VPN PEs set the `DN` bit (`0x80`) and VPN Domain Route Tag to block PE-CE-PE loops across dual-homed sites.',
      ],
    },
    {
      id: 'loop-prevention-s4',
      heading: 'BGP Loop Prevention & Site of Origin (SoO)',
      summary: 'Trace eBGP AS_PATH loop detection, iBGP split horizon, Route Reflector ORIGINATOR_ID and CLUSTER_LIST attributes, and SoO extended communities.',
      content: [
        'BGP operates as a path-vector protocol across Autonomous Systems and therefore cannot rely on distance-vector hop counts or link-state area hierarchies. Instead, BGP prevents inter-AS loops with `AS_PATH`, avoids intra-AS loops with iBGP split horizon and Route Reflector attributes, and stops MPLS CE-PE backdoor loops with the `SoO` extended community.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s4-l1',
          heading: 'eBGP AS_PATH Loop Detection (RFC 4271 / RFC 6793)',
          summary: 'Inspect the AS_PATH Type 2 attribute wire layout and learn how eBGP speakers detect loops and handle same-ASN customer sites.',
          content: [
            'Every eBGP update carries the `AS_PATH` path attribute (`Type Code 2`, Well-known Mandatory under RFC 4271). Whenever a BGP speaker transmits an `UPDATE` over an eBGP session, it prepends its own Autonomous System Number (`ASN`) to the front of `AS_PATH`, recording the ordered chain of transit ASNs traversed by the prefix.',
            'Upon receiving an eBGP `UPDATE`, the speaker inspects every segment inside `AS_PATH`—whether `AS_SEQUENCE` (`type 2`), `AS_SET` (`type 1`, unordered aggregate), or confederation segments (`type 3` / `type 4`, RFC 5065). If the router discovers its own local ASN anywhere inside `AS_PATH`, it treats the prefix as a routing loop and rejects it from best-path selection.',
            'Four-byte ASNs (RFC 6793) encode each ASN as 32 bits inside `AS_PATH` when both peers negotiate Capability `65` in `OPEN`. In MPLS L3VPNs where two customer branches share the same private ASN, `neighbor <pe> allowas-in` on the receiving CE or `neighbor <ce> as-override` on the PE relaxes `AS_PATH` checking—requiring `SoO` (Lesson 3) to restore loop protection.',
          ],
          headerDiagrams: [
            {
              id: 'loop-bgp-as-path-attr',
              title: 'BGP Path Attribute TLV: AS_PATH (Type 2, RFC 4271 / RFC 6793)',
              subtitle: 'Well-known Mandatory path attribute inside BGP UPDATE messages carrying ordered AS_SEQUENCE or unordered AS_SET segments',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Message Header (19 B)',
                'BGP UPDATE Framing',
                'Path Attribute: AS_PATH (Type 2)',
              ],
              totalOverheadBytes: '3–4 bytes attribute header + 2 bytes per segment header + 2 or 4 bytes per ASN',
              fields: [
                {
                  name: 'Flags: Optional',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (Well-known)',
                  description: 'Always `0` for `AS_PATH`, marking it as a Well-known Mandatory attribute every BGP speaker must understand.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags: Transitive',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '1 (Transitive)',
                  description: 'Set to `1` so `AS_PATH` propagates across all BGP speakers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags: Partial',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 2 (0x20)',
                  valueExample: '0',
                  description: 'Always `0` for Well-known attributes.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags: Extended Length',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 3 (0x10)',
                  valueExample: '0 (1-octet len)',
                  description: '`0` selects an 8-bit `Attr. Length` field (bytes 0–255); `1` expands `Attr. Length` to 16 bits for long paths.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags: Unused',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '0000',
                  description: 'Low-order flag bits; transmitted as zero and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (AS_PATH)',
                  description: 'Type code `2` identifies the `AS_PATH` attribute inside the BGP `UPDATE` path-attribute list.',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits (16 if Ext=1)',
                  offset: 'Byte 2',
                  valueExample: '10',
                  description: 'Total byte length of all path segments that follow (e.g., `10` bytes for one 2-byte segment header plus two 4-byte ASNs).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Path Segment Type',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '2 (AS_SEQUENCE)',
                  description: '`1`=`AS_SET` (unordered), `2`=`AS_SEQUENCE` (ordered), `3`=`AS_CONFED_SEQUENCE`, `4`=`AS_CONFED_SET`.',
                  colorTone: 'amber',
                },
                {
                  name: 'Path Segment Length',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '2 (2 ASNs)',
                  description: 'Count of ASNs in this segment (not byte length; capped at `255` ASNs per segment).',
                  colorTone: 'amber',
                },
                {
                  name: 'Path Segment Value',
                  bits: 'Variable (16 or 32 bits per ASN)',
                  offset: 'Bytes 5–12',
                  valueExample: '65002, 65010',
                  description: 'Ordered or unordered list of 2-byte or 4-byte ASNs. If the receiving router finds its own local ASN here, the `UPDATE` is rejected as a loop.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            'eBGP speakers prepend their local ASN on outbound eBGP updates and reject incoming updates containing their own ASN in `AS_PATH`.',
            '`AS_PATH` (`Type 2`) encodes `AS_SEQUENCE` (`2`) and `AS_SET` (`1`) segments using 2-byte or RFC 6793 4-byte ASNs.',
            'Using `allowas-in` or `as-override` bypasses `AS_PATH` checks for shared customer ASNs and should be paired with `SoO` (Lesson 3).',
          ],
        },
        {
          id: 'loop-prevention-s4-l2',
          heading: 'iBGP Split Horizon & Route Reflector Loop Attributes',
          summary: 'Understand the iBGP split-horizon rule and decode ORIGINATOR_ID (Type 9) and CLUSTER_LIST (Type 10) for Route Reflectors.',
          content: [
            'Because internal BGP (`iBGP`) peers belong to the same Autonomous System, routers do not prepend their ASN to `AS_PATH` across iBGP sessions. Without an intra-AS rule, routes could circulate endlessly between internal peers. RFC 4271 solves this with the iBGP split-horizon rule: an iBGP speaker never advertises a route learned from one iBGP peer to any other iBGP peer—requiring a logical full mesh unless Route Reflectors (`RR`s) or Confederations are deployed.',
            'Route Reflectors (RFC 4456) relax iBGP split horizon selectively to eliminate full-mesh scaling limits while preventing reflection loops via two Optional Non-Transitive path attributes (`Flags 0x80`): `ORIGINATOR_ID` (`Type 9`) and `CLUSTER_LIST` (`Type 10`). Both attributes remain strictly inside the local AS and are stripped before sending `UPDATE` messages to eBGP peers.',
            'When an RR reflects an iBGP-learned route, it creates `ORIGINATOR_ID` if absent—setting it to the 32-bit `BGP Identifier` (`Router ID`) of the route’s local originator—and prepends its own 32-bit `Cluster ID` (`bgp cluster-id`, defaulting to the RR’s BGP Identifier) to `CLUSTER_LIST`. Any speaker seeing its own BGP Identifier in `ORIGINATOR_ID`, or an RR seeing its own Cluster ID in `CLUSTER_LIST`, drops the update immediately.',
          ],
          headerDiagrams: [
            {
              id: 'loop-bgp-rr-originator-id',
              title: 'BGP Path Attribute: ORIGINATOR_ID (Type 9, RFC 4456)',
              subtitle: 'Optional Non-Transitive 4-byte attribute created by the first Route Reflector to identify the intra-AS originating speaker',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Message Header (19 B)',
                'BGP UPDATE Framing',
                'Path Attribute: ORIGINATOR_ID (Type 9)',
              ],
              totalOverheadBytes: '7 bytes (3-byte attribute header + 4-byte BGP Identifier)',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (Opt=1, Trans=0)',
                  description: 'Optional=`1`, Transitive=`0`, Partial=`0`, Extended Length=`0`. Stripped on outbound eBGP updates.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '9 (ORIGINATOR_ID)',
                  description: 'Identifies the Route Reflector `ORIGINATOR_ID` attribute (RFC 4456).',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Fixed length of `4` bytes for the 32-bit BGP Identifier.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Originator BGP Identifier',
                  bits: '32 bits',
                  offset: 'Bytes 3–6',
                  valueExample: '10.255.0.4',
                  description: 'BGP Identifier (RID) of the local AS speaker that originated the route into iBGP; that speaker discards any update carrying its own RID here.',
                  colorTone: 'rose',
                },
              ],
            },
            {
              id: 'loop-bgp-rr-cluster-list',
              title: 'BGP Path Attribute: CLUSTER_LIST (Type 10, RFC 4456)',
              subtitle: 'Optional Non-Transitive list of 32-bit Cluster IDs prepended by each Route Reflector along the reflection path',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Message Header (19 B)',
                'BGP UPDATE Framing',
                'Path Attribute: CLUSTER_LIST (Type 10)',
              ],
              totalOverheadBytes: '3 bytes attribute header + 4 bytes per traversed cluster',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x80 (Opt=1, Trans=0)',
                  description: 'Optional=`1`, Transitive=`0`, Partial=`0`, Extended Length=`0`. Never sent across eBGP boundaries.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '10 (CLUSTER_LIST)',
                  description: 'Identifies the Route Reflector `CLUSTER_LIST` attribute (RFC 4456).',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '8 (2 clusters)',
                  description: 'Total byte length of all appended 4-byte Cluster IDs (`4 * N` clusters).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Cluster ID List',
                  bits: 'Variable (32 bits per cluster)',
                  offset: 'Bytes 3+',
                  valueExample: '10.1.0.1, 10.2.0.1',
                  description: 'Sequence of 32-bit Cluster IDs traversed. An RR rejects any reflected update that already contains its own Cluster ID.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Route Source on RR', 'Reflected to Clients?', 'Reflected to Non-Clients?', 'Advertised to eBGP?'],
            rows: [
              ['`eBGP Peer`', 'Yes (normal BGP advertisement)', 'Yes (normal BGP advertisement)', 'Yes'],
              ['`RR Client`', 'Yes (sets `ORIGINATOR_ID` & `CLUSTER_LIST`)', 'Yes (sets `ORIGINATOR_ID` & `CLUSTER_LIST`)', 'Yes (strips RR attributes)'],
              ['`Non-Client iBGP Peer`', 'Yes (sets `ORIGINATOR_ID` & `CLUSTER_LIST`)', 'No (iBGP split horizon applies)', 'Yes (strips RR attributes)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Assigning bgp cluster-id Across Redundant vs. Disjoint Clusters',
            body: 'Configure an identical `bgp cluster-id` on redundant RRs serving the exact same client group so each RR discards loops reflected by its partner. Never reuse the same Cluster ID across separate POPs serving different clients, or each RR will discard valid backup routes from the other POP (Part 6).',
          },
          keyTakeaways: [
            'The iBGP split-horizon rule prohibits advertising iBGP-learned prefixes to other iBGP peers unless Route Reflectors or Confederations are used.',
            'RRs reflect routes from clients to everyone, and from non-clients only to clients.',
            '`ORIGINATOR_ID` (`Type 9`) stops originator loops, while `CLUSTER_LIST` (`Type 10`) stops multi-RR reflection loops.',
          ],
        },
        {
          id: 'loop-prevention-s4-l3',
          heading: 'Site of Origin (SoO) Extended Community (RFC 4360)',
          summary: 'Inspect the 64-bit BGP Route Origin (SoO) Extended Community to block dual-homed MPLS PE-CE-PE loops across backdoor links.',
          content: [
            'When a customer site connects simultaneously to `PE1` and `PE2` across an MPLS L3VPN—especially when `CE1` and `CE2` share an Ethernet backdoor link or deploy `as-override` / `allowas-in`—`AS_PATH` alone cannot stop PE-CE-PE loops. A route advertised by `CE1` into `PE1` crosses MP-BGP to `PE2`, exits to `CE2`, traverses the backdoor link to `CE1`, or loops back to `PE1`.',
            'BGP Site of Origin (`SoO`, RFC 4360) prevents this loop using an 8-byte Extended Community (`EXTENDED_COMMUNITIES`, Path Attribute `Type 16`, Sub-Type `0x03` = `Route Origin`). Configured on PE-CE sessions via `neighbor <ce-ip> soo <asn:nn>` (or route-maps), `PE1` stamps every prefix learned from Site A with `SoO 65001:10` before exporting it into MP-BGP VPNv4.',
            'When `PE2` prepares to advertise that VPN-learned route toward its Site A `CE2` peer—also configured with `SoO 65001:10`—`PE2` detects the matching `SoO` value in the route’s `EXTENDED_COMMUNITIES` attribute and suppresses the outbound update. PEs enforce the exact same `SoO` value for EIGRP MPLS PE-CE links via `ip vrf sitemap` route-maps on the PE interface.',
          ],
          headerDiagrams: [
            {
              id: 'loop-bgp-soo-extcomm',
              title: 'BGP Extended Communities (Type 16): Site of Origin (SoO, RFC 4360)',
              subtitle: 'Optional Transitive 8-byte extended community carrying Sub-Type 0x03 (Route Origin) to block dual-homed CE-PE-CE loops',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6)',
                'TCP (Port 179)',
                'BGP Message Header (19 B)',
                'BGP UPDATE Framing',
                'Path Attribute: EXTENDED_COMMUNITIES (Type 16)',
              ],
              totalOverheadBytes: '3 bytes attribute header + 8 bytes per Extended Community',
              fields: [
                {
                  name: 'Attribute Flags',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0xC0 (Opt=1, Trans=1)',
                  description: 'Optional=`1`, Transitive=`1`, Partial=`0`, Extended Length=`0` (or `0xE0` if Partial=1 across non-supporting speakers).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Attr. Type Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '16 (EXTENDED_COMMUNITIES)',
                  description: 'Identifies the BGP Extended Communities attribute (RFC 4360).',
                  colorTone: 'blue',
                },
                {
                  name: 'Attr. Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '8',
                  description: 'Total byte length of all appended 8-byte extended communities (`8 * N`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'ExtComm Type High',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '0x00 (2-Byte AS)',
                  description: 'Transitive Extended Community format: `0x00`=Two-Octet AS Specific, `0x01`=IPv4 Address Specific, `0x02`=Four-Octet AS Specific (RFC 5668).',
                  colorTone: 'cyan',
                },
                {
                  name: 'ExtComm Sub-Type',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '0x03 (Route Origin / SoO)',
                  description: 'Sub-Type `0x03` designates Site of Origin (`Route Origin`), distinguishing it from `0x02` (`Route Target`).',
                  colorTone: 'rose',
                },
                {
                  name: 'Global Administrator',
                  bits: '16 bits (32 for 0x01/0x02)',
                  offset: 'Bytes 5–6',
                  valueExample: '65001',
                  description: '2-byte ASN (for Type `0x00`) or 4-byte IPv4/ASN (for Type `0x01`/`0x02`, shifting Local Admin to 16 bits).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Local Administrator',
                  bits: '32 bits (16 for 0x01/0x02)',
                  offset: 'Bytes 7–10',
                  valueExample: '10 (SoO 65001:10)',
                  description: 'Site identifier tagged onto ingress CE prefixes and matched outbound to block re-advertisement back into the same customer site.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          keyTakeaways: [
            '`SoO` uses BGP `EXTENDED_COMMUNITIES` (`Type 16`, Sub-Type `0x03`) to identify the customer site where a prefix originated.',
            'A PE suppresses outbound advertisements toward any CE/VRF interface carrying the same `SoO` value.',
            '`SoO` protects dual-homed MPLS sites with backdoor links or `as-override` / `allowas-in` deployments across BGP and EIGRP.',
          ],
        },
      ],
      keyTakeaways: [
        'eBGP stops inter-AS loops by rejecting incoming updates whose `AS_PATH` (`Type 2`) already includes the local ASN.',
        'iBGP split horizon prevents intra-AS loops; Route Reflectors replace full meshes while using `ORIGINATOR_ID` (`Type 9`) and `CLUSTER_LIST` (`Type 10`).',
        '`SoO` (`EXTENDED_COMMUNITIES` `Type 16`, Sub-Type `0x03`) blocks PE-CE-PE loops when customer sites are dual-homed or share ASN/backdoor links.',
      ],
    },
    {
      id: 'loop-prevention-s5',
      heading: 'Redistribution Loops: Route Tags, Filtering & AD Tuning',
      summary: 'Analyze mutual redistribution feedback and AD inversion across multiple ASBRs, inspect OSPF Type-5 and EIGRP external tag fields, and combine symmetric tagging, prefix filtering, and AD tuning.',
      content: [
        'Because route redistribution inserts prefixes from the local RIB as brand-new external routes, every source-protocol loop safeguard vanishes at boundary routers. Designing loop-free multi-ASBR redistribution requires carrying origin markers inside protocol-specific tag fields, enforcing symmetric route-map filters, and aligning administrative distance boundaries.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s5-l1',
          heading: 'Mutual Redistribution Feedback & Administrative Distance Inversion',
          summary: 'Understand why two-way redistribution across dual ASBRs causes feedback loops and AD-driven suboptimal routing for EIGRP external and RIP routes.',
          content: [
            'When two ASBRs (`R1` and `R2`) redistribute mutually between two protocols such as EIGRP AS `100` and OSPF Area `0`, protocol-native checks like split horizon and DUAL fail to stop loops because each protocol treats redistributed prefixes as newly originated external routes with no cross-protocol history.',
            'Administrative Distance (`AD`) differences worsen this feedback. EIGRP External routes (`D EX`) carry default `AD 170` (and RIP carries `AD 120`), whereas OSPF carries `AD 110` for all route types. When an EIGRP external prefix is redistributed into OSPF by `R1`, `R2` prefers the `110` OSPF path over its direct `170` EIGRP path—routing suboptimally across OSPF via `R1` and re-injecting the prefix back into EIGRP.',
            'By contrast, native EIGRP internal prefixes (`D`, `AD 90`) already beat OSPF (`AD 110`) in `R2`’s RIB (`90 < 110`), so `R2` keeps its direct EIGRP path without AD-driven suboptimal routing. Similarly, redistributing full BGP tables into OSPF strips `AS_PATH`, tempting a second edge router to re-inject routes back into eBGP as `ORIGIN` incomplete (`?`) unless tags, communities, or iBGP are used.',
          ],
          sequence: [
            {
              label: 'Originate External EIGRP Prefix',
              detail: 'Branch router `R3` injects external subnet `192.0.2.0/24` into EIGRP AS `100` (`D EX`, `AD 170`), advertising it to both `R1` and `R2`.',
            },
            {
              label: 'Redistribute into OSPF at R1',
              detail: '`R1` redistributes `192.0.2.0/24` into OSPF Area `0` as a Type 5 `O E2` LSA (`AD 110`), flooding it across the OSPF backbone to `R2`.',
            },
            {
              label: 'Trigger AD Inversion on R2',
              detail: '`R2` holds `D EX` (`AD 170`) via `R3` and `O E2` (`AD 110`) via `R1`. Because `110 < 170`, `R2` replaces its direct EIGRP path with the suboptimal OSPF path through `R1`.',
            },
            {
              label: 'Feed Prefix Back into EIGRP',
              detail: 'With `192.0.2.0/24` now active in `R2`’s RIB via OSPF, `R2` redistributes the route back into EIGRP as `D EX`—triggering feedback churn or loops whenever `R2`’s redistributed path is preferred over `R3`.',
            },
          ],
          keyTakeaways: [
            'Mutual redistribution strips native loop metadata (`RD`/`FD`, OSPF areas, and BGP `AS_PATH`), enabling cross-ASBR feedback.',
            'AD inversion strikes EIGRP external (`170 > 110`) and RIP (`120 > 110`) prefixes, forcing suboptimal OSPF forwarding and reverse redistribution.',
            'Native EIGRP internal routes (`AD 90 < 110`) do not suffer AD-driven suboptimal routing against OSPF (`AD 110`).',
          ],
        },
        {
          id: 'loop-prevention-s5-l2',
          heading: 'Where Route Tags Live: OSPF Type-5/7 vs. EIGRP External TLV',
          summary: 'Inspect the 32-bit External Route Tag inside OSPF Type-5/7 LSAs and the 32-bit Administrative Tag inside EIGRP Classic External Route TLVs.',
          content: [
            'Route tagging prevents redistribution loops by embedding a 32-bit administrative integer inside routing updates so peer ASBRs recognize where a prefix originated. To tag and filter reliably, engineers must understand exactly which protocol messages actually carry a tag field on the wire.',
            'In OSPF (RFC 2328 and RFC 3101), the 32-bit `External Route Tag` sits in the final four bytes (`Bytes 12–15`) of Type 5 AS-External and Type 7 NSSA External LSA bodies. OSPF Type 1, Type 2, and Type 3 LSAs have no tag field at all, summarizing external prefixes at an ASBR (`summary-address`) generates a fresh aggregate LSA with tag `0` unless `tag <value>` is explicitly added (Part 6), and MPLS VPN PEs can overwrite external tags with a VPN `domain-tag` (Part 3).',
            'In EIGRP (RFC 7868), external routes exported from another protocol use the Classic IPv4 External Route TLV (`Type 0x0103`) or Named-mode Wide External TLV (`0x0603`). Alongside `Originating Router`, `Originating AS`, and `External Protocol ID`, bytes `16–19` of the `0x0103` TLV carry the 32-bit `Administrative Tag` evaluated by `match tag` and written by `set tag` (while `0x0603` carries it in a dedicated sub-TLV).',
          ],
          headerDiagrams: [
            {
              id: 'loop-ospf-type5-external-tag',
              title: 'OSPFv2 Type-5 AS-External LSA Body & External Route Tag (RFC 2328)',
              subtitle: '16-byte Type-5 (and Type-7) external LSA body highlighting the 32-bit External Route Tag at Bytes 12–15',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 89)',
                'OSPFv2 Common Header (24 B)',
                'LSU Count (4 B)',
                'LSA Header (20 B)',
                'Type-5 AS-External Body (16 B)',
              ],
              totalOverheadBytes: '16 bytes body (+ 20 bytes LSA header = 36 B)',
              fields: [
                {
                  name: 'Network Mask',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '255.255.255.0',
                  description: 'Subnet mask of the external prefix named in `Link State ID`.',
                  colorTone: 'blue',
                },
                {
                  name: 'E (External Type) Bit',
                  bits: '1 bit',
                  offset: 'Byte 4, bit 0 (0x80)',
                  valueExample: '1 (E2)',
                  description: '`0` selects External Type 1 (`E1`: internal + external cost); `1` selects External Type 2 (`E2`: constant seed metric, IOS-XE default `20`).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Reserved (0)',
                  bits: '7 bits',
                  offset: 'Byte 4, bits 1–7',
                  valueExample: '0000000',
                  description: 'Unused TOS bits for TOS `0` external metrics; set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Metric',
                  bits: '24 bits',
                  offset: 'Bytes 5–7',
                  valueExample: '20',
                  description: 'External seed cost assigned during redistribution (`20` default on IOS-XE; `1` for redistributed BGP).',
                  colorTone: 'amber',
                },
                {
                  name: 'Forwarding Address',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0.0.0.0',
                  description: '`0.0.0.0` routes via the ASBR; a non-zero IP directs traffic to an optimal OSPF-reachable next hop.',
                  colorTone: 'violet',
                },
                {
                  name: 'External Route Tag',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '100 (0x00000064)',
                  description: '32-bit administrative tag unused by SPF; set and matched by redistribution route-maps and MPLS OSPF VPN domain-tag checks.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'loop-eigrp-external-tlv',
              title: 'EIGRP Classic IPv4 External Route TLV (Type 0x0103, RFC 7868)',
              subtitle: 'External route TLV carrying Originating Router/AS, External Protocol ID, and the 32-bit Administrative Tag (Bytes 16–19)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88, dst 224.0.0.10 or unicast)',
                'EIGRP Header (20 B)',
                'External IPv4 Route TLV (0x0103)',
              ],
              totalOverheadBytes: '45 bytes fixed + 0–4 bytes Destination prefix (48 B for /24)',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0103',
                  description: 'TLV type code identifying Classic IPv4 External Routes.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48',
                  description: 'Total length in bytes of this TLV including `Type` and `Length` (`48` bytes for a `/24` prefix).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next Hop',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0.0.0.0',
                  description: 'IPv4 next-hop address; `0.0.0.0` directs peers to use the EIGRP packet source IP.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Originating Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.1',
                  description: 'Router ID of the ASBR that redistributed the prefix into EIGRP.',
                  colorTone: 'blue',
                },
                {
                  name: 'Originating AS',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '1',
                  description: 'Autonomous System or process number of the external source protocol.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Administrative Tag',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '110 (0x0000006E)',
                  description: '32-bit unsigned route tag set by outbound `set tag` and inspected by inbound/outbound `match tag` route-maps.',
                  colorTone: 'emerald',
                },
                {
                  name: 'External Protocol Metric',
                  bits: '32 bits',
                  offset: 'Bytes 20–23',
                  valueExample: '20',
                  description: 'Original metric reported by the source routing protocol prior to redistribution.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved',
                  bits: '16 bits',
                  offset: 'Bytes 24–25',
                  valueExample: '0x0000',
                  description: 'Reserved padding bytes transmitted as zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'External Protocol ID',
                  bits: '8 bits',
                  offset: 'Byte 26',
                  valueExample: '6 (OSPF)',
                  description: 'Source protocol ID (`1`=IGRP, `2`=EIGRP, `3`=Static, `4`=RIP, `6`=OSPF, `7`=IS-IS, `9`=BGP, `11`=Connected).',
                  colorTone: 'violet',
                },
                {
                  name: 'Flags',
                  bits: '8 bits',
                  offset: 'Byte 27',
                  valueExample: '0x00 (or 0x02 CD)',
                  description: 'Classic route flags per RFC 7868 Section 6.8.1: bit `0x01` marks Source Withdraw (`OPAQUE_SRCWD`), bit `0x02` marks Candidate Default (`CD`), and bit `0x04` marks `ACTIVE`; other bits reserved (`0`).',
                  colorTone: 'rose',
                },
                {
                  name: 'Delay',
                  bits: '32 bits',
                  offset: 'Bytes 28–31',
                  valueExample: '25600 (or 0xFFFFFFFF)',
                  description: 'Scaled path delay (`10`-us units x `256`); `0xFFFFFFFF` signals an infinite/poisoned route.',
                  colorTone: 'amber',
                },
                {
                  name: 'Bandwidth',
                  bits: '32 bits',
                  offset: 'Bytes 32–35',
                  valueExample: '25600',
                  description: 'Scaled minimum link bandwidth (`256 * 10^7 / kbps`).',
                  colorTone: 'amber',
                },
                {
                  name: 'MTU',
                  bits: '24 bits',
                  offset: 'Bytes 36–38',
                  valueExample: '1500',
                  description: 'Minimum path MTU along the route in bytes.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Hop Count',
                  bits: '8 bits',
                  offset: 'Byte 39',
                  valueExample: '1',
                  description: 'Cumulative EIGRP hops traversed (`0–255`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reliability',
                  bits: '8 bits',
                  offset: 'Byte 40',
                  valueExample: '255',
                  description: 'Path reliability (`255` = `100%`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Load',
                  bits: '8 bits',
                  offset: 'Byte 41',
                  valueExample: '1',
                  description: 'Effective interface load (`1–255`).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Internal Tag',
                  bits: '8 bits',
                  offset: 'Byte 42',
                  valueExample: '0',
                  description: '8-bit internal route tag per RFC 7868 Section 6.8.2 (`0` in legacy implementations where Bytes 42–43 are Reserved).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags',
                  bits: '8 bits',
                  offset: 'Byte 43',
                  valueExample: '0x00',
                  description: '8-bit classic metric flags per RFC 7868 Section 6.8.1/6.8.2 (`0x01`=Source Withdraw, `0x02`=Candidate Default, `0x04`=`ACTIVE`; `0` in legacy implementations).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prefix Length',
                  bits: '8 bits',
                  offset: 'Byte 44',
                  valueExample: '24',
                  description: 'Subnet mask length in bits (`0–32`).',
                  colorTone: 'blue',
                },
                {
                  name: 'Destination',
                  bits: 'Variable (0–32 bits)',
                  offset: 'Bytes 45+ (45–47 for /24)',
                  valueExample: '192.168.30',
                  description: 'Significant octets of the destination IPv4 prefix (`ceil(Prefix Length / 8)` bytes; `0` bytes for `0.0.0.0/0`, `3` bytes for `/24`).',
                  colorTone: 'blue',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Only OSPF External LSAs (Type 5 & Type 7) Carry Route Tags',
            body: 'OSPF Type 1, Type 2, and Type 3 LSAs have no `External Route Tag` field. You cannot match `match tag` on native intra-area or inter-area OSPF routes—tag them when exporting out of OSPF, or match native OSPF prefixes using `ip prefix-list` or `match route-type internal`.',
          },
          keyTakeaways: [
            'OSPF stores 32-bit route tags in `Bytes 12–15` of Type 5 and Type 7 External LSA bodies (`External Route Tag`).',
            'EIGRP stores 32-bit route tags in `Bytes 16–19` of the External IPv4 Route TLV (`0x0103`, `Administrative Tag`).',
            'OSPF `summary-address` resets external tags to `0` on the summary LSA unless `tag <value>` is explicitly configured (Part 6).',
          ],
        },
        {
          id: 'loop-prevention-s5-l3',
          heading: 'Symmetric Route Tagging, Prefix Filtering & Route-Map Logic',
          summary: 'Implement symmetric tag-and-deny route-maps and native prefix filters across dual ASBRs without falling into the implicit-deny trap.',
          content: [
            'Two primary control-plane techniques stop a route learned from Protocol A and redistributed into Protocol B at `ASBR1` from returning into Protocol A at `ASBR2`: symmetric route tagging and explicit prefix-list filtering permitting only native subnets of each domain.',
            'In symmetric tagging, both `R1` and `R2` apply identical route-maps. When redistributing OSPF into EIGRP (`RM_OSPF_TO_EIGRP`), clause `10` denies tag `100` (routes originally from EIGRP) and clause `20` permits remaining routes while stamping `set tag 110`. In the reverse direction (`RM_EIGRP_TO_OSPF`), clause `10` denies tag `110` and clause `20` stamps `set tag 100`.',
            'When `R1` redistributes native OSPF subnet `10.80.1.0/24` into EIGRP, it stamps `Administrative Tag 110`. When `R2` evaluates `10.80.1.0/24` for redistribution back into OSPF, `RM_EIGRP_TO_OSPF` matches `deny 10` (`match tag 110`) and blocks re-injection cleanly.',
            'Remember the route-map implicit `deny any` rule: writing `route-map EIGRP_TO_OSPF deny 10` (`match tag 110`) without a trailing `permit 20` clause drops every native untagged EIGRP prefix. Also note that `distribute-list ... in` under `router ospf` only suppresses local RIB installation while still flooding Type 5 LSAs downstream; filtering should always happen outbound at redistribution.',
          ],
          keyTakeaways: [
            'Symmetric route-maps (`deny` peer domain tag in sequence `10`, `permit` and `set tag` in sequence `20`) block two-way ASBR loops.',
            'Explicit `ip prefix-list` filtering inside redistribution route-maps offers an alternative by permitting only native domain subnets.',
            'Omitting a trailing `permit` sequence after a `deny` clause causes the route-map’s implicit `deny any` to drop all untagged prefixes (Part 6).',
          ],
        },
        {
          id: 'loop-prevention-s5-l4',
          heading: 'Administrative Distance Tuning & Multi-ASBR Policy Design',
          summary: 'Resolve AD-driven suboptimal routing with distance ospf external or per-source AD rules alongside symmetric route tags.',
          content: [
            'While symmetric route tagging stops a redistributed route from re-entering its originating protocol, tags do not modify Administrative Distance (`AD`). Returning to `R2` holding EIGRP `D EX 192.0.2.0/24` (`AD 170`) via `R3` and OSPF `O E2 192.0.2.0/24` (`AD 110`) via `R1`: even with tags blocking re-redistribution into EIGRP, `R2` still routes packets suboptimally over the OSPF backbone through `R1` because `110 < 170`.',
            'To restore direct forwarding on `R2`, pair route tagging with AD tuning on both boundary routers (`R1` and `R2`). Raising OSPF external AD above `170` via `distance ospf external 175` under `router ospf 1` forces `R2` to prefer its direct EIGRP `D EX` path (`AD 170 < 175`) while preserving `AD 110` for native OSPF intra-area (`O`) and inter-area (`O IA`) routes.',
            'Alternatively, engineers can lower EIGRP external AD below `110` (`distance eigrp 90 105`) or apply a granular per-source AD rule (`distance 175 0.0.0.0 255.255.255.255 <acl>`) when only selected external prefixes should prefer EIGRP.',
          ],
          comparisonTable: {
            headers: ['Control Technique', 'Stops Loop Feedback?', 'Fixes Suboptimal AD?', 'Main Deployment Pitfall'],
            rows: [
              ['Symmetric route tags (`route-map` `match tag` / `set tag`)', 'Yes (blocks re-entry)', 'No (AD unchanged)', 'Missing trailing `permit 20`, missing `subnets`, or asymmetric ASBR config'],
              ['Prefix-list filtering (`match ip address prefix-list`)', 'Yes (exports native subnets only)', 'No (AD unchanged)', 'Requires prefix-list updates when new subnets are added'],
              ['AD tuning (`distance ospf external 175`)', 'Partial (prevents AD flip, not single-ASBR bounce)', 'Yes (`170 < 175`)', 'Applies to all OSPF `E1`/`E2`/`N1`/`N2` external routes unless scoped by ACL'],
              ['OSPF `distribute-list <acl> in`', 'Local RIB only (LSDB still floods)', 'Local RIB only', 'Type 5 LSA still floods downstream, risking traffic blackholes'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Standard Dual-ASBR Mutual Redistribution Recipe',
            body: 'Always deploy symmetric `route-map` tagging (`deny` remote tag, `permit` + `set` local tag) on every boundary router, verify `subnets` is included under `router ospf`, and add `distance ospf external 175` whenever EIGRP `D EX` (`170`) or RIP (`120`) routes coexist with OSPF (`110`).',
          },
          keyTakeaways: [
            'Route tagging prevents loops, while `distance ospf external 175` (or `distance eigrp 90 105`) fixes AD-driven suboptimal routing.',
            '`distance ospf external 175` raises only external OSPF AD (`E1`/`E2`/`N1`/`N2`), leaving intra-area and inter-area OSPF at `110`.',
            'Combine symmetric tags, explicit `subnets`, and AD tuning consistently across all redundant ASBRs.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'dual-asbr-loop-diagram',
        title: 'Dual-ASBR Mutual Redistribution Loop & Tag/AD Mitigation',
        caption: 'Without tags + distance ospf external 175, ASBR-2 prefers OSPF E2 (AD 110) over EIGRP D EX (AD 170) and feeds 172.16.40.0/24 back into EIGRP.',
        nodes: [
          { id: 'eigrp_edge', label: 'Branch Router R4', role: 'Originates D EX 172.16.40.0/24', x: 75, y: 120, tone: 'emerald' },
          { id: 'asbr1', label: 'Core L3 Switch ASBR-1', role: 'Set Tag 100 -> OSPF', x: 260, y: 45, tone: 'blue' },
          { id: 'asbr2', label: 'Core L3 Switch ASBR-2', role: 'Deny Tag 100 / Ext AD 175', x: 260, y: 195, tone: 'amber' },
          { id: 'ospf_core', label: 'OSPF Backbone R3', role: 'Type-5 LSA (Tag 100)', x: 455, y: 120, tone: 'cyan' },
          { id: 'wan', label: 'WAN / DC Core', role: 'OSPF Area 0', x: 590, y: 120, tone: 'violet' },
        ],
        links: [
          { fromId: 'eigrp_edge', toId: 'asbr1', label: 'EIGRP D EX (AD 170)', protocol: 'EIGRP 100' },
          { fromId: 'eigrp_edge', toId: 'asbr2', label: 'EIGRP D EX (AD 170)', protocol: 'EIGRP 100' },
          { fromId: 'asbr1', toId: 'ospf_core', label: 'Type 5 LSA (Tag 100)', protocol: 'OSPF' },
          { fromId: 'ospf_core', toId: 'asbr2', label: 'Blocked by Tag 100 + AD 175', protocol: 'Loop Mitigated' },
          { fromId: 'ospf_core', toId: 'wan', label: 'Clean Northbound Path', protocol: 'OSPF', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'Mutual redistribution requires cross-domain markers because native safeguards stop at protocol boundaries.',
        '32-bit tags live in OSPF Type 5/7 `External Route Tag` (`Bytes 12–15`) and EIGRP External TLV `Administrative Tag` (`Bytes 16–19`).',
        'Pair symmetric `route-map` tagging (with explicit trailing `permit`) and `distance ospf external 175` across every ASBR to eliminate both loops and suboptimal paths.',
      ],
    },
    {
      id: 'loop-prevention-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary: 'Diagnose redistribution feedback loops, implicit route-map drops, AD inversion, DN-bit blackholes, split-horizon isolation, RR cluster collisions, and uRPF drops.',
      content: [
        'Loop-prevention troubleshooting spans two failure directions: missing safeguards that permit routing oscillation or `TTL` exhaustion, and overly strict or misaligned safeguards that silently drop valid routes. This final part maps observable RIB, LSDB, and traceroute symptoms back to the protocol headers and policy mechanisms covered in Parts 1–5.',
      ],
      lessons: [
        {
          id: 'loop-prevention-s6-l1',
          heading: 'Isolating Redistribution Feedback, Tag Leaks & AD Inversion',
          summary: 'Separate route-map implicit-deny blackholes, untagged ASBR leaks, and AD-driven suboptimal routing using RIB and LSDB/topology tables.',
          content: [
            'When routes oscillate across dual ASBRs or vanish immediately after applying a filtering policy, compare the RIB (`show ip route <prefix>`) against each protocol’s database (`show ip ospf database external` and `show ip eigrp topology <prefix>`). Empty external databases after deploying `RM_EIGRP_TO_OSPF` indicate a missing trailing `permit` clause in the route-map (Part 5), whereas oscillating next hops point to missing tags or asymmetric ASBR configs.',
            'Confirm that every ASBR displays the expected 32-bit tag (`External Route Tag` in OSPF and `Administrative Tag`, displayed as `External Tag` in `show ip eigrp topology`, in EIGRP) and includes `subnets` under `router ospf` as well as explicit `tag <value>` on any ASBR `summary-address`. If tags are intact yet `R2` still routes EIGRP external (`D EX`) or RIP subnets through `R1` over OSPF, inspect `show ip protocols` to confirm `distance ospf external 175` (or equivalent AD tuning) is active on every boundary router (Part 5).',
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Likely Root Cause', 'Verification Command', 'Remediation'],
            rows: [
              ['Zero redistributed prefixes appear in OSPF LSDB', 'Route-map has `deny 10` without a trailing `permit 20` (implicit `deny any`)', '`show route-map`', 'Add `route-map <name> permit 20` (with `set tag`) after `deny 10`'],
              ['Route flaps or bounces between `O E2` and `D EX`', 'Asymmetric ASBR tagging, missing `subnets`, or `summary-address` dropping tag to `0`', '`show ip ospf database external`', 'Apply symmetric `route-map` tags, `subnets`, and `summary-address ... tag` on all ASBRs'],
              ['Tags work, yet `R2` routes `D EX` prefix via `R1` over OSPF', 'OSPF external AD (`110`) beats EIGRP external AD (`170`)', '`show ip route <prefix>` / `show ip protocols`', 'Configure `distance ospf external 175` (or `distance eigrp 90 105`) on all ASBRs'],
              ['Downstream OSPF routers blackhole locally filtered prefix', '`distribute-list <acl> in` suppressed RIB install only, leaving Type 5 LSA in LSDB', '`show ip ospf database external`', 'Filter outbound at redistribution with `route-map` instead of local `distribute-list in`'],
            ],
          },
          keyTakeaways: [
            'Inspect `show route-map`, `show ip ospf database external`, and `show ip eigrp topology` to verify both tags and match counts.',
            'Empty redistributed databases point to missing trailing `permit` clauses; flapping points to tag `0` leaks.',
            'Suboptimal forwarding through OSPF for EIGRP `D EX` or RIP prefixes signals missing AD tuning (`distance ospf external 175`).',
          ],
        },
        {
          id: 'loop-prevention-s6-l2',
          heading: 'Diagnosing Protocol Safeguard Drops & Data-Plane Loops',
          summary: 'Pinpoint when OSPF Area 0 rules, VRF-Lite DN-bit checks, EIGRP split horizon, BGP RR cluster IDs, or Strict uRPF block legitimate traffic.',
          content: [
            'Native loop safeguards can silently block valid connectivity when topology rules are violated. In OSPF, check `show ip ospf` and `show ip ospf database summary` whenever inter-area prefixes disappear: a discontiguous Area `0` leaves an ABR refusing non-backbone Type 3 LSAs (Part 3), while a VRF-Lite CE router with `DN`-bit LSAs in its LSDB yet an empty RIB needs `capability vrf-lite` (Part 3).',
            'In DMVPN overlays, spokes with `FULL` EIGRP adjacencies that fail to learn peer-spoke LANs require `no ip split-horizon eigrp <as>` on the hub `Tunnel0` (Part 2). In BGP, missing backup paths across redundant Route Reflectors indicate identical `bgp cluster-id` reused across disjoint POPs (Part 4), while intermittent packet drops on dual-homed WAN links point to Strict `uRPF` (`reachable-via rx`) rejecting valid asymmetric traffic (Part 1).',
          ],
          callout: {
            type: 'best-practice',
            title: 'Four-Step Loop & Safeguard Isolation Workflow',
            body: 'First run `traceroute` to see if repeating hop pairs exhaust `TTL` (`Time Exceeded`). Second compare `show ip route <prefix>` with `show ip ospf database` or `show ip bgp` to separate RIB suppression from protocol absence. Third audit `Options` (`DN`/`P`), `AS_PATH`/`CLUSTER_LIST`/`SoO`, and external route tags. Fourth verify interface `uRPF`, `split-horizon`, and `distance` settings.',
          },
          keyTakeaways: [
            'LSAs visible in `show ip ospf database` yet absent from the VRF RIB signal `DN`-bit rejection (`capability vrf-lite`) or an Area `0` partition.',
            'Check `show ip eigrp interfaces detail Tunnel0` to confirm split horizon is disabled on DMVPN hubs.',
            'Verify `show ip interface` (`IP verify source`) whenever asymmetric multi-homed links drop legitimate ingress flows.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Route-Map Implicit Deny Drops All Redistributed Prefixes',
          triggerCondition: 'A redistribution route-map contains only `deny 10` (`match tag 110`) without a trailing `permit` sequence.',
          behavior:
            'Because every Cisco route-map terminates with an implicit `deny any` (see Part 5), every native untagged prefix fails sequence `10` and is dropped silently before entering the target protocol.',
          remediation:
            'Add a trailing `permit 20` sequence with `set tag <origin-tag>` (and no restrictive `match` clause) so untagged native routes are tagged and permitted.',
          relatedProtocol: 'Redistribution Route-Map (Part 5)',
        },
        {
          title: 'AD Inversion Causes Suboptimal Routing Despite Symmetric Tags',
          triggerCondition: 'Dual ASBRs deploy symmetric route tags between OSPF (`AD 110`) and EIGRP (`D EX`, `AD 170`) without tuning AD.',
          behavior:
            'Symmetric tags prevent `R2` from re-injecting the route back into EIGRP (see Part 5), yet `R2` still prefers the `O E2` path (`AD 110`) via `R1` over its direct `D EX` path (`AD 170`) toward `R3`.',
          remediation:
            'Configure `distance ospf external 175` under `router ospf` (or `distance eigrp 90 105`) on both `R1` and `R2`.',
          relatedProtocol: 'OSPF / EIGRP AD (Part 5)',
        },
        {
          title: 'OSPF summary-address or Asymmetric ASBR Leaks Tag 0 Prefixes',
          triggerCondition: 'One ASBR summarizes external prefixes with `summary-address` (without `tag`), omits `subnets`, or omits the outbound tagging route-map.',
          behavior:
            'The resulting Type 5 LSA enters OSPF with `External Route Tag = 0` (see Part 5), bypassing the peer ASBR’s `match tag` deny clause and re-entering the origin domain.',
          remediation:
            'Specify `tag <value>` on every `summary-address` statement and verify identical `subnets` + `route-map` policies on all ASBRs.',
          relatedProtocol: 'OSPF Type 5 Tag (Part 5)',
        },
        {
          title: 'VRF-Lite Router Drops Upstream OSPF LSAs Carrying the DN Bit',
          triggerCondition: 'A non-PE VRF-Lite router running `router ospf <pid> vrf <name>` receives Type 3, 5, or 7 LSAs with `DN=1` (`0x80`).',
          behavior:
            'Per RFC 4576 (see Part 3), IOS-XE treats the VRF OSPF process like an MPLS PE by default: the LSAs appear in `show ip ospf database`, yet zero routes enter the VRF RIB.',
          remediation:
            'Configure `capability vrf-lite` under `router ospf <pid> vrf <name>` on the customer VRF-Lite router.',
          relatedProtocol: 'OSPF / VRF-Lite (Part 3)',
        },
        {
          title: 'Discontiguous Area 0 Causes ABR to Ignore Non-Backbone Type 3 LSAs',
          triggerCondition: 'An ABR connects Area `1` and Area `2` with no active Area `0` adjacency, or Area `0` is split into two disconnected partitions.',
          behavior:
            'An ABR with an active Area `0` link ignores Type 3 LSAs received from non-backbone areas, while a router lacking Area `0` attachment refuses to act as an ABR (see Part 3), creating silent blackholes.',
          remediation:
            'Connect all non-backbone areas directly to a contiguous Area `0` or bridge a partition with `area <transit-area> virtual-link <peer-rid>`.',
          relatedProtocol: 'OSPF Inter-Area (Part 3)',
        },
        {
          title: 'EIGRP Split Horizon Blocks DMVPN Spoke-to-Spoke Reachability',
          triggerCondition: 'EIGRP runs on a DMVPN Hub `Tunnel0` interface with default split-horizon settings.',
          behavior:
            'Split horizon suppresses prefixes learned from Spoke1 from being advertised back out `Tunnel0` to Spoke2 (see Part 2), isolating branch-to-branch traffic despite active hub adjacencies.',
          remediation:
            'Configure `no ip split-horizon eigrp <as>` (and `no ip next-hop-self eigrp <as>` for Phase 2/3) under the Hub `Tunnel0` interface.',
          relatedProtocol: 'EIGRP / DMVPN (Part 2)',
        },
        {
          title: 'Duplicate bgp cluster-id Across Disjoint RR Clusters Drops Backup Routes',
          triggerCondition: 'Two independent Route Reflectors serving different client groups in separate POPs are manually configured with the same `bgp cluster-id`.',
          behavior:
            'Each RR inspects `CLUSTER_LIST` (`Type 10`, see Part 4), sees its own Cluster ID on valid routes reflected from the peer POP, and drops them—eliminating redundant backup connectivity.',
          remediation:
            'Share `bgp cluster-id` only among redundant RRs serving the exact same client cluster; assign unique Cluster IDs to distinct POP clusters.',
          relatedProtocol: 'BGP Route Reflector (Part 4)',
        },
        {
          title: 'Strict uRPF Drops Valid Asymmetric Dual-Homed Traffic',
          triggerCondition: 'An edge interface runs `ip verify unicast source reachable-via rx` while ingress traffic arrives via ISP-B and the FIB route points out ISP-A.',
          behavior:
            'Because Strict `uRPF` requires the `Source IP Address` to resolve back out the exact ingress interface in CEF (see Part 1), every legitimate asymmetric packet on ISP-B is dropped.',
          remediation:
            'Switch multi-homed edge interfaces to Loose `uRPF` (`reachable-via any`) or exempt specific asymmetric sources via a `uRPF` ACL.',
          relatedProtocol: 'CEF / uRPF (Part 1)',
        },
      ],
      keyTakeaways: [
        'Use `traceroute` (`TTL` expiry), RIB-vs-database comparison, and tag/`Options`/`CLUSTER_LIST` inspection to pinpoint loop or drop layers fast.',
        'Always pair symmetric redistribution tags with trailing `permit` clauses, `subnets`, explicit `summary-address ... tag`, and AD tuning (`distance ospf external 175`).',
        'Verify native safeguard exceptions—`capability vrf-lite`, hub `no ip split-horizon eigrp`, unique POP `cluster-id`s, and Loose `uRPF` on asymmetric edges.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-loop-tag-routemap',
      title: 'Symmetric Route-Tag Loop Prevention',
      mode: 'Router Config',
      syntax: 'match tag <tag-value> / set tag <tag-value>',
      purpose:
        'Tag redistributed prefixes at each ASBR boundary and drop tagged routes attempting to re-enter their origin domain.',
      exampleConfig: `route-map RM_EIGRP_TO_OSPF deny 10
 match tag 110
route-map RM_EIGRP_TO_OSPF permit 20
 set tag 100
!
route-map RM_OSPF_TO_EIGRP deny 10
 match tag 100
route-map RM_OSPF_TO_EIGRP permit 20
 set tag 110
!
router ospf 1
 redistribute eigrp 100 subnets route-map RM_EIGRP_TO_OSPF
 distance ospf external 175
!
router eigrp 100
 redistribute ospf 1 metric 10000 100 255 1 1500 route-map RM_OSPF_TO_EIGRP`,
      sampleOutput: `R1# show ip ospf database external 172.16.40.0
          OSPF Router with ID (10.255.0.1) (Process ID 1)
              Type-5 AS External Link States
LS age: 42
LS Type: AS External Link
Link State ID: 172.16.40.0 (External Network Number)
Advertising Router: 10.255.0.1
Metric Type: 2 (Larger than any link state path)
Metric: 20
External Route Tag: 100`,
      annotations: [
        {
          token: 'match tag 110',
          explanation: 'Blocks routes originally from OSPF from being fed back into OSPF.',
        },
        {
          token: 'set tag 100',
          explanation: 'Stamps EIGRP-originated prefixes with tag 100 inside the Type 5 LSA.',
        },
        {
          token: 'External Route Tag: 100',
          explanation: 'Confirms tag propagation across the OSPF domain to peer ASBRs.',
        },
      ],
    },
    {
      id: 'cmd-loop-eigrp-split-horizon',
      title: 'Control EIGRP Split Horizon per Interface',
      mode: 'Interface Config',
      syntax: '[no] ip split-horizon eigrp <as-number>',
      purpose:
        'Disable split horizon on hub-and-spoke multipoint interfaces (e.g., DMVPN) where spoke-to-spoke routing transits the hub.',
      exampleConfig: `interface Tunnel0
 ip address 172.16.100.1 255.255.255.0
 no ip split-horizon eigrp 100`,
      sampleOutput: `HUB# show ip eigrp interfaces detail Tunnel0
EIGRP-IPv4 Interfaces for AS(100)
                            Xmit Queue   PeerQ        Mean   Pacing Time   Multicast    Pending
Interface              Peers  Un/Reliable  Un/Reliable  SRTT   Un/Reliable   Flow Timer   Routes
Tu0                      2        0/0       0/0           12       0/1           50           0
Split-horizon is disabled`,
      annotations: [
        {
          token: 'no ip split-horizon eigrp 100',
          explanation:
            'Allows the hub to advertise routes learned from Spoke1 back out Tunnel0 to Spoke2.',
        },
        {
          token: 'Split-horizon is disabled',
          explanation: 'Verifies split horizon is off on the multipoint tunnel interface.',
        },
      ],
    },
    {
      id: 'cmd-loop-ospf-vrf-lite',
      title: 'Disable OSPF PE DN-Bit Check on VRF-Lite Routers',
      mode: 'Router Config',
      syntax: 'capability vrf-lite',
      purpose:
        'Allow a non-PE VRF-lite router to install OSPF LSAs carrying the DN-bit received from an upstream MPLS PE.',
      exampleConfig: `router ospf 10 vrf CORP
 capability vrf-lite
 network 10.10.0.0 0.0.255.255 area 0`,
      sampleOutput: `CE1# show ip ospf 10 | include VRF|Capability
 Routing Process "ospf 10" with ID 10.255.0.10 and Domain ID 0.0.0.10
Connected to MPLS VPN Superbackbone, VRF CORP
Capability vrf-lite enabled`,
      annotations: [
        {
          token: 'capability vrf-lite',
          explanation: 'Suppresses PE-only DN-bit and domain-tag loop checks so routes enter the VRF RIB.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'route-redistribution',
      targetTitle: 'Route Redistribution',
      relationship: 'secures',
      explanation:
        'Two-way redistribution requires route-map tagging and AD adjustments to prevent continuous route feedback across redundant ASBRs.',
      examScenario:
        'A flapping prefix alternates between EIGRP and OSPF every few seconds on R1/R2; applying tag-based deny rules stabilizes the RIB immediately.',
    },
    {
      targetTopicId: 'dmvpn-architecture',
      targetTitle: 'DMVPN Phases 1–3, NHRP & IPsec',
      relationship: 'interacts-with',
      explanation:
        'Split horizon on a DMVPN hub Tunnel interface must be disabled for EIGRP (or OSPF network type set to point-to-multipoint) so spokes learn each other’s prefixes.',
      examScenario:
        'Spokes form EIGRP adjacencies with the hub over DMVPN but cannot see peer spoke LANs because split horizon is still enabled on Tunnel0.',
    },
    {
      targetTopicId: 'mpls-l3vpn',
      targetTitle: 'MPLS Layer 3 VPN & MP-BGP',
      relationship: 'secures',
      explanation:
        'Dual-homed MPLS CE sites running OSPF or BGP rely on the OSPF DN-bit/domain-tag or BGP AS_PATH/SoO to stop VPN route looping.',
      examScenario:
        'A PE router ignores a Type 3 LSA received from a dual-homed CE because the DN-bit was set by the other PE router.',
    },
  ],
  labGuide: {
    title: 'Eliminating Two-Way Redistribution Loops with Route Tags',
    estimatedMinutes: 35,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Reproduce a suboptimal routing and feedback scenario across dual ASBRs.',
      'Deploy symmetric route-map tags (100 and 110) on R1 and R2.',
      'Validate External Route Tag visibility in the OSPF LSDB and EIGRP topology table.',
    ],
    devices: [
      {
        name: 'R1',
        role: 'ASBR 1 (EIGRP <-> OSPF)',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)'],
      },
      {
        name: 'R2',
        role: 'ASBR 2 (EIGRP <-> OSPF)',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)'],
      },
      {
        name: 'R3',
        role: 'OSPF Core Router',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.13.2/30)', 'Gi2 (10.0.34.1/30)', 'Lo3 (192.168.30.1/24)'],
      },
      {
        name: 'R4',
        role: 'EIGRP External Edge',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.24.2/30)', 'Gi2 (10.0.34.2/30)', 'Lo4 (172.16.40.1/24)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Deploy Unfiltered Mutual Redistribution',
        instruction:
          'Configure two-way redistribution between EIGRP 100 and OSPF 1 on both R1 and R2 without route-maps.',
        verificationCommand: 'show ip route 172.16.40.0',
        expectedResult: 'Observe route flapping or suboptimal next-hop selection via OSPF.',
      },
      {
        stepNumber: 2,
        title: 'Apply Symmetric Tagging Route-Maps',
        instruction:
          'Configure RM_EIGRP_TO_OSPF (deny tag 110, set tag 100) and RM_OSPF_TO_EIGRP (deny tag 100, set tag 110) on both R1 and R2.',
        cliHint: 'redistribute eigrp 100 subnets route-map RM_EIGRP_TO_OSPF',
        verificationCommand: 'show ip ospf database external',
        expectedResult: 'Type 5 LSAs for EIGRP prefixes carry External Route Tag 100.',
      },
      {
        stepNumber: 3,
        title: 'Verify Tag Filtering & AD Convergence',
        instruction:
          'Adjust distance ospf external 175 on R1/R2 and verify EIGRP topology entries show tag 110 for OSPF prefixes.',
        verificationCommand: 'show ip eigrp topology 192.168.30.0/24',
        expectedResult: 'External data shows Origin 10.255.0.x and External Tag 110; zero loop feedback.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'EIGRP prefixes still loop back from OSPF into EIGRP on R2 despite applying RM_OSPF_TO_EIGRP.',
        rootCause:
          'R1 forgot the subnets keyword or failed to apply RM_EIGRP_TO_OSPF, leaving tag 0 on the OSPF Type 5 LSA.',
        fix: 'Verify show ip ospf database external shows External Route Tag 100 from every ASBR.',
      },
      {
        symptom:
          'An OSPF intra-area prefix is not matched by match tag 110 in a downstream OSPF-to-BGP route-map.',
        rootCause:
          'Intra-area and inter-area OSPF LSAs (Types 1, 2, 3) do not contain a tag field; only Type 5/7 LSAs carry tags.',
        fix: 'Match OSPF intra/inter-area routes using prefix-lists or route-type (match route-type internal).',
      },
    ],
  },
};
