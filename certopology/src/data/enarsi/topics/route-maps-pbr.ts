import type { Topic } from '@/types/curriculum';

export const routeMapsPbrTopic: Topic = {
  id: 'route-maps-pbr',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d1',
  blueprintCode: '1.2',
  title: 'Route Maps & Policy-Based Routing',
  subtitle: 'ACLs & Prefix-Lists, Boolean Route-Map Logic, Routing Policy, Packet-Header PBR & Local Policy',
  summary:
    'Master route-maps and Policy-Based Routing from matching primitives upward: standard and extended ACLs, prefix-list ge/le bounds, sequence evaluation and Boolean match logic, routing-policy attachments, IPv4/L4 packet-header PBR overrides, local PBR, CEF/TCAM acceleration, and systematic troubleshooting.',
  difficulty: 'Intermediate',
  estimatedMinutes: 60,
  protocolTags: ['PBR', 'Routing', 'Services', 'Troubleshooting'],
  rfcReferences: ['RFC 791', 'RFC 2474', 'RFC 9293'],
  officialDocs: [
    {
      title: 'IP Routing: Protocol-Independent Configuration Guide (Policy-Based Routing), IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_pi/configuration/xe-17/iri-xe-17-book.html',
      note: 'Covers PBR route-map clauses, verify-availability, recursive next-hop, and local PBR.',
    },
    {
      title: 'RFC 791 — Internet Protocol (IPv4 Header Specification)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc791',
      note: 'Defines the 20-byte IPv4 header fields inspected and modified by PBR ACLs, match length, and set ip df.',
    },
    {
      title: 'RFC 2474 — Definition of the Differentiated Services Field (DS Field) in IPv4 and IPv6 Headers',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2474',
      note: 'Defines the 6-bit DSCP field matched and remarked by PBR set ip precedence / set ip dscp.',
    },
    {
      title: 'RFC 9293 — Transmission Control Protocol (TCP)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc9293',
      note: 'Specifies TCP header ports and control flags matched by extended ACLs in PBR.',
    },
    {
      title: 'CCNP ENARSI (300-410) Exam Topics Blueprint',
      source: 'Cisco Exam Blueprint',
      url: 'https://learningnetwork.cisco.com/s/enarsi-exam-topics',
      note: 'Domain 1.2 evaluates troubleshooting policy-based routing and route-map logic.',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Branch Aggregation Router (ISR 4000 / C8300)',
      roleInDomain: 'Enforces ingress interface PBR (ip policy route-map) on LAN-facing interfaces to steer VoIP/SaaS over dual WAN links.',
      protocolExchange: 'Inspects L3/L4 headers via ACLs, checks IP SLA track objects, and rewrites CEF adjacency before RIB lookup.',
      failureImpact: 'If IP SLA tracking is omitted and the WAN CPE hangs while Ethernet remains up/up, PBR blackholes matched flows indefinitely.',
    },
    {
      equipmentType: 'Stateful Perimeter Firewall (ASA / Firepower)',
      roleInDomain: 'Sits on the primary WAN egress path; expects symmetric forward/reverse flow visibility.',
      protocolExchange: 'Receives only traffic exempted from secondary-WAN PBR or returned along the same tunnel/ISP circuit.',
      failureImpact: 'PBR redirecting outbound TCP flows over ISP-B while return traffic arrives via ISP-A causes asymmetric state drops on the firewall.',
    },
    {
      equipmentType: 'Distribution L3 Switch (Catalyst 9300/9500)',
      roleInDomain: 'Applies hardware TCAM-accelerated PBR on SVI ingress; requires SDM/TCAM template resources.',
      protocolExchange: 'Programs PBR ACLs into hardware TCAM; unsupported actions (such as set ip df or recursive next-hop on older platforms) punt to CPU.',
      failureImpact: 'TCAM exhaustion or unsupported set clauses force CPU process-switching, spiking CPU and dropping high-rate transit traffic.',
    },
  ],
  prerequisites: ['ad-route-selection'],
  relatedTopicIds: [
    'ad-route-selection',
    'route-redistribution',
    'network-assurance-troubleshooting',
  ],
  sections: [
    {
      id: 'route-maps-pbr-s1',
      heading: 'Matching Tools: ACLs & IP Prefix-Lists',
      summary:
        'Contrast standard and extended ACLs for packets versus routes, master IP prefix-list exact and ge/le mask-length math, and trace sequence ordering with implicit deny.',
      content: [
        'Route-maps do not define address ranges directly inside a sequence; instead, they call external Access Control Lists (ACLs) and IP prefix-lists to classify traffic or routing entries. Because Cisco IOS-XE interprets an ACL’s source and destination fields differently depending on whether it matches transit packets (Part 4) or control-plane prefixes (Part 3), understanding each matching primitive prevents silent classification errors.',
      ],
      lessons: [
        {
          id: 'route-maps-pbr-s1-l1',
          heading: 'Standard & Extended ACLs for Packets vs. Routes',
          summary: 'Distinguish packet header matching in PBR from network/mask matching in routing policies.',
          content: [
            'Access Control Lists serve two distinct roles inside Cisco IOS-XE route-maps: matching live data-plane packet headers in Policy-Based Routing (Part 4) and matching control-plane RIB prefixes in redistribution, BGP, or `distribute-list` policies (Part 3). Although both use the same `access-list` or `ip access-list` syntax, IOS-XE reads the address and wildcard fields differently in each context.',
            'When attached to a PBR route-map, a standard ACL (such as `access-list 10 permit 10.10.20.0 0.0.0.255`) inspects only the IPv4 Source Address field (`Bytes 12–15`, Part 4) and ignores the destination entirely. An extended ACL in PBR inspects both source and destination IP addresses alongside IP protocol numbers, Layer 4 TCP/UDP port ranges, and `dscp` or `precedence` bits.',
            'When referenced by a routing-policy route-map or `distribute-list`, a standard ACL matches only the network prefix value against its wildcard mask without checking the subnet mask length—so `permit 10.10.0.0 0.0.255.255` matches `10.10.0.0/16`, `10.10.1.0/24`, and `10.10.1.1/32` alike. An extended ACL used for route filtering (primarily in BGP or `distribute-list`) treats the source field as the network prefix and wildcard, and repurposes the destination field to match the subnet mask and mask wildcard.',
          ],
          comparisonTable: {
            headers: ['ACL Type & Context', 'First Address/Mask Pair', 'Second Address/Mask Pair', 'Mask-Length Awareness & Best Use'],
            rows: [
              ['Standard ACL in PBR', 'Matches packet Source IPv4 address', 'Not supported (ignored)', 'Ignores destination IP; avoid in PBR unless matching all destinations from a source'],
              ['Extended ACL in PBR', 'Matches packet Source IPv4 address', 'Matches packet Destination IPv4 + L3/L4 fields', 'Inspects protocol, TCP/UDP ports, DSCP, and `established` flags; standard choice for PBR'],
              ['Standard ACL in Route Policy', 'Matches route network prefix bits', 'Not supported (ignored)', 'Cannot check subnet mask length; legacy usage only'],
              ['Extended ACL in Route Policy', 'Matches route network prefix + wildcard', 'Matches route subnet mask + mask wildcard', 'Checks both prefix and mask (e.g., `permit ip 10.10.0.0 0.0.255.255 255.255.255.0 0.0.0.0`); largely replaced by prefix-lists'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Standard ACL Destination Blindness in PBR',
            body: 'Referencing a standard ACL (`access-list 10 permit 10.10.20.0 0.0.0.255`) inside a PBR route-map (Part 4) matches every packet sourced from `10.10.20.0/24`—including traffic bound for internal `10.x` corporate servers—because standard ACLs cannot inspect destination addresses; use an extended ACL when destination filtering is required.',
          },
          keyTakeaways: [
            'In PBR, a standard ACL inspects only the Source IPv4 address, whereas an extended ACL matches Source IP, Destination IP, Protocol, DSCP, and L4 ports.',
            'In routing policies, a standard ACL matches prefix bits without checking mask length; an extended ACL matches prefix in the source slot and subnet mask in the destination slot.',
            'Use extended ACLs for PBR packet classification and IP prefix-lists for control-plane prefix filtering.',
          ],
        },
        {
          id: 'route-maps-pbr-s1-l2',
          heading: 'IP Prefix-Lists: Exact Match & ge/le Mask Math',
          summary: 'Construct prefix-list entries and evaluate bit boundaries with worked ge/le examples.',
          content: [
            'IP prefix-lists (`ip prefix-list` for IPv4, `ipv6 prefix-list` for IPv6) are purpose-built for matching control-plane routing prefixes and cannot match data-plane packet attributes such as source IP or TCP ports. Each entry tests two properties simultaneously: the leading network bits (`<prefix>/<len>`) and an optional subnet mask length range defined by `ge <min>` and `le <max>`.',
            'Whenever `ge` or `le` is configured, Cisco IOS-XE enforces `len < ge <= le <= 32` for IPv4 (and `<= 128` for IPv6). Omitting both `ge` and `le` performs an exact match requiring the route mask to equal `len`. Specifying `ge` alone sets the upper bound to `32` (`128` for IPv6), whereas specifying `le` alone sets the effective minimum mask to `len` (so `172.16.0.0/16 le 24` matches `/16` through `/24`, while `ge 16` on a `/16` entry is rejected by the CLI).',
            'Consider `permit 10.0.0.0/8 ge 24 le 26`: the first `8` bits must equal `10`, and the route’s mask must be `/24`, `/25`, or `/26`, matching `10.20.30.0/24` while rejecting `10.0.0.0/8` and `10.1.1.0/27`. Similarly, `permit 172.16.0.0/16 le 24` matches `/16` through `/24` subnets inside `172.16.0.0/16`, `permit 0.0.0.0/0` matches strictly the default route, `permit 0.0.0.0/0 ge 32` matches all `/32` host routes, and `permit 0.0.0.0/0 le 32` matches every IPv4 prefix.',
          ],
          comparisonTable: {
            headers: ['Prefix-List Statement', 'Leading Bits Checked', 'Accepted Mask Range', 'Worked Match vs. Reject Examples'],
            rows: [
              ['`permit 192.168.10.0/24`', 'First `24` bits = `192.168.10`', 'Exact `/24` only', 'Matches `192.168.10.0/24`; rejects `192.168.10.0/25` and `192.168.0.0/16`'],
              ['`permit 10.0.0.0/8 ge 24 le 26`', 'First `8` bits = `10`', '`/24`, `/25`, or `/26`', 'Matches `10.50.4.0/24` and `10.1.2.128/25`; rejects `10.0.0.0/8` and `10.1.1.0/27`'],
              ['`permit 172.16.0.0/16 le 24`', 'First `16` bits = `172.16`', '`/16` through `/24`', 'Matches `172.16.0.0/16` and `172.16.5.0/24`; rejects `172.16.5.0/28`'],
              ['`permit 0.0.0.0/0 ge 32`', '`0` bits checked (any IP)', '`/32` only', 'Matches `10.255.0.1/32` and `192.0.2.5/32`; rejects `10.0.0.0/24` and `0.0.0.0/0`'],
              ['`permit 0.0.0.0/0 le 32`', '`0` bits checked (any IP)', '`/0` through `/32`', 'Matches every IPv4 prefix including `0.0.0.0/0` (acts as `permit any` for routes)'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Default Route vs. Catch-All Prefix-List Entry',
            body: 'Omitting `le 32` on `ip prefix-list PFX permit 0.0.0.0/0` creates an exact match for the `0.0.0.0/0` default route alone. To allow all remaining prefixes at the end of a prefix-list, you must include `le 32` (`permit 0.0.0.0/0 le 32`) for IPv4 or `le 128` (`permit ::/0 le 128`) for IPv6.',
          },
          keyTakeaways: [
            'Configured range bounds satisfy `len < ge <= le <= 32` (`128` for IPv6); omitting both enforces an exact mask equal to `len`.',
            'Specifying `le` without `ge` sets the effective minimum mask to `len`; specifying `ge` without `le` sets the maximum mask to `32`.',
            '`0.0.0.0/0` matches the default route exclusively, while `0.0.0.0/0 le 32` matches all IPv4 routes.',
          ],
        },
        {
          id: 'route-maps-pbr-s1-l3',
          heading: 'Sequence Ordering & Implicit Deny in Matching Lists',
          summary: 'Trace top-down evaluation inside ACLs and prefix-lists and understand implicit deny outcomes.',
          content: [
            'Both ACLs and prefix-lists evaluate entries sequentially from the lowest sequence number upward and stop immediately upon the first matching rule. On Cisco IOS-XE, prefix-lists assign sequence numbers starting at `5` in increments of `5` (`5, 10, 15`), while named ACLs start at `10` in increments of `10` (`10, 20, 30`). Inserting a more-specific rule requires specifying a lower unused sequence number.',
            'Every ACL and prefix-list terminates with an invisible implicit `deny` entry. When used standalone—such as `ip access-group` on an interface or a plain `distribute-list` (Part 3)—hitting a `deny` entry or the implicit `deny` blocks the packet or filters the route immediately.',
            'When an ACL or prefix-list is invoked inside a route-map `match` statement, however, its `permit` or `deny` verdict does not directly drop traffic or reject routes. Instead, it tells the calling route-map sequence whether the match succeeded or failed (see Part 2).',
          ],
          sequence: [
            {
              label: 'Start at Lowest Sequence',
              detail: 'IOS-XE begins scanning the ACL or prefix-list at the smallest configured sequence number (default `5` for prefix-lists, `10` for named ACLs).',
            },
            {
              label: 'Evaluate Entry Criteria',
              detail: 'Each entry tests packet fields (for PBR ACLs) or prefix bits plus `ge`/`le` mask length (for prefix-lists).',
            },
            {
              label: 'Stop on First Hit',
              detail: 'The first entry whose criteria match returns its `permit` or `deny` result immediately without inspecting later lines.',
            },
            {
              label: 'Hit Implicit Deny',
              detail: 'If no explicit entry matches, the implicit `deny` returns negative (blocking standalone filters or failing the calling route-map `match` test).',
            },
          ],
          keyTakeaways: [
            'Prefix-lists auto-number by `5` (`5, 10, 15`); named ACLs auto-number by `10` (`10, 20, 30`).',
            'Evaluation stops at the first matching entry—place specific `/32` or host exceptions at lower sequence numbers than broad summaries.',
            'Unmatched items hit an implicit `deny` at the end of every ACL and prefix-list.',
          ],
        },
      ],
      keyTakeaways: [
        'Standard ACLs in PBR match only the Source IPv4 address; extended ACLs add Destination IP, Protocol, DSCP, and L4 ports.',
        'IP prefix-lists evaluate leading prefix bits and mask bounds (`len < ge <= le <= 32`, with `le` alone starting at `len`) for control-plane route matching.',
        '`0.0.0.0/0` matches only the default route, whereas `0.0.0.0/0 le 32` matches any IPv4 prefix.',
        'ACLs and prefix-lists stop on the first matching sequence and end with an implicit `deny`.',
      ],
    },
    {
      id: 'route-maps-pbr-s2',
      heading: 'Route-Map Evaluation & Boolean Logic',
      summary:
        'Master ascending sequence execution, permit/deny fallback semantics, logical AND versus OR match lines, omitted clauses, inner ACL denies, and continue chaining.',
      content: [
        'A route-map acts as an ordered `if / then` policy engine shared by both control-plane routing protocols (Part 3) and data-plane PBR (Part 4). This part explains how Cisco IOS-XE evaluates sequences from top to bottom, resolves Boolean `match` combinations, interprets inner ACL `deny` statements, and chains multiple `set` blocks with `continue`.',
      ],
      lessons: [
        {
          id: 'route-maps-pbr-s2-l1',
          heading: 'Sequence Ordering, Permit/Deny & Implicit Deny',
          summary: 'Understand ascending sequence evaluation, stop-on-first-match behavior, and how deny differs between routing policy and PBR.',
          content: [
            'Route-map entries are configured as `route-map <name> {permit | deny} <seq>` (defaulting to `permit` and sequence `10` if omitted) and scanned in ascending sequence number order. Evaluation stops immediately at the first sequence whose `match` conditions evaluate to true unless the `continue` keyword is configured (Lesson 4).',
            'The consequence of a `deny` sequence depends on the feature invoking the route-map. In routing policies such as redistribution or BGP filtering (Part 3), a matching `deny` statement discards the route from the policy operation. In Policy-Based Routing (Part 4), however, matching a `deny` statement does not drop the packet; instead, it halts PBR evaluation and returns the packet to normal RIB/CEF forwarding.',
            'Every route-map concludes with an invisible implicit `deny` sequence. Any prefix or packet that fails to match every explicit sequence hits this implicit `deny`, blocking unmatched routes in routing policies while sending unmatched transit packets through normal RIB forwarding in PBR.',
          ],
          sequence: [
            {
              label: 'Scan Sequences Ascending',
              detail: 'IOS-XE inspects sequences from lowest number (`10`, `20`, `30`) upward until a sequence’s `match` criteria evaluate true.',
            },
            {
              label: 'Execute Permit Action',
              detail: 'On a matching `permit` sequence, IOS-XE runs all `set` clauses, applies the policy action, and exits (unless `continue` is set).',
            },
            {
              label: 'Handle Explicit Deny',
              detail: 'On a matching `deny` sequence, routing policy filters out the prefix immediately; PBR exits policy routing and hands the packet to the RIB.',
            },
            {
              label: 'Apply Implicit Deny',
              detail: 'If no sequence matches, the trailing implicit `deny` drops the prefix in routing policy or falls back to standard RIB routing in PBR.',
            },
          ],
          comparisonTable: {
            headers: ['Route-Map Verdict', 'Routing Policy (Redistribution / BGP)', 'Policy-Based Routing (PBR)'],
            rows: [
              ['Matches `permit <seq>`', 'Applies `set` attributes and permits route; stops evaluation', 'Applies `set` forwarding/marking override; stops evaluation'],
              ['Matches `deny <seq>`', 'Blocks/filters the route immediately; stops evaluation', 'Exempts packet from PBR and falls back to normal RIB forwarding (does not drop)'],
              ['Matches no sequence (implicit `deny`)', 'Blocks all unmatched prefixes unless an explicit catch-all `permit` exists', 'Falls back to normal destination-based RIB/CEF forwarding'],
            ],
          },
          keyTakeaways: [
            'Route-maps process sequences in ascending numerical order and exit on the first matching entry.',
            'In PBR, a route-map `deny` clause terminates PBR processing and falls back to normal routing without dropping packets.',
            'Always account for the trailing implicit `deny` when using a route-map to filter redistributed or BGP routes.',
          ],
        },
        {
          id: 'route-maps-pbr-s2-l2',
          heading: 'Boolean Match Logic (AND vs. OR) & Omitted Clauses',
          summary: 'Combine match clauses accurately using same-line OR lists, separate-line AND conditions, and match-all empty sequences.',
          content: [
            'Cisco IOS-XE evaluates multiple `match` arguments differently depending on whether they appear on the same line or on separate lines within a sequence. Parameters listed together on a single `match` line use logical `OR`: for example, `match tag 300 400` or `match ip address prefix-list PFX_A PFX_B` evaluates true if any listed value matches.',
            'Separate `match` statements placed on distinct lines inside the same sequence use logical `AND`: every line must evaluate true for that sequence to match. For example, placing `match ip address prefix-list PFX_CORP` and `match tag 200` on two lines in sequence `10` requires the route to match both `PFX_CORP` and tag `200` simultaneously.',
            'Omitting all `match` statements in a sequence creates an unconditional match-all rule (`match everything`), commonly placed as a trailing `permit` sequence to allow all remaining routes through after selective earlier clauses. Omitting `set` statements inside a `permit` sequence allows matching items to pass unmodified.',
          ],
          comparisonTable: {
            headers: ['Clause Layout in Sequence', 'Logical Operator', 'Evaluation Outcome'],
            rows: [
              ['Same line: `match tag 300 400`', 'Logical `OR`', 'True when route tag equals `300` or `400`'],
              ['Same line: `match ip address ACL_A ACL_B`', 'Logical `OR`', 'True when packet/route matches either `ACL_A` or `ACL_B`'],
              ['Separate lines: `match ip address prefix-list PFX_CORP` + `match tag 200`', 'Logical `AND`', 'True only when prefix matches `PFX_CORP` and carries tag `200`'],
              ['No `match` clause in sequence', 'Unconditional (`all`)', 'Matches every prefix or packet reaching this sequence'],
              ['No `set` clause in `permit` sequence', 'Pass-through', 'Permits prefix or packet with no attribute or next-hop modifications'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Separate Match Lines Enforce AND Across Criteria',
            body: 'Placing two distinct match commands on separate lines inside sequence `10`—such as `match ip address prefix-list PFX_CORP` and `match tag 200`—enforces logical `AND`, yielding zero hits if routes in `PFX_CORP` lack tag `200`. Use separate sequences (`10` and `20`) for logical `OR` across different match types, or list same-type values on one line (`match tag 300 400`).',
          },
          keyTakeaways: [
            'Multiple parameters on the same `match` line evaluate with logical `OR`.',
            'Multiple `match` statements on separate lines inside one sequence evaluate with logical `AND`.',
            'A sequence with no `match` clause matches everything, making it ideal as a trailing catch-all `permit`.',
          ],
        },
        {
          id: 'route-maps-pbr-s2-l3',
          heading: 'ACL/Prefix-List Deny Inside a Route-Map Permit Clause',
          summary: 'Distinguish a negative inner ACL/prefix-list entry from a route-map deny statement.',
          content: [
            'An ACL or prefix-list `deny` entry referenced inside a route-map `permit` sequence does not drop routes or terminate policy evaluation. Instead, the inner ACL or prefix-list simply returns a Boolean `true` (`permit`) or `false` (`deny`) back to the `match` line evaluating that sequence.',
            'Consider `route-map RM permit 10` matching `ACL_1` followed by `route-map RM permit 20` (with no `match` clause) setting BGP `local-preference 200` (Part 3). If `ACL_1` contains `deny 10.1.0.0 0.0.255.255` followed by `permit any`, prefix `10.1.5.0/24` hits the ACL `deny`, so sequence `10` fails to match and evaluation continues cleanly to sequence `20`, where it receives `local-preference 200`.',
            'To prevent `10.1.5.0/24` from reaching sequence `20` (or to filter it outright), match `10.1.0.0 0.0.255.255` with a `permit` entry inside an ACL referenced by `route-map RM deny 10`, or add an explicit `match` clause to sequence `20` instead of leaving an unconditional catch-all.',
          ],
          comparisonTable: {
            headers: ['Configuration Combination', 'Inner List Result', 'Route-Map Action on Item'],
            rows: [
              ['`route-map RM permit 10` + inner ACL `deny` entry', 'Returns `false` (no match on seq `10`)', 'Skips seq `10` `set` clauses and continues evaluating seq `20`'],
              ['`route-map RM permit 10` + inner ACL `permit` entry', 'Returns `true` (matches seq `10`)', 'Executes seq `10` `set` clauses and permits item (stops unless `continue`)'],
              ['`route-map RM deny 10` + inner ACL `permit` entry', 'Returns `true` (matches seq `10`)', 'Applies route-map `deny` immediately (blocks route or exits PBR to RIB)'],
              ['`route-map RM deny 10` + inner ACL `deny` entry', 'Returns `false` (no match on seq `10`)', 'Skips `deny 10` and continues evaluating seq `20`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Inner ACL Deny Causes Fall-Through, Not Rejection',
            body: 'Never confuse an ACL `deny` inside a route-map `permit` sequence with a route-map `deny`. An ACL `deny` only means the item failed to match that sequence, passing control down to the next route-map sequence.',
          },
          keyTakeaways: [
            'Inside a route-map `match` clause, an ACL or prefix-list `deny` returns false for that sequence only.',
            'Items hitting an inner `deny` fall through to the next route-map sequence rather than being discarded.',
            'To stop evaluation and block a route (or exempt a PBR flow), match it with an inner `permit` inside an outer route-map `deny` sequence.',
          ],
        },
        {
          id: 'route-maps-pbr-s2-l4',
          heading: 'Chaining Sequences with the continue Keyword',
          summary: 'Apply modular multi-step set actions across route-map sequences using continue.',
          content: [
            'Because a matching `permit` sequence normally exits route-map processing immediately, applying independent transformations—such as setting `local-preference` for one prefix group while appending a BGP community for a broader group—traditionally forced duplicate `set` lines. The `continue [<next-seq>]` statement overrides first-match exit behavior so evaluation keeps advancing.',
            'When a prefix matches a `permit` sequence containing `continue 30`, IOS-XE executes all `set` clauses in the current sequence and jumps directly to sequence `30` (bypassing intermediate sequences like `20`). If sequence `10` fails to match, `continue` does not run and evaluation proceeds normally to sequence `20`; omitting `<next-seq>` (`continue` alone) resumes at the next higher sequence configured in the route-map.',
            'To prevent evaluation loops, IOS-XE permits `continue` only on `permit` sequences and requires `<next-seq>` to be strictly greater than the current sequence. On Cisco IOS-XE, `continue` is primarily used in BGP and control-plane routing policies (Part 3); standard interface PBR (Part 4) terminates on the first matching `permit` or `deny` sequence.',
          ],
          sequence: [
            {
              label: 'Match Sequence 10',
              detail: 'Prefix matches `permit 10` containing `set local-preference 200` and `continue 30`.',
            },
            {
              label: 'Execute Local Set Actions',
              detail: 'IOS-XE applies `local-preference 200` immediately before leaving sequence `10`.',
            },
            {
              label: 'Jump to Sequence 30',
              detail: 'Evaluation jumps past sequence `20` directly to sequence `30` (or the next sequence if no number is given).',
            },
            {
              label: 'Apply Cumulative Set Actions',
              detail: 'If sequence `30` matches, its `set` statements (such as `set community 65000:100 additive`) execute and evaluation concludes.',
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'Control-Plane Scope of continue',
            body: 'Standard interface PBR (`ip policy route-map`, Part 4) exits immediately on the first matching `permit` or `deny` sequence across hardware ASIC forwarding paths; reserve `continue` chaining for BGP and routing-policy route-maps (Part 3).',
          },
          keyTakeaways: [
            '`continue <seq>` executes the current sequence’s `set` actions and jumps forward to `<seq>`.',
            'Omitting `<seq>` on `continue` advances evaluation to the next highest configured sequence.',
            'Target sequences must have a higher sequence number than the calling sequence to prevent loops.',
          ],
        },
      ],
      keyTakeaways: [
        'Route-maps evaluate sequences top-down, exit on first match (unless `continue` is present), and end with an implicit `deny`.',
        'Same-line `match` arguments use logical `OR`, whereas separate `match` lines inside a sequence use logical `AND`.',
        'An ACL or prefix-list `deny` fails only that sequence and falls through to later sequences; an outer route-map `deny` blocks routes or exits PBR to the RIB.',
        '`continue [<seq>]` executes local `set` commands and resumes at a higher sequence for modular routing policies.',
      ],
    },
    {
      id: 'route-maps-pbr-s3',
      heading: 'Route-Maps in Routing Policy',
      summary:
        'Apply route-maps across redistribution, BGP neighbor filters, IGP distribute-lists, and table-maps, and review standard control-plane match/set clauses.',
      content: [
        'Beyond packet forwarding (Part 4), the same route-map evaluation engine governs control-plane prefix filtering and path-attribute manipulation. This part maps where route-maps attach inside Cisco IOS-XE routing protocols and catalogs the `match` and `set` clauses used by IGPs and BGP.',
      ],
      lessons: [
        {
          id: 'route-maps-pbr-s3-l1',
          heading: 'Control-Plane Attachment Points: Redistribution, BGP, Distribute-List & Table-Map',
          summary: 'Understand what each control-plane hook evaluates and how permit/deny outcomes affect the RIB or protocol database.',
          content: [
            'Routing protocols invoke route-maps at four primary control-plane boundaries. During redistribution (`redistribute <source> route-map <name>`), the route-map evaluates candidate prefixes exported from the RIB and connected interfaces of the source protocol before injecting them into the target IGP or BGP process.',
            'Inside BGP (`neighbor <ip> route-map <name> {in | out}`), an inbound route-map filters received `UPDATE` prefixes and modifies local path attributes before installing routes into the BGP table (`Loc-RIB`), whereas an outbound route-map filters and rewrites attributes before transmitting `UPDATE` messages to a peer.',
            'Under OSPF, `distribute-list route-map <name> in` filters at the LSDB-to-RIB boundary—suppressing local RIB installation without halting LSA flooding—while EIGRP supports `distribute-list route-map <name> {in | out}` to filter incoming or outgoing updates. Unlike a plain prefix-list `distribute-list`, a route-map `distribute-list` can match route tags, OSPF route types, or next-hops.',
            'Finally, `table-map <name> [filter]` under BGP (or OSPF) intercepts routes moving from the protocol table into the global RIB. It can assign RIB route tags or prevent unwanted routes from entering the RIB (`filter`) while keeping them in the BGP table for route reflection.',
          ],
          comparisonTable: {
            headers: ['Attachment Command', 'Control-Plane Boundary', 'Primary Effect of `permit` / `deny`'],
            rows: [
              ['`redistribute <proto> route-map <name>`', 'Source RIB routes -> target IGP or BGP', 'Filters imported prefixes and assigns seed metrics, tags, or OSPF `E1`/`E2` type'],
              ['`neighbor <ip> route-map <name> in`', 'Inbound BGP `UPDATE` -> BGP table', 'Accepts or drops received NLRI and modifies `LOCAL_PREF`, weight, or communities'],
              ['`neighbor <ip> route-map <name> out`', 'BGP table -> outbound BGP `UPDATE`', 'Filters advertised NLRI and sets `MED`, `AS_PATH` prepending, or outbound communities'],
              ['`distribute-list route-map <name> in`', 'IGP database (`LSDB`/topology) -> local RIB', 'Suppresses local RIB installation (`deny`) without halting OSPF LSA flooding'],
              ['`table-map <name> [filter]`', 'BGP/OSPF table -> local RIB/FIB', 'Sets RIB route tags or suppresses RIB install with `filter` while keeping BGP paths for peers'],
            ],
          },
          keyTakeaways: [
            'Redistribution route-maps filter prefixes and set initial seed metrics, OSPF external types, and tags between routing domains.',
            'BGP `neighbor ... route-map in/out` controls NLRI acceptance, advertisement, and BGP path-attribute tuning.',
            '`table-map ... filter` suppresses local BGP-to-RIB installation without removing paths from the BGP table.',
          ],
        },
        {
          id: 'route-maps-pbr-s3-l2',
          heading: 'Catalog of Common Routing-Policy Match & Set Clauses',
          summary: 'Reference standard match conditions and set actions across IGP redistribution and BGP policies.',
          content: [
            'Control-plane `match` clauses inspect prefix values, protocol metadata, or BGP attributes rather than transit packet headers. Prefix matching relies on `match ip address prefix-list <name>` (or ACL), while boundary loop-prevention policies rely heavily on `match tag <val...>` and `match route-type {internal | external [type-1 | type-2] | local}`.',
            'Additional routing `match` clauses include `match interface <intf>` (matching routes whose exit interface equals `<intf>`), `match ip next-hop prefix-list <name>` (checking the advertising next-hop), `match metric <val>`, and BGP-specific `match as-path <acl>` and `match community <list>`. Remember Part 2’s rule: listing multiple criteria on one line joins them with `OR`, while separate lines join with `AND`.',
            'On the action side, IGPs use `set metric` (single value or EIGRP 5-tuple), `set metric-type {type-1 | type-2}` for OSPF `E1`/`E2`, and `set tag <val>` for loop prevention. BGP policies use `set local-preference`, `set weight`, `set metric` (sets `MED`), `set metric-type internal` (copies IGP metric into `MED`), `set as-path prepend`, `set origin`, and `set community <val> [additive]`.',
          ],
          comparisonTable: {
            headers: ['Policy Role', 'Common `match` Clauses', 'Common `set` Clauses'],
            rows: [
              ['Prefix & Next-Hop Filtering', '`match ip address prefix-list`, `match ip next-hop`, `match interface`', 'Used with `permit`/`deny` sequences to control route acceptance'],
              ['IGP Redistribution & Tagging', '`match tag`, `match route-type`, `match metric`', '`set metric`, `set metric-type {type-1 | type-2}`, `set tag`'],
              ['BGP Inbound Path Selection', '`match as-path`, `match community`, `match ip address prefix-list`', '`set local-preference`, `set weight`, `set origin`'],
              ['BGP Outbound Signaling', '`match ip address prefix-list`, `match community`, `match metric`', '`set as-path prepend`, `set metric`, `set metric-type internal`, `set community ... [additive]`'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Preserve Existing Communities with additive',
            body: 'Running `set community 65000:100` without the `additive` keyword overwrites any communities already attached to the BGP prefix. Append `additive` whenever adding a new community tag alongside existing ones.',
          },
          keyTakeaways: [
            '`match tag` and `match route-type` are essential for multi-point redistribution filtering and loop prevention.',
            'Always include `additive` on `set community` unless intentionally replacing all existing BGP communities.',
            '`set metric-type` selects OSPF `E1`/`E2` in IGPs or copies the IGP metric into BGP `MED` (`internal`).',
          ],
        },
      ],
      keyTakeaways: [
        'Route-maps attach to redistribution, BGP `neighbor in/out`, IGP `distribute-list`, and `table-map` control-plane hooks.',
        '`distribute-list in` blocks local RIB installation only, whereas `table-map filter` keeps BGP paths available for peers.',
        'Use prefix-lists, `match tag`, and `match route-type` for IGPs, and `as-path`/`community`/`local-preference`/`additive` sets for BGP.',
      ],
    },
    {
      id: 'route-maps-pbr-s4',
      heading: 'Policy-Based Routing (PBR) Mechanics & Packet Path',
      summary:
        'Trace ingress PBR execution before RIB lookups, inspect IPv4/L4 header fields read or rewritten by PBR, and compare tracked, recursive, VRF-select, and local PBR options.',
      content: [
        'Policy-Based Routing applies the route-map engine directly to packet forwarding, overriding standard destination-based RIB lookups based on source IP, application ports, packet size, or DiffServ markings. This part walks through where PBR intercepts packets in Cisco IOS-XE, which IPv4 and Layer 4 header fields it inspects or rewrites, and how tracked failover, recursive resolution, VRF selection, local PBR, and CEF/TCAM hardware paths operate.',
      ],
      lessons: [
        {
          id: 'route-maps-pbr-s4-l1',
          heading: 'Ingress Packet-Path Execution & Next-Hop vs. Default Next-Hop',
          summary: 'Place PBR correctly on inbound interfaces and contrast set ip next-hop with set ip default next-hop.',
          content: [
            'To steer transit traffic arriving from downstream hosts or adjacent networks, apply `ip policy route-map <name>` under the inbound Layer 3 interface or SVI where packets enter the router. Attaching a policy route-map to an outbound egress interface has no effect on transit forwarding decisions.',
            'Standard PBR intercepts packets before consulting the routing table. When a sequence matches and specifies `set ip next-hop <ip>`, IOS-XE forwards the packet immediately toward that adjacent next-hop regardless of what destination routes exist in the RIB—ideal for isolating guest VLAN traffic onto a dedicated ISP link.',
            'By contrast, `set ip default next-hop <ip>` reverses the lookup priority: IOS-XE checks the RIB first for an explicit route more specific than `0.0.0.0/0`. Only when no explicit RIB match exists does PBR apply `<ip>`, intentionally ignoring any `0.0.0.0/0` default route installed in the RIB.',
          ],
          sequence: [
            {
              label: 'Packet Enters Inbound L3 Interface',
              detail: 'Transit traffic arrives on an interface configured with `ip policy route-map <name>` (router-originated traffic skips this hook; see Lesson 4).',
            },
            {
              label: 'Evaluate Route-Map Sequences',
              detail: 'IOS-XE tests sequences top-down against packet headers. A `deny` match or no match exits PBR directly to Step 5.',
            },
            {
              label: 'Apply Explicit Override (`set ip next-hop`)',
              detail: 'If `set ip next-hop` is configured and directly connected with resolved ARP, CEF rewrites the L2 adjacency toward that next-hop without querying the RIB.',
            },
            {
              label: 'Or Check RIB Before Default (`set ip default next-hop`)',
              detail: 'If `set ip default next-hop` is configured, IOS-XE searches the RIB for a non-default (`>/0`) route first and applies the PBR gateway only if no explicit prefix exists.',
            },
            {
              label: 'RIB / CEF Fallback',
              detail: 'Unmatched packets, `deny`-matched packets, and packets whose PBR next-hops are all unavailable fall back to normal destination-based CEF lookup.',
            },
          ],
          comparisonTable: {
            headers: ['PBR Clause / Outcome', 'RIB Lookup Order', 'Behavior on `0.0.0.0/0` Default in RIB', 'Primary Use Case'],
            rows: [
              ['`set ip next-hop <ip>`', 'Before RIB (bypasses RIB)', 'Overrides `0.0.0.0/0` and explicit RIB routes alike', 'Force specific sources or apps (such as guest VLANs) onto a dedicated WAN link'],
              ['`set ip default next-hop <ip>`', 'After explicit RIB lookup', 'Ignores RIB `0.0.0.0/0`; applies PBR gateway when only a default route exists', 'Preserve internal corporate RIB routes while steering unknown Internet traffic'],
              ['`deny <seq>` or no match', 'Normal RIB / CEF lookup', 'Uses standard RIB routing including `0.0.0.0/0`', 'Exempt internal traffic from PBR overrides without dropping packets'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'set ip default next-hop Ignores the RIB 0.0.0.0/0 Route',
            body: 'If the RIB holds an explicit `10.50.0.0/16` route and a static `0.0.0.0/0` default route, packets destined to `8.8.8.8` have no explicit prefix match in the RIB—so `set ip default next-hop` activates and bypasses the RIB `0.0.0.0/0` gateway.',
          },
          keyTakeaways: [
            'Interface PBR (`ip policy route-map`) must be applied inbound on the ingress interface receiving transit traffic.',
            '`set ip next-hop` overrides all RIB routes immediately, whereas `set ip default next-hop` checks for an explicit non-default RIB route first.',
            'Both `deny` clauses and unmatched packets exit PBR cleanly and follow standard destination-based CEF forwarding.',
          ],
        },
        {
          id: 'route-maps-pbr-s4-l2',
          heading: 'IPv4 & Layer 4 Header Fields Inspected and Rewritten by PBR',
          summary: 'Map PBR match/set clauses to exact RFC 791 IPv4, RFC 2474 DiffServ, and TCP/UDP header fields.',
          content: [
            'Because PBR executes before normal forwarding lookups, it inspects Layer 3 and Layer 4 fields directly from the incoming packet buffer. Extended ACLs referenced by `match ip address` evaluate IPv4 `Source IP` (`Bytes 12–15`), `Destination IP` (`Bytes 16–19`), `Protocol` (`Byte 9`), `DSCP` (`Byte 1`), TCP or UDP `Source Port` and `Destination Port` (`Bytes 0–3` of Layer 4, located via `IHL`), and TCP `ACK`/`RST` flags (`Byte 13`) for `established` sessions.',
            'Route-maps can also inspect packet size directly via `match length <min> <max>`, which reads the 16-bit IPv4 `Total Length` field (`Bytes 2–3`) to separate small interactive packets from bulk flows. On the rewrite side, `set ip dscp` and `set ip precedence` update DiffServ bits (`Byte 1`) per RFC 2474, `set ip df` alters the `DF` flag (`Byte 6, bit 1`), and the router updates the IPv4 `Header Checksum` (`Bytes 10–11`) along with decrementing `TTL` (`Byte 8`).',
          ],
          headerDiagrams: [
            {
              id: 'pbr-ipv4-header-fields',
              title: 'IPv4 Header Fields Inspected & Modified by PBR (20 Bytes)',
              subtitle: 'RFC 791 / RFC 2474 / RFC 3168 fields evaluated by PBR ACLs and match length or rewritten by PBR set actions',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (base IPv4 header without options)',
              fields: [
                {
                  name: 'Version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '4',
                  description: 'Identifies IP version 4. Routers verify Version=4 before dispatching packets to IPv4 PBR.',
                  colorTone: 'zinc',
                },
                {
                  name: 'IHL',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '5 (20 bytes)',
                  description: 'Internet Header Length in 32-bit words (5–15, so 20–60 bytes; options occupy bytes 20+ when IHL > 5). Tells the PBR ACL parser where the Layer 4 header begins.',
                  colorTone: 'zinc',
                },
                {
                  name: 'DSCP',
                  bits: '6 bits',
                  offset: 'Byte 1, bits 0–5',
                  valueExample: '46 (EF / 0x2E)',
                  description: 'Differentiated Services Code Point (RFC 2474, values 0–63). Matched by extended ACL dscp rules or rewritten on ingress by set ip dscp (6 bits) or set ip precedence (upper 3 bits, bits 0–2, values 0–7).',
                  colorTone: 'amber',
                },
                {
                  name: 'ECN',
                  bits: '2 bits',
                  offset: 'Byte 1, bits 6–7',
                  valueExample: '0 (Not-ECT)',
                  description: 'Explicit Congestion Notification bits (RFC 3168: 00 Not-ECT, 01 ECT(1), 10 ECT(0), 11 CE). Preserved by set ip dscp and set ip precedence; legacy set ip tos overwrites RFC 1349 TOS bits.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Total Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '120',
                  description: 'Full IPv4 packet length in bytes (header plus payload, 20–65535). Evaluated directly by route-map match length <min> <max>.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Identification',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '0x4A12',
                  description: 'Fragment group identifier assigned by the sender for reassembling fragmented IPv4 datagrams; not matched by standard PBR clauses.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: Reserved',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 0',
                  valueExample: '0',
                  description: 'Must be 0 per RFC 791. Ignored by PBR policy evaluation.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Flag: DF',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 1',
                  valueExample: '1 (Don’t Fragment)',
                  description: 'Don’t Fragment bit (0 = may fragment, 1 = do not fragment). PBR can force or clear this bit using set ip df 1 or set ip df 0.',
                  colorTone: 'rose',
                },
                {
                  name: 'Flag: MF',
                  bits: '1 bit',
                  offset: 'Byte 6, bit 2',
                  valueExample: '0',
                  description: 'More Fragments bit (1 for all fragments except the last; 0 for the last fragment or an unfragmented packet).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Fragment Offset',
                  bits: '13 bits',
                  offset: 'Bytes 6–7 (bits 3–15)',
                  valueExample: '0 (First/Unfragmented)',
                  description: 'Offset of fragment data in 8-byte units. Non-zero values indicate non-initial fragments, which carry no L4 TCP/UDP port header.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Time to Live (TTL)',
                  bits: '8 bits',
                  offset: 'Byte 8',
                  valueExample: '64',
                  description: 'Hop limit decremented by 1 when PBR forwards the packet to the selected next-hop; packet drops with ICMP Time Exceeded if it reaches 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Protocol',
                  bits: '8 bits',
                  offset: 'Byte 9',
                  valueExample: '17 (UDP) / 6 (TCP)',
                  description: 'Identifies the encapsulated Layer 4 protocol (6=TCP, 17=UDP, 1=ICMP, 47=GRE). Matched by extended ACLs before reading L4 ports.',
                  colorTone: 'blue',
                },
                {
                  name: 'Header Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 10–11',
                  valueExample: '0x7C3A',
                  description: 'IPv4 header-only checksum. Recomputed by the router after PBR decrements TTL or rewrites DSCP/DF bits.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Source IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: '10.10.20.5',
                  description: 'Originating host IPv4 address. The only IPv4 field inspected by standard ACLs in PBR, and the first match criterion in extended ACLs.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Destination IPv4 Address',
                  bits: '32 bits',
                  offset: 'Bytes 16–19',
                  valueExample: '172.31.1.10',
                  description: 'Target IPv4 address matched by extended ACLs in PBR; bypassed in RIB lookup when set ip next-hop overrides forwarding.',
                  colorTone: 'emerald',
                },
              ],
            },
            {
              id: 'pbr-tcp-l4-header-fields',
              title: 'TCP Header Fields Inspected by PBR Extended ACLs (20 Bytes)',
              subtitle: 'RFC 9293 transport header matched by extended ACL TCP port operators and the established flag keyword',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 6 TCP)',
                'TCP Base Header (20 B)',
              ],
              totalOverheadBytes: '20 bytes (base TCP header without options)',
              fields: [
                {
                  name: 'Source Port',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '51420',
                  description: 'Sender TCP port (0–65535). Matched by extended ACL source port operators (eq, neq, gt, lt, range).',
                  colorTone: 'violet',
                },
                {
                  name: 'Destination Port',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '443 (HTTPS)',
                  description: 'Target TCP application port (0–65535). Primary field matched for HTTPS/SaaS, SSH, or BGP traffic steering.',
                  colorTone: 'violet',
                },
                {
                  name: 'Sequence Number',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x3A910412',
                  description: 'TCP byte stream sequence number. Not inspected by stateless PBR ACLs.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Acknowledgment Number',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0x8F120045',
                  description: 'Next expected sequence number from peer when ACK flag is set.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Data Offset',
                  bits: '4 bits',
                  offset: 'Byte 12, bits 0–3',
                  valueExample: '5 (20 bytes)',
                  description: 'TCP header length in 32-bit words (5 = 20 bytes minimum, up to 15 = 60 bytes with options).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Reserved',
                  bits: '4 bits',
                  offset: 'Byte 12, bits 4–7',
                  valueExample: '0',
                  description: 'Reserved header bits (RFC 9293); set to 0.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Control Flags',
                  bits: '8 bits',
                  offset: 'Byte 13 (bits 0–7)',
                  valueExample: '0x10 (ACK)',
                  description: 'Eight single-bit flags in wire order: bit 0 CWR (0x80), bit 1 ECE (0x40), bit 2 URG (0x20), bit 3 ACK (0x10), bit 4 PSH (0x08), bit 5 RST (0x04), bit 6 SYN (0x02), bit 7 FIN (0x01). Extended ACL established matches segments where ACK=1 or RST=1.',
                  colorTone: 'amber',
                },
                {
                  name: 'Window',
                  bits: '16 bits',
                  offset: 'Bytes 14–15',
                  valueExample: '64240',
                  description: 'TCP receive window size advertised for flow control.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 16–17',
                  valueExample: '0xB219',
                  description: 'Covers IPv4 pseudo-header (Source/Dest IP, Protocol, TCP Length), TCP header, and payload; unaffected by PBR DSCP, TTL, DF, or L2 MAC rewrites.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Urgent Pointer',
                  bits: '16 bits',
                  offset: 'Bytes 18–19',
                  valueExample: '0',
                  description: 'Offset from sequence number to end of urgent data when URG bit is 1.',
                  colorTone: 'zinc',
                },
              ],
            },
            {
              id: 'pbr-udp-l4-header-fields',
              title: 'UDP Header Fields Inspected by PBR Extended ACLs (8 Bytes)',
              subtitle: 'RFC 768 transport header whose 16-bit Source and Destination Ports sit at the same offsets as TCP',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800)',
                'IPv4 (Protocol 17 UDP)',
                'UDP Header (8 B)',
              ],
              totalOverheadBytes: '8 bytes (UDP header)',
              fields: [
                {
                  name: 'Source Port',
                  bits: '16 bits',
                  offset: 'Bytes 0–1',
                  valueExample: '16384',
                  description: 'Sender UDP port (0–65535; 0 if unused). Matched by extended ACL source port operators at the same offset as TCP.',
                  colorTone: 'violet',
                },
                {
                  name: 'Destination Port',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '16386 (RTP Video)',
                  description: 'Target UDP port (0–65535). Primary field matched for voice/video RTP ranges, DNS, NTP, or Syslog steering.',
                  colorTone: 'violet',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 4–5',
                  valueExample: '100',
                  description: 'Total length in bytes of the UDP header plus payload (minimum 8). Route-map match length checks IPv4 Total Length rather than UDP Length.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Checksum',
                  bits: '16 bits',
                  offset: 'Bytes 6–7',
                  valueExample: '0x9E42',
                  description: 'IPv4 pseudo-header plus UDP header and payload checksum (optional in IPv4; 0x0000 indicates omitted).',
                  colorTone: 'zinc',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'RFC 2474 DSCP Remarking Before Egress QoS',
            body: 'Because ingress PBR runs prior to egress interface queuing, pairing `match ip address` with `set ip dscp ef` (`46`) marks DSCP bits on ingress so downstream QoS policy-maps on the policy-selected WAN interface immediately classify traffic into the low-latency queue.',
          },
          keyTakeaways: [
            'Extended ACLs in PBR read `Source IP`, `Destination IP`, `Protocol`, `DSCP`, TCP/UDP ports (`Bytes 0–3` of L4), and TCP `ACK`/`RST` flags (`Byte 13`).',
            '`match length <min> <max>` inspects IPv4 `Total Length` (`Bytes 2–3`) directly inside the route-map sequence.',
            'PBR can rewrite `DSCP` (`Byte 1`) and `DF` (`Byte 6, bit 1`) on ingress before egress queuing and L2 encapsulation.',
          ],
        },
        {
          id: 'route-maps-pbr-s4-l3',
          heading: 'Tracked Failover, Recursive Next-Hops, Interface/Null0 & VRF-Select',
          summary: 'Configure resilient multi-ISP failover, multi-hop recursion, explicit packet drops, and VRF steering.',
          content: [
            'Plain `set ip next-hop` requires an adjacent, ARP-resolvable IP address and stops redirecting only if the local interface or ARP fails—leaving upstream CPE outages undetected. Adding `set ip next-hop verify-availability <ip> <seq> track <id>` binds each directly connected candidate next-hop to an Enhanced Object Tracking / IP SLA state object. IOS-XE evaluates verified entries in ascending `<seq>` order, falls through to any remaining plain `set ip next-hop` clauses if tracked objects are `Down`, and falls back to the RIB only when every listed PBR next-hop is unavailable.',
            'When the desired policy gateway sits multiple hops away (such as a remote firewall reachable via an IGP rather than a directly connected subnet), standard `set ip next-hop` ignores it and falls back to the RIB. Configuring `set ip next-hop recursive <ip>` enables RIB/CEF recursion so PBR resolves the indirect target’s egress interface and adjacent next-hop.',
            'Additional forwarding actions include `set interface <intf>` (valid reliably only on point-to-point links such as GRE tunnels or serial circuits, since Ethernet requires proxy ARP without an explicit next-hop), `set interface Null0` (the explicit way to drop packets in PBR, unlike route-map `deny`), `set vrf <vrf-name>` (to look up traffic in a named VRF), and `set global` (to steer traffic from a VRF interface into the global RIB).',
          ],
          comparisonTable: {
            headers: ['PBR Action Clause', 'Adjacency / Resolution Rule', 'Failover or Drop Behavior'],
            rows: [
              ['`set ip next-hop verify-availability <ip> <seq> track <id>`', 'Next-hop `<ip>` must be directly connected', 'Uses `<ip>` only while `track <id>` is `Up`; tries next listed PBR next-hop before RIB fallback'],
              ['`set ip next-hop recursive <ip>`', 'Resolves non-connected `<ip>` via RIB/CEF', 'Falls back to RIB if `<ip>` becomes unreachable in the routing table'],
              ['`set interface <intf>`', 'Point-to-point links (GRE/serial) preferred', 'On Ethernet, relies on proxy ARP if next-hop IP is omitted'],
              ['`set interface Null0`', 'Local discard interface', 'Drops matched packets silently (unlike `deny`, which falls back to RIB)'],
              ['`set vrf <name>` / `set global`', 'Switches RIB/FIB lookup context on ingress', 'Looks up destination inside `<name>` VRF or global RIB instead of the ingress interface table'],
            ],
          },
          keyTakeaways: [
            '`verify-availability` evaluates tracked next-hops in `<seq>` order, falls through to secondary `set ip next-hop` entries, and uses the RIB only when all PBR next-hops fail.',
            '`set ip next-hop` requires direct adjacency; use `set ip next-hop recursive <ip>` when steering toward a multi-hop IP.',
            'Use `set interface Null0` to discard matched traffic in PBR and `set vrf <name>` for application-based VRF selection.',
          ],
        },
        {
          id: 'route-maps-pbr-s4-l4',
          heading: 'Local PBR (ip local policy) & CEF / Hardware TCAM Execution',
          summary: 'Apply PBR to router-generated packets and understand CEF fast-path vs. Catalyst TCAM limits.',
          content: [
            'Inbound interface PBR (`ip policy route-map`) inspects only transit packets entering from external hosts. Packets generated locally by the router itself—including CLI `ping`, `traceroute`, SSH, Syslog, NTP, TACACS+, BGP, OSPF, and IP SLA probes—originate from the control plane and bypass interface ingress PBR completely.',
            'To policy-route router-generated packets, configure `ip local policy route-map <name>` in global configuration mode. When deploying local PBR, place top `deny` sequences to exempt routing protocol control traffic (OSPF `224.0.0.5`, EIGRP `224.0.0.10`, BGP `TCP/179`) and any IP SLA probes targeting alternate WAN links so control sessions and reachability probes are not hijacked.',
            'Modern Cisco IOS-XE routers execute PBR natively inside the CEF fast path without requiring legacy `ip route-cache policy`. On Catalyst Layer 3 switches (such as Catalyst 9300/9500), supported extended ACL matches and direct `set ip next-hop` rules compile into hardware TCAM; however, unsupported features such as `match length`, `set ip df`, or `set ip next-hop recursive` on certain ASICs punt matched packets to the CPU, subjecting transit traffic to `CoPP` rate limits.',
          ],
          callout: {
            type: 'architecture',
            title: 'Local PBR & IP SLA Probe Feedback Loop',
            body: 'If `ip local policy route-map` matches all ICMP traffic and steers it via ISP-A, an IP SLA ICMP probe intended to monitor ISP-B reachability will be intercepted by local PBR and forced out ISP-A, producing false probe results. Always exempt IP SLA probe targets or sources in a top `deny` sequence of a local PBR route-map.',
          },
          keyTakeaways: [
            'Transit packets hit interface `ip policy route-map`; router-originated packets require global `ip local policy route-map`.',
            'Exempt routing protocol traffic and IP SLA probes at the top of any local PBR route-map with `deny` clauses.',
            'IOS-XE processes PBR in CEF, while Catalyst L3 switches punt unsupported clauses (`match length`, `set ip df`, `recursive`) to CPU.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'pbr-dual-wan-firewall-diagram',
        title: 'Branch PBR Router, Stateful Firewalls & Asymmetric Return Trap',
        caption: 'Branch Router steers video via PBR to ISP-B; without NAT on ISP-B or symmetric policy, return packets from Server hit ISP-A Firewall and drop.',
        nodes: [
          { id: 'lan', label: 'LAN L3 Switch', role: '10.10.20.0/24', x: 12, y: 50, tone: 'blue' },
          { id: 'rtr', label: 'Branch PBR Router', role: 'ip policy RM_WAN_PBR', x: 36, y: 50, tone: 'cyan' },
          { id: 'fwa', label: 'Firewall A (ISP-A)', role: 'RIB Default Path', x: 62, y: 22, tone: 'rose' },
          { id: 'fwb', label: 'Firewall B (ISP-B)', role: 'PBR Override Path', x: 62, y: 78, tone: 'emerald' },
          { id: 'srv', label: 'Cloud / DC Server', role: '172.31.1.10', x: 88, y: 50, tone: 'violet' },
        ],
        links: [
          { fromId: 'lan', toId: 'rtr', label: 'UDP Video Ingress', protocol: 'IPv4' },
          { fromId: 'rtr', toId: 'fwb', label: 'PBR Steered (Track 1 Up)', protocol: 'set ip next-hop' },
          { fromId: 'fwb', toId: 'srv', label: 'Outbound (Needs NAT-B)', protocol: 'ISP-B' },
          { fromId: 'srv', toId: 'fwa', label: 'Return if No NAT-B', protocol: 'RIB Return -> Drop' },
          { fromId: 'fwa', toId: 'rtr', label: 'Normal RIB Traffic', protocol: 'OSPF/Default', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'Apply `ip policy route-map` inbound on the ingress interface for transit packets and `ip local policy route-map` globally for router-originated packets.',
        'PBR inspects IPv4 and TCP/UDP headers before RIB lookups unless `set ip default next-hop` is used, which ignores RIB `0.0.0.0/0` routes.',
        'Combine `verify-availability` with IP SLA tracks for resilient failover, use `recursive` for multi-hop gateways, and use `set interface Null0` for explicit drops.',
        'Validate Catalyst switch TCAM hardware support before deploying `match length`, `set ip df`, or `recursive` next-hops.',
      ],
    },
    {
      id: 'route-maps-pbr-s5',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Isolate policy attachment gaps, match-logic errors, track state failures, TCAM CPU punts, VRF-select return breaks, and asymmetric edge drops.',
      content: [
        'Effective route-map and PBR troubleshooting isolates faults across four stages: verifying attachment points, inspecting match counters and Boolean logic, validating next-hop ARP/recursion or track objects, and confirming symmetric return paths. This final part maps every common verification workflow and failure mode back to the mechanisms covered in Parts 1–4.',
      ],
      lessons: [
        {
          id: 'route-maps-pbr-s5-l1',
          heading: 'Verifying Route-Maps, Hit Counters & Conditional debug ip policy',
          summary: 'Use show ip policy, show route-map counters, track status, and ACL-scoped debug ip policy to pinpoint failures.',
          content: [
            'Start every PBR investigation with `show ip policy`, which lists each ingress interface running `ip policy route-map` alongside any global `Local` binding (Part 4). If packets follow the RIB unexpectedly, confirm the policy is bound on the true inbound interface—or globally via `ip local policy` for router-generated traffic—because outbound interface bindings do not intercept transit flows.',
            'Next, inspect `show route-map [<name>]` to verify sequence ordering, referenced ACLs or prefix-lists, track statuses (`[up]` versus `[down]`), and live `Policy routing matches` packet and byte counters. Static zero counters indicate either an ACL/prefix-list mismatch (Part 1), conflicting separate-line `AND` criteria (Part 2), or an earlier sequence intercepting the traffic.',
            'Confirm adjacent next-hop reachability with `show ip cef <next-hop>` and `show track <id>`. For live per-packet validation, apply `debug ip policy <acl>` scoped to a narrow test ACL: `FIB policy match` followed by `FIB policy routed` confirms an inbound PBR override occurred prior to destination routing lookup, while `FIB policy rejected` shows the packet fell back to standard RIB forwarding.',
          ],
          sequence: [
            {
              label: 'Confirm Policy Attachment',
              detail: 'Run `show ip policy` to confirm the route-map is attached inbound on the receiving interface (or listed under `Local` for CPU-originated tests).',
            },
            {
              label: 'Inspect Match Counters & Track State',
              detail: 'Check `show route-map` for incrementing `Policy routing matches` packet/byte counters and verify `[up]` state on `verify-availability` tracks.',
            },
            {
              label: 'Validate Next-Hop Adjacency or Recursion',
              detail: 'Run `show ip cef` and `show arp` to confirm adjacent next-hops are reachable (or that `recursive` is configured for multi-hop gateways).',
            },
            {
              label: 'Trace Scoped Live Packets',
              detail: 'Enable `debug ip policy <test-acl>` temporarily to distinguish `FIB policy routed` from `FIB policy rejected` RIB fallback.',
            },
          ],
          comparisonTable: {
            headers: ['Verification Command', 'Primary Diagnostic Visibility', 'Key Failure Indicator'],
            rows: [
              ['`show ip policy`', 'Lists active interface and `Local` PBR attachments', 'Missing ingress interface or missing `Local` row for router-originated tests'],
              ['`show route-map [<name>]`', 'Displays `Match`/`Set` clauses, track state, and packet/byte hit counters', 'Zero `Policy routing matches` counters or `track ... [down]` status'],
              ['`show track <id>` / `show ip sla summary`', 'Shows Enhanced Object Tracking reachability and probe return codes', '`Reachability is Down` or timeout due to local PBR hijacking probes'],
              ['`debug ip policy <acl>`', 'Traces real-time CEF policy match versus reject decisions per packet', '`FIB policy rejected` indicates `deny`, no match, or unreachable next-hop'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Scope debug ip policy Strictly with an ACL',
            body: 'Running unscoped `debug ip policy` on a busy production router prints a message for every transit packet entering PBR interfaces, risking CPU and console saturation. Always reference a tight host-pair ACL (`debug ip policy ACL_TEST`) and disable debugging immediately with `undebug all`.',
          },
          keyTakeaways: [
            '`show route-map` displays live `Policy routing matches` packet and byte counters plus `verify-availability` track state.',
            'Inbound PBR always runs prior to destination RIB lookup; `debug ip policy <acl>` confirms `FIB policy routed` versus `FIB policy rejected`.',
            'When testing with router CLI `ping`, remember that interface `ip policy` ignores local packets unless `ip local policy` is also configured.',
          ],
        },
        {
          id: 'route-maps-pbr-s5-l2',
          heading: 'Diagnosing Asymmetric Firewalls, VRF-Select Return Breaks & TCAM Punts',
          summary: 'Resolve path-asymmetry drops, missing VRF return routes, Catalyst CPU spikes, and redistribution blackholes.',
          content: [
            'Incrementing `show route-map` counters only proves that outbound forwarding changed—applications still fail if return traffic breaks symmetry. When outbound PBR steers sessions across ISP-B while remote peers return traffic through ISP-A (see Part 4 diagram), stateful firewalls or NAT devices along ISP-A drop return packets that lack an active session table entry. Pairing secondary-WAN PBR with per-egress source NAT or consistent upstream routing preserves flow symmetry.',
            'Similarly, `set vrf <name>` on an ingress global interface injects forward packets into the target VRF, yet return packets inside that VRF cannot reach the client subnet unless the client prefix exists in `<name>` via static `ip route vrf ... global` or MP-BGP route leaking. On Catalyst L3 switches, unsupported clauses (`match length`, `set ip df`, `recursive`) or exhausted TCAM resources force CPU software switching, creating `CoPP` drops under high traffic rates.',
            'In control-plane routing policies (Part 3), verify that negative filtering route-maps end with an explicit `permit` catch-all sequence; otherwise, untagged or unfiltered prefixes hit the implicit `deny` (Part 2) and disappear from redistribution or BGP advertisements.',
          ],
          keyTakeaways: [
            'Pair outbound alternate-ISP PBR with per-egress source NAT to avoid stateful firewall drops on asymmetric return paths.',
            '`set vrf` requires explicit return route leaking so servers inside the target VRF can reach the global-table client subnet.',
            'Audit Catalyst switch CPU utilization and SDM/TCAM usage whenever PBR uses packet length, `df`, or recursive clauses.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Standard ACL vs. Extended ACL Source Matching Trap',
          triggerCondition: 'Using a standard ACL (such as `access-list 10 permit 10.10.20.0 0.0.0.255`) in `match ip address` inside a PBR route-map.',
          behavior: 'A standard ACL checks only the packet Source IPv4 address (see Part 1 and Part 4), matching traffic destined to internal corporate subnets (`10.x`) and steering internal flows out the WAN gateway.',
          remediation: 'Replace the standard ACL with an extended ACL specifying both source and destination, or insert a lower-sequence `deny` clause exempting internal prefixes.',
          relatedProtocol: 'PBR / ACL (Parts 1 & 4)',
        },
        {
          title: 'Separate-Line Match Clauses Yield Zero Hits',
          triggerCondition: 'Configuring two distinct `match` clauses on separate lines inside route-map sequence `10` (such as `match ip address prefix-list PFX_CORP` and `match tag 200`, or `match ip address ACL_VOICE` and `match length 1000 1500`) when intended as alternatives.',
          behavior: 'Because separate `match` lines inside one sequence use logical `AND` (see Part 2), an item must satisfy every line simultaneously—producing zero hits if routes lack tag `200` or voice packets are shorter than `1000` bytes.',
          remediation: 'Split alternative match criteria into separate route-map sequences (`10` and `20`), or combine values of the same match keyword on one line (such as `match tag 300 400` or `match ip address ACL_VOICE ACL_VIDEO`) for logical `OR`.',
          relatedProtocol: 'Route-Map Logic (Part 2)',
        },
        {
          title: 'Missing Trailing Permit Drops Untagged Routes in Redistribution',
          triggerCondition: 'Deploying `route-map RM_FILTER deny 10` with `match tag 210` during redistribution without a subsequent unconditional `permit` sequence.',
          behavior: 'Because every route-map ends with an implicit `deny` (see Parts 2 and 3), native untagged routes that fail sequence `10` fall off the end and are blocked completely.',
          remediation: 'Append an empty `route-map RM_FILTER permit 20` sequence with no `match` clause so remaining prefixes are permitted.',
          relatedProtocol: 'Redistribution Policy (Parts 2 & 3)',
        },
        {
          title: 'Verify-Availability Fails on Non-Adjacent Next-Hop',
          triggerCondition: 'Configuring `set ip next-hop verify-availability 198.51.100.10 10 track 1` where `198.51.100.10` is two hops away.',
          behavior: 'IOS-XE requires `verify-availability` next-hops to sit on a directly connected subnet (see Part 4); non-adjacent IPs fail ARP check and fall back to the RIB or fail routing.',
          remediation: 'Point `verify-availability` strictly to the directly connected WAN gateway IP while aiming the IP SLA probe at the remote upstream address.',
          relatedProtocol: 'PBR / IP SLA (Part 4)',
        },
        {
          title: 'Local PBR Hijacks IP SLA Probes or Control Plane',
          triggerCondition: 'Applying `ip local policy route-map RM_LOCAL` that matches all ICMP or broad traffic toward ISP-1 while IP SLA tracks ISP-2.',
          behavior: 'Locally generated IP SLA probes bound for ISP-2—or routing hellos if unmatched—get intercepted by local PBR (see Part 4) and sent out ISP-1, causing track flapping or false reachability.',
          remediation: 'Insert top `deny` sequences in `RM_LOCAL` exempting IP SLA probe destinations/sources and routing control protocols (`224.0.0.5`, `224.0.0.10`, `TCP/179`).',
          relatedProtocol: 'Local PBR / IP SLA (Part 4)',
        },
        {
          title: 'Catalyst Switch CPU Spike from Unsupported PBR Clause',
          triggerCondition: 'Applying `match length 64 256`, `set ip df`, or `set ip next-hop recursive` inside a PBR route-map on a Catalyst L3 switch SVI.',
          behavior: 'The switch ASIC cannot program those clauses in hardware TCAM (see Part 4), punting matched flows to CPU software switching and triggering high CPU or `CoPP` drops.',
          remediation: 'Restrict switch PBR to standard extended ACL matching with direct `set ip next-hop`, or move complex PBR to a router platform.',
          relatedProtocol: 'CEF / TCAM (Part 4)',
        },
        {
          title: 'Asymmetric Firewall or VRF-Select Return Path Drops',
          triggerCondition: 'Steering outbound traffic via `set ip next-hop` onto ISP-B without NAT, or steering global traffic into `CORP_VRF` via `set vrf` without leaking the client prefix.',
          behavior: 'Forward packets take the policy path, but return traffic arrives via ISP-A’s stateful firewall and drops, or fails lookup inside `CORP_VRF` (see Part 4).',
          remediation: 'Configure egress source NAT per ISP for dual-WAN PBR, or add return static/MP-BGP route leaking (`ip route vrf CORP_VRF ... global`) for VRF-select.',
          relatedProtocol: 'NAT / VRF / PBR (Part 4)',
        },
      ],
      keyTakeaways: [
        'Follow a four-step workflow: `show ip policy` attachment, `show route-map` counters and tracks, `show ip cef` resolution, and ACL-scoped `debug ip policy`.',
        'Verify Boolean `AND`/`OR` line structure, inner ACL `deny` fall-throughs, and trailing `permit` catch-alls whenever policy hits deviate from expectations.',
        'Account for return-path symmetry (NAT/firewall state and VRF return routes) and Catalyst TCAM hardware limits before deploying PBR in production.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'cmd-pbr-verify-availability',
      title: 'PBR with IP SLA Reachability Tracking',
      mode: 'Interface Config',
      syntax:
        'set ip next-hop verify-availability <ip> <sequence> track <track-object>',
      purpose:
        'Forward matched traffic to an alternate ISP next-hop only while IP SLA confirms end-to-end reachability.',
      exampleConfig: `ip access-list extended ACL_CORP_VIDEO
 permit udp 10.10.20.0 0.0.0.255 any range 16384 32767
!
route-map RM_WAN_PBR deny 10
 match ip address ACL_INTERNAL_BYPASS
route-map RM_WAN_PBR permit 20
 match ip address ACL_CORP_VIDEO
 set ip next-hop verify-availability 203.0.113.2 10 track 1
 set ip next-hop verify-availability 198.51.100.2 20 track 2
!
interface GigabitEthernet0/1
 ip policy route-map RM_WAN_PBR`,
      sampleOutput: `R1# show route-map RM_WAN_PBR
route-map RM_WAN_PBR, deny, sequence 10
Match clauses:
  ip address (access-lists): ACL_INTERNAL_BYPASS
Set clauses:
Policy routing matches: 1420 packets, 189400 bytes
route-map RM_WAN_PBR, permit, sequence 20
Match clauses:
  ip address (access-lists): ACL_CORP_VIDEO
Set clauses:
  ip next-hop verify-availability 203.0.113.2 10 track 1  [up]
  ip next-hop verify-availability 198.51.100.2 20 track 2  [up]
Policy routing matches: 8421 packets, 9842100 bytes`,
      annotations: [
        {
          token: 'deny 10',
          explanation: 'Exempts internal subnets from PBR so they follow standard RIB routing.',
        },
        {
          token: 'verify-availability 203.0.113.2 10 track 1',
          explanation:
            'Monitors track 1; if track 1 goes down, sequence 20 falls through to 198.51.100.2.',
        },
        {
          token: 'Policy routing matches',
          explanation: 'Live packet/byte hit counters confirming PBR execution in data plane.',
        },
      ],
    },
    {
      id: 'cmd-pbr-local-policy',
      title: 'Local PBR for Router-Originated Traffic',
      mode: 'Global Config',
      syntax: 'ip local policy route-map <route-map-name>',
      purpose:
        'Apply PBR to control-plane and management traffic originated locally by the router.',
      exampleConfig: `ip access-list extended ACL_LOCAL_SSH
 permit tcp any eq 22 any
!
route-map RM_LOCAL_MGMT permit 10
 match ip address ACL_LOCAL_SSH
 set ip next-hop 192.0.2.1
!
ip local policy route-map RM_LOCAL_MGMT`,
      sampleOutput: `R1# show ip policy
Interface      Route map
Local          RM_LOCAL_MGMT
Gi0/1          RM_WAN_PBR`,
      annotations: [
        {
          token: 'ip local policy route-map',
          explanation: 'Hooks the route-map into locally sourced IP packets before routing lookup.',
        },
        {
          token: 'show ip policy',
          explanation: 'Lists all interfaces and local hooks currently enforcing PBR.',
        },
      ],
    },
    {
      id: 'cmd-pbr-debug',
      title: 'Conditional PBR Policy Verification',
      mode: 'Debug',
      syntax: 'debug ip policy [<acl>]',
      purpose:
        'Trace real-time PBR match/reject decisions per packet (always scope with an ACL in production).',
      exampleConfig: `R1# debug ip policy ACL_CORP_VIDEO`,
      sampleOutput: `IP: s=10.10.20.5 (GigabitEthernet0/1), d=172.31.1.10, len 120, FIB policy match
IP: s=10.10.20.5 (GigabitEthernet0/1), d=172.31.1.10, g=203.0.113.2, FIB policy routed`,
      annotations: [
        {
          token: 'FIB policy match',
          explanation: 'Packet matched a permit clause in the attached PBR route-map.',
        },
        {
          token: 'g=203.0.113.2, FIB policy routed',
          explanation: 'CEF forwarded the packet to gateway 203.0.113.2 instead of the RIB next-hop.',
        },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'ad-route-selection',
      targetTitle: 'Administrative Distance & Route Selection',
      relationship: 'interacts-with',
      explanation:
        'set ip next-hop overrides the RIB decision entirely, whereas set ip default next-hop activates only when no non-default RIB entry matches.',
      examScenario:
        'Traffic to internal subnet 10.50.0.0/16 is accidentally sent to the ISP because an engineer used set ip next-hop instead of set ip default next-hop or a deny bypass clause.',
    },
    {
      targetTopicId: 'network-assurance-troubleshooting',
      targetTitle: 'Network Assurance & Troubleshooting',
      relationship: 'monitors',
      explanation:
        'IP SLA probes and Enhanced Object Tracking validate next-hop reachability for PBR verify-availability clauses.',
      examScenario:
        'Configure an ICMP-echo IP SLA responder check bound to track 1 so PBR fails over within 15 seconds when an ISP upstream node drops packets.',
    },
    {
      targetTopicId: 'route-redistribution',
      targetTitle: 'Route Redistribution',
      relationship: 'interacts-with',
      explanation:
        'The same route-map engine used for PBR powers prefix filtering, metric setting, and route-tag enforcement during redistribution.',
      examScenario:
        'Audit a redistribution route-map where two match conditions were placed on separate lines instead of one, unintentionally dropping routes.',
    },
  ],
  labGuide: {
    title: 'Implementing Resilient Dual-ISP Policy-Based Routing',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-l3-core',
    objectives: [
      'Steer branch subnet traffic via a secondary path using interface PBR while preserving internal RIB routing.',
      'Bind IP SLA object tracking to PBR next-hop availability.',
      'Apply local PBR so router-sourced pings follow the policy path.',
    ],
    devices: [
      {
        name: 'R1',
        role: 'Policy Enforcement Gateway',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.1/30)', 'Gi2 (10.0.13.1/30)', 'Gi3 (10.10.1.1/24)'],
      },
      {
        name: 'R2',
        role: 'Primary Path Next-Hop',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.12.2/30)', 'Gi2 (10.0.24.1/30)'],
      },
      {
        name: 'R3',
        role: 'Secondary Policy Path Next-Hop',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.13.2/30)', 'Gi2 (10.0.34.1/30)'],
      },
      {
        name: 'R4',
        role: 'Destination Server Host',
        platform: 'Cisco IOS-XE CSR1000v',
        interfaces: ['Gi1 (10.0.24.2/30)', 'Gi2 (10.0.34.2/30)', 'Lo0 (192.0.2.1/32)'],
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Verify Baseline RIB Path via R2',
        instruction:
          'Ensure R1 reaches 192.0.2.1/32 through R2 (10.0.12.2) via OSPF cost preference.',
        verificationCommand: 'show ip route 192.0.2.1',
        expectedResult: 'R1 RIB lists 10.0.12.2 as the active next-hop.',
      },
      {
        stepNumber: 2,
        title: 'Configure IP SLA & PBR on R1 Gi3',
        instruction:
          'Create an IP SLA ICMP probe to 10.0.34.2 tracked by object 10, then configure RM_PBR with set ip next-hop verify-availability 10.0.13.2 10 track 10 on Gi3.',
        cliHint:
          'ip sla 10 -> icmp-echo 10.0.34.2 source-interface Gi2; track 10 ip sla 10 reachability',
        verificationCommand: 'show route-map RM_PBR',
        expectedResult: 'Track 10 shows [up] and policy routing match counters increment on transit traffic.',
      },
      {
        stepNumber: 3,
        title: 'Configure Local PBR for Router-Sourced Tests',
        instruction:
          'Apply ip local policy route-map RM_PBR globally and test traceroute from R1 to 192.0.2.1.',
        cliHint: 'ip local policy route-map RM_PBR',
        verificationCommand: 'show ip policy',
        expectedResult: 'Local and Gi3 both list RM_PBR; traceroute goes via 10.0.13.2.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom:
          'Transit traffic from 10.10.1.0/24 follows PBR via R3, but pings executed directly on R1 still go via R2.',
        rootCause:
          'Interface ip policy route-map only inspects transit packets entering Gi3; locally originated packets bypass ingress interface PBR.',
        fix: 'Configure ip local policy route-map RM_PBR in global configuration mode.',
      },
      {
        symptom:
          'Internal traffic destined to R1 connected/OSPF LANs is redirected to R3 and loops.',
        rootCause:
          'The PBR route-map uses set ip next-hop without a deny exemption clause for internal subnets.',
        fix: 'Add a lower-sequence deny clause matching internal RFC 1918 subnets or switch to set ip default next-hop.',
      },
    ],
  },
};
