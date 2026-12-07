import type { Topic } from '@/types/curriculum';

export const ipv6FirstHopSecurityTopic: Topic = {
  id: 'ipv6-first-hop-security',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d3',
  blueprintCode: '3.3',
  title: 'IPv6 First-Hop Security',
  subtitle: 'ICMPv6 NDP Framing, IPv6 Snooping / ND Inspection, RA Guard, DHCPv6 Guard, Source/Prefix/Destination Guard & SEND',
  summary:
    'Master IPv6 First-Hop Security from wire headers upward: RFC 4861 Neighbor Discovery messages (RS, RA, NS, NA, Redirect) and DAD, the unified SISF binding table via IPv6 Snooping and ND Inspection, RA Guard and RFC 7113 fragmented-RA evasion defenses, DHCPv6 Guard, Source/Prefix/Destination Guard, SEND, and campus troubleshooting.',
  difficulty: 'Advanced',
  estimatedMinutes: 65,
  protocolTags: ['IPv6', 'Security', 'DHCP'],
  rfcReferences: [
    'RFC 4861 (Neighbor Discovery)',
    'RFC 6105 (RA Guard)',
    'RFC 7113 (RA-Guard Implementation Advice)',
    'RFC 7610 (DHCPv6-Shield)',
    'RFC 3971 (SEND)',
    'RFC 8415 (DHCPv6)',
  ],
  officialDocs: [
    {
      title: 'FHS and SISF Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipv6_fhs/configuration/xe-17/fhs-xe-17-book.html',
      note: 'Covers Switch Integrated Security Features (SISF) binding table, RA Guard, DHCPv6 Guard, Source/Prefix Guard, and Destination Guard.',
    },
    {
      title: 'Catalyst 9300 Security Configuration Guide: IPv6 First-Hop Security (IOS XE 17.9)',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-9/configuration_guide/sec/b_179_sec_9300_cg/configuring_ipv6_first_hop_security.html',
      note: 'Platform deployment guidelines including EtherChannel caveats and TCAM optimization.',
    },
    {
      title: 'RFC 4861 — Neighbor Discovery for IP version 6 (IPv6)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4861',
      note: 'Defines RS, RA, NS, NA, and Redirect message layouts, Hop Limit 255 rule, and Prefix Information Option flags.',
    },
    {
      title: 'RFC 6105 — IPv6 Router Advertisement Guard',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc6105',
    },
    {
      title: 'RFC 7113 — Implementation Advice for IPv6 Router Advertisement Guard (RA-Guard)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7113',
      note: 'Addresses IPv6 extension-header chaining and fragmented-RA evasion bypasses.',
    },
    {
      title: 'RFC 7610 — DHCPv6-Shield: Protecting against Rogue DHCPv6 Servers',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc7610',
    },
    {
      title: 'RFC 3971 — SEcure Neighbor Discovery (SEND)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3971',
    },
    {
      title: 'RFC 8415 — Dynamic Host Configuration Protocol for IPv6 (DHCPv6)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc8415',
      note: 'Authoritative specification for DHCPv6 message framing, UDP ports 546/547, and stateful/stateless options.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Legitimate IPv6 Host',
      roleInDomain:
        'Obtains SLAAC/DHCPv6 addressing from authorized R1 and populates valid IPv6-to-MAC-to-Port bindings in the switch SISF table.',
      protocolExchange:
        'Sends Router Solicitations, performs DAD NS probes, requests DHCPv6 leases, and transmits data from verified addresses.',
      failureImpact:
        'Traffic fails if Source Guard is applied without IPv6 Snooping or if RA Guard `M`/`O` flags mismatch host expectations.',
    },
    {
      equipmentType: 'Rogue Host / Attacker',
      roleInDomain:
        'Attempts SLAAC/gateway MITM via spoofed RAs, rogue DHCPv6 replies, DAD DoS attacks, or NDP cache exhaustion scans.',
      protocolExchange:
        'Injects ICMPv6 Type 134/137, fragmented extension-header RAs, DHCPv6 Advertise, or forged NS/NA frames on untrusted access ports.',
      failureImpact:
        'Blocked at Layer 2 ingress by RA Guard, DHCPv6 Guard, and IPv6 Snooping `security-level guard`.',
    },
    {
      equipmentType: 'L2 Access Switch (FHS / SISF Enforcer)',
      roleInDomain:
        'Inspects Layer 2 NDP and DHCPv6 control frames, maintains the unified SISF binding database, and enforces data-plane Source/Prefix/Destination Guard.',
      protocolExchange:
        'Applies `device-role host` / `client` on access ports and `device-role router` / `server` + `trusted-port` on uplinks.',
      failureImpact:
        'Misapplying `device-role host` on the router uplink blackholes SLAAC and IPv6 default gateways for the entire VLAN.',
    },
    {
      equipmentType: 'First-Hop Gateway Router / DHCPv6 Relay',
      roleInDomain:
        'Advertises legitimate RAs (with `M`/`O` flags and Prefix Info Options) and relays DHCPv6 messages toward enterprise servers.',
      protocolExchange:
        'Transmits ICMPv6 Type 134 RAs (Hop Limit 255) and forwards UDP 546/547 DHCPv6 Advertise/Reply packets.',
      failureImpact:
        'Protected from NDP gleaning CPU exhaustion by Destination Guard on the downstream access switch.',
    },
  ],
  prerequisites: ['dhcp-ipv4-ipv6'],
  relatedTopicIds: ['dhcp-ipv4-ipv6', 'router-security-copp-urpf', 'device-access-aaa'],
  sections: [
    {
      id: 'ipv6-first-hop-security-s1',
      heading: 'Neighbor Discovery Fundamentals & Layer 2 Threats',
      summary:
        'Explore IPv6 Neighbor Discovery (RFC 4861) from wire headers upward: ICMPv6 framing, RS/RA/NS/NA/Redirect messages, Duplicate Address Detection, and first-hop Layer 2 threats.',
      content: [
        'IPv6 replaces IPv4 ARP, ICMP Router Discovery, and ICMP Redirect with Neighbor Discovery Protocol (NDP, RFC 4861) carried inside ICMPv6. Because NDP drives address resolution, default-gateway discovery, prefix assignment, and uniqueness checks across unauthenticated Layer 2 segments, every Cisco First-Hop Security (FHS) guard operates on these messages.',
        'This part inspects the ICMPv6 common header, decodes every NDP message and flag on the wire, traces Duplicate Address Detection (DAD), and maps the Layer 2 threat vectors mitigated in Parts 2 through 5.',
      ],
      equipmentDiagram: {
        id: 'eq-ipv6-fhs-access',
        title: 'Campus Access-Layer IPv6 First-Hop Security Enforcement',
        caption:
          'Switch SW1 enforces RA Guard (`host`), DHCPv6 Guard (`client`), IPv6 Snooping (`guard`), and Source/Prefix/Destination Guard on access ports while trusting or validating the R1 gateway uplink.',
        nodes: [
          { id: 'host1', label: 'HOST-1 (Legitimate)', role: 'SLAAC + DHCPv6 Client', x: 14, y: 26, tone: 'emerald' },
          { id: 'rogue', label: 'ROGUE-1 (Attacker)', role: 'Spoofed RA / DHCPv6 / DAD', x: 14, y: 74, tone: 'rose' },
          { id: 'sw1', label: 'SW1 (SISF / FHS Switch)', role: 'Binding Table + Guard Policies', x: 52, y: 50, tone: 'blue' },
          { id: 'r1', label: 'R1 (First-Hop GW)', role: 'RA (router) + DHCPv6 Relay', x: 88, y: 50, tone: 'amber' },
        ],
        links: [
          { fromId: 'host1', toId: 'sw1', label: 'Valid NS/NA + Source Guard Pass', protocol: 'SISF Binding', bidirectional: true },
          { fromId: 'rogue', toId: 'sw1', label: 'Rogue RA / DHCPv6 Adv / Spoofed Src -> Dropped', protocol: 'FHS Guard', bidirectional: false },
          { fromId: 'sw1', toId: 'r1', label: 'Validated Uplink (RA router + DHCP server)', protocol: 'NDP + DHCPv6', bidirectional: true },
        ],
      },
      lessons: [
        {
          id: 'ipv6-first-hop-security-s1-l1',
          heading: 'NDP Architecture, Multicast Scopes & the ICMPv6 Common Header',
          summary: 'Understand how Hop Limit 255 and link-local multicast scopes confine NDP, and inspect the 4-byte ICMPv6 common header.',
          content: [
            'Neighbor Discovery Protocol (NDP, RFC 4861) consolidates five IPv4 link-layer functions—ARP address resolution, ICMP Router Discovery, ICMP Redirect, Duplicate Address Detection (DAD), and Stateless Address Autoconfiguration (SLAAC)—into ICMPv6 control messages. Unlike IPv4 ARP, which runs directly over Ethernet (`0x0806`), NDP runs inside IPv6 (`Next Header 58`) so switches and hosts can rely on IPv6 multicast scopes and pseudo-header checksums.',
            'To stop off-link attackers from injecting forged NDP frames across a router, RFC 4861 mandates that transmitters set the IPv6 `Hop Limit` to `255` on all five NDP types and that receivers silently drop any NDP packet arriving with `Hop Limit` below `255`. NDP also replaces Layer 2 broadcasts with scoped link-local multicast addresses—`FF02::1` (`All-Nodes`), `FF02::2` (`All-Routers`), and `FF02::1:FFxx:xxxx` (`Solicited-Node`)—mapped to `33:33:xx:xx:xx:xx` Ethernet frames.',
            'Every NDP message begins with the 4-byte ICMPv6 Common Header (RFC 4443) after the 40-byte IPv6 base header and any extension headers. The 8-bit `Type` byte (`133` through `137`) routes the payload to the appropriate NDP handler, `Code` remains `0`, and the 16-bit `Checksum` covers both the IPv6 pseudo-header and the entire ICMPv6 payload.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-icmpv6-common',
              title: 'ICMPv6 Common Header (4 Bytes, RFC 4443)',
              subtitle: 'Shared outer header prepended to all five Neighbor Discovery Protocol messages (Types 133–137)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, dst 33:33:xx:xx:xx:xx or unicast)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 Common Header (4 B)',
              ],
              totalOverheadBytes: '4 bytes (+ 40 bytes IPv6 base header)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '134 (RA)',
                  description: 'Identifies the NDP message: 133=Router Solicitation, 134=Router Advertisement, 135=Neighbor Solicitation, 136=Neighbor Advertisement, 137=Redirect.',
                  colorTone: 'blue',
                },
                {
                  name: 'Code',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0',
                  description: 'Message sub-code; must be transmitted as 0 for all five Neighbor Discovery message types.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x4A9C',
                  description: '16-bit one’s-complement checksum covering the IPv6 pseudo-header (source IPv6, destination IPv6, upper-layer packet length, Next Header 58) and the full ICMPv6 message.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['ICMPv6 Type', 'Message Name', 'Typical Source IPv6', 'Typical Destination IPv6', 'Primary NDP Function'],
            rows: [
              ['`133`', 'Router Solicitation (`RS`)', 'Link-local (`FE80::`) or `::`', '`FF02::2` (`All-Routers`)', 'Prompts routers on the link to send an immediate `RA`'],
              ['`134`', 'Router Advertisement (`RA`)', 'Router `FE80::` link-local', '`FF02::1` (`All-Nodes`) or unicast', 'Advertises default gateway, `M`/`O` flags, hop limit, and `PIO` prefixes'],
              ['`135`', 'Neighbor Solicitation (`NS`)', 'Sender IPv6 or `::` (DAD)', '`FF02::1:FFxx:xxxx` or unicast', 'Resolves target MAC, performs DAD, or probes `NUD` reachability'],
              ['`136`', 'Neighbor Advertisement (`NA`)', 'Sender interface IPv6', 'Soliciter unicast or `FF02::1`', 'Returns MAC address, signals DAD collision, or announces L2 change'],
              ['`137`', 'Redirect', 'Router `FE80::` link-local', 'Host unicast source', 'Informs host of a better first-hop router or on-link destination'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'Why Hop Limit 255 Enforces On-Link Isolation',
            body: 'Because every Layer 3 router decrements IPv6 `Hop Limit` by `1` when forwarding between subnets, an off-link attacker cannot deliver a packet whose `Hop Limit` remains `255`. Both host stacks and switch FHS engines validate `Hop Limit = 255` on receipt.',
          },
          keyTakeaways: [
            'NDP uses ICMPv6 (`Next Header 58`) Types `133–137` and enforces IPv6 `Hop Limit = 255` to block off-link injection.',
            'Link-local multicast scopes (`FF02::1`, `FF02::2`, and `FF02::1:FFxx:xxxx`) replace IPv4 broadcasts.',
            'Every NDP message shares the 4-byte ICMPv6 common header (`Type`, `Code`, `Checksum`).',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s1-l2',
          heading: 'Router Discovery: RS, RA & the Prefix Information Option',
          summary: 'Trace RS/RA exchanges and inspect every field of Router Solicitation, Router Advertisement (M/O/Prf, Router Lifetime), and Prefix Information Option (L/A).',
          content: [
            'When an IPv6 host connects to a VLAN, it needs a default router, on-link prefix definitions, and addressing instructions (`SLAAC` vs. `DHCPv6`). Rather than waiting for periodic router advertisements, the host sends an ICMPv6 Router Solicitation (`RS`, Type `133`) to `FF02::2`, optionally attaching its MAC in a Source Link-Layer Address Option (`SLLAO`, Type `1`).',
            'First-hop routers respond—and also transmit periodically every `200` seconds by default on Cisco IOS-XE—with Router Advertisement (`RA`, Type `134`) messages sourced from their link-local address. Inside the 12-byte fixed RA body, `Cur Hop Limit` specifies the default hop limit, `Router Lifetime` (`1800` seconds default, or `0` when the router should not be a default gateway) governs gateway selection, and Byte 1 carries `M` (`Managed`), `O` (`Other Config`), `H`, and 2-bit `Prf` preference flags (RFC 4191).',
            'Appended Prefix Information Options (`PIO`, Option Type `3`, `32` bytes) convey subnet prefixes. The `L` (`On-Link`) bit tells hosts destinations matching that prefix reside directly on the local LAN without routing, while the `A` (`Autonomous`) bit authorizes `SLAAC` address generation bounded by `Valid Lifetime` and `Preferred Lifetime`.',
          ],
          sequence: [
            {
              label: 'Host Sends Router Solicitation',
              detail: 'Host transmits ICMPv6 Type `133` to `FF02::2` (`Hop Limit 255`) upon link up to request immediate router configuration.',
            },
            {
              label: 'Router Replies with Router Advertisement',
              detail: 'Router sends Type `134` from `FE80::` carrying `Router Lifetime`, `M`/`O`/`Prf` flags, and `PIO` Type `3` options.',
            },
            {
              label: 'Host Selects Default Gateway',
              detail: 'If `Router Lifetime > 0`, the host installs the router’s link-local address as a default gateway ordered by `Prf`.',
            },
            {
              label: 'Host Applies Prefix & Addressing Mode',
              detail: 'Host processes `L`/`A` bits in each `PIO` alongside `M`/`O` flags to run `SLAAC`, stateless `DHCPv6`, or stateful `DHCPv6`.',
            },
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-icmpv6-rs',
              title: 'ICMPv6 Router Solicitation (RS, Type 133) Body',
              subtitle: 'Payload following the 4-byte ICMPv6 common header (RFC 4861 Section 4.1)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, dst 33:33:00:00:00:02)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255, dst FF02::2)',
                'ICMPv6 Common Header (4 B, Type 133)',
                'ICMPv6 RS Body (4 B + options)',
              ],
              totalOverheadBytes: '4 bytes fixed (+ 8 bytes SLLAO when source is not ::)',
              fields: [
                {
                  name: 'Reserved',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '0x00000000',
                  description: 'Unused field transmitted as all zeros and ignored by receiving routers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Options (SLLAO Type 1)',
                  bits: 'Variable (64 bits typical)',
                  offset: 'Bytes 4+',
                  valueExample: 'Type=1, Len=1, MAC a41b.2233.4455',
                  description: 'Optional Source Link-Layer Address Option supplying the sender MAC when IPv6 source is link-local; must be omitted if source IPv6 is ::.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'hdr-fhs-icmpv6-ra',
              title: 'ICMPv6 Router Advertisement (RA, Type 134) Body',
              subtitle: '12-byte fixed body carrying M/O/Prf flags and timers plus options (RFC 4861 Section 4.2 & RFC 4191)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, dst 33:33:00:00:00:01 or unicast)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255, dst FF02::1 or unicast)',
                'ICMPv6 Common Header (4 B, Type 134)',
                'ICMPv6 RA Body (12 B + options)',
              ],
              totalOverheadBytes: '12 bytes fixed (+ 32 bytes per PIO and 8 bytes SLLAO)',
              fields: [
                {
                  name: 'Cur Hop Limit',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '64',
                  description: 'Default Hop Limit hosts place in outgoing IPv6 packets (0 means unspecified by this router). Validated by RA Guard hop-limit rules (Part 3).',
                  colorTone: 'cyan',
                },
                {
                  name: 'M (Managed Address Config)',
                  bits: '1 bit',
                  offset: 'Byte 1, bit 0 (0x80)',
                  valueExample: '0',
                  description: 'When 1, instructs hosts to obtain IPv6 addresses via stateful DHCPv6 (Part 4). Checked by RA Guard managed-config-flag (Part 3).',
                  colorTone: 'blue',
                },
                {
                  name: 'O (Other Configuration)',
                  bits: '1 bit',
                  offset: 'Byte 1, bit 1 (0x40)',
                  valueExample: '1',
                  description: 'When 1, instructs hosts to query stateless DHCPv6 for non-address settings such as DNS servers. Checked by RA Guard other-config-flag (Part 3).',
                  colorTone: 'blue',
                },
                {
                  name: 'H (Home Agent)',
                  bits: '1 bit',
                  offset: 'Byte 1, bit 2 (0x20)',
                  valueExample: '0',
                  description: 'Mobile IPv6 Home Agent indicator (RFC 6275); cleared to 0 on standard campus routers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prf (Default Router Preference)',
                  bits: '2 bits',
                  offset: 'Byte 1, bits 3–4 (0x18)',
                  valueExample: '00 (Medium)',
                  description: 'Signed 2-bit preference (RFC 4191): 01=High, 00=Medium (default), 11=Low, 10=Reserved. Attackers set 01 (High) to hijack gateways unless capped by RA Guard (Part 3).',
                  colorTone: 'rose',
                },
                {
                  name: 'Reserved',
                  bits: '3 bits',
                  offset: 'Byte 1, bits 5–7 (0x07)',
                  valueExample: '000',
                  description: 'Unused flags bits initialized to zero by sender and ignored by receiver.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Router Lifetime',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '1800',
                  description: 'Seconds this sender remains valid as a default router (Cisco default 1800s; 0 means do not use as default gateway).',
                  colorTone: 'amber',
                },
                {
                  name: 'Reachable Time',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0 (host default)',
                  description: 'Milliseconds a node considers a neighbor reachable after reachability confirmation (0 leaves host default unchanged).',
                  colorTone: 'violet',
                },
                {
                  name: 'Retrans Timer',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0 (host default)',
                  description: 'Milliseconds between retransmitted Neighbor Solicitation probes during resolution and DAD (0 leaves host default unchanged).',
                  colorTone: 'violet',
                },
                {
                  name: 'Options (PIO / SLLAO / MTU / RDNSS)',
                  bits: 'Variable',
                  offset: 'Bytes 12+',
                  valueExample: 'PIO Type 3 + SLLAO Type 1',
                  description: 'Trailing NDP options including Prefix Information (Type 3), Source Link-Layer (Type 1), MTU (Type 5), and RDNSS (Type 25).',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'hdr-fhs-ndp-pio',
              title: 'NDP Prefix Information Option (PIO, Type 3)',
              subtitle: '32-byte RA option defining on-link status (L), SLAAC autonomy (A), lifetimes, and subnet prefix (RFC 4861 Section 4.6.2)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 Common Header (4 B, Type 134)',
                'ICMPv6 RA Body (12 B)',
                'Prefix Information Option (Type 3, 32 B)',
              ],
              totalOverheadBytes: '32 bytes per advertised prefix',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '3',
                  description: 'Option type 3 identifying Prefix Information Option.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '4',
                  description: 'Option length in 8-octet units; always 4 (4 x 8 = 32 bytes) for PIO.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prefix Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '64',
                  description: 'Leading valid bit count of the Prefix field (typically 64 for SLAAC subnets).',
                  colorTone: 'cyan',
                },
                {
                  name: 'L (On-Link) Flag',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 0 (0x80)',
                  valueExample: '1',
                  description: 'When 1, hosts treat destinations matching Prefix as directly reachable on the local link without forwarding to a default gateway.',
                  colorTone: 'emerald',
                },
                {
                  name: 'A (Autonomous SLAAC) Flag',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 1 (0x40)',
                  valueExample: '1',
                  description: 'When 1, hosts generate stateless IPv6 addresses from Prefix using EUI-64 or randomized privacy interface IDs.',
                  colorTone: 'blue',
                },
                {
                  name: 'R (Router Address) Flag',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 2 (0x20)',
                  valueExample: '0',
                  description: 'Mobile IPv6 Router Address indicator (RFC 6275); cleared to 0 in standard campus deployments.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved1',
                  bits: '5 bits',
                  offset: 'Byte 3, bits 3–7 (0x1F)',
                  valueExample: '00000',
                  description: 'Unused bits set to zero by sender and ignored by receiver.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Valid Lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '2592000 (30 days)',
                  description: 'Seconds the prefix remains valid for on-link determination and address binding (0xFFFFFFFF = infinite).',
                  colorTone: 'amber',
                },
                {
                  name: 'Preferred Lifetime',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '604800 (7 days)',
                  description: 'Seconds a SLAAC address remains preferred for new connections (must not exceed Valid Lifetime).',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved2',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '0x00000000',
                  description: 'Unused 32-bit padding field initialized to zero.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Prefix',
                  bits: '128 bits',
                  offset: 'Bytes 16–31',
                  valueExample: '2001:DB8:10:1::',
                  description: '128-bit IPv6 prefix value validated by RA Guard prefix-list rules (Part 3).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Addressing Mode', 'PIO `A` Flag', 'RA `M` Flag', 'RA `O` Flag', 'Host Behavior'],
            rows: [
              ['Pure `SLAAC`', '`1`', '`0`', '`0`', 'Self-generates `/64` address via `PIO`; uses `RDNSS` option if present'],
              ['Stateless `DHCPv6`', '`1`', '`0`', '`1`', 'Self-generates address via `SLAAC` and queries `DHCPv6` for DNS/NTP (`Information-Request`)'],
              ['Stateful `DHCPv6`', '`0`', '`1`', '`0` or `1`', 'Obtains both `/128` address and options via `DHCPv6` (`Solicit`/`Request`)'],
              ['Dual (`SLAAC` + Stateful)', '`1`', '`1`', '`0` or `1`', 'Generates `SLAAC` address and also requests stateful `DHCPv6` lease'],
            ],
          },
          keyTakeaways: [
            'Hosts solicit routers on `FF02::2` (`RS` Type `133`); routers reply on `FF02::1` (`RA` Type `134`) with `Router Lifetime`, `M`/`O`, and `Prf` flags.',
            'Setting `Prf = 01` (High) allows an attacker’s rogue `RA` to outrank a legitimate `00` (Medium) router unless filtered by RA Guard (Part 3).',
            'Each 32-byte `PIO` controls on-link routing (`L` bit) and `SLAAC` address creation (`A` bit) alongside `Valid` and `Preferred` lifetimes.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s1-l3',
          heading: 'Address Resolution & Redirects: NS, NA & Redirect Messages',
          summary: 'Decode Neighbor Solicitation, Neighbor Advertisement (R/S/O flags), Neighbor Unreachability Detection, and ICMPv6 Redirect headers.',
          content: [
            'Before transmitting to an on-link IPv6 peer or default router, a node must learn its 48-bit MAC address. The sender builds a Neighbor Solicitation (`NS`, Type `135`) carrying the target IPv6 address and its own MAC inside `SLLAO` (Option Type `1`), then sends it to the target’s Solicited-Node multicast address (`FF02::1:FFxx:xxxx`, embedding the lowest `24` bits of the target IPv6 address).',
            'Only the node owning `Target Address` responds with a unicast Neighbor Advertisement (`NA`, Type `136`) containing its MAC in `TLLAO` (Option Type `2`). Byte `0` of the `NA` body carries three critical flags: `R` (`Router`) indicates the sender acts as a router, `S` (`Solicited`) marks a response to an `NS` (advancing the Neighbor Cache state to `REACHABLE`), and `O` (`Override`) instructs receivers to overwrite any existing MAC mapping.',
            'Nodes also monitor peer liveness through Neighbor Unreachability Detection (`NUD`), probing `STALE` or `DELAY` entries with unicast `NS` messages. Separately, a first-hop router transmits an ICMPv6 Redirect (`Type 137`) to notify a host of a superior on-link next hop (`Target Address`) for a specific `Destination Address`, optionally embedding the triggering packet in a `Redirected Header` option.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-icmpv6-ns',
              title: 'ICMPv6 Neighbor Solicitation (NS, Type 135) Body',
              subtitle: '20-byte fixed body carrying Target Address plus optional SLLAO (RFC 4861 Section 4.3)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, dst 33:33:FF:xx:xx:xx or unicast)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 Common Header (4 B, Type 135)',
                'ICMPv6 NS Body (20 B + options)',
              ],
              totalOverheadBytes: '20 bytes fixed (+ 8 bytes SLLAO for resolution/NUD)',
              fields: [
                {
                  name: 'Reserved',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '0x00000000',
                  description: 'Unused field transmitted as zero and ignored by receivers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Target Address',
                  bits: '128 bits',
                  offset: 'Bytes 4–19',
                  valueExample: '2001:DB8:10:1::105',
                  description: 'IPv6 address being resolved to a MAC, verified via NUD, or probed during DAD; must never be a multicast address.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Options (SLLAO Type 1)',
                  bits: 'Variable (64 bits typical)',
                  offset: 'Bytes 20+',
                  valueExample: 'Type=1, Len=1, MAC a41b.2233.4455',
                  description: 'Source Link-Layer Address Option included for address resolution; must be omitted during DAD when IPv6 source is ::.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'hdr-fhs-icmpv6-na',
              title: 'ICMPv6 Neighbor Advertisement (NA, Type 136) Body',
              subtitle: '20-byte fixed body carrying R/S/O flags and Target Address plus optional TLLAO (RFC 4861 Section 4.4)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, unicast or 33:33:00:00:00:01)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 Common Header (4 B, Type 136)',
                'ICMPv6 NA Body (20 B + options)',
              ],
              totalOverheadBytes: '20 bytes fixed (+ 8 bytes TLLAO when included)',
              fields: [
                {
                  name: 'R (Router) Flag',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 0 (0x80)',
                  valueExample: '0 (host) / 1 (router)',
                  description: 'Indicates sender is a router. Clearing R=0 on a router’s entry causes hosts to remove it from the default router list.',
                  colorTone: 'blue',
                },
                {
                  name: 'S (Solicited) Flag',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 1 (0x40)',
                  valueExample: '1',
                  description: 'Set to 1 when responding to a unicast/multicast NS; advances the recipient’s Neighbor Cache entry to REACHABLE.',
                  colorTone: 'blue',
                },
                {
                  name: 'O (Override) Flag',
                  bits: '1 bit',
                  offset: 'Byte 0, bit 2 (0x20)',
                  valueExample: '1',
                  description: 'When 1, instructs the receiver to overwrite an existing cached link-layer address; set to 0 for proxy advertisements.',
                  colorTone: 'rose',
                },
                {
                  name: 'Reserved',
                  bits: '29 bits',
                  offset: 'Byte 0, bit 3 – Byte 3',
                  valueExample: '0',
                  description: 'Remaining 29 bits of the first 32-bit word; set to zero and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Target Address',
                  bits: '128 bits',
                  offset: 'Bytes 4–19',
                  valueExample: '2001:DB8:10:1::105',
                  description: 'IPv6 address whose link-layer address is advertised (or confirmed in response to DAD).',
                  colorTone: 'cyan',
                },
                {
                  name: 'Options (TLLAO Type 2)',
                  bits: 'Variable (64 bits typical)',
                  offset: 'Bytes 20+',
                  valueExample: 'Type=2, Len=1, MAC a41b.2233.4455',
                  description: 'Target Link-Layer Address Option carrying the target node’s 48-bit MAC address.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'hdr-fhs-icmpv6-redirect',
              title: 'ICMPv6 Redirect (Type 137) Body',
              subtitle: '36-byte fixed body specifying a better on-link next hop and triggering destination (RFC 4861 Section 4.5)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD, unicast MAC)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 Common Header (4 B, Type 137)',
                'ICMPv6 Redirect Body (36 B + options)',
              ],
              totalOverheadBytes: '36 bytes fixed (+ TLLAO Type 2 / Redirected Header Type 4)',
              fields: [
                {
                  name: 'Reserved',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '0x00000000',
                  description: 'Unused 32-bit field transmitted as zero and ignored by receivers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Target Address',
                  bits: '128 bits',
                  offset: 'Bytes 4–19',
                  valueExample: 'FE80::2',
                  description: 'Link-local address of the better first-hop router (or equal to Destination Address when the destination is directly on-link).',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination Address',
                  bits: '128 bits',
                  offset: 'Bytes 20–35',
                  valueExample: '2001:DB8:99::50',
                  description: 'Destination IPv6 address of the offending packet that prompted the router to send this Redirect.',
                  colorTone: 'amber',
                },
                {
                  name: 'Options (TLLAO / Redirected Header)',
                  bits: 'Variable',
                  offset: 'Bytes 36+',
                  valueExample: 'Type=2 (TLLAO) + Type=4 (Redirected Header)',
                  description: 'Optional Target Link-Layer Address (Type 2) and truncated original packet inside Redirected Header (Type 4).',
                  colorTone: 'violet',
                },
              ],
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Solicited vs. Override Flags in Neighbor Cache Spoofing',
            body: 'An attacker sending forged unsolicited `NA` packets with `S=0`, `O=1`, and its own MAC in `TLLAO` can overwrite valid Neighbor Cache entries across the VLAN—intercepting traffic until ND Inspection (Part 2) blocks unauthorized `NA` advertisements.',
          },
          keyTakeaways: [
            '`NS` (`135`) resolves MACs via Solicited-Node multicast `FF02::1:FFxx:xxxx`; `NA` (`136`) answers with `TLLAO` and `R`/`S`/`O` flags.',
            '`R=1` identifies routers, `S=1` marks solicited replies (`REACHABLE`), and `O=1` overwrites existing Neighbor Cache mappings.',
            'RA Guard (Part 3) drops both rogue `RA` (`134`) and rogue `Redirect` (`137`) packets on untrusted host ports.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s1-l4',
          heading: 'Duplicate Address Detection (DAD) & First-Hop Layer 2 Threats',
          summary: 'Follow the DAD probe workflow and map the five core IPv6 Layer 2 threat vectors to Cisco First-Hop Security defenses.',
          content: [
            'Before any unicast IPv6 address (link-local, `SLAAC`, `DHCPv6`, or static) enters the `Preferred` state, RFC 4862 requires Duplicate Address Detection (DAD). The interface places the address in `Tentative` state, joins its Solicited-Node multicast group (`FF02::1:FFxx:xxxx`), and sends an `NS` (`Type 135`) sourced from the Unspecified address `::` with `Target Address` set to the candidate IPv6 address.',
            'Because the probing host cannot accept unicast traffic yet, any existing owner replies with an `NA` (`Type 136`, `S=0`, `O=1`) addressed to `FF02::1`. If no conflict arrives within `RetransTimer` (`1000` ms default; `1` probe by default via `ipv6 nd dad attempts 1` on IOS-XE), the address becomes `Preferred`; if a conflicting `NA` arrives, DAD fails and IPv6 initialization halts for that address.',
            'Because standard NDP carries no cryptographic authentication, an attacker on an access switch port can exploit Layer 2 trust to hijack gateways (`RA`/`Redirect`), serve rogue DNS or leases (`DHCPv6`), poison `NS`/`NA` caches or answer every DAD probe (`DAD` denial-of-service), spoof another host’s `/128` source address, or flood `/64` lookup scans to exhaust router NDP CPU and memory.',
          ],
          sequence: [
            {
              label: 'Enter Tentative State',
              detail: 'Host assigns candidate link-local or global address in `Tentative` state and joins `FF02::1:FFxx:xxxx`.',
            },
            {
              label: 'Transmit Multicast DAD Probe',
              detail: 'Host sends `NS` (`Type 135`) with IPv6 source `::` (no `SLLAO`) toward `FF02::1:FFxx:xxxx`.',
            },
            {
              label: 'Listen for Conflict NA',
              detail: 'Existing owner (or attacker in a DAD DoS) replies with `NA` (`Type 136`) to `FF02::1` claiming the target address.',
            },
            {
              label: 'Promote or Fail Initialization',
              detail: 'Silence promotes the address to `Preferred`; any conflict `NA` marks the address duplicate.',
            },
          ],
          comparisonTable: {
            headers: ['Layer 2 Threat Vector', 'Abused Protocol Mechanism', 'Operational Impact', 'FHS Defense (Part)'],
            rows: [
              ['Rogue `RA` / `Redirect` MITM', 'Spoofed Type `134` (`Prf=High`) or Type `137`', 'Hijacks default gateway or blackholes VLAN IPv6 traffic', 'IPv6 RA Guard (Part 3)'],
              ['Rogue `DHCPv6` Server', 'Unauthorized `Advertise` / `Reply` on `UDP 546`', 'Assigns rogue DNS servers or unauthorized leases', 'DHCPv6 Guard (Part 4)'],
              ['`DAD` DoS & `NS`/`NA` Spoofing', 'Forged `NA` (`O=1`) to `FF02::1` or peer unicast', 'Denies IPv6 startup (`DAD` fail) or hijacks L2 MAC cache', 'IPv6 Snooping & ND Inspection (Part 2)'],
              ['IPv6 Source / Prefix Spoofing', 'Data frames carrying another host’s `/128` or `/64`', 'Impersonates peers or injects unauthorized downstream subnets', 'Source Guard & Prefix Guard (Part 5)'],
              ['NDP Neighbor Cache Exhaustion', 'Rapid traffic to random unused `/64` addresses', 'Forces router CPU to glean `NS` and fill `Incomplete` entries', 'IPv6 Destination Guard (Part 5)'],
            ],
          },
          keyTakeaways: [
            'DAD sends an `NS` from `::` (without `SLLAO`) to `FF02::1:FFxx:xxxx`; any owner answers with `NA` to `FF02::1`.',
            'Attackers can deny all IPv6 host startup on a VLAN simply by answering every DAD `NS` with a forged `NA`.',
            'Cisco FHS layers RA Guard, DHCPv6 Guard, IPv6 Snooping / ND Inspection, Source/Prefix Guard, and Destination Guard (Parts 2–5) to neutralize each vector.',
          ],
        },
      ],
      keyTakeaways: [
        'NDP runs over ICMPv6 (`Next Header 58`, Types `133–137`) with `Hop Limit = 255` and link-local multicast scopes (`FF02::1`, `FF02::2`, `FF02::1:FFxx:xxxx`).',
        'Router Discovery (`RS`/`RA`) governs gateway preference (`Prf`), `Router Lifetime`, `M`/`O` DHCPv6 flags, and `PIO` `L`/`A` bits.',
        'Address resolution (`NS`/`NA`) relies on `R`/`S`/`O` flags, while DAD probes uniqueness from source `::` before promoting addresses.',
        'Unprotected NDP exposes Layer 2 segments to rogue RAs, rogue DHCPv6 servers, DAD/cache poisoning, source spoofing, and `/64` NDP scans.',
      ],
    },
    {
      id: 'ipv6-first-hop-security-s2',
      heading: 'Binding Table, IPv6 Snooping & ND Inspection',
      summary:
        'Examine how Cisco SISF device-tracking and IPv6 Snooping populate the unified Layer 2-to-IPv6 binding database and how ND Inspection defeats DAD and Neighbor Cache spoofing.',
      content: [
        'Unlike IPv4 access networks where DHCP Snooping alone learns client IP-to-MAC mappings, IPv6 hosts simultaneously maintain link-local addresses, SLAAC global addresses, temporary privacy addresses, and optional DHCPv6 leases. Cisco Switch Integrated Security Features (`SISF`) solves this by maintaining one unified Layer 2-to-IPv6 binding table fed by NDP and DHCPv6 snooping.',
        'This part explains the `SISF` binding database, compares `device-tracking` and `ipv6 snooping` operational modes (`glean`, `inspect`, `guard`), and traces how ND Inspection stops DAD denial-of-service and Neighbor Cache poisoning.',
      ],
      lessons: [
        {
          id: 'ipv6-first-hop-security-s2-l1',
          heading: 'SISF Architecture & the IPv6 FHS Binding Table',
          summary: 'Understand why IPv6 requires unified NDP + DHCPv6 tracking, inspect binding table attributes, and compare device-tracking vs. ipv6 snooping commands.',
          content: [
            'In IPv4 campus security, DHCP Snooping intercepts DORA exchanges to record host IP-to-MAC bindings, which Dynamic ARP Inspection and IP Source Guard then enforce. That single-protocol approach fails in IPv6 because `SLAAC` hosts never send `DHCPv6` address requests and link-local `FE80::` addresses are self-assigned without any server—requiring the switch to glean bindings from both Neighbor Discovery (`ND`) and `DHCPv6`.',
            'Cisco IOS-XE implements this unified database through Switch Integrated Security Features (`SISF`). Each binding row records the host’s IPv6 address, 48-bit MAC address, VLAN ID, ingress switch interface, learning source (`ND` for NDP/`SLAAC`, `DH` for `DHCPv6`, or `Static`), preference level, and reachability state (`REACHABLE`, `STALE`, `VERIFY`, `INCOMPLETE`, or `DOWN`).',
            'On modern Catalyst IOS-XE 17 platforms, unified `device-tracking policy` commands supersede legacy `ipv6 snooping policy` wrappers while sharing the same underlying `SISF` engine. Operators verify active entries with `show device-tracking database`, `show ipv6 snooping bindings`, or `show ipv6 neighbor binding`, applying `trusted-port` policies on router and server uplinks.',
          ],
          comparisonTable: {
            headers: ['CLI Framework', 'IOS-XE Era / Role', 'Key Policy Attachment', 'Binding Inspection Command'],
            rows: [
              ['`device-tracking policy`', 'Modern Catalyst IOS-XE 17 unified `SISF` (IPv4 + IPv6)', '`device-tracking attach-policy <NAME>`', '`show device-tracking database`'],
              ['`ipv6 snooping policy`', 'Classic IPv6 FHS container (`NDP` + `DHCPv6` snooping)', '`ipv6 snooping attach-policy <NAME>`', '`show ipv6 snooping bindings`'],
              ['`ipv6 nd inspection policy`', 'Dedicated NDP message validation policy', '`ipv6 nd inspection attach-policy <NAME>`', '`show ipv6 neighbor binding`'],
            ],
          },
          callout: {
            type: 'architecture',
            title: 'The Central Binding Dependency in IPv6 FHS',
            body: 'IPv6 Source Guard, Prefix Guard, and Destination Guard (Part 5) do not parse `NDP` or `DHCPv6` control packets themselves—they enforce data-plane rules strictly against the `SISF` binding table built by `ipv6 snooping` or `device-tracking`.',
          },
          keyTakeaways: [
            'An IPv6 switch must inspect both `NDP` (`SLAAC`/link-local) and `DHCPv6` exchanges because `DHCPv6` snooping alone misses `SLAAC` hosts.',
            'Each `SISF` binding links an IPv6 address to a MAC address, VLAN, switch port, source (`ND`/`DH`), preference, and state (`REACHABLE`/`STALE`).',
            'IOS-XE 17 `device-tracking policy` unifies IPv4 and IPv6 binding tracking alongside legacy `ipv6 snooping policy` commands.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s2-l2',
          heading: 'IPv6 Snooping & Device-Tracking Modes (glean, inspect, guard)',
          summary: 'Follow dynamic binding creation from DAD/NDP and DHCPv6, compare glean vs. inspect vs. guard security levels, and set port address limits.',
          content: [
            'When `ipv6 snooping` or `device-tracking` is attached to an interface or VLAN, the switch punts `NDP` (`RS`, `RA`, `NS`, `NA`, `Redirect`) and `DHCPv6` (`Solicit`, `Advertise`, `Request`, `Reply`, `Release`) frames for inspection. Observing a host’s DAD `NS` (source `::`, Part 1) or a server’s `DHCPv6` `Reply` creates an entry binding the IPv6 address to the port’s source MAC and VLAN.',
            'Policies control enforcement strictness with `security-level`: `glean` passively learns bindings from observed frames without dropping invalid packets; `inspect` validates `NDP` and `DHCPv6` packet consistency and drops spoofed control frames; and `guard` (the default in `ipv6 snooping policy`) enables full strict enforcement combining binding validation with `RA`/`DHCPv6` role restrictions (Parts 3–4).',
            'To prevent table-exhaustion attacks where a rogue host floods thousands of candidate DAD `NS` probes, configure `limit address-count <n>` inside the policy. Enabling `tracking enable` periodically polls `STALE` hosts with `NS` probes so silent servers stay `REACHABLE`, while `trusted-port` on uplinks lets legitimate router and server replies populate peer bindings unhindered.',
          ],
          sequence: [
            {
              label: 'Intercept Control Frame',
              detail: 'Switch intercepts arriving `NDP` (`NS`/`NA`/`RS`/`RA`) or `DHCPv6` frames on the attached access port or VLAN.',
            },
            {
              label: 'Check Policy & Address Quota',
              detail: 'Switch verifies `security-level` (`glean`/`inspect`/`guard`) and ensures the port stays within `limit address-count`.',
            },
            {
              label: 'Populate SISF Binding Table',
              detail: 'Valid `DAD` probes or `DHCPv6` `Reply` messages insert or refresh `ND`/`DH` entries in `REACHABLE` state.',
            },
            {
              label: 'Track Lifetimes & Reachability',
              detail: 'With `tracking enable`, the switch polls aging `STALE` entries via `NS` reachability checks before purging expired bindings.',
            },
          ],
          comparisonTable: {
            headers: ['Security Level', 'Binding Table Population', 'Invalid Control Frame Action', 'Typical Deployment Use'],
            rows: [
              ['`glean`', 'Passive learning from `NDP` and `DHCPv6`', 'Permits packets (no active drops)', 'Initial discovery, monitoring, or pre-enforcement baseline'],
              ['`inspect`', 'Active learning after structural & binding checks', 'Drops malformed or conflicting `NDP`/`DHCPv6`', 'Balanced validation when separate `RA`/`DHCPv6` guards handle roles'],
              ['`guard`', 'Strict learning plus full FHS policy enforcement', 'Drops all unauthorized `RA`, `DHCPv6` server, and spoofed `NDP`', 'Recommended default enforcement on untrusted user access ports'],
            ],
          },
          keyTakeaways: [
            '`security-level` progresses from passive `glean` to active `inspect` to strict `guard` enforcement.',
            '`limit address-count` stops a single access port from flooding the `SISF` table with bogus `DAD` `NS` addresses.',
            'Enable `tracking enable` on access ports and `trusted-port` on router/server uplinks to keep bindings accurate.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s2-l3',
          heading: 'Neighbor Discovery Inspection (ipv6 nd inspection) & DAD Protection',
          summary: 'See how ND Inspection cross-checks NS/NA/RS frames against the binding table, enforces validate source-mac, and blocks DAD DoS spoofing.',
          content: [
            'Even with RA Guard (Part 3) active, a compromised host can forge `NS` (`135`) or `NA` (`136`) packets claiming another endpoint’s IPv6 address—poisoning the default router’s Neighbor Cache or replying to every DAD `NS` probe to block new hosts from bringing up IPv6 (Part 1). Neighbor Discovery Inspection (`ipv6 nd inspection`, integrated into `SISF` `device-tracking` `inspect`/`guard` on IOS-XE 17) stops this spoofing at Layer 2.',
            'When an `NS`, `NA`, `RS`, or `Redirect` enters an untrusted `device-role host` port, ND Inspection checks three invariants against the binding table: with `validate source-mac` enabled, any `SLLAO` or `TLLAO` link-layer option present must match the Ethernet source MAC; the IPv6 source and `Target Address` must match an authorized binding on that port and VLAN; and the claimed IPv6 address cannot belong to a higher-priority binding on a different port.',
            'During a DAD denial-of-service attack, `ROGUE-1` replies to `HOST-1`’s tentative DAD `NS` with a forged `NA` (`Type 136`, `Target Address = HOST-1`) on `Gi1/0/11`. Because `Gi1/0/11` holds no binding for `HOST-1`’s target address—and `HOST-1`’s port already initiated tentative tracking—ND Inspection drops the forged `NA`, letting `HOST-1` finish DAD cleanly.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Preference Hierarchy Resolves Conflicting Claims',
            body: 'In `SISF`, bindings learned via trusted ports, static configuration, or `DHCPv6` (`DH`) carry higher preference levels than untrusted `NDP` (`ND`) gleaning. If an untrusted port sends an `NA` attempting to hijack an existing higher-preference binding on another port, ND Inspection rejects the claim.',
          },
          keyTakeaways: [
            'ND Inspection verifies `NS`/`NA` source IPv6, `Target Address`, port ownership, and L2-to-`SLLAO`/`TLLAO` MAC consistency (`validate source-mac`).',
            'Forged `NA` replies targeting another port’s tentative DAD address are dropped at ingress, neutralizing DAD denial-of-service attacks.',
            'Trusted-port and `DHCPv6` bindings take higher preference than untrusted `ND` claims, preventing cross-port address hijacking.',
          ],
        },
      ],
      keyTakeaways: [
        'Cisco `SISF` tracks both `NDP` (`SLAAC`/link-local) and `DHCPv6` leases inside one unified binding database (`device-tracking` / `ipv6 snooping`).',
        '`security-level` scales from passive `glean` to active `inspect` to strict `guard`; `tracking enable` polls `STALE` hosts and `limit address-count` bounds per-port entries.',
        'ND Inspection cross-checks `NS`/`NA` addresses, port bindings, and `validate source-mac` options to defeat Neighbor Cache poisoning and DAD spoofing.',
      ],
    },
    {
      id: 'ipv6-first-hop-security-s3',
      heading: 'IPv6 RA Guard & Extension-Header Evasion Defenses',
      summary:
        'Enforce Layer 2 Router Advertisement and Redirect filtering with device-role policies, granular router match criteria, and RFC 7113 fragmented-RA protection.',
      content: [
        'Because IPv6 hosts trust ICMPv6 Router Advertisements (Type 134) and Redirects (Type 137) from Part 1 without native authentication, a single rogue host can advertise a high-preference default gateway or false SLAAC prefix. IPv6 RA Guard (RFC 6105) solves this at Layer 2 by inspecting RAs and Redirects on switch ports and VLANs before forwarding.',
        'This part covers `device-role host`, `device-role router`, and `trusted-port` behavior, maps router-role match clauses to RA header fields, and explains how IOS-XE stops RFC 7113 extension-header and fragmented-RA evasion.',
      ],
      lessons: [
        {
          id: 'ipv6-first-hop-security-s3-l1',
          heading: 'RA Guard Policy Roles & Scope (host, router, trusted-port)',
          summary: 'Control which ports drop ICMPv6 Type 134 (RA) and Type 137 (Redirect) messages, recognize the default device-role host trap, and place trust on campus trunks.',
          content: [
            'IPv6 RA Guard (`ipv6 nd raguard policy <NAME>`) operates at Layer 2 to inspect and filter inbound ICMPv6 Type `134` (`RA`) and Type `137` (`Redirect`) messages while passing normal host `RS` (`133`), `NS` (`135`), and `NA` (`136`) packets. Attaching a policy via `ipv6 nd raguard attach-policy <NAME>` prevents compromised endpoints from impersonating the VLAN’s default router.',
            'Each RA Guard policy selects one of three trust postures. `device-role host`—which is also the implicit default whenever `device-role` is omitted—drops every arriving `RA` and `Redirect` on that interface. `device-role router` permits `RA` packets from legitimate uplinks only when they satisfy configured validation rules, while `trusted-port` skips RA Guard checks entirely.',
            'Policies can be attached directly to Layer 2 interfaces (`Port-channel` or physical access ports) or bound to a VLAN under `vlan configuration <id>`, where an interface policy overrides the VLAN policy. In a multi-switch campus (`SW-A` -> `SW-D` -> `R1`), every switch must apply `device-role router` or `trusted-port` on its inter-switch trunk facing `R1` while locking all edge host ports to `device-role host`.',
          ],
          comparisonTable: {
            headers: ['RA Guard Posture', 'ICMPv6 134 (`RA`) & 137 (`Redirect`)', 'Header Field Match Applied?', 'Intended Switch Port'],
            rows: [
              ['`device-role host` (default)', 'Dropped on ingress', 'N/A (unconditional drop of `134`/`137`)', 'Untrusted user/server access ports'],
              ['`device-role router`', 'Permitted if all configured checks pass', 'Yes (source ACL, `PIO` prefix-list, flags, `Prf`, hop-limit)', 'Uplink trunks facing legitimate first-hop routers'],
              ['`trusted-port`', 'Permitted unconditionally', 'No (bypasses RA Guard inspection)', 'Inter-switch trunks when upstream switch already enforces RA Guard'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Implicit Default Role Is device-role host',
            body: 'An `ipv6 nd raguard policy` with no explicit `device-role` line defaults to `device-role host`, which drops 100% of arriving `RA` and `Redirect` frames. Uplink trunks facing legitimate routers therefore require an explicit `device-role router` or `trusted-port` policy.',
          },
          keyTakeaways: [
            'RA Guard filters specifically ICMPv6 Type `134` (`RA`) and Type `137` (`Redirect`) messages.',
            'Omitting `device-role` defaults to `device-role host`, dropping all RAs unless `device-role router` or `trusted-port` is attached to uplinks.',
            'Interface-level `ipv6 nd raguard attach-policy` overrides VLAN-level policy on trunk uplinks.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s3-l2',
          heading: 'Router-Role Match Criteria: Prefixes, Flags, Preference & Hop Limit',
          summary: 'Validate legitimate router uplinks with source ACLs, prefix lists, M/O flags, router-preference caps, and Cur Hop Limit bounds.',
          content: [
            'Marking an uplink `trusted-port` trusts every device reachable through that trunk blindly. Configuring `device-role router` instead lets legitimate `RA` messages enter the VLAN only after passing strict validation against the Part 1 RA and `PIO` wire fields.',
            'Two identity filters verify who sent the `RA` and which subnets it announces: `match ipv6 access-list <acl>` validates the router’s link-local source address (`FE80::/10`), and `match ra prefix-list <plist>` verifies every advertised `PIO` prefix (`Bytes 16–31` of Option Type `3`) against an authorized `ipv6 prefix-list`.',
            'Policy authors also lock down RA header parameters directly: `hop-limit minimum` / `maximum` checks `Cur Hop Limit` (`Byte 0`), `router-preference maximum {low | medium | high}` caps `Prf` (`Byte 1, bits 3–4`) against priority hijacking, and `managed-config-flag {on | off}` / `other-config-flag {on | off}` keep `M`/`O` bits aligned with `DHCPv6` (Part 4).',
          ],
          comparisonTable: {
            headers: ['RA Guard Policy Clause', 'Validated Wire Field (Part 1)', 'Failure Behavior'],
            rows: [
              ['`match ipv6 access-list <acl>`', 'IPv6 Source Address (router `FE80::` link-local)', 'Drops `RA` from unauthorized source link-local addresses'],
              ['`match ra prefix-list <plist>`', '`PIO` `Prefix` (`Bytes 16–31`) and `Prefix Length`', 'Drops `RA` advertising unauthorized or rogue `/64` prefixes'],
              ['`hop-limit minimum` / `maximum`', 'RA `Cur Hop Limit` (`Byte 0`)', 'Drops `RA` advertising out-of-range default hop limits'],
              ['`router-preference maximum`', 'RA `Prf` bits (`Byte 1, bits 3–4`)', 'Drops `RA` asserting higher preference than allowed (e.g., `high` when capped at `medium`)'],
              ['`managed-config-flag` / `other-config-flag`', 'RA `M` (`bit 0`) and `O` (`bit 1`) flags (`Byte 1`)', 'Drops `RA` whose `M` or `O` bit conflicts with the policy setting'],
            ],
          },
          keyTakeaways: [
            '`device-role router` validates uplink RAs instead of bypassing inspection like `trusted-port`.',
            'Combine `match ipv6 access-list`, `match ra prefix-list`, `hop-limit`, and `router-preference maximum` to lock down gateway uplinks.',
            'Configure `managed-config-flag` (`M`) and `other-config-flag` (`O`) to match the router’s advertised `RA` flags alongside `DHCPv6` design (Part 4).',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s3-l3',
          heading: 'Extension-Header & Fragmented-RA Evasion Defenses (RFC 7113)',
          summary: 'Understand how chained extension headers and Fragment Headers bypass stateless filters, and inspect RFC 7113 / IOS-XE mitigations.',
          content: [
            'Naive Layer 2 switches only inspected fixed byte offsets expecting `Next Header = 58` (`ICMPv6`) directly after the 40-byte IPv6 header. Attackers bypassed those filters using two RFC 7113 evasion methods: chaining long Hop-by-Hop (`0`), Routing (`43`), or Destination Options (`60`) extension headers before ICMPv6, or splitting the `RA` across IPv6 fragments so Type `134` moved into Fragment 2.',
            'In a fragmented-RA evasion attack, the sender places an 8-byte IPv6 Fragment Extension Header (`Next Header 44`) after the base header. Fragment 1 (`Fragment Offset = 0`, `M = 1`) carries only padding extension headers without the ICMPv6 Type `134` header, while Fragment 2 (`Fragment Offset > 0`, `M = 0`) carries the spoofed `RA` payload—slipping past shallow offset-0 filters until the host reassembles the fragments.',
            'Following RFC 6980 and RFC 7113, Cisco IOS-XE RA Guard walks the entire IPv6 extension-header chain to identify the upper-layer protocol and enforces strict fragment rejection: any fragmented `RA` or NDP packet—or any unparseable header chain or incomplete first fragment on a `device-role host` port—is dropped at Layer 2 ingress.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-ipv6-fragment',
              title: 'IPv6 Fragment Extension Header (Next Header 44, RFC 8200)',
              subtitle: '8-byte extension header used in fragmented-RA evasion attacks to push ICMPv6 Type 134 into a trailing fragment (RFC 7113)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Header (40 B, Next Header 44)',
                'IPv6 Fragment Extension Header (8 B)',
                'Fragment Payload (Extension Headers or ICMPv6 Type 134)',
              ],
              totalOverheadBytes: '8 bytes (+ 40 bytes IPv6 base header)',
              fields: [
                {
                  name: 'Next Header',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '58 (ICMPv6) or 60 (Dst Opts)',
                  description: 'Identifies the first header of the Fragmentable Part (58=ICMPv6); repeated in every fragment.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reserved',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x00',
                  description: 'Unused octet initialized to zero and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Bytes 2–3 (bits 0–12)',
                  valueExample: '0 (Frag 1) / 8 (Frag 2)',
                  description: 'Offset in 8-octet units relative to the Fragmentable Part. Fragment 2 (>0) hides ICMPv6 Type 134 from shallow filters.',
                  colorTone: 'rose',
                },
                {
                  name: 'Res',
                  bits: '2 bits',
                  offset: 'Byte 3, bits 5–6',
                  valueExample: '00',
                  description: 'Reserved two-bit field initialized to zero and ignored by receivers.',
                  colorTone: 'zinc',
                },
                {
                  name: 'M (More Fragments) Flag',
                  bits: '1 bit',
                  offset: 'Byte 3, bit 7 (0x01)',
                  valueExample: '1 (Frag 1) / 0 (Last)',
                  description: '1 indicates trailing fragments follow; 0 marks the final fragment. RFC 6980 forbids fragmenting NDP messages.',
                  colorTone: 'amber',
                },
                {
                  name: 'Identification',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x1A2B3C4D',
                  description: '32-bit packet ID shared by all fragments so the target host can reassemble the fragmented RA.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'RFC 6980 & RFC 7113 Fragmentation Rule',
            body: 'RFC 6980 forbids sending fragmented Neighbor Discovery messages, and RFC 7113 mandates that RA Guard implementations traverse full extension-header chains and drop incomplete first fragments or fragmented NDP traffic on untrusted ports.',
          },
          keyTakeaways: [
            'Attackers use chained IPv6 extension headers or `Next Header 44` Fragment Headers to push ICMPv6 Type `134` out of Fragment 1.',
            'Cisco IOS-XE RA Guard parses the complete header chain and drops fragmented or unparseable NDP packets on `device-role host` ports.',
            'Any legitimate router should never fragment Neighbor Discovery messages (RFC 6980).',
          ],
        },
      ],
      keyTakeaways: [
        'RA Guard (`ipv6 nd raguard policy`) drops ICMPv6 Type `134` (`RA`) and Type `137` (`Redirect`) on `device-role host` (default) ports.',
        'Uplink trunks use `device-role router` to validate link-local sources, `PIO` prefixes, `M`/`O` flags, `Prf`, and `Cur Hop Limit`.',
        'IOS-XE RA Guard implements RFC 7113 full extension-header parsing and drops fragmented-RA evasion attempts.',
      ],
    },
    {
      id: 'ipv6-first-hop-security-s4',
      heading: 'DHCPv6 Guard (RFC 7610 & RFC 8415)',
      summary:
        'Decode DHCPv6 wire framing over UDP ports 546 and 547, enforce client vs. server guard roles across ports and VLANs, and validate relay uplinks and preferences.',
      content: [
        'Even when RA Guard stops rogue default gateways, an untrusted endpoint can answer host requests as a rogue DHCPv6 server—injecting malicious DNS resolvers (`O=1` stateless) or unauthorized stateful leases (`M=1`). DHCPv6 Guard (RFC 7610) mitigates this threat at Layer 2 by inspecting UDP `546` and `547` control packets.',
        'This part examines the 4-byte DHCPv6 client/server header and TLV options (RFC 8415), explains `device-role client`, `device-role server`, and `trusted-port` behavior, and details server validation criteria and relay integration.',
      ],
      lessons: [
        {
          id: 'ipv6-first-hop-security-s4-l1',
          heading: 'DHCPv6 Wire Framing, UDP Ports 546/547 & Key Options',
          summary: 'Inspect the 4-byte DHCPv6 client/server header (msg-type, transaction-id, options), trace UDP 546/547 flows, and identify core message types.',
          content: [
            'Hosts directed to `DHCPv6` by RA `M=1` or `O=1` flags (Part 1) locate servers via link-local multicast `FF02::1:2` (`All_DHCP_Relay_Agents_and_Servers`). Clients send requests toward UDP destination port `547`, whereas servers and relay agents return responses to UDP destination port `546` at the client’s link-local IPv6 address.',
            'Stateful `DHCPv6` follows the four-message \`SARR\` flow (\`Solicit\`, \`Advertise\`, \`Request\`, \`Reply\`), while stateless hosts (\`O=1, M=0\`) send a single \`Information-Request\` (\`Type 11\`) to fetch DNS Recursive Name Server (\`Option 23\`) and Domain Search List (\`Option 24\`) settings in a \`Reply\`. When a first-hop router acts as a relay, it forwards \`Relay-Forw\` (\`Type 12\`) to the server on \`UDP 547\`, receives \`Relay-Reply\` (\`Type 13\`) on \`UDP 547\`, and unwraps the inner \`Advertise\` or \`Reply\` toward the client on \`UDP 546\`.',
            'Every DHCPv6 client/server packet begins with the 4-byte RFC 8415 header: an 8-bit `msg-type`, a 24-bit `transaction-id` echoed by servers to match client requests, and variable serial Type-Length-Value options (16-bit code, 16-bit length, value) including `DUID` (`1`/`2`), `IA_NA` (`3`), `Preference` (`7`), `DNS` (`23`), and `IA_PD` (`25`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-dhcpv6-msg',
              title: 'DHCPv6 Client/Server Message Header (RFC 8415 Section 8)',
              subtitle: 'Fixed 4-byte client/server header followed by serial 16-bit Type / 16-bit Length TLV options over UDP ports 546/547',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Header (40 B, Next Header 17, dst FF02::1:2 or link-local)',
                'UDP Header (8 B, src/dst ports 546/547)',
                'DHCPv6 Client/Server Header (4 B + options)',
              ],
              totalOverheadBytes: '4 bytes fixed + variable serial TLV options',
              fields: [
                {
                  name: 'msg-type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '2 (Advertise) / 7 (Reply)',
                  description: 'DHCPv6 message code: 1=Solicit, 2=Advertise, 3=Request, 4=Confirm, 5=Renew, 6=Rebind, 7=Reply, 8=Release, 9=Decline, 10=Reconfigure, 11=Information-Request.',
                  colorTone: 'blue',
                },
                {
                  name: 'transaction-id',
                  bits: '24 bits',
                  offset: 'Bytes 1–3',
                  valueExample: '0x8F3A12',
                  description: 'Client-generated pseudo-random identifier copied verbatim by servers and relays so the client matches responses to outstanding requests.',
                  colorTone: 'cyan',
                },
                {
                  name: 'options',
                  bits: 'Variable (16-bit Code + 16-bit Len + Value)',
                  offset: 'Bytes 4+',
                  valueExample: 'Client ID (1), Server ID (2), IA_NA (3), DNS (23)',
                  description: 'Serial options with no inter-option padding carrying Client/Server DUIDs, IA_NA/IA_PD bindings, Preference (Option 7), and DNS servers (Option 23).',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['DHCPv6 `msg-type`', 'Direction & UDP Dst Port', 'Client-Role Port Action', 'Server-Role Port Action'],
            rows: [
              ['`1` `Solicit`, `3` `Request`, `5` `Renew`, `6` `Rebind`, `11` `Information-Request`', 'Client -> Server (`UDP 547`)', 'Permitted', 'Permitted'],
              ['`2` `Advertise`, `7` `Reply`, `10` `Reconfigure`', 'Server -> Client (`UDP 546`)', 'Dropped (blocks rogue servers)', 'Permitted (subject to `match`/`preference` rules)'],
              ['`12` `Relay-Forw`, `13` `Relay-Reply`', 'Relay <-> Server (`UDP 547`)', 'Dropped (`Relay-Reply` blocked on untrusted ports)', 'Permitted on server/relay uplink'],
            ],
          },
          keyTakeaways: [
            'DHCPv6 clients transmit toward `FF02::1:2` on `UDP 547`; servers and relays answer on `UDP 546`.',
            'The fixed 4-byte RFC 8415 header holds `msg-type` (`8 bits`) and `transaction-id` (`24 bits`) followed by serial TLV `options`.',
            'Server-to-client messages (`Advertise`, `Reply`, `Reconfigure`) are the target filtered by DHCPv6 Guard on untrusted ports.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s4-l2',
          heading: 'DHCPv6 Guard Policy Roles (client, server, trusted-port) & Attachment Scope',
          summary: 'Apply DHCPv6 Guard per interface or VLAN, enforce default device-role client drops on server replies, and preserve relay/server uplinks.',
          content: [
            'DHCPv6 Guard (`ipv6 dhcp guard policy <NAME>`, RFC 7610) stops rogue DHCPv6 servers on Layer 2 access ports by inspecting `UDP 546` and `547` messages—walking any chained IPv6 extension headers just like RA Guard (Part 3)—and filtering frames according to the ingress interface role.',
            'Every `ipv6 dhcp guard policy` sets one of three postures: `device-role client` (also the implicit default whenever `device-role` is omitted) drops `Advertise`, `Reply`, `Reconfigure`, and `Relay-Reply` server/relay messages while forwarding client requests; `device-role server` allows server and relay replies subject to optional validation filters; and `trusted-port` disables DHCPv6 Guard checks entirely.',
            'Administrators attach policies via `ipv6 dhcp guard attach-policy <NAME>` either on individual interfaces (`Port-channel` or access ports) or under `vlan configuration <id>`, where interface policies override VLAN policies. In topologies using `SLAAC` plus stateless `DHCPv6` (`O=1, M=0`) or stateful leases (`M=1`) across a router relay, the uplink facing the relay or server requires `device-role server` or `trusted-port` so `Advertise` and `Reply` messages are permitted.',
          ],
          comparisonTable: {
            headers: ['DHCPv6 Guard Posture', 'Server Messages (`Advertise`/`Reply`/`Reconfigure`)', 'Validation Rules Applied?', 'Typical Switch Port'],
            rows: [
              ['`device-role client` (default)', 'Dropped on ingress', 'N/A (unconditional server-message drop)', 'Untrusted access ports facing end hosts'],
              ['`device-role server`', 'Permitted if configured checks pass', 'Yes (`match server access-list`, `match reply prefix-list`, `preference`)', 'Uplink trunks facing authorized DHCPv6 servers or relays'],
              ['`trusted-port`', 'Permitted unconditionally', 'No (mutually exclusive with `device-role`)', 'Trusted inter-switch uplinks toward core/distribution switches'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Implicit Default Role Is device-role client',
            body: 'Because `ipv6 dhcp guard policy` defaults to `device-role client`, any policy without an explicit server role drops `Advertise`, `Reply`, `Reconfigure`, and `Relay-Reply` packets. Apply `device-role server` or `trusted-port` on trunks facing legitimate `DHCPv6` servers and first-hop relays in both stateful (`M=1`) and stateless (`O=1`) deployments.',
          },
          keyTakeaways: [
            '`device-role client` (default) blocks `DHCPv6` `Advertise`, `Reply`, `Reconfigure`, and `Relay-Reply` messages on untrusted ports.',
            'DHCPv6 Guard policies can be attached either per Layer 2 interface (`Port-channel`/physical) or at the VLAN configuration level.',
            'Always assign `device-role server` or `trusted-port` on uplinks toward legitimate `DHCPv6` servers and first-hop relays.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s4-l3',
          heading: 'Server-Role Validation Criteria (match, preference) & Relay Coordination',
          summary: 'Inspect server-role filters (source ACLs, reply prefix lists, preference bounds) and coordinate DHCPv6 Guard with RA Guard and IPv6 Snooping.',
          content: [
            'Rather than trusting an entire distribution trunk unconditionally via `trusted-port`, `device-role server` allows legitimate server and relay replies to enter the VLAN only after passing content verification on the `DHCPv6` payload.',
            'Within `ipv6 dhcp guard policy` under `device-role server`, `match server access-list <acl>` checks the IPv6 source address of the server or relay agent against an approved `ipv6 access-list`, while `match reply prefix-list <plist>` validates that addresses assigned inside `IA_NA` (`Option 3`) or delegated via `IA_PD` (`Option 25`) match an authorized `ipv6 prefix-list`. Administrators can also enforce `preference min <0–255>` and `preference max <0–255>` to constrain `Option 7` server preference weights.',
            'In full campus deployments, DHCPv6 Guard works in lockstep with RA Guard (Part 3) and IPv6 Snooping (Part 2): RA Guard verifies the router’s `M` and `O` flags so hosts know whether to invoke `DHCPv6`, DHCPv6 Guard verifies that only authorized servers answer on `UDP 546`, and IPv6 Snooping / `device-tracking` captures the verified `DH` bindings for Source Guard enforcement (Part 5).',
          ],
          sequence: [
            {
              label: '1. RA Guard Validates M/O Flags',
              detail: 'Switch verifies router `RA` carries authorized `M=1` or `O=1` flags on the `device-role router` uplink (Part 3).',
            },
            {
              label: '2. Client Sends Request on UDP 547',
              detail: 'Host transmits `Solicit` or `Information-Request` to `FF02::1:2`, permitted by `device-role client` on its access port.',
            },
            {
              label: '3. DHCPv6 Guard Validates Reply on Uplink',
              detail: 'Relay or server returns `Advertise`/`Reply` (`UDP 546`); `device-role server` checks source ACL, reply prefix list, and preference.',
            },
            {
              label: '4. IPv6 Snooping Records DH Binding',
              detail: 'Verified `Reply` updates the `SISF` binding table (`DH` source, Part 2) for downstream Source Guard validation (Part 5).',
            },
          ],
          keyTakeaways: [
            '`device-role server` supports `match server access-list`, `match reply prefix-list`, and `preference min`/`max` bounds.',
            '`trusted-port` and `device-role` are mutually exclusive inside a single `ipv6 dhcp guard policy`.',
            'RA Guard (`M`/`O` flags), DHCPv6 Guard (`UDP 546`), and IPv6 Snooping (`DH` bindings) form one continuous onboarding pipeline.',
          ],
        },
      ],
      keyTakeaways: [
        'DHCPv6 clients send to `FF02::1:2` (`UDP 547`); servers/relays reply to `UDP 546` using a 4-byte header (`msg-type`, `transaction-id`) plus TLV `options`.',
        'DHCPv6 Guard (`ipv6 dhcp guard policy`, RFC 7610) defaults to `device-role client`, blocking `Advertise`, `Reply`, and `Reconfigure` on access ports.',
        'Policies attach per interface or per VLAN; uplinks to servers/relays need `device-role server` (with optional `match`/`preference` checks) or `trusted-port`.',
      ],
    },
    {
      id: 'ipv6-first-hop-security-s5',
      heading: 'Source/Prefix Guard, Destination Guard & SEND',
      summary:
        'Enforce Layer 2 data-plane address and prefix anti-spoofing with Source/Prefix Guard, stop NDP gleaning scans with Destination Guard, and evaluate cryptographic SEND (RFC 3971).',
      content: [
        'While RA Guard (Part 3), DHCPv6 Guard (Part 4), and ND Inspection (Part 2) secure control-plane signaling, they do not filter regular data frames. Without data-plane enforcement, an attacker can still transmit packets using another host’s `/128` source address or scan nonexistent targets across a `/64` subnet to exhaust the gateway router’s Neighbor Cache.',
        'This part explains IPv6 Source Guard and Prefix Guard (`ipv6 source-guard policy`), IPv6 Destination Guard (`ipv6 destination-guard policy`), and SEcure Neighbor Discovery (`SEND`, RFC 3971) alongside why Cisco IOS-XE campuses standardize on switch-enforced FHS.',
      ],
      lessons: [
        {
          id: 'ipv6-first-hop-security-s5-l1',
          heading: 'IPv6 Source Guard & Prefix Guard (validate address / validate prefix)',
          summary: 'Prevent Layer 2 data-plane source IPv6 and prefix spoofing on access ports using the SISF binding table.',
          content: [
            'IPv6 Source Guard (`ipv6 source-guard policy <NAME>`) enforces data-plane source anti-spoofing on Layer 2 access ports, serving the role that IP Source Guard plays in IPv4. Before forwarding any IPv6 data packet arriving on an untrusted port, the switch checks the packet’s source IPv6 header against active entries in the `SISF` binding table (Part 2).',
            'Two mutually exclusive validation modes govern granularity inside a policy: `validate address` (the default) drops any data frame whose exact `/128` source IPv6 address is absent from that port’s `SISF` bindings (stopping peer impersonation), while Prefix Guard (`no validate address` followed by `validate prefix`) verifies that the source prefix matches an authorized prefix bound to that port (stopping rogue downstream subnets).',
            'Because Source Guard and Prefix Guard have no control-plane learning logic of their own, they rely strictly on bindings populated by `ipv6 snooping` or `device-tracking` (Part 2). Configure `trusted` inside the `ipv6 source-guard policy` (or omit Source Guard) on router uplinks so transit packets pass unhindered.',
          ],
          comparisonTable: {
            headers: ['Clause / Policy', 'Checked Data-Plane Header Field', 'Binding Source Required', 'Threat Mitigated'],
            rows: [
              ['`validate address` (Source Guard, default)', 'Exact `/128` Source IPv6 address', '`SISF` binding table (`ND` or `DH`)', 'Host IPv6 source spoofing and peer impersonation'],
              ['`validate prefix` (Prefix Guard)', 'Authorized source network prefix', '`SISF` / `DHCPv6` `IA_PD` or `PIO` prefix binding', 'Unauthorized downstream routing or rogue subnet injection'],
              ['`trusted` (or unattached uplink)', 'Bypassed on uplink trunk', 'N/A', 'Prevents dropping legitimate routed traffic from distribution gateways'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Binding Table Prerequisite for Source & Prefix Guard',
            body: 'IPv6 Source Guard and Prefix Guard do not parse `NDP` or `DHCPv6` control packets to learn host addresses. They enforce data-plane filtering exclusively against active `SISF` binding entries created by `ipv6 snooping` or `device-tracking` (Part 2).',
          },
          keyTakeaways: [
            'IPv6 Source Guard (`validate address`, default) checks each data packet’s `/128` source IPv6 against the `SISF` binding table.',
            'Prefix Guard (`validate prefix`, mutually exclusive with `validate address` in one policy) restricts traffic to authorized source prefixes per port.',
            'Source Guard requires active `ipv6 snooping` or `device-tracking` (Part 2) on access ports and `trusted` or no policy on router uplinks.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s5-l2',
          heading: 'IPv6 Destination Guard (always vs. stressed Enforcement)',
          summary: 'Protect gateway router CPUs and Neighbor Caches from /64 address-scanning DoS floods using binding-table destination checks.',
          content: [
            'A standard IPv6 `/64` LAN holds `2^64` addresses, allowing an attacker or external scanner to send packets toward thousands of nonexistent on-link destinations. Without protection, the first-hop router punts each unknown on-link target to its CPU, fires `NS` probes, and fills its Neighbor Cache with `Incomplete` entries—starving legitimate resolution.',
            'IPv6 Destination Guard (`ipv6 destination-guard policy <NAME>`) stops this NDP gleaning exhaustion at the access switch. Before traffic destined to an on-link address triggers Neighbor Discovery resolution toward the router, Destination Guard verifies that the target destination IPv6 address exists in the `SISF` binding table (Part 2), dropping packets aimed at unbound addresses.',
            'Policies support two enforcement modes: `enforcement always` validates destination bindings continuously on every packet, whereas `enforcement stressed` engages filtering only when the switch detects high CPU or memory stress from resolution floods. Under `enforcement always`, silent servers or printers rely on `tracking enable` reachability polling (Part 2) so their `SISF` bindings do not age out.',
          ],
          comparisonTable: {
            headers: ['Destination Guard Mode', 'When Filtering Activates', 'Unbound On-Link Target Action', 'Operational Trade-Off'],
            rows: [
              ['`enforcement always`', 'Continuously on every arriving packet', 'Dropped immediately at Layer 2 before router `NS` gleaning', 'Requires `tracking enable` polling so quiet hosts never expire'],
              ['`enforcement stressed`', 'Only when switch CPU/memory enters stress threshold', 'Allowed under normal load; dropped under scan flood', 'Protects against scans while tolerating silent host aging when idle'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Pair Always Enforcement with Active Tracking Polling',
            body: 'Whenever deploying `ipv6 destination-guard` with `enforcement always`, enable `tracking enable` inside your `device-tracking` or `ipv6 snooping` policy (Part 2) so quiet hosts respond to `NS` polls and remain `REACHABLE` in the binding table.',
          },
          keyTakeaways: [
            'Destination Guard protects router CPUs and Neighbor Caches from `/64` scanning DoS attacks by verifying targets against the `SISF` binding table.',
            '`enforcement always` filters continuously; `enforcement stressed` triggers only under control-plane resource pressure.',
            'Ensure `tracking enable` keeps silent hosts alive in the binding table so `enforcement always` does not drop legitimate inbound flows.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s5-l3',
          heading: 'Secure Neighbor Discovery (SEND, RFC 3971) & Campus Deployment Trade-Offs',
          summary: 'Inspect SEND CGA Parameters (Type 11) and RSA Signature (Type 12) options, and compare cryptographic SEND with switch-enforced FHS.',
          content: [
            'Secure Neighbor Discovery (`SEND`, RFC 3971) secures `NDP` (`RS`, `RA`, `NS`, `NA`, `Redirect`) cryptographically at Layer 3 without switch snooping or per-host pre-shared keys. Nodes prove address ownership using Cryptographically Generated Addresses (`CGA`, RFC 3972) and attach digital signature options to every `NDP` packet.',
            'To build a `CGA`, a host hashes its `RSA` public key, a random 128-bit `Modifier`, a `Collision Count`, and the `/64` subnet prefix with `SHA1` into its 64-bit interface ID (`Sec` level encoded in bits 0–2). Each `NDP` packet carries the `CGA Parameters` Option (`Type 11`), an `RSA Signature` Option (`Type 12`, signing the message and IPv6 addresses via `Key Hash` and `RSASSA-PKCS1-v1_5`), plus `Timestamp` (`Type 13`) and `Nonce` (`Type 14`) options, while routers prove authority using X.509 Trust Anchor (`Option 15`) and Certificate (`Option 16`) options carried inside Certification Path Solicitation (`Type 148`) and Advertisement (`Type 149`) messages.',
            'In practice, enterprise campus adoption of `SEND` remains minimal because major desktop OSes (Windows and macOS) do not ship native `SEND` stacks, and deterministic `CGA` hashes conflict with randomized temporary `SLAAC` privacy addresses (RFC 8981). Therefore, Cisco Catalyst IOS-XE 17 deployments standardize on switch-enforced `SISF` and FHS (`RA Guard`, `DHCPv6 Guard`, `IPv6 Snooping`, `Source/Prefix/Destination Guard`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-fhs-send-cga',
              title: 'SEND CGA Parameters Option (Type 11, RFC 3971 Section 5.1)',
              subtitle: 'NDP option carrying the RFC 3972 Modifier, Subnet Prefix, Collision Count, and DER RSA public key used to verify CGA ownership',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 NDP Header + Body (Types 133–137)',
                'SEND CGA Parameters Option (Type 11)',
              ],
              totalOverheadBytes: 'Variable (multiple of 8 octets; 4-byte option header + CGA structure + padding)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '11',
                  description: 'NDP option type 11 identifying SEND CGA Parameters.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '22 (176 bytes)',
                  description: 'Total length of the option in units of 8 octets including header, CGA Parameters, and trailing Padding.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Pad Length',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '4',
                  description: 'Exact count of trailing zero-valued padding bytes appended after the CGA Parameters field.',
                  colorTone: 'amber',
                },
                {
                  name: 'Reserved',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '0x00',
                  description: 'Unused octet initialized to zero by sender and ignored by receiver.',
                  colorTone: 'zinc',
                },
                {
                  name: 'CGA Parameters (RFC 3972)',
                  bits: 'Variable',
                  offset: 'Bytes 4+',
                  valueExample: 'Modifier (16B) + Prefix (8B) + Collisions (1B) + RSA Public Key',
                  description: 'Raw RFC 3972 input parameters (plus optional Extension Fields) hashed with SHA-1 to prove the sender’s 64-bit interface identifier binds cryptographically to its RSA public key.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Padding',
                  bits: 'Variable (Pad Length octets)',
                  offset: 'Trailing bytes',
                  valueExample: '0x00000000',
                  description: 'Zero-valued padding octets aligning the complete option to an 8-octet boundary.',
                  colorTone: 'zinc',
                },
              ],
            },
            {
              id: 'hdr-fhs-send-rsa',
              title: 'SEND RSA Signature Option (Type 12, RFC 3971 Section 5.2)',
              subtitle: 'Cryptographic signature option authenticating NDP message integrity and anti-replay options against the CGA public key',
              encapsulationStack: [
                'Ethernet II (EtherType 0x86DD)',
                'IPv6 Header (40 B, Next Header 58, Hop Limit 255)',
                'ICMPv6 NDP Header + Body (Types 133–137)',
                'SEND RSA Signature Option (Type 12)',
              ],
              totalOverheadBytes: 'Variable (multiple of 8 octets; 20-byte fixed prefix + RSA signature + padding)',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '12',
                  description: 'NDP option type 12 identifying the SEND RSA Signature option.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '19 (152 bytes for 1024-bit RSA)',
                  description: 'Total option length in 8-octet units including header, Key Hash, Digital Signature, and Padding.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '0x0000',
                  description: 'Reserved field initialized to zero and ignored on receipt.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Key Hash',
                  bits: '128 bits',
                  offset: 'Bytes 4–19',
                  valueExample: 'Leftmost 16 B of SHA-1(Public Key)',
                  description: 'Leftmost 128 bits of the SHA-1 digest of the DER-encoded RSA public key so receivers match the signing key.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Digital Signature',
                  bits: 'Variable (RSA modulus size)',
                  offset: 'Bytes 20+',
                  valueExample: 'RSASSA-PKCS1-v1_5 + SHA-1 (128 B or 256 B)',
                  description: 'RSA signature computed over the CGA message tag, 128-bit source/destination addresses, NDP header/body, and preceding options.',
                  colorTone: 'blue',
                },
                {
                  name: 'Padding',
                  bits: 'Variable',
                  offset: 'Trailing bytes',
                  valueExample: '0x00000000',
                  description: 'Zero-valued padding bytes aligning total option length to an 8-octet boundary.',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['Design Dimension', 'Switch-Enforced FHS (`SISF`)', 'Cryptographic `SEND` (RFC 3971)'],
            rows: [
              ['Trust Anchor', 'L2 access switch ports (`trusted-port` / `router` / `server`)', '`CGA` hash (`SHA1` + `RSA` key) and router X.509 PKI'],
              ['Endpoint OS Support', 'Universal—transparent to any IPv6 host OS', 'Minimal—no native Windows/macOS client support'],
              ['`SLAAC` Privacy Extensions', 'Fully compatible (`device-tracking` learns temporary IIDs)', 'Incompatible—`CGA` deterministic hash conflicts with random IIDs'],
              ['Campus Production Role', 'Primary defense on Cisco Catalyst IOS-XE 17', 'Niche/legacy or specialized router-to-router environments'],
            ],
          },
          keyTakeaways: [
            '`SEND` (RFC 3971) binds IPv6 addresses to `RSA` keys using `CGA` (`Type 11`) and signs NDP frames via `RSA Signature` (`Type 12`) plus `Timestamp`/`Nonce`.',
            'Lack of desktop OS support and conflict with RFC 8981 privacy addresses prevent widespread enterprise `SEND` deployment.',
            'Switch-based FHS (`SISF`) provides OS-independent protection across Catalyst IOS-XE 17 access networks.',
          ],
        },
      ],
      keyTakeaways: [
        'Source Guard (`validate address`) enforces `/128` anti-spoofing and Prefix Guard (`validate prefix`) enforces `/64` prefix boundaries using the `SISF` table.',
        'Destination Guard (`enforcement always` / `stressed`) drops packets targeting unknown on-link addresses to prevent `/64` NDP cache exhaustion.',
        '`SEND` (RFC 3971) uses `CGA` + `RSA` cryptography (`Options 11/12`), whereas enterprise IOS-XE networks rely on OS-agnostic switch FHS.',
      ],
    },
    {
      id: 'ipv6-first-hop-security-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Diagnose IPv6 First-Hop Security outages across RA Guard, DHCPv6 Guard, SISF binding tables, Source/Destination Guard, and Catalyst IOS-XE 17 hardware caveats.',
      content: [
        'Because IPv6 First-Hop Security enforces asymmetric trust boundaries across control-plane inspection and data-plane filtering, a single misapplied policy or hardware caveat can blackhole IPv6 traffic across a VLAN while links stay up. Effective troubleshooting isolates whether drops happen at router discovery, DHCPv6 reply handling, binding creation, or data-plane enforcement.',
        'This final part provides a four-step diagnostic sequence, correlates common failure symptoms to Parts 1 through 5, and covers Catalyst IOS-XE 17 EtherChannel, TCAM, and reload recovery edge cases.',
      ],
      lessons: [
        {
          id: 'ipv6-first-hop-security-s6-l1',
          heading: 'Systematic FHS Verification & Control-to-Data-Plane Diagnostics',
          summary: 'Follow a four-step diagnostic sequence across RA Guard, DHCPv6 Guard, SISF binding tables, and drop counters to pinpoint FHS outages.',
          content: [
            'When IPv6 hosts fail onboarding or lose traffic immediately after deploying FHS, check the dependency chain in onboarding order: `RA` delivery first (Part 3), `DHCPv6` option replies second (Part 4), `SISF` binding population third (Part 2), and data-plane Source/Destination Guard filters fourth (Part 5). Counters in `show ipv6 snooping counters` or `show device-tracking counters` expose which guard dropped the traffic.',
            'Role-default misconfigurations trigger the most frequent outages. Attaching an `ipv6 nd raguard policy` with default `device-role host` across an `interface range` or VLAN that includes the router trunk drops all legitimate `RA` frames, breaking default-gateway and `SLAAC` learning. Likewise, leaving `device-role client` on a `DHCPv6` relay trunk allows `SLAAC` yet drops `UDP 546` `Reply` messages carrying `O=1` DNS servers.',
            'When hosts obtain valid `SLAAC` or `DHCPv6` addresses yet lose all data-plane connectivity under Source Guard, inspect `show ipv6 snooping bindings` or `show device-tracking database`. An empty database confirms `ipv6 snooping` or `device-tracking` is missing on access ports (or `trusted-port` was omitted on uplinks), whereas missing silent servers signal expired bindings under `destination-guard` `enforcement always`.',
          ],
          sequence: [
            {
              label: '1. Audit RA Guard Policies & Uplink Role',
              detail: 'Run `show ipv6 nd raguard policy` to confirm access ports hold `device-role host` and router trunks hold `device-role router` with matching `M`/`O` and prefix rules.',
            },
            {
              label: '2. Audit DHCPv6 Guard Roles & Relay Trunks',
              detail: 'Run `show ipv6 dhcp guard policy` to confirm `device-role server` or `trusted-port` sits on every trunk facing a `DHCPv6` server or relay agent.',
            },
            {
              label: '3. Inspect SISF Binding Table Entries',
              detail: 'Run `show ipv6 snooping bindings` or `show device-tracking database` to confirm host `ND` and `DH` entries exist in `REACHABLE` state.',
            },
            {
              label: '4. Correlate Counters & Data-Plane Guards',
              detail: 'Check `show ipv6 snooping counters`, `show ipv6 source-guard policy`, and `show ipv6 destination-guard policy` to separate control drops from `validate address` or `always` drops.',
            },
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Likely Root Cause', 'Diagnostic Command', 'Remediation'],
            rows: [
              ['Clients lose IPv6 gateway and `SLAAC` prefix VLAN-wide', 'Default `device-role host` RA Guard policy applied to router uplink or VLAN without override (Part 3)', '`show ipv6 nd raguard policy`', 'Attach explicit `device-role router` RA Guard policy on the router trunk'],
              ['Clients get `SLAAC` IP but no DNS (`O=1, M=0`)', 'Default `device-role client` DHCPv6 Guard blocks `Reply` on relay/server uplink (Part 4)', '`show ipv6 dhcp guard policy`', 'Attach `device-role server` (or `trusted-port`) on the relay/server trunk'],
              ['Hosts have valid `SLAAC`/`DHCPv6` IPs; Source Guard drops all data', '`ipv6 source-guard` applied without `ipv6 snooping` / `device-tracking` (Parts 2 & 5)', '`show ipv6 snooping bindings`', 'Attach `ipv6 snooping` or `device-tracking` with `tracking enable` on access ports'],
              ['Silent server or printer becomes unreachable after idle time', 'Binding aged out while `ipv6 destination-guard` uses `enforcement always` (Parts 2 & 5)', '`show device-tracking database`', 'Enable `tracking enable` polling or switch to `enforcement stressed`'],
              ['Switch rejects `ipv6 nd raguard` configuration with an error', 'Global `TCAM` ICMP optimization conflicts with RA Guard ICMP entries (Part 6)', '`show running-config | include optimize`', 'Disable `platform ipv6 acl icmp optimize neighbor-discovery`'],
            ],
          },
          keyTakeaways: [
            'Verify FHS outages in pipeline order: RA Guard (`134`/`137`) -> DHCPv6 Guard (`546`/`547`) -> `SISF` bindings (`ND`/`DH`) -> Source/Destination Guard.',
            'Remember that both `ipv6 nd raguard policy` (`host`) and `ipv6 dhcp guard policy` (`client`) default to untrusted access roles if omitted.',
            'Source Guard cannot forward packets without active `ipv6 snooping` or `device-tracking` entries.',
          ],
        },
        {
          id: 'ipv6-first-hop-security-s6-l2',
          heading: 'Catalyst IOS-XE 17 Caveats: EtherChannel, TCAM & Binding Recovery',
          summary: 'Resolve Catalyst hardware caveats including Port-channel policy placement, ICMP TCAM optimization conflicts, and post-reload binding recovery.',
          content: [
            'Deploying IPv6 FHS on Cisco Catalyst 9000 and IOS-XE 17 hardware involves three platform caveats beyond policy configuration. First, FHS policies (`raguard`, `dhcp guard`, `device-tracking`, `source-guard`) cannot generally attach to individual physical member links of an EtherChannel—attach policies to the logical `Port-channel` interface or per VLAN under `vlan configuration`.',
            'Second, global `TCAM` optimization via `platform ipv6 acl icmp optimize neighbor-discovery` installs default global ICMP hardware entries that conflict with the specific ICMP entries required by IPv6 RA Guard. When this optimization is active, IOS-XE rejects RA Guard configuration with an error—requiring administrators to remove `platform ipv6 acl icmp optimize neighbor-discovery` before enabling RA Guard.',
            'Third, dynamic `SISF` bindings reside only in volatile memory, so an access switch reload clears the table while downstream endpoints keep active `SLAAC` or static addresses. If `ipv6 source-guard` is active, host traffic drops until hosts renew `DHCPv6` or send `NDP` frames—mitigated by enabling `tracking enable` polling and configuring static `device-tracking binding` or `ipv6 neighbor binding` entries in `startup-config` for silent or static hosts.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'TCAM ICMP Optimization Blocks RA Guard Configuration',
            body: 'Enabling `platform ipv6 acl icmp optimize neighbor-discovery` installs global ICMP `TCAM` entries that conflict with RA Guard’s required ICMP entries, causing IOS-XE to reject RA Guard policy configuration until the optimization command is removed.',
          },
          keyTakeaways: [
            'Attach FHS policies to the logical `Port-channel` interface or `vlan configuration`, never physical EtherChannel member ports.',
            'Keep `platform ipv6 acl icmp optimize neighbor-discovery` disabled so global ICMP `TCAM` entries do not block RA Guard configuration.',
            'Configure `tracking enable` reachability polling and static `device-tracking binding` / `ipv6 neighbor binding` entries for critical silent hosts across reloads.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'RA Guard Default device-role host Applied to Router Uplink',
          triggerCondition:
            'Engineer creates `ipv6 nd raguard policy` without `device-role router` and attaches it to an `interface range` or VLAN that includes the gateway trunk.',
          behavior:
            'Because RA Guard defaults to `device-role host` (see Part 3), the switch drops all legitimate ICMPv6 Type `134` `RA` messages from the gateway router, breaking `SLAAC` and IPv6 default-gateway learning across the VLAN.',
          remediation:
            'Create an explicit `device-role router` RA Guard policy and attach it at the interface level on router-facing trunks (interface policy overrides VLAN policy).',
          relatedProtocol: 'IPv6 RA Guard (Part 3)',
        },
        {
          title: 'DHCPv6 Guard Default device-role client Blocking Relay DNS & Leases',
          triggerCondition:
            'VLAN uses `SLAAC` with stateless `DHCPv6` (`O=1`, `M=0`) or stateful `DHCPv6` (`M=1`) across a relay uplink, and `ipv6 dhcp guard` uses default `device-role client` on that trunk.',
          behavior:
            'Clients obtain `SLAAC` addresses via `RA` yet never receive DNS servers or stateful leases because default `device-role client` drops `UDP 546` `Advertise` and `Reply` frames (see Part 4).',
          remediation:
            'Attach a `device-role server` (with optional `match server access-list` and `match reply prefix-list`) or `trusted-port` DHCPv6 Guard policy on the relay/server uplink.',
          relatedProtocol: 'DHCPv6 Guard (Part 4)',
        },
        {
          title: 'RA Guard M/O Flag Mismatch Breaking DHCPv6 Operation',
          triggerCondition:
            'First-hop router sets `other-config-flag` (`O=1`) for stateless DNS via `DHCPv6`, while the uplink RA Guard policy enforces `other-config-flag off`.',
          behavior:
            'RA Guard rejects the legitimate router’s `RA` frames silently on the uplink trunk (see Parts 1 and 3), leaving hosts with neither a default gateway nor `DHCPv6` parameters (see Part 4).',
          remediation:
            'Align `managed-config-flag` and `other-config-flag` in `ipv6 nd raguard policy` exactly with the gateway router’s interface `ipv6 nd` flags.',
          relatedProtocol: 'NDP Flags & RA Guard (Parts 1, 3 & 4)',
        },
        {
          title: 'IPv6 Source / Prefix Guard Dropping All Traffic Without Snooping',
          triggerCondition:
            'Administrator attaches `ipv6 source-guard policy` (`validate address` or `validate prefix`) without enabling `ipv6 snooping` or `device-tracking` on the access ports/VLAN.',
          behavior:
            'The `SISF` binding table remains empty (see Part 2), causing Source Guard to drop 100% of data frames from legitimate `SLAAC` and `DHCPv6` hosts (see Part 5).',
          remediation:
            'Attach `ipv6 snooping` or `device-tracking` with `tracking enable` on access ports/VLAN, use `trusted-port` on snooping uplinks, and configure `trusted` (or omit Source Guard) on router uplinks.',
          relatedProtocol: 'SISF & Source Guard (Parts 2 & 5)',
        },
        {
          title: 'Destination Guard Blocking Quiet Hosts After Binding Expiry',
          triggerCondition:
            'A silent server or printer sends no `NDP` or `DHCPv6` frames before its `SISF` entry ages out while `ipv6 destination-guard` enforces `enforcement always`.',
          behavior:
            'Destination Guard drops inbound packets toward that quiet host because no active entry remains in the binding table (see Parts 2 and 5).',
          remediation:
            'Enable `tracking enable` reachability polling (`reachable-lifetime`) so quiet hosts answer `NS` probes, or use `enforcement stressed`.',
          relatedProtocol: 'SISF & Destination Guard (Parts 2 & 5)',
        },
        {
          title: 'Fragmented-RA Evasion Bypassing Stateless Filters',
          triggerCondition:
            'Attacker splits an ICMPv6 Type `134` `RA` behind an IPv6 Fragment Extension Header (`Next Header 44`) with `Fragment Offset > 0`.',
          behavior:
            'Stateless offset-0 filters miss the ICMPv6 Type `134` header in Fragment 2 (see Part 3), letting rogue `RA` payloads pass until host reassembly.',
          remediation:
            'Deploy IOS-XE FHS RA Guard on `device-role host` ports so RFC 7113 header-chain inspection drops fragmented `RA` frames at Layer 2 ingress.',
          relatedProtocol: 'RA Guard & RFC 7113 (Part 3)',
        },
        {
          title: 'Global ICMP TCAM Optimization Blocking RA Guard',
          triggerCondition:
            'Switch has `platform ipv6 acl icmp optimize neighbor-discovery` configured globally when an engineer tries to configure `ipv6 nd raguard`.',
          behavior:
            'The global ICMP optimization installs default hardware `TCAM` entries that conflict with RA Guard’s required entries (see Part 6), causing IOS-XE to reject RA Guard configuration with an error.',
          remediation:
            'Disable `no platform ipv6 acl icmp optimize neighbor-discovery` in global configuration before deploying RA Guard policies.',
          relatedProtocol: 'Catalyst IOS-XE 17 TCAM (Part 6)',
        },
        {
          title: 'EtherChannel Member Attachment Failure & Reload Binding Loss',
          triggerCondition:
            'Engineer attaches FHS policies directly to physical EtherChannel member interfaces, or an access switch reloads with `ipv6 source-guard` active.',
          behavior:
            'IOS-XE rejects FHS policy attachment on individual EtherChannel members, and post-reload empty `SISF` tables drop static/`SLAAC` host traffic until bindings re-learn (see Parts 2 and 5).',
          remediation:
            'Attach FHS policies to the `Port-channel` logical interface or `vlan configuration`, enable `tracking enable` polling, and define static `device-tracking binding` or `ipv6 neighbor binding` entries for critical static hosts.',
          relatedProtocol: 'Catalyst IOS-XE 17 FHS (Parts 2, 5 & 6)',
        },
      ],
      keyTakeaways: [
        'Follow onboarding order when isolating FHS outages: RA Guard (`134`/`137`) -> DHCPv6 Guard (`546`/`547`) -> `SISF` bindings -> Source/Destination Guard.',
        'Uplink trunks must override default `device-role host` (RA Guard) and `device-role client` (DHCPv6 Guard) with `router`/`server` or `trusted-port`.',
        'Attach FHS policies to `Port-channel` or `vlan configuration` (not physical EtherChannel members), keep ICMP `TCAM` optimization off, and enable `tracking enable` for recovery.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'ipv6-raguard-dhcpv6guard-cli',
      title: 'IPv6 RA Guard & DHCPv6 Guard Policies',
      mode: 'Global Config',
      syntax:
        'ipv6 nd raguard policy <POLICY>\n device-role {host | router}\nipv6 dhcp guard policy <POLICY>\n device-role {client | server}',
      purpose:
        'Blocks rogue Router Advertisements and rogue DHCPv6 servers on access interfaces while validating legitimate uplinks.',
      exampleConfig: `ipv6 prefix-list VALID_LAN_PREFIX seq 5 permit 2001:DB8:10:1::/64

ipv6 nd raguard policy RAGUARD_HOST
 device-role host

ipv6 nd raguard policy RAGUARD_ROUTER
 device-role router
 match ipv6 prefix-list VALID_LAN_PREFIX
 router-preference maximum medium
 managed-config-flag off
 other-config-flag on

ipv6 dhcp guard policy DHCP6_CLIENT
 device-role client

ipv6 dhcp guard policy DHCP6_SERVER
 device-role server
 preference max 255

interface GigabitEthernet1/0/10
 description Host-Access-Port
 switchport mode access
 ipv6 nd raguard attach-policy RAGUARD_HOST
 ipv6 dhcp guard attach-policy DHCP6_CLIENT

interface GigabitEthernet1/0/1
 description Uplink-to-Gateway-Router
 switchport mode trunk
 ipv6 nd raguard attach-policy RAGUARD_ROUTER
 ipv6 dhcp guard attach-policy DHCP6_SERVER`,
      sampleOutput: `SW1# show ipv6 nd raguard policy RAGUARD_ROUTER
Policy RAGUARD_ROUTER configuration:
device-role router
match ipv6 prefix-list VALID_LAN_PREFIX
router-preference maximum medium
managed-config-flag off
other-config-flag on
Target: Gi1/0/1`,
      annotations: [
        { token: 'device-role host', explanation: 'Drops all inbound RAs and Redirects on client access ports.' },
        { token: 'match ipv6 prefix-list', explanation: 'Permits RAs from the trusted uplink only if advertised prefixes match the authorized list.' },
        { token: 'device-role client', explanation: 'Drops rogue DHCPv6 Advertise/Reply/Reconfigure messages originating from a client port.' },
      ],
    },
    {
      id: 'ipv6-snooping-sourceguard-cli',
      title: 'IPv6 Snooping & Source Guard Binding Policy',
      mode: 'Global Config',
      syntax:
        'ipv6 snooping policy <POLICY>\n tracking enable\n security-level {glean | inspect | guard}\nipv6 source-guard policy <POLICY>\n validate address',
      purpose:
        'Populates the IPv6 ND/DHCPv6 binding table and drops spoofed IPv6 source packets on Layer 2 access ports.',
      exampleConfig: `ipv6 snooping policy FHS_SNOOP_ACCESS
 security-level guard
 tracking enable
 protocol dhcp
 protocol ndp

ipv6 snooping policy FHS_SNOOP_TRUSTED
 trusted-port

ipv6 source-guard policy FHS_SRC_GUARD
 validate address
 validate prefix

interface GigabitEthernet1/0/10
 ipv6 snooping attach-policy FHS_SNOOP_ACCESS
 ipv6 source-guard attach-policy FHS_SRC_GUARD

interface GigabitEthernet1/0/1
 ipv6 snooping attach-policy FHS_SNOOP_TRUSTED`,
      sampleOutput: `SW1# show ipv6 snooping bindings
Binding Table Status: 2 entries
 IPv6 Address                             Link-Layer Addr  Interface    vlan  state
ND 2001:DB8:10:1:A41B:22FF:FE33:4455        a41b.2233.4455   Gi1/0/10     10    REACHABLE
DH 2001:DB8:10:1::105                       a41b.2233.4455   Gi1/0/10     10    REACHABLE`,
      annotations: [
        { token: 'security-level guard', explanation: 'Drops unauthorized NDP/RA messages and validates bindings (strictest mode over `glean` and `inspect`).' },
        { token: 'trusted-port', explanation: 'Marks the router uplink as trusted in the snooping policy so valid RAs/DHCPv6 replies populate bindings.' },
        { token: 'validate address', explanation: 'Enforces Layer 2 source IPv6 filtering against the snooping binding table.' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'dhcp-ipv4-ipv6',
      targetTitle: 'DHCPv4, DHCPv6 & SLAAC',
      relationship: 'secures',
      explanation:
        'FHS policies enforce SLAAC and DHCPv6 operational boundaries—RA Guard verifies the `M` and `O` flags advertised by the first-hop router, while DHCPv6 Guard prevents rogue DHCPv6 servers from racing the authorized server.',
      examScenario:
        'Clients configured for Stateless DHCPv6 (`O=1, M=0`) fail to obtain DNS settings because RA Guard `other-config-flag off` drops the legitimate router RAs, or DHCPv6 Guard `client` role was accidentally applied to the DHCPv6 server port.',
    },
    {
      targetTopicId: 'router-security-copp-urpf',
      targetTitle: 'Router Security: uRPF, CoPP & ACLs',
      relationship: 'interacts-with',
      explanation:
        'IPv6 Destination Guard protects the router control plane from NDP gleaning floods at Layer 2, complementing CoPP and IPv6 uRPF on the Layer 3 SVI/routed interface.',
      examScenario:
        'An attacker scans an entire `/64` subnet to exhaust the router IPv6 ND cache; Destination Guard drops unverified lookups before they punt to the router CPU.',
    },
  ],
  labGuide: {
    title: 'Deploying IPv6 First-Hop Security (RA Guard, DHCPv6 Guard & Source Guard)',
    estimatedMinutes: 35,
    difficulty: 'Advanced',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Block rogue Router Advertisements from a compromised host port using RA Guard.',
      'Prevent rogue DHCPv6 Advertise packets using DHCPv6 Guard `device-role client`.',
      'Verify SLAAC and DHCPv6 bindings inside the IPv6 Snooping table and test IPv6 Source Guard.',
    ],
    devices: [
      { name: 'R1', role: 'IPv6 First-Hop Gateway / DHCPv6 Relay', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi1 (VLAN 10 Gateway)'] },
      { name: 'SW1', role: 'L2 Access Switch (FHS Enforcer)', platform: 'Cisco Catalyst / IOS-XE', interfaces: ['Gi1/0/1 (Uplink to R1)', 'Gi1/0/10 (Legitimate Host)', 'Gi1/0/11 (Rogue Host)'] },
      { name: 'HOST-1', role: 'Legitimate IPv6 Client', platform: 'Linux Host', interfaces: ['eth0'] },
      { name: 'ROGUE-1', role: 'Rogue RA / DHCPv6 Attacker', platform: 'Linux Host', interfaces: ['eth0'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Configure RA Guard on Access & Uplink Ports',
        instruction:
          'Define `RAGUARD_HOST` (`device-role host`) on Gi1/0/10 and Gi1/0/11, and `RAGUARD_ROUTER` (`device-role router` matching `2001:DB8:10:1::/64`) on Gi1/0/1.',
        cliHint: 'ipv6 nd raguard attach-policy RAGUARD_HOST',
        verificationCommand: 'show ipv6 nd raguard policy',
        expectedResult: 'Policies show `RAGUARD_HOST` bound to access ports and `RAGUARD_ROUTER` bound to Gi1/0/1.',
      },
      {
        stepNumber: 2,
        title: 'Enable DHCPv6 Guard & IPv6 Snooping',
        instruction:
          'Attach `DHCP6_CLIENT` and `FHS_SNOOP_ACCESS` (`security-level guard`) to access ports, and `DHCP6_SERVER` + `FHS_SNOOP_TRUSTED` to Gi1/0/1.',
        verificationCommand: 'show ipv6 dhcp guard policy',
        expectedResult: 'Client ports enforce `device-role client` and uplink enforces `device-role server`.',
      },
      {
        stepNumber: 3,
        title: 'Test Rogue RA & Rogue DHCPv6 Suppression',
        instruction:
          'Send a rogue RA and rogue DHCPv6 Advertise from `ROGUE-1` on Gi1/0/11 while observing drop statistics and verifying `HOST-1` retains R1 as its default gateway.',
        verificationCommand: 'show ipv6 snooping counters',
        expectedResult: 'Drop counters increment for unauthorized RA/DHCPv6 messages on Gi1/0/11; `HOST-1` binding remains intact.',
      },
      {
        stepNumber: 4,
        title: 'Validate IPv6 Source Guard',
        instruction:
          'Attach `FHS_SRC_GUARD` to Gi1/0/10 and confirm `HOST-1` can ping R1 using its snooped SLAAC address while traffic from a manually spoofed IPv6 address is dropped.',
        verificationCommand: 'show ipv6 snooping bindings',
        expectedResult: 'Only the learned `REACHABLE` SLAAC/DHCPv6 address on Gi1/0/10 forwards traffic.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'After enabling RA Guard on SW1, `HOST-1` loses its IPv6 default gateway and stops obtaining a SLAAC address.',
        rootCause: 'A `RAGUARD_HOST` (or default-role) RA Guard policy was mistakenly attached to the uplink trunk Gi1/0/1 facing R1, dropping legitimate RAs.',
        fix: 'Attach a `device-role router` RA Guard policy matching `2001:DB8:10:1::/64` to Gi1/0/1.',
      },
      {
        symptom: '`HOST-1` receives a valid SLAAC address via RA, yet all IPv6 data packets from `HOST-1` are dropped once IPv6 Source Guard is applied.',
        rootCause: 'IPv6 Snooping (`ipv6 snooping attach-policy`) was not enabled on Gi1/0/10, leaving the binding table empty so Source Guard drops every source IPv6 address.',
        fix: 'Attach `ipv6 snooping policy` with `tracking enable` to Gi1/0/10 so the binding table populates via NDP/DHCPv6.',
      },
    ],
  },
};
