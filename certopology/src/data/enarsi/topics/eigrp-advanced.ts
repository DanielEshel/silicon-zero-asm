import type { Topic } from '@/types/curriculum';

export const eigrpAdvancedTopic: Topic = {
  id: 'eigrp-advanced',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.6',
  title: 'EIGRP Classic & Named Mode',
  subtitle: 'Protocol 88 Framing, Neighbor TLVs, Wide Metrics, DUAL, SIA Timers, Variance & Named Mode',
  summary:
    'Master EIGRP from IP Protocol 88 packet headers upward: RTP reliable transport, Hello TLVs and initial synchronization, Classic and 64-bit Wide Metric TLVs with metric rib-scale, DUAL Feasibility Conditions and SIA keepalives, Stub leak-maps, unequal-cost Variance, Classic vs. Named Mode with HMAC-SHA-256 and DMVPN tuning, and systematic troubleshooting.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 65,
  protocolTags: ['EIGRP', 'Routing', 'IPv6', 'Security', 'Troubleshooting'],
  rfcReferences: ['RFC 7868'],
  officialDocs: [
    {
      title: 'IP Routing: EIGRP Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_eigrp/configuration/xe-17/iproute-eigrp-xe-17-book.html',
      note: 'Covers EIGRP Named Mode hierarchy, Wide Metrics, Stub routing, and HMAC-SHA-256 authentication.',
    },
    {
      title: 'Enhanced Interior Gateway Routing Protocol (EIGRP) Comprehensive Guide',
      source: 'Cisco TechNote',
      url: 'https://www.cisco.com/c/en/us/support/docs/ip/enhanced-interior-gateway-routing-protocol-eigrp/16406-eigrp-toc.html',
      note: 'Detailed DUAL state machine walkthrough, Feasibility Condition proofs, and SIA troubleshooting.',
    },
    {
      title: 'RFC 7868 — Cisco Enhanced Interior Gateway Routing Protocol (EIGRP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7868',
      note: 'Defines IP Protocol 88 packet format, RTP reliable transport, Wide Metric TLVs, and DUAL.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Enterprise Core Router (IOS XE)',
      roleInDomain: 'Runs EIGRP Named Mode over 10G/40G/100G core trunks using 64-bit Wide Metrics.',
      protocolExchange:
        'Exchanges IP Protocol 88 Hello/Update/Query/Reply packets on multicast 224.0.0.10 (FF02::A for IPv6) with Wide Metric TLVs (0x0602/0x0603).',
      failureImpact:
        'If Classic Mode peers share the core without Wide Metrics, 10G and 100G links tie at bandwidth floor 1, causing suboptimal path selection.',
    },
    {
      equipmentType: 'Campus L3 Distribution Switch (Catalyst 9300/9500)',
      roleInDomain: 'Terminates access VLAN SVIs as passive-interface defaults while peering upstream over routed uplinks.',
      protocolExchange:
        'Advertises SVI subnets as Internal EIGRP routes and processes SIA-Query/SIA-Reply keepalives during topology convergence.',
      failureImpact:
        'Omitting passive-interface default exposes SVIs to rogue EIGRP neighbor hijacks and forces unnecessary Query propagation into access VLANs.',
    },
    {
      equipmentType: 'DMVPN Hub / WAN Edge Router',
      roleInDomain: 'Acts as Query boundary for branch spokes and performs summarization or leak-map policy.',
      protocolExchange:
        'Disables split horizon on multipoint Tunnel0 and enforces eigrp stub peer tracking so branch flaps do not trigger WAN-wide Queries.',
      failureImpact:
        'Missing stub configuration on spokes or split horizon left enabled on the hub causes spoke route blackholing or 180s Stuck-in-Active resets.',
    },
    {
      equipmentType: 'Next-Gen Firewall / Transit Security Appliance',
      roleInDomain: 'Enforces IP Protocol 88 multicast/unicast inspection between campus and data center zones.',
      protocolExchange:
        'Must permit IP Protocol 88 to 224.0.0.10 (Hellos) and unicast RTP (Update/Query/Reply/Ack) between EIGRP peer interfaces.',
      failureImpact:
        'Permitting multicast 224.0.0.10 Hellos while blocking unicast IP Protocol 88 packets leaves adjacencies flapping in Init/Pending state due to missing RTP ACKs.',
    },
  ],
  prerequisites: ['ad-route-selection', 'route-summarization'],
  relatedTopicIds: [
    'loop-prevention',
    'route-redistribution',
    'route-summarization',
    'dmvpn-architecture',
  ],
  sections: [
    {
      id: 'eigrp-advanced-s1',
      heading: 'EIGRP Fundamentals & Packet Framing',
      summary: 'Explore the advanced distance-vector model, IP Protocol 88 encapsulation, the 20-byte EIGRP common header, TLV framing, and RTP message types.',
      content: [
        'Enhanced Interior Gateway Routing Protocol (EIGRP, RFC 7868) is an advanced distance-vector protocol that pairs fast, loop-free Diffusing Update Algorithm (DUAL) convergence with event-driven incremental updates. This part covers EIGRP’s direct IP Protocol `88` transport, its 20-byte common header, Type-Length-Value (TLV) framing, and Reliable Transport Protocol (RTP) delivery mechanics.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s1-l1',
          heading: 'Advanced Distance-Vector Architecture & IP Protocol 88',
          summary: 'Understand how EIGRP combines distance-vector advertisements with DUAL loop freedom and direct IP Protocol 88 transport.',
          content: [
            'Unlike legacy distance-vector protocols that broadcast full routing tables on fixed timers, or link-state protocols that flood complete area maps for SPF calculation, EIGRP exchanges only topology changes and delegates loop prevention to DUAL (Part 4). Routers do not maintain a full graph of remote links; instead, each router stores every neighbor’s reported metric toward each prefix and independently tracks loop-free backups.',
            'EIGRP encapsulates directly inside IP using Protocol number `88` (`0x58`), bypassing TCP and UDP so its built-in Reliable Transport Protocol (RTP) controls timing and acknowledgments. Multicast packets target link-local `224.0.0.10` for IPv4 and `FF02::A` for IPv6 with `TTL 1` (or Hop Limit `1`), while unicast IP Protocol `88` handles initial neighbor synchronization, targeted acknowledgments, and retransmissions.',
            'On Cisco IOS-XE, EIGRP assigns default Administrative Distances of `90` for internal routes, `170` for external redistributed routes, and `5` for locally generated summary `Null0` routes. Neighbor discovery, metric calculation, and loop-free failover all operate identically across IPv4 and IPv6 address families.',
          ],
          sequence: [
            {
              label: 'Discover Neighbors',
              detail: 'Send periodic multicast Hello packets on `224.0.0.10` (`FF02::A`) to verify matching AS number, K-values, primary subnet, and authentication (Part 2).',
            },
            {
              label: 'Synchronize Topology',
              detail: 'Exchange unicast `Update` packets flagged with `INIT` and `EOT` via RTP until both peers hold each other’s reachable prefixes (Part 2).',
            },
            {
              label: 'Evaluate DUAL Paths',
              detail: 'Compute composite metrics (Part 3) and apply the Feasibility Condition (`RD < FD`) to elect a Successor and loop-free Feasible Successors (Part 4).',
            },
            {
              label: 'Install RIB & FIB',
              detail: 'Submit best paths (`AD 90` internal, `AD 170` external) to the routing table and react with incremental `Update` or `Query` messages only when topology changes.',
            },
          ],
          keyTakeaways: [
            'EIGRP runs directly over IP Protocol `88` using link-local multicast `224.0.0.10` (`FF02::A`) and unicast RTP packets.',
            'IOS-XE defaults assign Administrative Distance `90` to internal EIGRP routes, `170` to external routes, and `5` to local summaries.',
            'Routers transmit incremental updates only on topology change and rely on DUAL (`RD < FD`) rather than periodic full-table broadcasts.',
          ],
        },
        {
          id: 'eigrp-advanced-s1-l2',
          heading: 'EIGRP Common Header & Generic TLV Framing',
          summary: 'Inspect every field of the 20-byte EIGRP common header and the 4-byte generic TLV wrapper.',
          content: [
            'Every EIGRP message begins with the fixed 20-byte Common Header specified in RFC 7868 Section 6.5. Before decoding any route or parameter payload, the receiving router validates `Version` (`2`), verifies the one’s-complement `Checksum` across the PDU, and confirms that `Virtual Router ID` and `AS Number` match the local process.',
            'Following the 20-byte Common Header, EIGRP packs all protocol data into variable-length Type-Length-Value (TLV) blocks. The 16-bit `Type` splits into a high byte (`Protocol ID`: `0x00` General, `0x01` IPv4, `0x04` IPv6, `0x06` Multiprotocol) and a low byte identifying the specific payload, while the 16-bit `Length` counts the total octet length of that TLV including its 4-byte header.',
          ],
          headerDiagrams: [
            {
              id: 'eigrp-common-header',
              title: 'EIGRP Common Packet Header (20 Bytes)',
              subtitle: 'Shared outer header prepended to every IP Protocol 88 EIGRP PDU (RFC 7868 Section 6.5)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88, TTL 1, dst 224.0.0.10 or unicast)',
                'EIGRP Common Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (EIGRP common header) + 20 bytes (IPv4)',
              fields: [
                {
                  name: 'Version',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '2',
                  description: 'EIGRP protocol header version (2). Distinct from the software/TLV revision inside the Software Version TLV; receivers drop unsupported versions.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Opcode',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '5 (Hello / Ack)',
                  description: 'Identifies the EIGRP packet type: 1=Update, 2=Request, 3=Query, 4=Reply, 5=Hello (or unicast Ack when Ack!=0), 10=SIA-Query, 11=SIA-Reply.',
                  colorTone: 'blue',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x4A2F',
                  description: 'Standard IP 16-bit one’s-complement checksum covering the entire EIGRP packet excluding the IP header. Failed packets are silently dropped.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flags',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x00000001 (INIT)',
                  description: 'Control bitmask: 0x00000001=INIT (initial startup sync), 0x00000002=CR (Conditional Receive for reliable multicast), 0x00000004=RS (Restart/NSF), 0x00000008=EOT (End-of-Table). Remaining bits are 0.',
                  colorTone: 'amber',
                },
                {
                  name: 'Sequence',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '42',
                  description: 'RTP sequence number assigned to reliable packets (Update, Query, Reply, SIA-Query, SIA-Reply). Set to 0 in unreliable Hellos and standalone ACKs.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Ack',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '41',
                  description: 'Acknowledges the peer’s last received reliable RTP Sequence number; 0 when no acknowledgment is carried. A unicast Opcode 5 packet with non-zero Ack acts as an ACK.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Virtual Router ID',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0x0000',
                  description: 'Distinguishes virtual router/service instances in multi-AF and VRF deployments (`0x0000`=Unicast AF, `0x0001`=Multicast AF, `0x8000`=Unicast Service Family); packets with unknown VRIDs are discarded.',
                  colorTone: 'violet',
                },
                {
                  name: 'Autonomous System',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '100',
                  description: '16-bit EIGRP Autonomous System number. Must match the receiving interface’s process AS number for the packet to be processed.',
                  colorTone: 'rose',
                },
              ],
            },
            {
              id: 'eigrp-generic-tlv',
              title: 'Generic EIGRP TLV Wrapper (4-Byte Header + Value)',
              subtitle: 'Standard Type-Length-Value framing shared by all General, Classic Route, and Wide Metric TLVs (RFC 7868 Section 6.6)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88)',
                'EIGRP Common Header (20 B)',
                'Generic EIGRP TLV',
              ],
              totalOverheadBytes: '4 bytes TLV header + variable value payload',
              fields: [
                {
                  name: 'Type High (Protocol ID)',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '0x01 (IPv4)',
                  description: 'Protocol family identifier: 0x00=General TLVs, 0x01=IPv4 Classic TLVs, 0x04=IPv6 Classic TLVs, 0x06=Multiprotocol Wide Metric TLVs.',
                  colorTone: 'blue',
                },
                {
                  name: 'Type Low (TLV Code)',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x02 (Internal Route)',
                  description: 'Payload type within Protocol ID: e.g., under 0x00: 0x01=Parameters, 0x02=Authentication, 0x03=Sequence, 0x04=Software Version, 0x06=Peer Info (Stub); under 0x01/0x06: 0x02=Internal, 0x03=External.',
                  colorTone: 'violet',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '28',
                  description: 'Total length of this TLV in octets including the 4-byte Type and Length header. Receivers advance by Length bytes to locate the next TLV.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Value',
                  bits: 'Variable',
                  offset: 'Bytes 4+',
                  valueExample: 'Parameters, Auth, or Route Data',
                  description: 'Variable-length payload decoded according to the 16-bit Type field; length equals (Length - 4) bytes.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The 20-byte EIGRP Common Header validates `Version`, `Checksum`, `Virtual Router ID`, and `Autonomous System` before parsing TLVs.',
            '`Flags` (`INIT`, `CR`, `RS`, `EOT`) coordinate initial database transfer, reliable multicast conditioning, graceful restart, and startup completion.',
            'Every TLV carries a 4-byte `Type High`/`Type Low`/`Length` prefix so unknown or multi-TLV payloads can be skipped or parsed cleanly.',
          ],
        },
        {
          id: 'eigrp-advanced-s1-l3',
          heading: 'Reliable Transport Protocol (RTP) & EIGRP Packet Types',
          summary: 'Compare all EIGRP opcodes and examine how RTP balances unreliable periodic Hellos against reliable multicast and unicast sequencing.',
          content: [
            'EIGRP’s Reliable Transport Protocol (RTP) separates unreliable discovery from lossless state changes. Periodic `Hello` packets (`Opcode 5` with `Sequence 0` and `Ack 0`) require no acknowledgment because another Hello arrives within seconds. All topology-changing messages—`Update`, `Query`, `Reply`, `SIA-Query`, and `SIA-Reply`—carry a non-zero `Sequence` number and must be explicitly acknowledged.',
            'On multi-access segments, RTP sends multicast reliable updates to `224.0.0.10` (`FF02::A`) and expects each peer to return a unicast `Ack` (`Opcode 5` with `Sequence 0` and non-zero `Ack`). If a peer misses a multicast packet, the sender switches to unicast retransmission for that specific neighbor while conditioning remaining peers with the `SEQUENCE_TYPE` (`0x0003`) TLV and `CR` (`0x02`) flag. If 16 unicast retransmissions go unacknowledged, IOS-XE tears down the peer with `retry limit exceeded` (Part 6).',
          ],
          comparisonTable: {
            headers: ['Opcode', 'Packet Type', 'Delivery', 'Addressing', 'Protocol Role'],
            rows: [
              ['`5`', 'Hello (`Ack == 0`)', 'Unreliable (`Seq 0`)', 'Multicast `224.0.0.10` / `FF02::A`', 'Neighbor discovery, parameter check, keepalive, stub signaling'],
              ['`5`', 'ACK (`Ack != 0`)', 'Unreliable (`Seq 0`)', 'Unicast to sender', 'Confirms receipt of a peer’s reliable `Sequence` number'],
              ['`1`', 'Update', 'Reliable (`Seq != 0`)', 'Unicast (`INIT`/sync) or Multicast', 'Advertises reachable prefixes, `INIT`/`EOT` flags, and poisoned withdrawals'],
              ['`3`', 'Query', 'Reliable (`Seq != 0`)', 'Multicast or Unicast', 'Asks non-stub peers for an alternate loop-free path when Successor fails (Part 4)'],
              ['`4`', 'Reply', 'Reliable (`Seq != 0`)', 'Unicast to querying peer', 'Returns best metric or unreachable poison in response to a `Query`'],
              ['`10`', 'SIA-Query', 'Reliable (`Seq != 0`)', 'Unicast to slow peer', 'Sent at 50% of `active-time` to check whether a non-replying peer is alive'],
              ['`11`', 'SIA-Reply', 'Reliable (`Seq != 0`)', 'Unicast to querying peer', 'Confirms peer is still awaiting downstream replies and resets SIA counter'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Mixed Multicast and Unicast RTP Addressing',
            body: 'EIGRP relies on both link-local multicast (`224.0.0.10` / `FF02::A`) for Hellos and reliable updates, and unicast IP Protocol `88` for `INIT` syncs, `Reply` packets, `Ack` packets, and retransmissions. Blocking unicast Protocol `88` breaks reliable RTP completion even when Hellos succeed (see Part 6).',
          },
          keyTakeaways: [
            'Hellos and standalone ACKs use `Opcode 5` and `Sequence 0`; an ACK is simply a unicast Hello carrying a non-zero `Ack` value.',
            '`Update`, `Query`, `Reply`, `SIA-Query`, and `SIA-Reply` require RTP acknowledgments and reset the peer after 16 failed unicast retries.',
            'RTP uses `CR` (`0x02`) and `SEQUENCE_TYPE` (`0x0003`) TLVs on shared links so slow peers receive unicast catch-up without stalling fast peers.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'eigrp-equipment-diagram',
        title: 'Enterprise EIGRP Named Mode & Query-Boundary Interaction',
        caption: 'Core routers run 64-bit Wide Metrics, Catalyst switches isolate SVIs via passive-interface, firewalls permit multicast + unicast Protocol 88, and WAN spokes block Queries via Stub + Leak-Map.',
        nodes: [
          { id: 'core1', label: 'Core-R1', role: 'IOS-XE Named Mode Core', x: 25, y: 25, tone: 'blue' },
          { id: 'cat1', label: 'Dist-C9500', role: 'L3 Switch (Passive SVIs)', x: 25, y: 75, tone: 'emerald' },
          { id: 'fw1', label: 'Transit-FW', role: 'Firewall (Proto 88 Policy)', x: 55, y: 50, tone: 'amber' },
          { id: 'wan1', label: 'WAN-Hub', role: 'DMVPN Hub (No Split-Horizon)', x: 82, y: 25, tone: 'violet' },
          { id: 'spoke1', label: 'Branch-Spoke', role: 'EIGRP Stub + Leak-Map', x: 82, y: 75, tone: 'cyan' },
        ],
        links: [
          { fromId: 'core1', toId: 'cat1', label: 'Wide Metrics 64-bit', protocol: 'EIGRP AS 100', bidirectional: true },
          { fromId: 'core1', toId: 'fw1', label: '224.0.0.10 + Unicast RTP', protocol: 'IP Proto 88', bidirectional: true },
          { fromId: 'fw1', toId: 'wan1', label: 'HMAC-SHA-256 Auth', protocol: 'EIGRP Named', bidirectional: true },
          { fromId: 'wan1', toId: 'spoke1', label: 'Stub Suppresses Queries', protocol: 'EIGRP Stub', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'EIGRP runs directly over IP Protocol `88` (`224.0.0.10` / `FF02::A` multicast plus unicast RTP) with default ADs `90` internal, `170` external, and `5` summary.',
        'All PDUs share a 20-byte Common Header (`Version`, `Opcode`, `Checksum`, `Flags`, `Sequence`, `Ack`, `Virtual Router ID`, `AS`) followed by 4-byte `Type`/`Length` TLVs.',
        'RTP delivers `Update`, `Query`, `Reply`, `SIA-Query`, and `SIA-Reply` reliably while keeping periodic Hellos and ACKs (`Opcode 5`, `Sequence 0`) unacknowledged.',
        'Hellos use link-local multicast (`224.0.0.10` / `FF02::A`), whereas `Ack` packets, `INIT`/`EOT` syncs, `Reply` messages, and RTP retransmissions travel as unicast IP Protocol `88`.',
      ],
    },
    {
      id: 'eigrp-advanced-s2',
      heading: 'Neighbor Formation & Hello Mechanics',
      summary: 'Decode General TLVs carried in Hello packets, map neighbor adjacency checks to header fields, trace INIT/EOT synchronization, and compare Hello/Hold timers.',
      content: [
        'Before EIGRP routers exchange routing prefixes, they discover peers on shared links using periodic Hello messages and negotiate protocol parameters via General TLVs. This part examines every Hello TLV, maps adjacency criteria directly to wire fields, and traces the initial startup update handshake.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s2-l1',
          heading: 'Hello Packet TLVs: Parameter, Software Version, Authentication & Stub',
          summary: 'Inspect the General (0x00xx) TLVs inside Hello packets, starting with the 12-byte Parameter TLV.',
          content: [
            'Hello packets (`Opcode 5`, `Sequence 0`, `Ack 0`) carry General (`0x00xx`) TLVs that declare interface parameters, software revisions, cryptographic authentication, and stub status. Every Hello includes the 12-byte `Parameter` TLV (`0x0001`) carrying metric weights `K1` through `K6` and the sender’s `Hold Time`, plus the `Software Version` TLV (`0x0004`) listing four 1-byte fields (vendor OS major/minor and EIGRP major/minor revisions) so peers agree on TLV compatibility.',
            'When authentication is configured, every EIGRP packet—including Hellos—carries an `Authentication` TLV (`0x0002`) encoding `Auth Type` (`0x02` for MD5, `0x03` for SHA-256), `Auth Length`, Key ID, and cryptographic digest. Stub routers also include the `Peer Information (Stub)` TLV (`0x0006`) inside Hellos to notify upstream neighbors of their stub flags and suppress DUAL Queries (Part 4).',
          ],
          headerDiagrams: [
            {
              id: 'eigrp-parameter-tlv',
              title: 'EIGRP Parameter TLV (Type 0x0001, 12 Bytes)',
              subtitle: 'Carried in Hello and initial Update PDUs to advertise K1–K6 metric weights and Hold Time (RFC 7868 Section 6.7.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88, TTL 1, dst 224.0.0.10)',
                'EIGRP Common Header (20 B, Opcode 5)',
                'Parameter TLV (0x0001, 12 B)',
              ],
              totalOverheadBytes: '12 bytes',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0001',
                  description: 'General Parameter TLV identifier (Protocol ID 0x00, TLV Code 0x01).',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '12 (0x000C)',
                  description: 'Fixed total TLV length in bytes (12 octets including Type and Length).',
                  colorTone: 'zinc',
                },
                {
                  name: 'K1',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '1',
                  description: 'Bandwidth (Throughput) weight; IOS-XE default is 1. Must match neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'K2',
                  bits: '8 bits',
                  offset: 'Byte 5',
                  valueExample: '0',
                  description: 'Load weight; IOS-XE default is 0 (load ignored). Must match neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'K3',
                  bits: '8 bits',
                  offset: 'Byte 6',
                  valueExample: '1',
                  description: 'Delay (Latency) weight; IOS-XE default is 1. Must match neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'K4',
                  bits: '8 bits',
                  offset: 'Byte 7',
                  valueExample: '0',
                  description: 'Reliability numerator weight; IOS-XE default is 0. Must match neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'K5',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '0',
                  description: 'Reliability denominator modifier weight; IOS-XE default is 0. Must match neighbors.',
                  colorTone: 'emerald',
                },
                {
                  name: 'K6',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '0',
                  description: 'Extended Attribute weight (jitter/energy) introduced for Named Mode Wide Metrics; default 0. Must match neighbors.',
                  colorTone: 'violet',
                },
                {
                  name: 'Hold Time',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '15',
                  description: 'Seconds the receiving neighbor waits before declaring this sender down (IOS-XE default 15s on LAN links, 180s on <= T1 NBMA). Does not have to match neighbors.',
                  colorTone: 'amber',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['TLV Type', 'Name', 'Key Contents', 'Adjacency Impact'],
            rows: [
              ['`0x0001`', 'Parameter', '`K1`–`K6` weights and `Hold Time`', '`K1`–`K6` must match identically; `Hold Time` informs the peer locally'],
              ['`0x0002`', 'Authentication', '`Auth Type` (`0x02` MD5 / `0x03` SHA-256), Key ID, Digest', 'Mismatch or invalid digest causes silent packet discard'],
              ['`0x0004`', 'Software Version', 'Vendor OS major/minor and EIGRP major/minor revision', 'Identifies Wide Metric / Classic TLV format compatibility'],
              ['`0x0006`', 'Stub / Peer Info', 'Stub capability flags (connected, summary, static, redistributed, receive-only)', 'Instructs upstream peers to suppress DUAL Queries to this router'],
            ],
          },
          keyTakeaways: [
            'Hello packets carry General (`0x00xx`) TLVs including `Parameter` (`0x0001`), `Authentication` (`0x0002`), `Software Version` (`0x0004`), and `Stub` (`0x0006`).',
            'The 12-byte `Parameter` TLV encodes all six K-values (`K1`–`K6`) plus the sender’s `Hold Time` in seconds.',
            '`Software Version` (`0x0004`) signals OS and EIGRP protocol revisions so Named Mode and Classic peers negotiate TLV compatibility automatically.',
          ],
        },
        {
          id: 'eigrp-advanced-s2-l2',
          heading: 'Neighbor Adjacency Requirements & Hello/Hold Timers',
          summary: 'Map the four mandatory EIGRP neighbor validation rules to exact packet fields and contrast timer semantics against OSPF.',
          content: [
            'For two EIGRP routers to establish and maintain an adjacency, incoming Hello packets must satisfy four strict field checks. First, the `Autonomous System` field (`Bytes 18–19` of the Common Header) must match the receiving process. Second, all six K-values (`K1`–`K6`, `Bytes 4–9` of the `Parameter` TLV) must match identically; any discrepancy logs `%DUAL-5-NBRCHANGE: K-value mismatch`.',
            'Third, both neighbors must share the same primary IP subnet (verified by the IPv4 source address falling inside the receiving interface’s primary subnet mask, or valid link-local `FE80::` adjacency on the shared link for EIGRPv6); secondary IP addresses cannot form adjacencies. Fourth, if authentication is enabled, the `Authentication` TLV (`0x0002`) Key ID and cryptographic digest must verify successfully.',
            'On Cisco IOS-XE, default `Hello` and `Hold` timers are `5` seconds / `15` seconds on Ethernet and high-speed links (> 1.544 Mbps), and `60` seconds / `180` seconds on multipoint NBMA interfaces at or below T1 (`1.544` Mbps). Crucially, EIGRP does not require matching Hello or Hold timers between peers because each router simply honors the `Hold Time` value advertised inside its neighbor’s `Parameter` TLV.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Asymmetric Hello and Hold Timers Still Form Adjacency',
            body: 'Unlike OSPF, mismatched `hello-interval` or `hold-time` values never block EIGRP neighbor formation. If R1 uses `2s`/`6s` and R2 uses `5s`/`15s`, R2 drops R1 after `6` seconds without Hellos while R1 holds R2 for `15` seconds; instability occurs only if a router advertises a Hold Time shorter than its own Hello interval.',
          },
          keyTakeaways: [
            'Four items must match for EIGRP adjacency: `AS Number`, `K1`–`K6` weights, primary subnet (or IPv6 link-local), and authentication.',
            'IOS-XE defaults are `5s` Hello / `15s` Hold on links faster than T1 and `60s` / `180s` on <= T1 multipoint NBMA links.',
            'Hello and Hold timers do not need to match between neighbors; each router tells its peer how long to wait via the `Hold Time` field.',
          ],
        },
        {
          id: 'eigrp-advanced-s2-l3',
          heading: 'Initial Topology Sync (INIT & EOT Flag Exchange)',
          summary: 'Trace how new peers transition from Pending to Up using reliable unicast INIT and End-of-Table Update handshakes.',
          content: [
            'Receiving a valid Hello does not immediately populate routing tables; it triggers a reliable unicast synchronization sequence controlled by RTP `Flags` (`Bytes 4–7` of the Common Header). Until the initial handshake finishes, IOS-XE marks the neighbor as `Pending` in the neighbor table.',
          ],
          sequence: [
            {
              label: '1. Receive First Valid Hello',
              detail: 'Router R1 hears R2’s Hello, validates AS, K-values, subnet, and auth, adds R2 to its neighbor table as `Pending`, and starts R2’s Hold timer.',
            },
            {
              label: '2. Transmit Unicast INIT Update',
              detail: 'R1 immediately sends an empty unicast `Update` (`Opcode 1`) with the `INIT` flag (`0x00000001`) set and a non-zero RTP `Sequence` number.',
            },
            {
              label: '3. Exchange Acknowledgment & Peer INIT',
              detail: 'R2 acknowledges R1’s `INIT` Update (clearing R2’s `Pending` state on R1) and sends its own unicast `INIT` Update back to R1 for acknowledgment.',
            },
            {
              label: '4. Stream Initial Routes & Mark EOT',
              detail: 'Both routers stream their full reachable topology tables in reliable unicast `Update` packets (subject to split horizon, Part 5) and set `EOT` (`0x00000008`) on the final packet.',
            },
          ],
          keyTakeaways: [
            'Initial database exchange uses reliable unicast `Update` packets flagged with `INIT` (`0x00000001`) rather than multicast.',
            'A peer stays `Pending` until it acknowledges the local router’s `INIT` Update, preventing premature route updates.',
            'The `EOT` flag (`0x00000008`) marks completion of startup topology transfer before steady-state incremental updates begin.',
          ],
        },
      ],
      keyTakeaways: [
        'Hello packets carry General TLVs (`0x0001` Parameter, `0x0002` Auth, `0x0004` Software Version, `0x0006` Stub) to negotiate parameters before sync.',
        'EIGRP requires matching `AS Number`, `K1`–`K6` weights, primary subnet, and authentication—never matching Hello/Hold timers.',
        'New peers synchronize via unicast `INIT` and `EOT` flagged `Update` messages over RTP before steady-state incremental convergence begins.',
      ],
    },
    {
      id: 'eigrp-advanced-s3',
      heading: 'Route TLVs, Metrics & Topology Table',
      summary: 'Decode Classic IPv4 internal and external route TLVs, compute 32-bit Classic and 64-bit Wide Metrics with metric rib-scale, and read the topology table.',
      content: [
        'Once peers complete `INIT`/`EOT` synchronization, `Update`, `Query`, and `Reply` messages carry prefix reachability inside route TLVs. This part dissects Classic internal and external route TLVs, explains Classic 32-bit vs. Named Mode 64-bit Wide Metric math with `metric rib-scale`, and maps those wire values into the EIGRP topology table.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s3-l1',
          heading: 'Classic IPv4 Internal (0x0102) & External (0x0103) Route TLVs',
          summary: 'Inspect every field in Classic IPv4 Internal and External Route TLVs, including Next Hop, vector metrics, external metadata, and prefix compression.',
          content: [
            'Classic EIGRP distinguishes native AS prefixes (`0x0102` IPv4 Internal Route TLV) from redistributed routes (`0x0103` IPv4 External Route TLV). Both TLVs carry the exact same 16-byte Classic vector metric block (`Delay`, `Bandwidth`, `MTU`, `Hop Count`, `Reliability`, `Load`, and tag/flags) plus a compressed `Destination` address encoding only `ceil(Prefix Length / 8)` octets (`3` bytes for `/24`, `4` bytes for `/25`–`/32`, `0` bytes for `/0`).',
            'Setting `Next Hop` (`Bytes 4–7`) to `0.0.0.0` instructs the receiver to use the sending router’s IP source address, whereas a non-zero IP enables third-party next-hop redirection (used on DMVPN Phase 2 hubs, Part 5). The External TLV (`0x0103`) prepends 20 bytes of origin metadata (`Originating Router`, `Originating AS`, 32-bit `Arbitrary Tag`, `External Protocol Metric`, `External Protocol ID`, and `Exterior Flags`) so administrators can identify redistribution sources and filter on route tags across the AS.',
          ],
          headerDiagrams: [
            {
              id: 'eigrp-classic-internal-tlv',
              title: 'IPv4 Classic Internal Route TLV (Type 0x0102)',
              subtitle: 'Carries native EIGRP IPv4 prefixes and Classic vector metrics inside Update, Query, and Reply PDUs (RFC 7868 Section 6.8.5.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88)',
                'EIGRP Common Header (20 B)',
                'IPv4 Internal Route TLV (0x0102)',
              ],
              totalOverheadBytes: '25 bytes fixed + 0–4 bytes destination (28 B for /24)',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0102',
                  description: 'Protocol ID 0x01 (IPv4 Classic) and TLV Code 0x02 (Internal Route).',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '28',
                  description: 'Total length of this TLV in bytes (25 + ceil(Prefix Length / 8) octets).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next Hop',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0.0.0.0',
                  description: 'Forwarding IPv4 address for the prefix; 0.0.0.0 directs peers to use the packet’s IP source address.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Delay (Scaled)',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '25600',
                  description: 'Cumulative one-way delay in 10-microsecond units multiplied by 256 (0xFFFFFFFF poisons the route as unreachable).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Bandwidth (Scaled)',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '2560',
                  description: 'Inverse minimum bottleneck bandwidth along the path scaled as (10^7 / min_bw_kbps) * 256.',
                  colorTone: 'emerald',
                },
                {
                  name: 'MTU',
                  bits: '24 bits',
                  offset: 'Bytes 16–18',
                  valueExample: '1500',
                  description: 'Minimum path MTU in bytes along the route. Tracked in topology entries but excluded from default composite metric math.',
                  colorTone: 'amber',
                },
                {
                  name: 'Hop Count',
                  bits: '8 bits',
                  offset: 'Byte 19',
                  valueExample: '1',
                  description: 'Number of router hops traversed. Routes exceeding metric maximum-hops (default 100, max 255) are marked unreachable.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reliability',
                  bits: '8 bits',
                  offset: 'Byte 20',
                  valueExample: '255',
                  description: 'Minimum link reliability along path from 0 to 255 (255 = 100% error-free). Factored only when K5 != 0 (with K4).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Load',
                  bits: '8 bits',
                  offset: 'Byte 21',
                  valueExample: '1',
                  description: 'Maximum link load along path from 1 to 255 (255 = 100% saturated). Factored only if K2 != 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Internal Tag',
                  bits: '8 bits',
                  offset: 'Byte 22',
                  valueExample: '0',
                  description: '8-bit internal administrative tag (0 if untagged; Bytes 22–23 were Reserved in pre-RFC implementations).',
                  colorTone: 'violet',
                },
                {
                  name: 'Flags',
                  bits: '8 bits',
                  offset: 'Byte 23',
                  valueExample: '0x00',
                  description: 'Route flags bitmask: 0x01=Source Withdraw, 0x02=Candidate Default, 0x04=Active.',
                  colorTone: 'violet',
                },
                {
                  name: 'Prefix Length',
                  bits: '8 bits',
                  offset: 'Byte 24',
                  valueExample: '24',
                  description: 'Subnet mask bit count (0–32) controlling how many Destination octets follow.',
                  colorTone: 'rose',
                },
                {
                  name: 'Destination',
                  bits: 'Variable (0–32 bits)',
                  offset: 'Bytes 25+',
                  valueExample: '172.16.40 (3 B for /24)',
                  description: 'Significant network prefix octets encoded as ceil(Prefix Length / 8) bytes (0 bytes for 0.0.0.0/0).',
                  colorTone: 'rose',
                },
              ],
            },
            {
              id: 'eigrp-classic-external-tlv',
              title: 'IPv4 Classic External Route TLV (Type 0x0103)',
              subtitle: 'Encodes redistributed IPv4 prefixes with originating router, foreign AS, protocol ID, and 32-bit admin tag (RFC 7868 Section 6.8.5.2)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 88)',
                'EIGRP Common Header (20 B)',
                'IPv4 External Route TLV (0x0103)',
              ],
              totalOverheadBytes: '45 bytes fixed + 0–4 bytes destination (48 B for /24)',
              fields: [
                {
                  name: 'Type',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '0x0103',
                  description: 'Protocol ID 0x01 (IPv4 Classic) and TLV Code 0x03 (External Route).',
                  colorTone: 'blue',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '48',
                  description: 'Total length of this TLV in bytes (45 + ceil(Prefix Length / 8) octets).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Next Hop',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0.0.0.0',
                  description: 'Forwarding IPv4 address; 0.0.0.0 instructs peers to use the sending router’s IP source address.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Originating Router',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '10.255.0.4',
                  description: 'Router ID of the ASBR that originally redistributed this prefix into EIGRP.',
                  colorTone: 'amber',
                },
                {
                  name: 'Originating AS',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '1',
                  description: 'Foreign Autonomous System or process ID of the external routing domain (0 for static/connected).',
                  colorTone: 'amber',
                },
                {
                  name: 'Arbitrary Tag',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '210',
                  description: '32-bit administrator tag set via route-map (`set tag`) and preserved untouched across EIGRP hops for loop prevention.',
                  colorTone: 'violet',
                },
                {
                  name: 'External Protocol Metric',
                  bits: '32 bits',
                  offset: 'Bytes 20–23',
                  valueExample: '20',
                  description: 'Original metric recorded in the foreign protocol before redistribution (informational; EIGRP uses seed vector metrics).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved',
                  bits: '16 bits',
                  offset: 'Bytes 24–25',
                  valueExample: '0x0000',
                  description: 'Reserved padding bytes set to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'External Protocol ID',
                  bits: '8 bits',
                  offset: 'Byte 26',
                  valueExample: '6 (OSPF)',
                  description: 'Source protocol code: 1=IGRP, 2=EIGRP, 3=Static, 4=RIP, 6=OSPF, 7=IS-IS, 9=BGP, 11=Connected.',
                  colorTone: 'blue',
                },
                {
                  name: 'Exterior Flags',
                  bits: '8 bits',
                  offset: 'Byte 27',
                  valueExample: '0x01',
                  description: 'Exterior flags bitmask: 0x01=External Route, 0x02=Candidate Default (CD).',
                  colorTone: 'violet',
                },
                {
                  name: 'Delay (Scaled)',
                  bits: '32 bits',
                  offset: 'Bytes 28–31',
                  valueExample: '25600',
                  description: 'Cumulative one-way delay in 10-microsecond units multiplied by 256 (0xFFFFFFFF poisons the route as unreachable).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Bandwidth (Scaled)',
                  bits: '32 bits',
                  offset: 'Bytes 32–35',
                  valueExample: '2560',
                  description: 'Inverse minimum bottleneck bandwidth scaled as (10^7 / min_bw_kbps) * 256.',
                  colorTone: 'emerald',
                },
                {
                  name: 'MTU',
                  bits: '24 bits',
                  offset: 'Bytes 36–38',
                  valueExample: '1500',
                  description: 'Minimum path MTU in bytes along the route; informational and excluded from composite metric math.',
                  colorTone: 'amber',
                },
                {
                  name: 'Hop Count',
                  bits: '8 bits',
                  offset: 'Byte 39',
                  valueExample: '1',
                  description: 'Router hops traversed; routes exceeding metric maximum-hops (default 100, max 255) are marked unreachable.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reliability',
                  bits: '8 bits',
                  offset: 'Byte 40',
                  valueExample: '255',
                  description: 'Minimum path reliability (0–255, 255 = 100% error-free); factored only when K5 != 0 (with K4).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Load',
                  bits: '8 bits',
                  offset: 'Byte 41',
                  valueExample: '1',
                  description: 'Maximum path load (1–255, 255 = 100% saturated); factored only when K2 != 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Internal Tag',
                  bits: '8 bits',
                  offset: 'Byte 42',
                  valueExample: '0',
                  description: '8-bit internal administrative tag (0 if untagged).',
                  colorTone: 'violet',
                },
                {
                  name: 'Flags',
                  bits: '8 bits',
                  offset: 'Byte 43',
                  valueExample: '0x00',
                  description: 'Classic route flags bitmask: 0x01=Source Withdraw, 0x02=Candidate Default (CD), 0x04=Active.',
                  colorTone: 'violet',
                },
                {
                  name: 'Prefix Length',
                  bits: '8 bits',
                  offset: 'Byte 44',
                  valueExample: '24',
                  description: 'Subnet mask bit count (0–32) controlling Destination octet length.',
                  colorTone: 'rose',
                },
                {
                  name: 'Destination',
                  bits: 'Variable (0–32 bits)',
                  offset: 'Bytes 45+',
                  valueExample: '198.51.100 (3 B for /24)',
                  description: 'Significant prefix octets encoded as ceil(Prefix Length / 8) bytes.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Classic Internal (`0x0102`) and External (`0x0103`) TLVs share the same 16-byte vector metric block and compressed prefix encoding.',
            'External TLVs add `Originating Router`, `Originating AS`, 32-bit `Arbitrary Tag`, `External Protocol Metric`, and `External Protocol ID`.',
            '`Next Hop` `0.0.0.0` defaults to the sender’s IP source address, while non-zero values enable third-party next-hop redirection.',
          ],
        },
        {
          id: 'eigrp-advanced-s3-l2',
          heading: 'Classic 32-Bit Composite Metric Formula',
          summary: 'Calculate Classic EIGRP composite metrics using default K1/K3 weights and recognize why 10G+ links tie.',
          content: [
            'Classic EIGRP computes a 32-bit composite metric from the vector metrics received in each route TLV combined with the receiving interface’s attributes. Under Cisco IOS-XE defaults (`K1=1`, `K2=0`, `K3=1`, `K4=0`, `K5=0`), only minimum bottleneck **Bandwidth** and cumulative **Delay** enter the calculation.',
            'When `K5` is `0`, the Classic formula simplifies to `Metric = 256 * ((K1 * 10^7 / min_bw_kbps) + (K2 * 10^7 / min_bw_kbps) / (256 - Load) + K3 * (total_delay_usec / 10))`. With default weights, this reduces to `256 * ((10^7 / min_bw_kbps) + (total_delay_usec / 10))`. (If `K5 != 0`, that sum is multiplied by `K5 / (Reliability + K4)`.)',
            'Because Classic EIGRP clamps `10^7 / min_bw_kbps` to a minimum floor of `1`, any link of `10` Gbps (`10,000,000` kbps) or faster yields the identical bandwidth component of `1`. Moreover, 1G and 10G Ethernet interfaces both default to `10` microseconds of delay (`1` in tens of microseconds), causing 10G, 40G, and 100G trunks to tie identically unless delay or bandwidth is manually tuned.',
          ],
          keyTakeaways: [
            'Default EIGRP weights (`K1=1, K3=1`, `K2=K4=K5=0`) compute metrics exclusively from minimum Bandwidth and cumulative Delay.',
            '`MTU` and `Hop Count` are carried in the vector metrics but do not enter the default composite metric formula.',
            'Classic integer math `10^7 / kbps` caps bandwidth differentiation at `10` Gbps, making 10G, 40G, and 100G interfaces tie.',
          ],
        },
        {
          id: 'eigrp-advanced-s3-l3',
          heading: '64-Bit Wide Metrics, K6 & metric rib-scale',
          summary: 'Resolve high-speed bandwidth ties with 64-bit Wide Metrics, picosecond latency, K6 extended attributes, and metric rib-scale.',
          content: [
            'EIGRP Named Mode replaces Classic TLVs with Multiprotocol Wide Metric TLVs (`0x0602` Internal / `0x0603` External), expanding `Delay` and `Bandwidth` to `48`-bit (`6`-byte) fields alongside `Offset` and `Priority` attributes. Wide Metrics multiply by `EIGRP_WIDE_SCALE` (`65,536`) to eliminate the 10 Gbps ceiling: `Throughput = (65536 * 10^7) / min_bw_kbps` (differentiating speeds up to `655` Tbps) and `Latency = (total_delay_ps * 65536) / 10^6` using picosecond interface delays.',
            'Named Mode also introduces `K6` (default `0`) for optional Extended Attributes such as jitter and energy. Because the 64-bit composite metric can easily exceed the IPv4/IPv6 RIB’s 32-bit metric ceiling (`4,294,967,295`), IOS-XE divides the 64-bit composite metric by `metric rib-scale` (default `128`, range `1–255`) before installing routes into the IP routing table.',
            'Changing `metric rib-scale` affects only local RIB metric representation, never DUAL topology comparisons or neighbor adjacency. Furthermore, Named Mode and Classic Mode routers peer seamlessly on the same subnet: Named Mode automatically down-scales Wide Metrics into Classic 32-bit TLVs (`0x0102`/`0x0103`) whenever it advertises routes to Classic neighbors.',
          ],
          comparisonTable: {
            headers: ['Attribute', 'Classic Metrics (32-Bit)', 'Wide Metrics (64-Bit Named Mode)'],
            rows: [
              ['Route TLVs', '`0x0102` Internal / `0x0103` External', '`0x0602` Internal / `0x0603` External'],
              ['Bandwidth Resolution', '`10^7 / kbps * 256` (caps at 10 Gbps)', '`(65536 * 10^7) / kbps` (scales to 655 Tbps)'],
              ['Delay Unit', 'Tens of microseconds (`10` usec units)', 'Picoseconds (`ps`), `48`-bit field'],
              ['K-Values', '`K1`–`K5` (`K1=1, K3=1` default)', '`K1`–`K6` (`K1=1, K3=1, K6=0` default)'],
              ['RIB Metric Scaling', 'Direct 1:1 32-bit metric', 'Divided by `metric rib-scale` (default `128`)'],
            ],
          },
          keyTakeaways: [
            'Wide Metrics use `65,536` scaling and picosecond latency inside `0x0602`/`0x0603` TLVs so 10G, 40G, and 100G links receive distinct metrics.',
            '`metric rib-scale 128` (default) scales 64-bit DUAL metrics down to fit the 32-bit IP RIB without altering DUAL path selection.',
            'Named Mode peers remain fully backward-compatible with Classic Mode routers by down-scaling metrics into `0x0102`/`0x0103` TLVs.',
          ],
        },
        {
          id: 'eigrp-advanced-s3-l4',
          heading: 'EIGRP Topology Table & Route Selection',
          summary: 'Read show ip eigrp topology outputs, distinguish Successor candidates from all-links entries, and compare EIGRP Administrative Distances.',
          content: [
            'EIGRP records every prefix learned from every neighbor in its topology table (`show ip eigrp topology` or `show eigrp address-family ipv4 topology`), storing the route state (`P` Passive or `A` Active, Part 4), local Feasible Distance (`FD`), and per-neighbor `(Composite Metric / Reported Distance)` pairs.',
            'Running `show ip eigrp topology` without arguments displays only the current Successor(s) and valid Feasible Successors (Part 4). Appending `all-links` reveals every advertised path, including backup paths whose Reported Distance fails the Feasibility Condition and cannot be installed without topology tuning.',
            'For equal-cost paths matching the lowest composite metric, IOS-XE installs up to `maximum-paths` entries (default `4`, configurable `1–32`) into the RIB as `ECMP` next hops, while unequal-cost paths require `variance` (Part 4). When competing against other routing protocols in the RIB, EIGRP defaults to `AD 90` for internal routes, `AD 170` for external redistributed routes (`D EX`), and `AD 5` for local summary `Null0` routes.',
          ],
          keyTakeaways: [
            '`show ip eigrp topology` displays only Successors and Feasible Successors; `all-links` is required to see non-feasible backups.',
            'Each entry lists `(Local Composite Metric / Neighbor Reported Distance)` alongside state (`P` Passive or `A` Active).',
            'IOS-XE installs up to `4` equal-cost paths by default (`maximum-paths 4`) with `AD 90` internal and `AD 170` external.',
          ],
        },
      ],
      keyTakeaways: [
        'Classic Internal (`0x0102`) and External (`0x0103`) route TLVs transport 16-byte vector metrics, `Next Hop`, compressed prefixes, and external origin tags.',
        'Classic metrics (`K1=1, K3=1`) stall at 10 Gbps due to `10^7 / kbps` truncation; Named Mode Wide Metrics use `65,536` throughput scaling and picosecond latency.',
        '`metric rib-scale` (default `128`) divides 64-bit Wide Metrics to fit 32-bit RIB tables without changing DUAL comparisons.',
        'Use `show ip eigrp topology all-links` to inspect non-feasible routes hidden from standard topology output.',
      ],
    },
    {
      id: 'eigrp-advanced-s4',
      heading: 'DUAL Convergence, SIA Timers, Stub Routing & Variance',
      summary: 'Master DUAL loop-free path election via RD < FD, Active Query/Reply diffusion, SIA keepalive timing, stub query boundaries with leak-maps, and variance load sharing.',
      content: [
        'EIGRP’s Diffusing Update Algorithm (DUAL) guarantees loop-free routing without full topology databases by enforcing a strict mathematical feasibility check on every backup path. This part traces `FD` and `RD` comparisons, Passive-to-Active `Query`/`Reply` diffusion, `SIA-Query` timers, `eigrp stub` query scoping with `leak-map`, and unequal-cost `variance`.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s4-l1',
          heading: 'Feasible Distance, Reported Distance & Feasibility Condition',
          summary: 'Verify loop freedom using FD, RD, Successor selection, and the strict RD < FD Feasibility Condition.',
          content: [
            'For every destination prefix, a router tracks two key metrics: **Reported Distance (`RD`)**, which is a neighbor’s own Feasible Distance advertised in its route TLV, and **Feasible Distance (`FD`)**, which is the lowest total composite metric from the local router to that destination recorded since the prefix last exited the Active state. The neighbor offering the lowest current total metric becomes the **Successor** and is installed in the RIB and FIB.',
            'To qualify as a loop-free **Feasible Successor (`FS`)**, a non-successor neighbor’s path must satisfy the **Feasibility Condition**: its `RD` must be strictly less than the router’s current `FD` (`RD < FD`). If `RD == FD` or `RD > FD`, the neighbor could theoretically be routing through the local router, so DUAL disqualifies it from FS status and omits it from default `show ip eigrp topology` output.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'RD Equal to FD Fails the Feasibility Condition',
            body: 'A common exam trap presents a backup path whose `RD` equals the primary path’s `FD` (`RD == FD`). Because the Feasibility Condition requires `RD < FD` strictly, that backup is excluded from Feasible Successor election and appears only under `show ip eigrp topology all-links`.',
          },
          keyTakeaways: [
            '`FD` is the lowest total metric recorded since the prefix last went Passive; `RD` is the neighbor’s own `FD` to that destination.',
            'The **Successor** provides the best current total path metric; a **Feasible Successor** requires `RD < FD` strictly.',
            'If `RD >= FD`, DUAL treats the path as potentially looping and hides it from standard topology output.',
          ],
        },
        {
          id: 'eigrp-advanced-s4-l2',
          heading: 'Passive vs. Active States, Queries & SIA Timers',
          summary: 'Follow DUAL failover from local FS promotion through Active Query/Reply diffusion and SIA-Query keepalive intervals.',
          content: [
            'When a prefix’s current Successor fails, DUAL checks the topology table for a pre-qualified Feasible Successor (`RD < FD`). If one exists, DUAL promotes it immediately and keeps the route **Passive (`P`)** without sending any `Query` packets. When no Feasible Successor exists, DUAL transitions the route to **Active (`A`)** and initiates diffusing computation across non-stub peers.',
          ],
          sequence: [
            {
              label: '1. Transition to Active (A)',
              detail: 'With no Feasible Successor available, DUAL sets local `FD` to `Inaccessible` (infinite) and marks the prefix `A` (Active) in the topology table.',
            },
            {
              label: '2. Transmit Reliable Queries (Opcode 3)',
              detail: 'The router transmits `Query` packets (unreachable infinite metric when no local path remains) to every active non-stub neighbor (except out the failed Successor’s interface when split horizon applies), starting `timers active-time` (default `3` minutes = `180` seconds).',
            },
            {
              label: '3. Send SIA-Query at 50% Active Time',
              detail: 'Halfway through `active-time` (`90` seconds by default, or `120` seconds when `timers active-time 4` is set), the querying router sends an `SIA-Query` (`Opcode 10`) to any neighbor still owing a `Reply`.',
            },
            {
              label: '4. Process SIA-Reply or Reset Neighbor',
              detail: 'If the peer returns `SIA-Reply` (`Opcode 11`) confirming it awaits downstream replies, the SIA timer resets (up to three `SIA-Query` intervals). If no `SIA-Reply` arrives before the full `active-time` (`180` s default, `240` s under `active-time 4`) expires, the peer resets (`%DUAL-3-SIA`).',
            },
            {
              label: '5. Recompute FD & Return Passive',
              detail: 'Once every queried neighbor returns a `Reply` (`Opcode 4`), DUAL selects the lowest metric among surviving paths, updates `FD`, and returns the prefix to Passive (`P`).',
            },
          ],
          keyTakeaways: [
            'Local failover to a Feasible Successor keeps the prefix Passive (`P`) with zero Query propagation.',
            'Losing the last Successor without an FS forces the prefix Active (`A`) and sends `Query` (`Opcode 3`) packets to non-stub peers.',
            '`SIA-Query` (`Opcode 10`) fires at `50%` of `timers active-time` (`90` s default; `120` s for `active-time 4`) and resets the adjacency if no `SIA-Reply` returns by `100%` of `active-time`.',
          ],
        },
        {
          id: 'eigrp-advanced-s4-l3',
          heading: 'EIGRP Stub Routing, Query Boundaries & Leak-Maps',
          summary: 'Contain DUAL Query propagation at WAN edges using eigrp stub modes, receive-only filtering, leak-maps, and summarization.',
          content: [
            'Without Query boundaries, a single flapping branch subnet can drive `Query` diffusion across hundreds of spokes and cause Stuck-in-Active resets. Configuring `eigrp stub` causes a router to advertise the `Stub` TLV (`0x0006`) inside Hello packets, prompting upstream peers to display `Suppressing queries` and exclude that spoke from all `Query` lists.',
            'By default, `eigrp stub` equals `eigrp stub connected summary`, advertising only connected and summary routes. Adding `static` or `redistributed` explicitly permits those sources, whereas `eigrp stub receive-only` suppresses every outbound route update from the stub router while still allowing it to receive routes and block upstream Queries (ideal when the hub reaches the branch via a static or summary route).',
            'When a stub router must leak a specific non-stub prefix—such as a backup firewall subnet—without becoming a transit router, `eigrp stub ... leak-map <route-map>` permits routes matching an ACL or prefix-list to bypass stub filtering. Pairing `eigrp stub` on spokes with manual interface summarization (`summary-address` / `ip summary-address eigrp`) on hubs further bounds Queries, because a hub holding a covering summary replies immediately for missing component prefixes.',
          ],
          comparisonTable: {
            headers: ['Stub Configuration', 'Outbound Advertisements', 'Upstream Query Behavior'],
            rows: [
              ['`eigrp stub` (default)', 'Connected and summary routes only', 'Upstream peers suppress all Queries to the stub'],
              ['`eigrp stub static` / `redistributed`', 'Adds static or redistributed routes to permitted scope', 'Upstream peers suppress all Queries to the stub'],
              ['`eigrp stub receive-only`', 'Suppresses all outbound EIGRP advertisements', 'Branch still receives updates and blocks Queries'],
              ['`eigrp stub ... leak-map <rm>`', 'Permits specified stub types plus prefixes matched by `<rm>`', 'Upstream peers suppress Queries while learning leaked prefixes'],
            ],
          },
          keyTakeaways: [
            'EIGRP Stub signals `Suppressing queries` in Hellos (`0x0006`) so upstream hubs never wait on branch `Reply` messages.',
            'Default `eigrp stub` advertises `connected` and `summary` routes; `receive-only` suppresses all outbound updates while still receiving routes.',
            '`leak-map <route-map>` selectively exports exception prefixes from a stub router without breaking Query containment.',
          ],
        },
        {
          id: 'eigrp-advanced-s4-l4',
          heading: 'Unequal-Cost Load Balancing with Variance & Traffic-Share',
          summary: 'Install Feasible Successors into the RIB using variance and control forwarding ratios with traffic-share balanced vs. min across-interfaces.',
          content: [
            'By default (`variance 1`), EIGRP installs only equal-cost Successors up to `maximum-paths` (`4` by default). Configuring `variance <multiplier>` (`1–128`) under router or topology mode instructs IOS-XE to install unequal-cost alternate paths into the RIB only if **both** requirements are satisfied: (1) the path is already a Feasible Successor (`RD < FD`), and (2) its total local metric is less than or equal to `FD * variance`.',
            'Notice that `variance` always multiplies the route’s current `FD`, never the current Successor’s metric if those temporarily differ, and it never admits a non-feasible path whose `RD >= FD` even if that path’s total metric falls within `FD * variance`.',
            'Once multiple paths enter the RIB, `traffic-share balanced` (IOS-XE default) distributes flows proportionally according to the inverse ratio of each path’s composite metric (displayed as `traffic share count` in `show ip route`). Configuring `traffic-share min across-interfaces` installs all variance-qualified Feasible Successors into the RIB and FIB for immediate backup while forwarding live packets exclusively over the lowest-metric Successor path(s).',
          ],
          comparisonTable: {
            headers: ['Configuration', 'RIB / FIB Installation', 'Forwarding Behavior'],
            rows: [
              ['`variance 1` (default)', 'Lowest-metric Successor(s) only (up to `maximum-paths`)', 'Equal-cost load balancing (`ECMP`) across tied paths'],
              ['`variance N` + `traffic-share balanced`', 'All `FS` paths (`RD < FD`) with metric `<= FD * N`', 'Proportional unequal-cost load sharing by inverse metric ratio'],
              ['`variance N` + `traffic-share min across-interfaces`', 'All `FS` paths (`RD < FD`) with metric `<= FD * N`', 'Forwards traffic exclusively on minimum-metric path(s); others stand ready'],
            ],
          },
          keyTakeaways: [
            '`variance <N>` requires both `RD < FD` (Feasible Successor) and `local metric <= FD * N`.',
            '`traffic-share balanced` (default) load-shares packets inversely proportional to path metrics.',
            '`traffic-share min across-interfaces` installs qualified backups in the RIB/FIB while forwarding exclusively over the minimum-cost path(s).',
          ],
        },
      ],
      keyTakeaways: [
        'DUAL guarantees loop-free backups via the strict Feasibility Condition `RD < FD`; paths with `RD == FD` are disqualified.',
        'When no FS exists, routes go Active (`A`) and transmit `Query` packets; `SIA-Query` fires at `50%` of `timers active-time` (`90` s default).',
        'Combining `eigrp stub` (with optional `leak-map` or `receive-only`) and hub summarization limits Query scope and prevents SIA storms.',
        '`variance` admits only pre-qualified Feasible Successors whose metric `<= FD * variance`, governed by `traffic-share` mode.',
      ],
    },
    {
      id: 'eigrp-advanced-s5',
      heading: 'Classic vs. Named Mode & Operational Features',
      summary: 'Compare Classic and Named Mode configuration hierarchies, deploy MD5 and HMAC-SHA-256 authentication, tune DMVPN overlays and bandwidth pacing, and apply passive-interface and prefix filtering.',
      content: [
        'Modern Cisco IOS-XE supports both legacy Classic EIGRP syntax and unified Named Mode, while real-world WAN and campus networks rely on cryptographic authentication, DMVPN split-horizon and next-hop tuning, control-plane bandwidth pacing, passive-interface hardening, and prefix filtering. This part maps every operational feature across Classic and Named Mode hierarchies.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s5-l1',
          heading: 'Classic Mode vs. Named Mode Configuration Hierarchy & IPv6',
          summary: 'Contrast fragmented Classic IPv4/IPv6 syntax against Named Mode’s unified address-family, af-interface, and topology base containers.',
          content: [
            'Classic EIGRP fragments configuration across global `router eigrp <as>` (IPv4), `ipv6 router eigrp <as>` (IPv6), and individual interface subcommands (`ip summary-address eigrp`, `ip authentication mode eigrp`, `ip split-horizon eigrp`, `ip bandwidth-percent eigrp`). In Classic EIGRP for IPv6, there is no `network` statement; each interface joins the process via `ipv6 eigrp <as>` under interface configuration mode, and an explicit `eigrp router-id` is mandatory if the router lacks IPv4 addresses.',
            'Named Mode (`router eigrp <VIRTUAL-NAME>`) consolidates IPv4, IPv6, and VRF instances inside one hierarchical container with three sub-modes. Global settings (`network`, `eigrp router-id`, `eigrp stub`, `metric weights`) live under `address-family {ipv4 | ipv6} [vrf <name>] unicast autonomous-system <as>`. Interface parameters (`passive-interface`, `authentication`, `hello-interval`, `hold-time`, `split-horizon`, `next-hop-self`, `summary-address`, `bandwidth-percent`) belong inside `af-interface {default | <if>}`, while RIB and DUAL policy controls (`variance`, `maximum-paths`, `traffic-share`, `metric rib-scale`, `auto-summary`, `distribute-list`, `offset-list`, `redistribute`) live under `topology base`.',
            'In Named Mode’s `address-family ipv6 unicast`, all operational IPv6 interfaces participate automatically unless excluded with `shutdown` inside `af-interface` (or silenced from neighbor formation via `passive-interface`). Classic and Named Mode routers interoperate seamlessly on the same link.',
          ],
          comparisonTable: {
            headers: ['Feature', 'Classic Mode', 'Named Mode (`router eigrp <NAME>`)'],
            rows: [
              ['CLI Structure', 'Separate IPv4/IPv6 router processes + interface commands', 'Single container: `address-family`, `af-interface`, `topology base`'],
              ['IPv6 Activation', '`ipv6 router eigrp <as>` + interface `ipv6 eigrp <as>`', '`address-family ipv6 unicast autonomous-system <as>` (auto-enables interfaces)'],
              ['Metric Architecture', '32-bit Classic metrics (`10` Gbps cap)', '64-bit Wide Metrics (`65,536` scale, `metric rib-scale 128`)'],
              ['Authentication', 'MD5 key-chain only', 'MD5 key-chain or `HMAC-SHA-256` directly / key-chain'],
              ['Peer Compatibility', 'Interoperates with Named Mode peers seamlessly', 'Auto-scales down Wide Metrics when peering with Classic neighbors'],
            ],
          },
          keyTakeaways: [
            'Named Mode places interface parameters in `af-interface` and RIB/DUAL policy commands in `topology base` under one `router eigrp <NAME>` block.',
            'Classic EIGRP for IPv6 enables interfaces using `ipv6 eigrp <as>` directly in interface configuration mode (no `network` command).',
            'Classic and Named Mode routers form neighbor adjacencies cleanly across mixed networks.',
          ],
        },
        {
          id: 'eigrp-advanced-s5-l2',
          heading: 'EIGRP Authentication: MD5 Key-Chains vs. HMAC-SHA-256',
          summary: 'Secure IP Protocol 88 packets using Classic MD5 key-chains or Named Mode HMAC-SHA-256 authentication.',
          content: [
            'EIGRP authenticates control-plane packets by embedding the `Authentication` TLV (`0x0002`, Part 2) in every Hello, Update, Query, Reply, and ACK. Any peer receiving an unauthenticated packet or an invalid digest silently discards the message.',
            'Traditional Classic EIGRP for both IPv4 and IPv6 supports **MD5** authentication exclusively, configured per interface with `ip authentication mode eigrp <as> md5` and `ip authentication key-chain eigrp <as> <name>` (or the `ipv6 authentication ...` equivalents). Named Mode adds support for modern **HMAC-SHA-256** inside `af-interface`, either directly without a key chain (`authentication mode hmac-sha-256 <secret>`) or bound to a key chain configured with `cryptographic-algorithm hmac-sha-256` for scheduled, hitless key rotation.',
          ],
          comparisonTable: {
            headers: ['Method', 'Supported Mode', 'CLI Location', 'Key Rotation'],
            rows: [
              ['`MD5` Key-Chain', 'Classic IPv4/IPv6 & Named Mode', 'Interface (`Classic`) or `af-interface` (`Named`)', 'Supported via overlapping `send-lifetime`/`accept-lifetime`'],
              ['`HMAC-SHA-256` Direct Secret', 'Named Mode (`IPv4` & `IPv6`) only', '`af-interface` (`authentication mode hmac-sha-256 <key>`)', 'Single static key (no key-chain required)'],
              ['`HMAC-SHA-256` Key-Chain', 'Named Mode (`IPv4` & `IPv6`) only', '`af-interface` (`authentication key-chain <name>`)', 'Hitless rotation via key-chain lifetimes'],
            ],
          },
          keyTakeaways: [
            'Classic EIGRP (IPv4 and IPv6) supports `MD5` authentication via key-chains only.',
            'Named Mode supports `HMAC-SHA-256` directly inside `af-interface` (`authentication mode hmac-sha-256`) or through cryptographic key-chains.',
            'Overlapping `send-lifetime` and `accept-lifetime` entries allow hitless key rollover without dropping neighbor adjacencies.',
          ],
        },
        {
          id: 'eigrp-advanced-s5-l3',
          heading: 'DMVPN Split-Horizon & Next-Hop-Self Tuning',
          summary: 'Enable spoke-to-spoke routing across DMVPN mGRE hub interfaces with split-horizon and next-hop-self overrides.',
          content: [
            'Over a multipoint GRE (`Tunnel0`) DMVPN hub interface, two default EIGRP behaviors block spoke-to-spoke routing. First, **split horizon** (`ip split-horizon eigrp <as>` in Classic; `split-horizon` in Named `af-interface`) prevents the hub from advertising Spoke 1’s routes back out `Tunnel0` toward Spoke 2. Disabling split horizon on the hub (`no ip split-horizon eigrp <as>` or `no split-horizon`) is mandatory for spokes to learn each other’s LAN prefixes.',
            'Second, **next-hop-self** (`ip next-hop-self eigrp <as>` in Classic; `next-hop-self` in Named `af-interface`) defaults to enabled on IOS-XE, rewriting the `Next Hop` field (`0x0102`/`0x0602`) to the hub’s tunnel IP. In **DMVPN Phase 2**, disabling `next-hop-self` (`no ip next-hop-self eigrp <as>` or `no next-hop-self`) on hub `Tunnel0` preserves the originating spoke’s tunnel IP so spokes resolve direct tunnels via NHRP instead of hairpinning traffic through the hub. (In Phase 3, `next-hop-self` typically remains enabled alongside hub summarization and NHRP redirects.)',
          ],
          callout: {
            type: 'best-practice',
            title: 'DMVPN Phase 2 Hub Checklist',
            body: 'On a DMVPN Phase 2 hub `Tunnel0` interface running EIGRP, configure both `no ip split-horizon eigrp <as>` and `no ip next-hop-self eigrp <as>` (or their Named Mode `af-interface Tunnel0` equivalents) and deploy `eigrp stub` on every spoke.',
          },
          keyTakeaways: [
            'Disabling split horizon on hub `Tunnel0` lets spokes learn each other’s prefixes across a single mGRE interface.',
            'DMVPN Phase 2 requires disabling `next-hop-self` on the hub so spoke `Next Hop` addresses survive for direct NHRP tunnels.',
            'DMVPN Phase 3 normally leaves `next-hop-self` enabled on the hub alongside summarization and NHRP redirects.',
          ],
        },
        {
          id: 'eigrp-advanced-s5-l4',
          heading: 'Control-Plane Bandwidth Pacing (bandwidth-percent)',
          summary: 'Adjust EIGRP’s 50% default control-plane bandwidth cap over subrate MPLS or DMVPN WAN links.',
          content: [
            'EIGRP paces its RTP control-plane packets (`Hello`, `Update`, `Query`, `Reply`) so routing bursts never saturate data traffic during major topology convergence. By default on Cisco IOS-XE, EIGRP caps control-plane bandwidth consumption at `50%` of the interface’s configured `bandwidth` value.',
            'On subrate MPLS or shaped DMVPN interfaces, `ip bandwidth-percent eigrp <as> <percent>` (Classic interface mode) or `bandwidth-percent <percent>` (Named `af-interface`) tunes that pacing ceiling directly. Values above `100%` are permitted when the interface `bandwidth` command has been artificially lowered for metric tuning while the physical circuit carries higher capacity.',
          ],
          keyTakeaways: [
            'By default, EIGRP caps control-plane traffic at `50%` of the interface’s configured `bandwidth`.',
            '`ip bandwidth-percent eigrp <as> <percent>` (`bandwidth-percent` in Named `af-interface`) tunes pacing on subrate MPLS and DMVPN links.',
          ],
        },
        {
          id: 'eigrp-advanced-s5-l5',
          heading: 'Passive-Interface Hardening',
          summary: 'Suppress Hello adjacencies on access SVIs while keeping connected subnets advertised into EIGRP.',
          content: [
            'Configuring `passive-interface <if>` blocks **both sending and receiving Hellos** on that interface so no unauthorized router or host can form an EIGRP adjacency on an access VLAN. Unlike removing a `network` statement—which removes the prefix from EIGRP entirely—a passive interface still advertises its connected subnet upstream into the EIGRP domain.',
            'In Classic mode, best practice sets `passive-interface default` under `router eigrp <as>` and selectively enables routed uplinks with `no passive-interface <if>`. In Named Mode, the equivalent configuration places `passive-interface` inside `af-interface default` and overrides uplinks with `no passive-interface` inside each uplink’s `af-interface <if>` block.',
          ],
          keyTakeaways: [
            '`passive-interface` stops outbound and inbound Hellos while continuing to advertise that interface’s connected subnet into EIGRP.',
            'Use `passive-interface default` (Classic) or `af-interface default` -> `passive-interface` (Named Mode) and un-passive only routed neighbor links.',
          ],
        },
        {
          id: 'eigrp-advanced-s5-l6',
          heading: 'Auto-Summary, Distribute-Lists & Offset-Lists',
          summary: 'Control classful summarization placement and apply prefix filtering or metric offsets between EIGRP neighbors.',
          content: [
            'Automatic classful summarization (`auto-summary` under Classic `router eigrp <as>` or Named `topology base`) aggregates subnets to classful boundaries whenever advertisements cross major network edges. Although modern IOS-XE defaults to `no auto-summary`, legacy configurations with `auto-summary` active create discontiguous-subnet blackholes; manual CIDR aggregation belongs on interfaces (`ip summary-address eigrp` in Classic or `summary-address` under `af-interface` in Named Mode).',
            'Because EIGRP operates as a distance-vector protocol rather than a link-state database, `distribute-list {acl | prefix <name> | route-map <name>} {in | out} [<if>]` (in router or `topology base` mode) directly filters prefixes advertised to or accepted from neighbors. When administrators need to bias path preference without altering physical interface `delay`, `offset-list <acl> {in | out} <offset> [<if>]` adds a deterministic metric offset to matching updates.',
          ],
          keyTakeaways: [
            '`auto-summary` lives in router/`topology base` mode (`no auto-summary` by default in IOS-XE); manual CIDR summaries belong on interfaces/`af-interface`.',
            '`distribute-list` filters prefixes directly inbound or outbound between EIGRP peers.',
            '`offset-list` adds a fixed metric penalty to matching prefixes without modifying interface delay.',
          ],
        },
      ],
      keyTakeaways: [
        'Named Mode unifies IPv4, IPv6, and VRF EIGRP under `router eigrp <NAME>` with `af-interface` and `topology base` sub-modes.',
        'Classic EIGRP supports `MD5` key-chains only; Named Mode adds `HMAC-SHA-256` directly or via cryptographic key-chains.',
        'DMVPN Phase 2 hubs require `no split-horizon` and `no next-hop-self` on `Tunnel0`, plus `bandwidth-percent` pacing when subrate shaping applies.',
        'Use `passive-interface default` to secure access SVIs without suppressing connected subnet advertisements.',
      ],
    },
    {
      id: 'eigrp-advanced-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary: 'Diagnose neighbor adjacency stalls, asymmetric Protocol 88 retry resets, Mixed-Mode metric discrepancies, SIA storms, variance disqualifications, and DMVPN or filtering faults.',
      content: [
        'Effective EIGRP troubleshooting separates transport and Hello validation faults from DUAL convergence, metric scaling, and overlay policy errors. This final part maps every adjacency reset and missing RIB route back to the headers, timers, and state transitions taught in Parts 1–5.',
      ],
      lessons: [
        {
          id: 'eigrp-advanced-s6-l1',
          heading: 'Adjacency Failures, Retry Limit Exceeded & Mixed-Mode Discrepancies',
          summary: 'Pinpoint why neighbors stay Down, log K-value or subnet mismatches, reset on retry limit exceeded, or tie across Mixed Classic/Named links.',
          content: [
            'When `show ip eigrp neighbors` (or `show eigrp address-family ipv4 neighbors`) stays empty, examine the four Hello validation checks from Part 2: `Autonomous System` number, `K1`–`K6` weights, primary IP subnet alignment, and `Authentication` TLV (`0x0002`) credentials. Console messages such as `%DUAL-5-NBRCHANGE: K-value mismatch` or `not on common subnet` identify the exact rejected field, while `passive-interface` blocks Hellos silently.',
            'If a neighbor briefly appears as `Pending` or `Up` and resets repeatedly with `retry limit exceeded`, multicast `224.0.0.10` (`FF02::A`) Hellos are passing while unicast IP Protocol `88` `INIT` Updates, `Reply` packets, or `Ack` packets are being dropped by an ACL, firewall, or asymmetric path (Part 1). On healthy adjacencies across 10G/40G/100G cores, watch for Classic Mode peers forcing Named Mode neighbors to down-scale Wide Metrics into 32-bit `0x0102`/`0x0103` TLVs (Part 3), eliminating speed differentiation past `10` Gbps.',
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Wire / Protocol Cause', 'Verification Command', 'Remediation'],
            rows: [
              ['No neighbor / silent drop', '`AS Number` mismatch, `passive-interface`, or `Authentication` (`0x0002`) failure', '`show ip eigrp interfaces detail` / `debug eigrp packets hello`', 'Match AS and key-chain/SHA-256 credentials; remove `passive-interface` on uplinks'],
              ['`K-value mismatch` log', '`K1`–`K6` mismatch in `Parameter` TLV (`0x0001`), e.g., `K6` enabled on one peer', '`show ip protocols` / `show eigrp address-family ...`', 'Standardize `metric weights` (`K1=1, K3=1` default) across every router in the AS'],
              ['`Not on common subnet`', 'Primary IP subnets differ even if matching secondary IP addresses exist', '`show interface` / `show ip eigrp interfaces`', 'Align primary subnet addresses on both interfaces or move secondary to a subinterface'],
              ['`Retry limit exceeded` flap', 'Multicast `224.0.0.10` Hellos pass, but unicast Protocol `88` RTP packets/ACKs fail', '`show ip eigrp neighbors detail` (`Q Cnt`, `Retrans`)', 'Permit bidirectional unicast IP Protocol `88` and clean up path MTU/loss'],
              ['10G/100G path ties', 'Named Mode peer down-scales Wide Metrics to Classic 32-bit peer', '`show ip eigrp topology` / `show interface`', 'Migrate Classic core hops to Named Mode or override interface `delay` consistently'],
            ],
          },
          keyTakeaways: [
            'Empty neighbor tables point to `AS`, `K1`–`K6`, primary subnet, `passive-interface`, or authentication mismatches—not Hello/Hold timer differences.',
            '`Retry limit exceeded` with passing Hellos signals blocked unicast IP Protocol `88` packets (`INIT`, `Update`, `Reply`, or `Ack`).',
            'Classic peers force Named Mode neighbors to down-scale Wide Metrics, collapsing 10G, 40G, and 100G differentiation.',
          ],
        },
        {
          id: 'eigrp-advanced-s6-l2',
          heading: 'SIA Storms, Variance Rejections, DMVPN & Filtering Faults',
          summary: 'Resolve Stuck-in-Active resets, variance exclusions, DMVPN Phase 2 hairpinning, stub leak-map blackholes, and legacy auto-summary errors.',
          content: [
            'When adjacencies stay `Up` yet convergence stalls or routes vanish from the RIB, inspect DUAL and interface policies (Parts 4–5). `%DUAL-3-SIA` resets occur when a missing `eigrp stub` boundary or unidirectional packet loss leaves an Active route waiting past `timers active-time` (`180` s default) without `Reply` or `SIA-Reply` keepalives. If `variance` fails to install a backup whose metric is within `FD * variance`, check `show ip eigrp topology all-links`: whenever `RD >= FD`, DUAL disqualifies the path to prevent routing loops.',
            'On DMVPN Phase 2 overlays, spokes that reach the hub LAN yet hairpin spoke-to-spoke traffic through the hub indicate missing `no ip next-hop-self eigrp` on hub `Tunnel0`, while missing spoke-to-spoke prefixes point to `ip split-horizon eigrp` still enabled on the hub. Finally, verify `eigrp stub leak-map` route-map matches, confirm `passive-interface` was used instead of deleting `network` statements, and remove legacy `auto-summary` if discontiguous classful summaries appear.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Three-Command EIGRP Isolation Workflow',
            body: 'Run `show eigrp address-family ipv4 neighbors detail` to check Hold timers, `Stub` flags, and `Q Cnt`/`Retrans`, inspect `show ip eigrp topology all-links` to verify Active states and `RD < FD`, and compare against `show ip route eigrp` to isolate filtering, `variance`, or `AD` conflicts.',
          },
          keyTakeaways: [
            'Verify `RD < FD` in `show ip eigrp topology all-links` whenever `variance` ignores a backup path.',
            'Eliminate `%DUAL-3-SIA` resets by fixing unidirectional RTP loss, summarizing at hubs, and enabling `eigrp stub` on branches.',
            'On DMVPN Phase 2 hubs, verify both `no split-horizon` and `no next-hop-self` are applied on `Tunnel0`.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Multicast 224.0.0.10 Permitted While Unicast IP Protocol 88 Blocked',
          triggerCondition: 'A transit firewall or ACL permits multicast `224.0.0.10` (`FF02::A`) Hellos yet blocks unicast IP Protocol `88` packets between peers.',
          behavior:
            'Neighbors pass Hello checks (see Part 1 and Part 2) and enter `Pending`, then stall waiting for unicast `INIT` Updates and `Ack` packets until 16 RTP retransmissions fail and IOS-XE tears down the peer with `retry limit exceeded`.',
          remediation:
            'Permit bidirectional unicast IP Protocol `88` alongside multicast `224.0.0.10` (`FF02::A`) between EIGRP peer interface addresses.',
          relatedProtocol: 'EIGRP RTP (Part 1)',
        },
        {
          title: 'K6 Extended Metric or Primary Subnet Mismatch Drops Adjacency',
          triggerCondition: 'One router enables `K6` via `metric weights` or peers attempt adjacency over matching secondary IP addresses while primary subnets differ.',
          behavior:
            'Incoming Hello `Parameter` TLVs (`0x0001`) or IPv4 source addresses fail validation (see Part 2); IOS-XE logs `%DUAL-5-NBRCHANGE: K-value mismatch` or `not on common subnet` and refuses adjacency.',
          remediation:
            'Standardize identical `K1`–`K6` weights across the entire AS and align primary IPv4 subnets (or move secondary subnets onto separate VLAN subinterfaces).',
          relatedProtocol: 'EIGRP Hello (Part 2)',
        },
        {
          title: 'Mixed Classic & Named Mode Metric Discrepancy on >10G Links',
          triggerCondition: 'A 100G-connected Named Mode router peers with a Classic Mode router across a shared core segment.',
          behavior:
            'Named Mode calculates 64-bit Wide Metrics locally (`0x0602`/`0x0603`), then scales metrics down into legacy 32-bit `0x0102`/`0x0103` TLVs for the Classic peer (see Part 3), erasing differentiation above `10` Gbps across the Classic hop.',
          remediation:
            'Migrate remaining Classic core routers to Named Mode or set explicit interface `delay` overrides on Classic links to preserve intended path preference.',
          relatedProtocol: 'EIGRP Wide Metrics (Part 3)',
        },
        {
          title: 'Variance Fails Despite Metric Falling Within Multiplier',
          triggerCondition: 'Primary path has `FD = 100,000`, backup path has total metric `140,000` and `RD = 100,000`, and `variance 2` is configured.',
          behavior:
            'Although `140,000 <= 200,000`, backup `RD` (`100,000`) is not strictly less than `FD` (`100,000`), so DUAL fails the Feasibility Condition (see Part 4) and refuses to install the backup path.',
          remediation:
            'Reduce delay on the downstream segment (lowering backup `RD` below `100,000`) or raise delay slightly on the primary link so primary `FD > backup RD`.',
          relatedProtocol: 'EIGRP DUAL (Part 4)',
        },
        {
          title: 'SIA Timer Expiry on Unbounded Query Domain or Missing Stub Boundary',
          triggerCondition: 'A remote branch loses a prefix and an upstream or downstream peer fails to return `Reply` or `SIA-Reply` before `timers active-time` (`180` s default) expires.',
          behavior:
            'DUAL keeps the route Active past the 50% `SIA-Query` midpoint (see Part 4), logs `%DUAL-3-SIA`, and resets the silent neighbor adjacency, triggering cascading Queries across surviving links.',
          remediation:
            'Deploy `eigrp stub` on WAN spokes, add covering hub summaries (`summary-address`), and adjust `timers active-time` only after bounding Query scope.',
          relatedProtocol: 'EIGRP SIA (Part 4)',
        },
        {
          title: 'DMVPN Phase 2 Hairpinning & Stub Leak-Map Route Suppression',
          triggerCondition: 'Hub `Tunnel0` leaves `split-horizon` or `next-hop-self` enabled in DMVPN Phase 2, or a branch `eigrp stub leak-map` references a non-matching route-map.',
          behavior:
            'Enabled split horizon hides spoke prefixes from peer spokes, enabled `next-hop-self` forces spoke-to-spoke traffic to hairpin through the hub (see Part 5), and an unmatched `leak-map` suppresses intended exception prefixes (see Part 4).',
          remediation:
            'Configure `no ip split-horizon eigrp` and `no ip next-hop-self eigrp` on the Phase 2 hub `Tunnel0`, and verify `eigrp stub connected summary leak-map <name>` prefix matches via `show eigrp address-family ipv4 neighbors detail`.',
          relatedProtocol: 'EIGRP DMVPN & Stub (Parts 4 & 5)',
        },
      ],
      keyTakeaways: [
        'Use `show ip protocols`, `show eigrp ... neighbors detail`, and `show ip eigrp topology all-links` to isolate Hello, RTP, and `RD < FD` failures rapidly.',
        'Permitting `224.0.0.10` without unicast IP Protocol `88` triggers `retry limit exceeded` resets during `INIT` and reliable updates.',
        'Prevent SIA storms, DMVPN hairpinning, and variance traps by enforcing `eigrp stub`, `no next-hop-self` (Phase 2), `no split-horizon`, and strict `RD < FD` topology symmetry.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-eigrp-named-config',
      title: 'EIGRP Named Mode with SHA-256, Passive Defaults & Variance',
      mode: 'Router Config',
      syntax: 'router eigrp <virtual-instance-name>',
      purpose:
        'Deploy unified IPv4/IPv6 EIGRP Named Mode with 64-bit Wide Metrics, HMAC-SHA-256 authentication, and passive-interface default.',
      exampleConfig: `router eigrp CORE_EIGRP
 !
 address-family ipv4 unicast autonomous-system 100
!
af-interface default
 passive-interface
exit-af-interface
!
af-interface GigabitEthernet0/1
 no passive-interface
 authentication mode hmac-sha-256 SuperSecretKey
exit-af-interface
!
topology base
 variance 2
 metric rib-scale 128
exit-af-topology
network 10.0.0.0 0.255.255.255
eigrp router-id 10.255.0.1
 exit-address-family`,
      sampleOutput: `R1# show eigrp address-family ipv4 neighbors detail
EIGRP-IPv4 VR(CORE_EIGRP) Address-Family Neighbors for AS(100)
H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq
                                                 (sec)         (ms)       Cnt Num
0   10.0.12.2               Gi0/1                    12 00:18:44   14   100  0  42
 Version 24.0/3.0, Retrans: 0, Retries: 0, Prefixes: 6
 Topology-ids from peer - 0`,
      annotations: [
        {
          token: 'af-interface default',
          explanation: 'Marks all interfaces passive by default before selectively enabling Gi0/1.',
        },
        {
          token: 'authentication mode hmac-sha-256',
          explanation: 'Enables SHA-256 authentication directly in Named Mode without a key-chain.',
        },
        {
          token: 'metric rib-scale 128',
          explanation: 'Default Wide Metric divisor converting 64-bit metrics to 32-bit RIB metrics.',
        },
      ],
    },
    {
      id: 'cmd-eigrp-topology-verify',
      title: 'Inspect FD, RD, Wide Metrics & Non-Feasible Links',
      mode: 'Privileged EXEC',
      syntax: 'show ip eigrp topology [all-links | <prefix/len>]',
      purpose:
        'Diagnose why a backup path failed the Feasibility Condition (RD < FD) or failed to install under variance.',
      exampleConfig: `R1# show ip eigrp topology all-links`,
      sampleOutput: `P 172.16.40.0/24, 1 successors, FD is 130816, serno 14
      via 10.0.12.2 (130816/128256), GigabitEthernet0/1
      via 10.0.13.2 (261120/130816), GigabitEthernet0/2`,
      annotations: [
        {
          token: 'FD is 130816',
          explanation: 'Best known Feasible Distance through Successor 10.0.12.2.',
        },
        {
          token: '(261120/130816)',
          explanation:
            'Total metric = 261120, RD = 130816. Since RD (130816) is NOT strictly < FD (130816), Gi0/2 is excluded from FS and variance.',
        },
      ],
    },
    {
      id: 'cmd-eigrp-stub-leak',
      title: 'EIGRP Stub with Leak-Map & SIA Diagnostics',
      mode: 'Router Config',
      syntax: 'eigrp stub [connected | summary | static | redistributed | receive-only] [leak-map <name>]',
      purpose:
        'Turn a branch router into a DUAL Query boundary while selectively leaking an exception prefix.',
      exampleConfig: `ip prefix-list PL_LEAK_BACKUP seq 5 permit 172.16.99.0/24
!
route-map RM_STUB_LEAK permit 10
 match ip address prefix-list PL_LEAK_BACKUP
!
router eigrp BRANCH_VR
 address-family ipv4 unicast autonomous-system 100
eigrp stub connected summary leak-map RM_STUB_LEAK
 exit-address-family`,
      sampleOutput: `HUB# show eigrp address-family ipv4 neighbors detail
0   10.0.24.2               Gi0/2                    14 00:09:11   12   100  0  18
 Stub Peer Advertising (CONNECTED SUMMARY) Routes
 Suppressing queries`,
      annotations: [
        {
          token: 'leak-map RM_STUB_LEAK',
          explanation: 'Allows 172.16.99.0/24 to be advertised despite stub filtering.',
        },
        {
          token: 'Suppressing queries',
          explanation: 'Confirms the upstream hub will never send DUAL Queries to this branch.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'loop-prevention',
      targetTitle: 'Loop Prevention Mechanisms',
      relationship: 'depends-on',
      explanation:
        'DUAL guarantees loop-free convergence via RD < FD while interface split horizon blocks reflection on multipoint hubs.',
      examScenario:
        'Identify why variance 4 fails to balance over a secondary link: RD >= FD disqualifies it as a Feasible Successor.',
    },
    {
      targetTopicId: 'dmvpn-architecture',
      targetTitle: 'DMVPN Phases 1–3, NHRP & IPsec',
      relationship: 'transports',
      explanation:
        'EIGRP over DMVPN relies on no ip split-horizon on the hub Tunnel0 and eigrp stub on spokes to prevent SIA storms.',
      examScenario:
        'A flapping spoke LAN sends Queries to 400 spokes until eigrp stub connected summary is deployed.',
    },
    {
      targetTopicId: 'route-redistribution',
      targetTitle: 'Route Redistribution',
      relationship: 'interacts-with',
      explanation:
        'Redistributing into EIGRP Named Mode moves commands into topology base and assigns external AD 170.',
      examScenario:
        'Convert a Classic EIGRP seed metric redistribution rule into Named Mode topology base syntax.',
    },
  ],
  labGuide: {
    title: 'EIGRP Named Mode Wide Metrics, Variance & Stub Leak-Map Lab',
    estimatedMinutes: 40,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Migrate routers to EIGRP Named Mode with HMAC-SHA-256 authentication and passive-interface default.',
      'Manipulate delay to satisfy RD < FD and verify unequal-cost load balancing with variance.',
      'Configure eigrp stub connected summary leak-map on R4 and verify Query suppression on R2/R3.',
    ],
    devices: [
      { name: 'R1', role: 'Core Router 1', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)', 'Lo0 (10.255.0.1/32)'] },
      { name: 'R2', role: 'Core Router 2', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)'] },
      { name: 'R3', role: 'Core Router 3', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.13.2/30)', 'Gi2 (10.0.34.1/30)'] },
      { name: 'R4', role: 'Stub Branch Edge', platform: 'Cisco IOS-XE CSR1000v', interfaces: ['Gi1 (10.0.24.2/30)', 'Gi2 (10.0.34.2/30)', 'Lo4 (172.16.40.1/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Deploy EIGRP Named Mode & SHA-256 Auth',
        instruction:
          'Configure router eigrp LAB_EIGRP AS 100 across R1–R4 with af-interface default passive-interface and SHA-256 auth on active links.',
        cliHint: 'af-interface Gi1 -> no passive-interface; authentication mode hmac-sha-256 cisco123',
        verificationCommand: 'show eigrp address-family ipv4 neighbors',
        expectedResult: 'All EIGRP neighbors reach Up state without authentication or K-value errors.',
      },
      {
        stepNumber: 2,
        title: 'Satisfy RD < FD & Enable Variance 2',
        instruction:
          'Tune delay on R1 Gi2/R3 so R1->R3->R4 has RD < FD, then add variance 2 under topology base.',
        verificationCommand: 'show ip route 172.16.40.0',
        expectedResult: 'R1 installs two unequal-cost paths in the RIB with traffic share ratios.',
      },
      {
        stepNumber: 3,
        title: 'Enable Stub & Leak-Map on R4',
        instruction:
          'Configure eigrp stub connected summary leak-map RM_STUB_LEAK on R4 and verify R2/R3 mark R4 as Suppressing queries.',
        verificationCommand: 'show eigrp address-family ipv4 neighbors detail',
        expectedResult: 'R2 and R3 show Stub Peer Advertising and Suppressing queries for R4.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'R1 refuses to load-balance over Gi2 despite variance 4 and total metric 2x FD.',
        rootCause: 'Backup path RD >= FD, failing the DUAL Feasibility Condition.',
        fix: 'Decrease delay on the downstream hop (R3->R4) or slightly raise primary delay so backup RD < FD.',
      },
      {
        symptom: 'Adjacency resets every few minutes with Retry limit exceeded even though show ip eigrp neighbors initially showed Up.',
        rootCause: 'A transit ACL or firewall permits multicast 224.0.0.10 Hellos but drops unicast IP Protocol 88 RTP Update/Ack packets.',
        fix: 'Permit bidirectional unicast IP Protocol 88 between peer interface IPs.',
      },
    ],
  },
};
