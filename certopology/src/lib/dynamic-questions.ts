import type { QuestionCoreScope, QuizQuestion } from '@/types';

let dynamicSequenceCounter = 0;

function nextDynamicId(topicId: string, variantKey: string): string {
  dynamicSequenceCounter += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `dyn-${topicId}-${variantKey}-${Date.now().toString(36)}-${dynamicSequenceCounter}-${rand}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptions(
  correctText: string,
  distractorTexts: string[]
): {
  options: { id: string; text: string }[];
  correctOptionIds: string[];
} {
  const uniqueDistractors: string[] = [];
  const seen = new Set<string>([correctText.trim()]);

  for (const d of distractorTexts) {
    const trimmed = d.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      uniqueDistractors.push(trimmed);
    }
    if (uniqueDistractors.length === 3) break;
  }

  const combined = shuffleArray([
    { text: correctText, isCorrect: true },
    ...uniqueDistractors.map((text) => ({ text, isCorrect: false })),
  ]);

  const letters = ['a', 'b', 'c', 'd', 'e', 'f'];
  const options = combined.map((entry, idx) => ({
    id: letters[idx],
    text: entry.text,
  }));
  const correctIdx = combined.findIndex((entry) => entry.isCorrect);

  return {
    options,
    correctOptionIds: [letters[correctIdx]],
  };
}

type SectionSlot = `s${number}`;

interface DynamicTemplate {
  variantKey: string;
  sectionSlots: SectionSlot[];
  generate: (resolvedSectionId: string) => QuizQuestion;
}

function resolveSectionSlot(topicId: string, sectionId?: string): SectionSlot | undefined {
  if (!sectionId) return undefined;
  const prefix = `${topicId}-`;
  if (!sectionId.startsWith(prefix)) return undefined;
  const suffix = sectionId.slice(prefix.length);
  if (/^s\d+$/.test(suffix)) {
    return suffix as SectionSlot;
  }
  return undefined;
}

function resolveTargetSectionId(
  topicId: string,
  template: DynamicTemplate,
  requestedSectionId?: string
): string {
  if (requestedSectionId && requestedSectionId.startsWith(`${topicId}-s`)) {
    return requestedSectionId;
  }
  const slot = pick(template.sectionSlots);
  return `${topicId}-${slot}`;
}

// ===========================================================================
// 1. ad-route-selection
// ===========================================================================
const adTemplates: DynamicTemplate[] = [
  {
    variantKey: 'lpm-vs-ad',
    sectionSlots: ['s1'],
    generate: (sectionId) => {
      const oct2 = randInt(10, 99);
      const oct3 = randInt(16, 48);
      const protocols = shuffleArray([
        { name: 'eBGP', ad: 20 },
        { name: 'EIGRP Internal', ad: 90 },
        { name: 'OSPF', ad: 110 },
        { name: 'EIGRP External', ad: 170 },
        { name: 'iBGP', ad: 200 },
      ]);
      // Ensure longest prefix has a HIGHER AD than shortest prefix so LPM vs AD is genuinely tested
      const sortedByAd = protocols.slice(0, 3).sort((a, b) => a.ad - b.ad);
      const pShort = sortedByAd[0]; // lowest AD -> /16
      const pMid = sortedByAd[1];   // middle AD -> /24
      const pLong = sortedByAd[2];  // highest AD -> /25 or /26

      const use26 = Math.random() > 0.5;
      const longMask = use26 ? 26 : 25;
      const longStart = use26 ? 192 : 128;
      const targetOct4 = longStart + randInt(5, 45);
      const targetIp = `10.${oct2}.${oct3}.${targetOct4}`;

      const shortPrefix = `10.${oct2}.0.0/16`;
      const midPrefix = `10.${oct2}.${oct3}.0/24`;
      const longPrefix = `10.${oct2}.${oct3}.${longStart}/${longMask}`;

      const correctText = `The ${pLong.name} next hop (${longPrefix}).`;
      const distractors = [
        `The ${pShort.name} next hop (${shortPrefix}) due to lowest administrative distance.`,
        `The ${pMid.name} next hop (${midPrefix}) balancing prefix length and AD.`,
        `Equal-cost multi-path forwarding across ${pMid.name} and ${pLong.name}.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ad-route-selection', 'lpm-vs-ad'),
        certId: 'ccnp-enarsi',
        topicId: 'ad-route-selection',
        sectionId,
        conceptTag: 'Longest Prefix Match vs AD',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Exam-Level',
        prompt: `A router installs ${shortPrefix} via ${pShort.name} (AD ${pShort.ad}), ${midPrefix} via ${pMid.name} (AD ${pMid.ad}), and ${longPrefix} via ${pLong.name} (AD ${pLong.ad}). Which next hop is selected for traffic destined to ${targetIp}?`,
        options,
        correctOptionIds,
        explanation: `All three prefixes have different mask lengths (/${16}, /24, /${longMask}), so all three enter the RIB without competing by AD. During packet forwarding, CEF always chooses the Longest Prefix Match: ${longPrefix} via ${pLong.name} wins regardless of AD ${pLong.ad}.`,
        commandOrRfcRef: 'Cisco IOS-XE CEF Longest Prefix Match',
      };
    },
  },
  {
    variantKey: 'ad-tie-break',
    sectionSlots: ['s2'],
    generate: (sectionId) => {
      const oct2 = randInt(20, 80);
      const oct3 = randInt(1, 200);
      const prefix = `172.${oct2}.${oct3}.0/24`;
      const ospfExtAd = pick([125, 140, 175]);
      const staticAd = ospfExtAd < 170 ? ospfExtAd - 10 : 165;
      const ospfWins = ospfExtAd < staticAd;

      const correctText = ospfWins
        ? `The OSPF O E2 route with administrative distance ${ospfExtAd}.`
        : `The floating static route configured with administrative distance ${staticAd}.`;

      const distractors = [
        ospfWins
          ? `The floating static route configured with administrative distance ${staticAd} overriding OSPF.`
          : `The OSPF O E2 route operating with default administrative distance 110.`,
        `Neither route is installed into the active routing table due to metric collision.`,
        `Both competing routes are installed in the RIB for equal-cost load sharing.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ad-route-selection', 'ad-tie-break'),
        certId: 'ccnp-enarsi',
        topicId: 'ad-route-selection',
        sectionId,
        conceptTag: 'OSPF External AD Tuning',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `Review the configuration snippet. Both OSPF (as an O E2 external prefix) and a reachable floating static route advertise the exact same prefix ${prefix}. Which route is installed in the RIB?`,
        cliSnippet: `router ospf 1\n distance ospf external ${ospfExtAd}\n!\nip route 172.${oct2}.${oct3}.0 255.255.255.0 192.0.2.2 ${staticAd}`,
        options,
        correctOptionIds,
        explanation: `"distance ospf external ${ospfExtAd}" overrides the default OSPF AD (110) for Type-5/Type-7 external routes. Comparing identical prefix ${prefix}, lowest AD wins (${Math.min(ospfExtAd, staticAd)} < ${Math.max(ospfExtAd, staticAd)}).`,
        commandOrRfcRef: 'distance ospf external <ad>',
      };
    },
  },
];

// ===========================================================================
// 2. route-maps-pbr
// ===========================================================================
const pbrTemplates: DynamicTemplate[] = [
  {
    variantKey: 'pbr-track-fallback',
    sectionSlots: ['s4', 's5'],
    generate: (sectionId) => {
      const nh1 = `192.168.${randInt(10, 40)}.2`;
      const nh2 = `192.168.${randInt(50, 80)}.2`;
      const ribNh = `192.168.${randInt(90, 120)}.2`;
      const track1Up = Math.random() > 0.5;
      const track2Up = track1Up ? Math.random() > 0.5 : Math.random() > 0.4;

      const winner = track1Up ? nh1 : track2Up ? nh2 : ribNh;
      const correctText = track1Up
        ? `Next-hop IP address ${nh1} defined by verify-availability tracked object 1.`
        : track2Up
          ? `Next-hop IP address ${nh2} defined by verify-availability tracked object 2.`
          : `Standard RIB destination next-hop address ${ribNh} via normal lookup.`;

      const distractors = [
        `Next-hop IP address ${nh1} ignoring current tracking state and interface status.`,
        `Next-hop IP address ${nh2} bypassing primary tracked object verification sequence.`,
        `Standard RIB destination next-hop address ${ribNh} overriding route-map policy.`,
        `Packet discard processing via ICMP destination unreachable messaging.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-maps-pbr', 'pbr-track-fallback'),
        certId: 'ccnp-enarsi',
        topicId: 'route-maps-pbr',
        sectionId,
        conceptTag: 'PBR Track Verify-Availability',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Exam-Level',
        prompt: `A transit packet matching ACL_APP arrives on GigabitEthernet0/0. The RIB route to the destination points to ${ribNh}. Given Track 1 = ${track1Up ? 'Up' : 'Down'} and Track 2 = ${track2Up ? 'Up' : 'Down'}, which next-hop forwards the packet?`,
        cliSnippet: `route-map PBR_EDGE permit 10\n match ip address ACL_APP\n set ip next-hop verify-availability ${nh1} 1 track 1\n set ip next-hop verify-availability ${nh2} 2 track 2`,
        options,
        correctOptionIds,
        explanation: `PBR evaluates "verify-availability" entries in sequence order. Since Track 1 is ${track1Up ? 'Up' : 'Down'} and Track 2 is ${track2Up ? 'Up' : 'Down'}, PBR selects ${winner}. Only when all PBR next-hops fail availability does forwarding fall back to the normal RIB (${ribNh}).`,
        commandOrRfcRef: 'set ip next-hop verify-availability <ip> <seq> track <obj>',
      };
    },
  },
  {
    variantKey: 'route-map-seq-logic',
    sectionSlots: ['s2', 's4'],
    generate: (sectionId) => {
      const seq1 = pick([10, 15]);
      const seq2 = seq1 + 10;
      const isDenyClause = Math.random() > 0.45;
      const hasExplicitRib = Math.random() > 0.5;
      const pbrNh = `10.${randInt(10, 30)}.0.2`;
      const ribNh = `10.${randInt(50, 90)}.0.2`;

      if (isDenyClause) {
        const correctText = `Standard routing table forwarding utilizing next-hop address ${ribNh}.`;
        const distractors = [
          `Immediate packet dropping enforced by route-map sequence deny statement.`,
          `Policy evaluation progression to sequence number ${seq2} using next-hop ${pbrNh}.`,
          `ICMP redirect generation accompanied by forwarding through next-hop ${pbrNh}.`,
        ];
        const { options, correctOptionIds } = buildOptions(correctText, distractors);

        return {
          id: nextDynamicId('route-maps-pbr', 'route-map-deny'),
          certId: 'ccnp-enarsi',
          topicId: 'route-maps-pbr',
          sectionId,
          conceptTag: 'Route-Map Deny Fall-Back',
          isDynamic: true,
          scope: 'protocol-mechanics',
          format: 'cli-analysis',
          difficulty: 'Hard',
          prompt: `A packet matches ACL_BYPASS on inbound Gi0/0. The RIB has a route to the destination via ${ribNh}. How does the router forward the packet?`,
          cliSnippet: `route-map PBR_CORE deny ${seq1}\n match ip address ACL_BYPASS\nroute-map PBR_CORE permit ${seq2}\n set ip next-hop ${pbrNh}`,
          options,
          correctOptionIds,
          explanation: `In PBR, matching a "deny" clause (${seq1}) stops PBR policy processing immediately and hands the packet back to normal destination-based RIB/CEF routing (${ribNh}). It does NOT drop the packet.`,
          commandOrRfcRef: 'ip policy route-map (deny clause fallback)',
        };
      }

      const winner = hasExplicitRib ? ribNh : pbrNh;
      const correctText = hasExplicitRib
        ? `Forwarding via the explicit RIB route next-hop address ${ribNh}.`
        : `Forwarding via policy next-hop address ${pbrNh} triggered by default route presence.`;
      const distractors = [
        hasExplicitRib
          ? `Policy-based forwarding via next-hop ${pbrNh} overriding the routing table.`
          : `Forwarding via RIB next-hop ${ribNh} blocking default next-hop application.`,
        `Packet dropping caused by unresolvable local interface attachment for default next-hop.`,
        `Equal-cost load balancing split evenly between policy and routing table next-hops.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-maps-pbr', 'default-nh'),
        certId: 'ccnp-enarsi',
        topicId: 'route-maps-pbr',
        sectionId,
        conceptTag: 'Default Next-Hop vs RIB Default',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'scenario',
        difficulty: 'Exam-Level',
        prompt: `A packet matches sequence ${seq1} of an inbound PBR route-map with "set ip default next-hop ${pbrNh}". ${
          hasExplicitRib
            ? `The router has an explicit OSPF /24 route for the destination via ${ribNh}.`
            : `The router has NO specific route for the destination in its RIB—only a static 0.0.0.0/0 default route via ${ribNh}.`
        } Where is the packet forwarded?`,
        options,
        correctOptionIds,
        explanation: `"set ip default next-hop" checks the RIB first and applies ONLY if there is no explicit (non-0.0.0.0/0) route for the destination. Therefore it selects ${winner}.`,
        commandOrRfcRef: 'set ip default next-hop <ip>',
      };
    },
  },
];

// ===========================================================================
// 3. loop-prevention
// ===========================================================================
const loopTemplates: DynamicTemplate[] = [
  {
    variantKey: 'tag-filter-loop',
    sectionSlots: ['s5', 's6'],
    generate: (sectionId) => {
      const ospfTag = pick([110, 210, 310]);
      const eigrpTag = pick([170, 270, 370]);
      const missingPermit = Math.random() > 0.5;

      if (missingPermit) {
        const correctText = `All native untagged EIGRP prefixes are dropped by implicit deny statement.`;
        const distractors = [
          `Only routes matching specific tag value ${ospfTag} are filtered out from redistribution.`,
          `All EIGRP route prefixes enter OSPF successfully while retaining tag ${eigrpTag}.`,
          `Automatic tag stripping occurs during EIGRP-to-OSPF protocol redistribution.`,
        ];
        const { options, correctOptionIds } = buildOptions(correctText, distractors);

        return {
          id: nextDynamicId('loop-prevention', 'implicit-deny'),
          certId: 'ccnp-enarsi',
          topicId: 'loop-prevention',
          sectionId,
          conceptTag: 'Route-Map Implicit Deny Pitfall',
          isDynamic: true,
          scope: 'cli-commands',
          format: 'cli-analysis',
          difficulty: 'Exam-Level',
          prompt: `An engineer applies RM_E2O during EIGRP-to-OSPF redistribution to block routes tagged ${ospfTag}. After applying this config, what happens to native untagged EIGRP routes?`,
          cliSnippet: `route-map RM_E2O deny 10\n match tag ${ospfTag}\n!\nrouter ospf 1\n redistribute eigrp 100 subnets route-map RM_E2O`,
          options,
          correctOptionIds,
          explanation: `Every route-map terminates with an implicit "deny any". Without an explicit "route-map RM_E2O permit 20" (with optional "set tag ${eigrpTag}"), all untagged EIGRP routes are dropped.`,
          commandOrRfcRef: 'route-map <name> permit 20',
        };
      }

      const correctText = `Filter tag ${ospfTag} on EIGRP-to-OSPF and set tag ${ospfTag} on OSPF-to-EIGRP.`;
      const distractors = [
        `Filter tag ${eigrpTag} on OSPF-to-EIGRP without modifying EIGRP-to-OSPF parameters.`,
        `Enable interface split-horizon on all participating OSPF and EIGRP router links.`,
        `Configure identical redistribution seed metrics across both ASBR devices.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('loop-prevention', 'symmetric-tag'),
        certId: 'ccnp-enarsi',
        topicId: 'loop-prevention',
        sectionId,
        conceptTag: 'Symmetric Route-Tag Filtering',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `R1 and R2 perform mutual redistribution between OSPF and EIGRP. When R1 redistributes native OSPF prefix 10.50.0.0/24 into EIGRP, it sets tag ${ospfTag}. What must R2 configure to stop 10.50.0.0/24 from looping back into OSPF?`,
        options,
        correctOptionIds,
        explanation: `Tagging routes redistributed from OSPF into EIGRP with ${ospfTag} and denying tag ${ospfTag} in the EIGRP-to-OSPF route-map (followed by an explicit permit) prevents R2 from feeding OSPF routes back into OSPF.`,
        commandOrRfcRef: 'Symmetric Route-Tag Filtering',
      };
    },
  },
  {
    variantKey: 'ad-feedback-tuning',
    sectionSlots: ['s5', 's6'],
    generate: (sectionId) => {
      const extAd = pick([95, 105, 175, 185]);
      const fixed = extAd > 170;
      const correctText = fixed
        ? `R2 prefers direct EIGRP D EX path operating with administrative distance 170.`
        : `R2 prefers redistributed OSPF O E2 path operating with administrative distance ${extAd}.`;
      const distractors = [
        fixed
          ? `R2 continues routing via OSPF O E2 due to fixed EIGRP external AD limits.`
          : `R2 selects EIGRP D EX path because internal EIGRP administrative distance is 90.`,
        `OSPF terminates redistribution of D EX prefixes when distance configuration is applied.`,
        `R2 performs equal-cost load sharing between OSPF O E2 and EIGRP D EX paths.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('loop-prevention', 'ad-inversion'),
        certId: 'ccnp-enarsi',
        topicId: 'loop-prevention',
        sectionId,
        conceptTag: 'Redistribution AD Suboptimal Path',
        isDynamic: true,
        scope: 'cross-topic-interactions',
        format: 'scenario',
        difficulty: 'Exam-Level',
        prompt: `R1 and R2 mutually redistribute OSPF and EIGRP with route-tag loop prevention active. R3 injects external prefix 198.51.100.0/24 into EIGRP (D EX, AD 170). An engineer configures "distance ospf external ${extAd}" on R1 and R2. How does R2 route traffic to 198.51.100.0/24?`,
        options,
        correctOptionIds,
        explanation: `EIGRP external routes carry AD 170. Comparing AD ${extAd} (OSPF O E2) vs AD 170 (EIGRP D EX): ${fixed ? `${extAd} > 170, so native EIGRP D EX wins!` : `${extAd} < 170, so OSPF O E2 still overrides EIGRP D EX!`}`,
        commandOrRfcRef: 'distance ospf external <ad>',
      };
    },
  },
];

// ===========================================================================
// 4. route-redistribution
// ===========================================================================
const redistTemplates: DynamicTemplate[] = [
  {
    variantKey: 'ospf-subnets-check',
    sectionSlots: ['s2', 's6'],
    generate: (sectionId) => {
      const classB = `172.${randInt(16, 31)}.0.0/16`;
      const subnet24 = `10.${randInt(10, 90)}.${randInt(1, 90)}.0/24`;
      const hasSubnets = Math.random() > 0.45;

      const correctText = hasSubnets
        ? `Both prefix ${classB} and subnet ${subnet24} are injected into OSPF database.`
        : `Only classful major network ${classB} enters OSPF; subnet ${subnet24} is skipped.`;
      const distractors = [
        hasSubnets
          ? `Only network ${classB} enters OSPF because classless subnets are restricted.`
          : `Both prefix ${classB} and subnet ${subnet24} enter OSPF as Type-3 summaries.`,
        `Neither route enters OSPF because an explicit seed metric statement is missing.`,
        `Only subnet ${subnet24} enters OSPF while network ${classB} is summarized to /8.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-redistribution', 'subnets-kw'),
        certId: 'ccnp-enarsi',
        topicId: 'route-redistribution',
        sectionId,
        conceptTag: 'OSPF Redistribution Subnets Keyword',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Standard',
        prompt: `EIGRP AS 100 holds ${classB} and ${subnet24} in R1's RIB. Examine R1's OSPF configuration—which prefix(es) are redistributed into OSPF?`,
        cliSnippet: `router ospf 1\n redistribute eigrp 100${hasSubnets ? ' subnets' : ''} metric-type 2`,
        options,
        correctOptionIds,
        explanation: `In IOS-XE, "redistribute <proto>" under OSPF without "subnets" redistributes only classful major networks (${classB}). ${hasSubnets ? 'Here "subnets" IS configured, so both routes redistribute.' : 'Here "subnets" is omitted, so 10.x.x.0/24 is ignored.'}`,
        commandOrRfcRef: 'redistribute eigrp <as> subnets',
      };
    },
  },
  {
    variantKey: 'ospf-e1-vs-e2',
    sectionSlots: ['s2'],
    generate: (sectionId) => {
      const e1Ext = randInt(25, 50);
      const e1Int = randInt(10, 30);
      const e2Ext = randInt(5, 15);
      const e2Int = randInt(1, 5);
      const sameTypeE2 = Math.random() > 0.5;

      if (sameTypeE2) {
        const tieExt = 20;
        const costA = randInt(15, 40);
        const costB = randInt(2, 10);
        const correctText = `ASBR-B, selected via lowest internal OSPF forward metric cost ${costB}.`;
        const distractors = [
          `ASBR-A, selected via higher internal OSPF forward metric cost ${costA}.`,
          `Both ASBR paths installed via ECMP because E2 routes ignore internal cost.`,
          `ASBR-A, selected via lowest advertising router ID numerical value.`,
        ];
        const { options, correctOptionIds } = buildOptions(correctText, distractors);

        return {
          id: nextDynamicId('route-redistribution', 'e2-tie'),
          certId: 'ccnp-enarsi',
          topicId: 'route-redistribution',
          sectionId,
          conceptTag: 'OSPF E1 vs E2 & Forward Address',
          isDynamic: true,
          scope: 'protocol-mechanics',
          format: 'single-choice',
          difficulty: 'Exam-Level',
          prompt: `R1 receives 198.51.100.0/24 from two ASBRs, both advertising it as OSPF E2 with external metric ${tieExt}. R1's internal OSPF cost to ASBR-A is ${costA}, and to ASBR-B is ${costB}. Which ASBR does R1 select?`,
          options,
          correctOptionIds,
          explanation: `When multiple E2 routes share the identical external metric (${tieExt}), OSPF compares the internal forward-metric (cost to the ASBR/Forwarding Address) and picks the lowest (${costB} < ${costA}).`,
          commandOrRfcRef: 'RFC 2328 Section 16.4 (OSPF E2 Tie-Breaker)',
        };
      }

      const correctText = `ASBR-1 as External Type-1 with combined total metric ${e1Ext + e1Int}.`;
      const distractors = [
        `ASBR-2 as External Type-2 with external metric ${e2Ext} overriding Type-1.`,
        `ASBR-2 as External Type-2 with total calculated metric ${e2Ext + e2Int}.`,
        `Both ASBR-1 and ASBR-2 routes entered into RIB for unequal-cost sharing.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-redistribution', 'e1-beats-e2'),
        certId: 'ccnp-enarsi',
        topicId: 'route-redistribution',
        sectionId,
        conceptTag: 'OSPF E1 vs E2 & Forward Address',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `R1 learns 203.0.113.0/24 from ASBR-1 as O E1 (external metric ${e1Ext}, internal ASBR cost ${e1Int}) and from ASBR-2 as O E2 (external metric ${e2Ext}, internal ASBR cost ${e2Int}). Which route is installed in R1's RIB?`,
        options,
        correctOptionIds,
        explanation: `Per RFC 2328 path-selection hierarchy (O > O IA > E1 > E2), OSPF External Type-1 (E1) ALWAYS beats External Type-2 (E2) even when the E2 route has a smaller numeric metric.`,
        commandOrRfcRef: 'RFC 2328 (OSPF Path Selection Order)',
      };
    },
  },
];

// ===========================================================================
// 5. route-summarization
// ===========================================================================
const summarizationTemplates: DynamicTemplate[] = [
  {
    variantKey: 'summary-mask-calc',
    sectionSlots: ['s1', 's2', 's3'],
    generate: (sectionId) => {
      const blocks = [
        { start: 16, count: 4, mask: '255.255.252.0', cidr: 22, wrongMask: '255.255.248.0' },
        { start: 32, count: 4, mask: '255.255.252.0', cidr: 22, wrongMask: '255.255.254.0' },
        { start: 40, count: 8, mask: '255.255.248.0', cidr: 21, wrongMask: '255.255.252.0' },
        { start: 64, count: 8, mask: '255.255.248.0', cidr: 21, wrongMask: '255.255.240.0' },
        { start: 96, count: 16, mask: '255.255.240.0', cidr: 20, wrongMask: '255.255.248.0' },
      ];
      const b = pick(blocks);
      const oct2 = randInt(16, 31);
      const useEigrp = Math.random() > 0.4;
      const ad = useEigrp ? 5 : 110;
      const proto = useEigrp ? 'EIGRP' : 'OSPF';
      const endOct3 = b.start + b.count - 1;

      const correctText = `Prefix 172.${oct2}.${b.start}.0 ${b.mask} (/${b.cidr}) with local Null0 route administrative distance ${ad}.`;
      const distractors = [
        `Prefix 172.${oct2}.${b.start}.0 ${b.wrongMask} with local Null0 route administrative distance ${ad}.`,
        `Prefix 172.${oct2}.${b.start}.0 ${b.mask} (/${b.cidr}) installed without Null0 discard route.`,
        `Prefix 172.${oct2}.${b.start}.0 ${b.mask} (/${b.cidr}) with local Null0 route administrative distance ${useEigrp ? 90 : 5}.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-summarization', 'mask-null0'),
        certId: 'ccnp-enarsi',
        topicId: 'route-summarization',
        sectionId,
        conceptTag: 'Contiguous Block Summary Mask',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `An engineer configures ${proto} manual summarization for the ${b.count} contiguous subnets 172.${oct2}.${b.start}.0/24 through 172.${oct2}.${endOct3}.0/24. Which exact summary prefix/mask and Null0 AD result?`,
        options,
        correctOptionIds,
        explanation: `${b.count} contiguous /24 networks starting at ${b.start} span a block of size ${b.count} (/${b.cidr} = ${b.mask}). ${proto} installs a local Null0 discard route with default AD ${ad}.`,
        commandOrRfcRef: useEigrp ? 'ip summary-address eigrp (AD 5)' : 'OSPF summary Null0 (AD 110)',
      };
    },
  },
  {
    variantKey: 'null0-blackhole',
    sectionSlots: ['s2', 's5'],
    generate: (sectionId) => {
      const oct2 = randInt(20, 60);
      const remoteOct3 = randInt(100, 150);
      const remoteAd = pick([20, 110]);
      const remoteProto = remoteAd === 20 ? 'eBGP' : 'OSPF';

      const correctText = `Local EIGRP Null0 summary route with AD 5 preempts remote ${remoteProto} /16 route with AD ${remoteAd}.`;
      const distractors = [
        `Remote ${remoteProto} route with AD ${remoteAd} preempts EIGRP Null0 default administrative distance 255.`,
        `Equal-cost multi-path load balancing occurs between remote ${remoteProto} and local Null0 entries.`,
        `Local Null0 summary route is suppressed whenever active remote ${remoteProto} peer advertises matching /16.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('route-summarization', 'null0-ad5'),
        certId: 'ccnp-enarsi',
        topicId: 'route-summarization',
        sectionId,
        conceptTag: 'EIGRP Summary Null0 AD 5 Trap',
        isDynamic: true,
        scope: 'cross-topic-interactions',
        format: 'scenario',
        difficulty: 'Exam-Level',
        prompt: `R1 summarizes local subnets 10.${oct2}.0.0/24 and 10.${oct2}.1.0/24 using an overly broad "ip summary-address eigrp 100 10.${oct2}.0.0 255.255.0.0". R1 also receives 10.${oct2}.0.0/16 from ${remoteProto} (AD ${remoteAd}) for remote branch 10.${oct2}.${remoteOct3}.0/24. What happens to packets destined to 10.${oct2}.${remoteOct3}.10?`,
        options,
        correctOptionIds,
        explanation: `EIGRP interface summaries auto-install a Null0 route with default AD 5. Since AD 5 < ${remoteProto} AD ${remoteAd}, R1 overwrites the ${remoteProto} 10.${oct2}.0.0/16 route with Null0 and drops remote branch traffic!`,
        commandOrRfcRef: 'ip summary-address eigrp <as> <prefix> <mask> [<ad>]',
      };
    },
  },
];
// ===========================================================================
// 6. eigrp-advanced
// ===========================================================================
const eigrpTemplates: DynamicTemplate[] = [
  {
    variantKey: 'dual-variance',
    sectionSlots: ['s4', 's6'],
    generate: (sectionId) => {
      const baseFd = pick([25600, 28160, 30720, 40960]);
      const rd1 = baseFd - 5120;
      const variance = pick([2, 3]);

      // Path 2 fails FC: RD == baseFd (or baseFd + 2560)
      const rd2 = baseFd + (Math.random() > 0.5 ? 0 : 2560);
      const fd2 = baseFd + 5120; // well under variance * baseFd, but fails FC!

      // Path 3 passes FC: RD < baseFd; toggle whether FD3 <= variance * baseFd
      const fsWithinVariance = Math.random() > 0.35;
      const rd3 = baseFd - 2560;
      const fd3 = fsWithinVariance
        ? baseFd * variance - 2560
        : baseFd * variance + 5120;

      const nh1 = '10.1.12.2';
      const nh2 = '10.1.13.3';
      const nh3 = '10.1.14.4';

      const correctText = fsWithinVariance
        ? `${nh1} and ${nh3} only`
        : `${nh1} only`;

      const distractors = [
        `All three (${nh1}, ${nh2}, and ${nh3})`,
        `${nh1} and ${nh2} only`,
        fsWithinVariance
          ? `${nh1} and ${nh3} with metric aggregation enabled across unequal cost paths`
          : `${nh1} and ${nh3} only`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('eigrp-advanced', 'dual-variance'),
        certId: 'ccnp-enarsi',
        topicId: 'eigrp-advanced',
        sectionId,
        conceptTag: 'EIGRP Variance Load Balancing',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Exam-Level',
        prompt: `With variance configured under EIGRP AS 100, analyze the topology table entries for prefix 10.99.0.0/24 to identify which specific next-hop addresses are installed into the IP routing table.`,
        cliSnippet: `R1# show ip eigrp topology 10.99.0.0/24\n  State is Passive, 1 Successor(s), FD is ${baseFd}\n  ${nh1} (Gi0/1): Composite metric is (${baseFd}/${rd1})\n  ${nh2} (Gi0/2): Composite metric is (${fd2}/${rd2})\n  ${nh3} (Gi0/3): Composite metric is (${fd3}/${rd3})`,
        options,
        correctOptionIds,
        explanation: `Variance (${variance} x ${baseFd} = ${variance * baseFd}) ONLY considers the Successor (${nh1}) plus qualified Feasible Successors (RD < ${baseFd}). ${nh2} has RD ${rd2} >= ${baseFd} so it fails DUAL's Feasibility Condition. ${nh3} has RD ${rd3} < ${baseFd} (FS), and its FD ${fd3} is ${fsWithinVariance ? `<= ${variance * baseFd} (included)` : `> ${variance * baseFd} (excluded)`}.`,
        commandOrRfcRef: 'variance <multiplier> / RFC 7868 DUAL',
      };
    },
  },
  {
    variantKey: 'sia-timers',
    sectionSlots: ['s4', 's6'],
    generate: (sectionId) => {
      const activeMins = pick([2, 4, 6, 8]);
      const activeSecs = activeMins * 60;
      const siaQuerySecs = activeSecs / 2;

      const correctText = `SIA-Query at ${siaQuerySecs}s; neighbor reset at ${activeSecs}s`;
      const distractors = [
        `SIA-Query at 90s; neighbor reset at 180s regardless of active-time configuration`,
        `SIA-Query at ${activeSecs}s; neighbor reset at ${activeSecs * 2}s using exponential backoff`,
        `SIA-Query at ${siaQuerySecs / 2}s; neighbor reset at ${siaQuerySecs}s with fast convergence`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('eigrp-advanced', 'sia-timers'),
        certId: 'ccnp-enarsi',
        topicId: 'eigrp-advanced',
        sectionId,
        conceptTag: 'EIGRP SIA-Query Timers',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `An engineer configures timers active-time under EIGRP AS 100. When a route enters the active state and an adjacent router fails to respond, determine the precise elapsed time intervals for the first SIA-Query transmission and subsequent adjacency teardown.`,
        options,
        correctOptionIds,
        explanation: `EIGRP sends an SIA-Query at half the Active timer (${activeMins} min = ${activeSecs}s -> midpoint ${siaQuerySecs}s). Without an SIA-Reply, the neighbor relationship is reset when the full ${activeSecs}-second Active timer expires.`,
        commandOrRfcRef: 'timers active-time <minutes>',
      };
    },
  },
];

// ===========================================================================
// 7. ospf-advanced
// ===========================================================================
const ospfTemplates: DynamicTemplate[] = [
  {
    variantKey: 'ospf-ref-bw-cost',
    sectionSlots: ['s6'],
    generate: (sectionId) => {
      const refBw = pick([10000, 40000, 100000, 400000]);
      const link = pick([
        { label: '100 Mbps FastEthernet', bw: 100 },
        { label: '1 Gbps GigabitEthernet', bw: 1000 },
        { label: '10 Gbps TenGigabitEthernet', bw: 10000 },
        { label: '40 Gbps FortyGigabitEthernet', bw: 40000 },
      ]);
      const cost = Math.max(1, Math.floor(refBw / link.bw));
      const candidateWrongs = [
        Math.max(1, Math.floor((refBw * 10) / link.bw)),
        cost === 1 ? 10 : Math.max(1, Math.floor(cost / 10)),
        Math.max(1, Math.floor(100 / link.bw)),
        cost * 4,
        cost + 10,
        100,
        1000,
      ];
      const wrongNums: number[] = [];
      for (const n of candidateWrongs) {
        if (n !== cost && !wrongNums.includes(n)) {
          wrongNums.push(n);
          if (wrongNums.length === 3) break;
        }
      }

      const correctText = `OSPF interface cost value calculated as ${cost}`;
      const distractors = wrongNums.map((n) => `OSPF interface cost value calculated as ${n}`);
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ospf-advanced', 'ref-bw'),
        certId: 'ccnp-enarsi',
        topicId: 'ospf-advanced',
        sectionId,
        conceptTag: 'OSPF Reference Bandwidth Tuning',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Router R1 has an explicit auto-cost reference-bandwidth command configured under router ospf process configuration. Calculate the resulting OSPF interface cost assigned to the specified high-speed link type.`,
        options,
        correctOptionIds,
        explanation: `OSPF interface cost = floor(reference-bandwidth / interface-bandwidth), with a minimum of 1. Here ${refBw} Mbps / ${link.bw} Mbps = ${refBw / link.bw} -> cost ${cost}.`,
        commandOrRfcRef: 'auto-cost reference-bandwidth <mbps>',
      };
    },
  },
  {
    variantKey: 'ospf-special-areas',
    sectionSlots: ['s5', 's6'],
    generate: (sectionId) => {
      const areas = [
        {
          name: 'Stub Area ("area 10 stub")',
          blocksT3: false,
          blocksT4T5: true,
          allowsT7: false,
          defaultType: 'Type-3 Summary (0.0.0.0/0)',
        },
        {
          name: 'Totally Stubby Area ("area 10 stub no-summary")',
          blocksT3: true,
          blocksT4T5: true,
          allowsT7: false,
          defaultType: 'Type-3 Summary (0.0.0.0/0)',
        },
        {
          name: 'NSSA ("area 10 nssa")',
          blocksT3: false,
          blocksT4T5: true,
          allowsT7: true,
          defaultType: 'none by default (unless default-information-originate adds Type-7)',
        },
        {
          name: 'Totally NSSA ("area 10 nssa no-summary")',
          blocksT3: true,
          blocksT4T5: true,
          allowsT7: true,
          defaultType: 'Type-3 Summary (0.0.0.0/0)',
        },
      ];
      const area = pick(areas);
      const lsaTest = pick([
        { label: 'Type-3 Inter-Area Summary LSAs (non-default prefixes)', allowed: !area.blocksT3 },
        { label: 'Type-5 External LSAs from an Area 0 ASBR', allowed: !area.blocksT4T5 },
        { label: 'Type-7 NSSA External LSAs from an internal ASBR', allowed: area.allowsT7 },
      ]);

      const correctText = lsaTest.allowed
        ? `Permitted inside Area 10 with default ABR summarization rules`
        : `Blocked from propagation into Area 10 via standard ABR filtering`;
      const distractors = [
        lsaTest.allowed
          ? `Blocked from propagation into Area 10 via standard ABR filtering`
          : `Permitted inside Area 10 with default ABR summarization rules`,
        `Converted automatically into Type-1 Router LSAs by the local area border router`,
        `Dropped unless a specialized OSPF Virtual Link traverses through transit Area 10`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ospf-advanced', 'special-area'),
        certId: 'ccnp-enarsi',
        topicId: 'ospf-advanced',
        sectionId,
        conceptTag: 'OSPF Stub vs NSSA Area Types',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `An OSPF area is provisioned with specialized stub and NSSA parameters. Evaluate how specific link-state advertisement categories are processed and filtered according to RFC specifications.`,
        options,
        correctOptionIds,
        explanation: `${area.name}: Type-3 non-default LSAs are ${area.blocksT3 ? 'blocked' : 'permitted'}, Type-4/Type-5 LSAs are always blocked, and Type-7 LSAs are ${area.allowsT7 ? 'permitted' : 'not supported'}.`,
        commandOrRfcRef: 'RFC 2328 / RFC 3101 (OSPF Area Types)',
      };
    },
  },
  {
    variantKey: 'ospf-hello-mismatch',
    sectionSlots: ['s2', 's8'],
    generate: (sectionId) => {
      const h1 = pick([5, 10, 30]);
      const d1 = h1 * 4;
      const match = Math.random() > 0.6;
      const h2 = match ? h1 : h1 === 10 ? 5 : 10;
      const d2 = h2 * 4;

      const correctText = match
        ? `Adjacency reaches FULL state as Hello and Dead timer parameters match`
        : `Adjacency fails to initialize, remaining in DOWN state due to timer mismatch`;
      const distractors = [
        match
          ? `Adjacency remains stuck in EXSTART state during database descriptor exchange`
          : `Adjacency successfully establishes using the slower timer interval parameter`,
        `Routers establish 2-WAY bidirectional communication pending MTU verification`,
        `OSPF dynamically negotiates compatible timer intervals via database packets`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ospf-advanced', 'hello-timer'),
        certId: 'ccnp-enarsi',
        topicId: 'ospf-advanced',
        sectionId,
        conceptTag: 'OSPF Adjacency & Network Mismatch',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Two routers share a broadcast network segment with identical subnet masks and MTU configurations. Analyze the impact of differing Hello and Dead timer configurations on neighbor adjacency formation.`,
        options,
        correctOptionIds,
        explanation: `Unlike EIGRP (which allows mismatched Hello/Hold timers), OSPF embeds Hello and Dead intervals in Hello packets and rejects neighbors with any mismatch.`,
        commandOrRfcRef: 'RFC 2328 (OSPF Hello Timer Check)',
      };
    },
  },
];

// ===========================================================================
// 8. bgp-advanced
// ===========================================================================
const bgpTemplates: DynamicTemplate[] = [
  {
    variantKey: 'bgp-best-path',
    sectionSlots: ['s5'],
    generate: (sectionId) => {
      const decidingStep = pick([
        'weight',
        'local-pref',
        'as-path',
        'origin',
        'med',
        'ebgp-vs-ibgp',
      ] as const);

      const p1Wins = Math.random() > 0.5;
      const p1 = {
        weight: 0,
        lp: 100,
        asPath: '65010 65200',
        origin: 'IGP',
        med: 50,
        type: 'external',
        igpMetric: 20,
      };
      const p2 = {
        weight: 0,
        lp: 100,
        asPath: '65010 65200',
        origin: 'IGP',
        med: 50,
        type: 'external',
        igpMetric: 20,
      };

      let reason = '';
      if (decidingStep === 'weight') {
        p1.weight = p1Wins ? 200 : 50;
        p2.weight = p1Wins ? 50 : 200;
        p1.lp = p1Wins ? 100 : 300;
        p2.lp = p1Wins ? 300 : 100;
        reason = `Highest Weight (${p1Wins ? p1.weight : p2.weight} > ${p1Wins ? p2.weight : p1.weight}) takes precedence over Local Preference`;
      } else if (decidingStep === 'local-pref') {
        p1.lp = p1Wins ? 250 : 100;
        p2.lp = p1Wins ? 100 : 250;
        p1.asPath = p1Wins ? '65010 65020 65200' : '65200';
        p2.asPath = p1Wins ? '65200' : '65010 65020 65200';
        reason = `Highest Local Preference (${p1Wins ? p1.lp : p2.lp} > ${p1Wins ? p2.lp : p1.lp}) is evaluated prior to AS_PATH`;
      } else if (decidingStep === 'as-path') {
        p1.asPath = p1Wins ? '65200' : '65010 65030 65200';
        p2.asPath = p1Wins ? '65010 65030 65200' : '65200';
        p1.origin = p1Wins ? 'incomplete' : 'IGP';
        p2.origin = p1Wins ? 'IGP' : 'incomplete';
        reason = `Shortest AS_PATH length breaks the tie before Origin code evaluation`;
      } else if (decidingStep === 'origin') {
        p1.origin = p1Wins ? 'IGP' : 'incomplete';
        p2.origin = p1Wins ? 'incomplete' : 'IGP';
        p1.med = p1Wins ? 500 : 10;
        p2.med = p1Wins ? 10 : 500;
        reason = `Lowest Origin attribute (IGP preferred over incomplete) is evaluated at step 5`;
      } else if (decidingStep === 'med') {
        p1.med = p1Wins ? 10 : 150;
        p2.med = p1Wins ? 150 : 10;
        p1.type = p1Wins ? 'internal' : 'external';
        p2.type = p1Wins ? 'external' : 'internal';
        reason = `Lowest MED attribute from the same neighboring autonomous system breaks the tie`;
      } else {
        p1.type = p1Wins ? 'external' : 'internal';
        p2.type = p1Wins ? 'internal' : 'external';
        p1.igpMetric = p1Wins ? 80 : 5;
        p2.igpMetric = p1Wins ? 5 : 80;
        reason = `eBGP path selection takes precedence over iBGP learned routes prior to IGP metric comparison`;
      }

      const winnerLabel = p1Wins ? 'Path #1' : 'Path #2';
      const loserLabel = p1Wins ? 'Path #2' : 'Path #1';
      const correctText = `${winnerLabel} is selected because ${reason}`;
      const distractors = [
        `${loserLabel} is selected because it succeeds on a higher-priority attribute evaluated earlier`,
        `${loserLabel} is selected because Cisco BGP evaluates IGP next-hop metric before attribute comparison`,
        `Both paths are installed concurrently into the routing table without multipath configuration`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      const cliSnippet = `R1# show bgp ipv4 unicast 198.51.100.0/24\n  Path #1: ${p1.asPath}\n    192.0.2.1 (metric ${p1.igpMetric}), Origin ${p1.origin}, metric ${p1.med}, localpref ${p1.lp}, weight ${p1.weight}, valid, ${p1.type}\n  Path #2: ${p2.asPath}\n    10.0.0.2 (metric ${p2.igpMetric}), Origin ${p2.origin}, metric ${p2.med}, localpref ${p2.lp}, weight ${p2.weight}, valid, ${p2.type}`;

      return {
        id: nextDynamicId('bgp-advanced', 'best-path'),
        certId: 'ccnp-enarsi',
        topicId: 'bgp-advanced',
        sectionId,
        conceptTag: 'BGP Best-Path Attribute Order',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Exam-Level',
        prompt: `Examine the BGP path information table for prefix 198.51.100.0/24 on router R1. Determine which candidate path wins best-path selection according to standard path selection rules.`,
        cliSnippet,
        options,
        correctOptionIds,
        explanation: `Following Cisco BGP order (Weight -> Local-Pref -> Local-Orig -> AS_PATH -> Origin -> MED -> eBGP/iBGP -> IGP metric): ${winnerLabel} wins because ${reason}.`,
        commandOrRfcRef: 'Cisco BGP Best-Path Selection Algorithm',
      };
    },
  },
  {
    variantKey: 'bgp-rr-rules',
    sectionSlots: ['s6'],
    generate: (sectionId) => {
      const scenarios = [
        {
          from: 'an RR Client',
          to: 'other RR Clients AND Non-Client iBGP peers',
          reflected: true,
          detail: 'appends ORIGINATOR_ID and prepends its CLUSTER_ID to CLUSTER_LIST',
        },
        {
          from: 'a Non-Client iBGP peer',
          to: 'another Non-Client iBGP peer',
          reflected: false,
          detail: 'blocks reflection between non-client peers per standard iBGP split-horizon rules',
        },
        {
          from: 'a Non-Client iBGP peer',
          to: 'an RR Client',
          reflected: true,
          detail: 'reflects route to clients attaching appropriate ORIGINATOR_ID and CLUSTER_LIST attributes',
        },
      ];
      const sc = pick(scenarios);
      const correctText = sc.reflected
        ? `Route is reflected while ${sc.detail}`
        : `Route is suppressed as the route reflector ${sc.detail}`;

      const distractors = [
        sc.reflected
          ? `Route is suppressed as route reflectors block all inter-client path advertisements`
          : `Route is reflected to all peers regardless of client status or peering type`,
        `Route is reflected with the route reflector autonomous system identifier prepended to the path`,
        `Route is reflected only when explicit next-hop-self modification is enabled on the peering session`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('bgp-advanced', 'rr-rules'),
        certId: 'ccnp-enarsi',
        topicId: 'bgp-advanced',
        sectionId,
        conceptTag: 'BGP RR Loop Prevention',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `An internal BGP route reflector receives a valid path advertisement from a specific peering category. Determine the exact forwarding behavior applied when advertising this path to destination peers.`,
        options,
        correctOptionIds,
        explanation: `Per RFC 4456, an RR reflects Client->All and Non-Client->Client (attaching ORIGINATOR_ID and CLUSTER_LIST), while Non-Client->Non-Client is blocked.`,
        commandOrRfcRef: 'RFC 4456 (BGP Route Reflection)',
      };
    },
  },
];

// ===========================================================================
// 9. vrf-lite
// ===========================================================================
const vrfTemplates: DynamicTemplate[] = [
  {
    variantKey: 'vrf-rt-leak',
    sectionSlots: ['s4', 's5'],
    generate: (sectionId) => {
      const rtExp = randInt(100, 199);
      const matches = Math.random() > 0.5;
      const rtImp = matches ? rtExp : rtExp + 100;
      const prefix = `10.${randInt(50, 99)}.0.0/24`;

      const correctText = matches
        ? `Imported successfully as route target export matches VRF_DEST import configuration`
        : `Rejected by import policy as configured route target values do not match`;
      const distractors = [
        matches
          ? `Rejected due to autonomous system number conflict within local routing instances`
          : `Imported automatically because both virtual routing instances reside on the same hardware device`,
        `Imported only when global capability vrf-lite is explicitly enabled under router configuration`,
        `Rejected because route target attributes require direct mapping to route distinguisher values`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('vrf-lite', 'rt-leak'),
        certId: 'ccnp-enarsi',
        topicId: 'vrf-lite',
        sectionId,
        conceptTag: 'VRF Route Target Import-Map',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `Multi-protocol BGP route leaking is configured on router R1 between distinct virtual routing instances. Determine whether prefix advertisement reaches the destination VRF routing table.`,
        cliSnippet: `vrf definition VRF_SRC\n rd 65000:1\n address-family ipv4\n  route-target export 65000:${rtExp}\n!\nvrf definition VRF_DEST\n rd 65000:2\n address-family ipv4\n  route-target import 65000:${rtImp}`,
        options,
        correctOptionIds,
        explanation: `VRF route leaking via MP-BGP matches VRF_SRC's exported Route Target (65000:${rtExp}) against VRF_DEST's imported Route Target (65000:${rtImp}).`,
        commandOrRfcRef: 'route-target export / import',
      };
    },
  },
  {
    variantKey: 'vrf-interface-ip',
    sectionSlots: ['s1'],
    generate: (sectionId) => {
      const vrfName = pick(['VRF_FINANCE', 'VRF_PCI', 'VRF_CORP', 'VRF_IOT']);
      const ip = `10.${randInt(10, 90)}.1.1`;
      const correctText = `Cisco IOS-XE automatically purges interface IP address configuration upon VRF assignment`;
      const distractors = [
        `Interface IP address configuration is retained and automatically migrated to the target routing table`,
        `Interface maintains global IP addressing while simultaneously participating in VRF routing instances`,
        `Command execution is rejected by the parser until an explicit route distinguisher is provisioned`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('vrf-lite', 'vrf-ip-clear'),
        certId: 'ccnp-enarsi',
        topicId: 'vrf-lite',
        sectionId,
        conceptTag: 'VRF Forwarding & Multi-AF Behavior',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `An interface features active IPv4 address configuration within the global routing table. Describe the immediate operational effect of applying the vrf forwarding command to this interface.`,
        options,
        correctOptionIds,
        explanation: `Applying "vrf forwarding <name>" clears existing IPv4/IPv6 addresses from the interface to prevent accidental cross-table IP leaking.`,
        commandOrRfcRef: 'vrf forwarding <name>',
      };
    },
  },
];
// ===========================================================================
// 10. mpls-operations
// ===========================================================================
const mplsTemplates: DynamicTemplate[] = [
  {
    variantKey: 'lfib-action',
    sectionSlots: ['s2', 's5'],
    generate: (sectionId) => {
      const inLabel = randInt(200, 499);
      const outLabel = randInt(500, 899);
      const fec = `10.0.0.${randInt(4, 19)}/32`;
      const mode = pick(['swap', 'php', 'nolabel'] as const);

      const outCol = mode === 'swap' ? String(outLabel) : mode === 'php' ? 'Pop Label' : 'No Label';
      const correctText =
        mode === 'swap'
          ? `Swaps incoming label ${inLabel} with outgoing label ${outLabel} and forwards the frame out Gi0/1.`
          : mode === 'php'
            ? `Pops top label ${inLabel} from the stack and forwards the resulting packet out Gi0/1.`
            : `Unlabels the packet due to missing adjacency binding and forwards via standard IP destination lookup.`;

      const distractors = [
        mode === 'swap'
          ? `Pops top label ${inLabel} and performs a secondary Layer 3 IP forwarding table lookup.`
          : `Swaps incoming label ${inLabel} with reserved label 0 (Explicit Null) before egress forwarding.`,
        mode === 'nolabel'
          ? `Performs standard Penultimate Hop Popping via advertised Implicit Null label binding.`
          : `Pushes new label ${inLabel} onto the incoming unlabeled packet and updates the LFIB table.`,
        `Drops the packet entirely because incoming MPLS labels below 1000 are administratively restricted.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('mpls-operations', 'lfib-op'),
        certId: 'ccnp-enarsi',
        topicId: 'mpls-operations',
        sectionId,
        conceptTag: 'LFIB Pop Label vs No Label',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `Inspect the LFIB entry on router P1 for FEC ${fec}. What action does P1 take when a packet arrives with top MPLS label ${inLabel}?`,
        cliSnippet: `P1# show mpls forwarding-table ${fec}\nLocal  Outgoing    Prefix       Outgoing  Next Hop\n${inLabel}    ${outCol.padEnd(10)}  ${fec}  Gi0/1     10.1.12.2`,
        options,
        correctOptionIds,
        explanation: `In IOS-XE LFIB: a numeric Outgoing Label (${outLabel}) means Swap; "Pop Label" means Implicit Null PHP (pop top label); "No Label" means missing LDP binding from the IGP next hop.`,
        commandOrRfcRef: 'show mpls forwarding-table',
      };
    },
  },
  {
    variantKey: 'explicit-vs-implicit-null',
    sectionSlots: ['s1', 's2'],
    generate: (sectionId) => {
      const explicitNull = Math.random() > 0.5;
      const correctText = explicitNull
        ? `Explicit Null (label 0), causing the penultimate P router to swap the label rather than pop it.`
        : `Implicit Null (label 3), causing the penultimate P router to pop the outer transport label prior to egress forwarding.`;
      const distractors = [
        explicitNull
          ? `Implicit Null (label 3), causing the penultimate P router to pop the outer transport label prior to egress forwarding.`
          : `Explicit Null (label 0), causing the penultimate P router to swap the label rather than pop it.`,
        `Router Alert (label 1), causing every upstream P router to punt the packet directly to the control plane CPU.`,
        `Reserved Label 15, utilized exclusively by LDP for end-to-end QoS preservation and DiffServ mapping.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('mpls-operations', 'null-label'),
        certId: 'ccnp-enarsi',
        topicId: 'mpls-operations',
        sectionId,
        conceptTag: 'MPLS Explicit vs Implicit Null',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Exam-Level',
        prompt: `An egress PE router participates in LDP label distribution. Which reserved label value does it advertise to its upstream penultimate P router, and what is the resulting transport label behavior?`,
        options,
        correctOptionIds,
        explanation: `Default IOS-XE advertises Implicit Null (label 3 -> PHP pops the label). Enabling "mpls ldp explicit-null" advertises Explicit Null (label 0 -> swaps to 0, preserving the shim header's 3-bit TC/EXP field).`,
        commandOrRfcRef: 'RFC 3032 (Labels 0 and 3) / mpls ldp explicit-null',
      };
    },
  },
];

// ===========================================================================
// 11. mpls-l3vpn
// ===========================================================================
const l3vpnTemplates: DynamicTemplate[] = [
  {
    variantKey: 'two-label-stack',
    sectionSlots: ['s4'],
    generate: (sectionId) => {
      const t1 = randInt(201, 399);
      const t2 = randInt(401, 599);
      const vpnLabel = randInt(601, 950);

      const correctText = `Only the inner MP-BGP VPN label [${vpnLabel}] with Bottom-of-Stack bit set to 1.`;
      const distractors = [
        `Two-label stack containing outer transport label ${t2} and inner VPN label [${vpnLabel}].`,
        `Two-label stack containing outer LDP label ${t1} and inner MP-BGP VPN label [${vpnLabel}].`,
        `Unlabeled IPv4 packet because P2 strips all MPLS header encapsulations prior to egress.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('mpls-l3vpn', 'label-stack'),
        certId: 'ccnp-enarsi',
        topicId: 'mpls-l3vpn',
        sectionId,
        conceptTag: 'MPLS L3VPN Two-Label Stack',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Exam-Level',
        prompt: `In MPLS L3VPN path CE1 -> PE1 -> P1 -> P2 -> PE2 -> CE2: PE1 pushes outer LDP transport label ${t1} and inner MP-BGP VPN label ${vpnLabel}. P1 swaps ${t1} to ${t2}. P2 sees Implicit Null (Pop Label) from PE2. What MPLS label stack leaves P2 toward PE2?`,
        options,
        correctOptionIds,
        explanation: `P2 performs Penultimate Hop Popping on the outer transport label (${t2}), leaving only the inner MP-BGP VPN label (${vpnLabel}) with Bottom-of-Stack bit S=1 so PE2 identifies the destination VRF.`,
        commandOrRfcRef: 'RFC 4364 (MPLS L3VPN Label Stack)',
      };
    },
  },
  {
    variantKey: 'rd-vs-rt',
    sectionSlots: ['s1', 's2'],
    generate: (sectionId) => {
      const subnet = `10.${randInt(10, 99)}.1.0/24`;
      const rdA = `65000:${randInt(100, 199)}`;
      const rdB = `65000:${randInt(200, 299)}`;
      const rtA = `65000:${randInt(10, 49)}`;

      const correctText = `The RD ensures global VPNv4 NLRI uniqueness in MP-BGP, while the RT controls inter-VRF route import and export policies.`;
      const distractors = [
        `The RT ensures global VPNv4 NLRI uniqueness in MP-BGP, while the RD controls inter-VRF route import and export policies.`,
        `Both RD and RT are inserted directly as data-plane shim header labels by core P routers during transit.`,
        `Two distinct VRFs sharing overlapping IP subnets must utilize identical RD values to prevent route dropping.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('mpls-l3vpn', 'rd-rt'),
        certId: 'ccnp-enarsi',
        topicId: 'mpls-l3vpn',
        sectionId,
        conceptTag: 'Route Distinguisher vs Route Target',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Customer A (RD ${rdA}, RT ${rtA}) and Customer B (RD ${rdB}) both use ${subnet} across an MPLS L3VPN backbone. How do RD and RT interact?`,
        options,
        correctOptionIds,
        explanation: `The 64-bit Route Distinguisher (RD) creates distinct 96-bit VPNv4 prefixes (${rdA}:${subnet} vs ${rdB}:${subnet}), while Route Targets (RT extended communities) govern VRF export/import policy.`,
        commandOrRfcRef: 'RFC 4364 (RD vs RT)',
      };
    },
  },
];

// ===========================================================================
// 12. dmvpn-architecture
// ===========================================================================
const dmvpnTemplates: DynamicTemplate[] = [
  {
    variantKey: 'dmvpn-phase-matrix',
    sectionSlots: ['s4'],
    generate: (sectionId) => {
      const phase = pick([1, 2, 3] as const);
      const correctText =
        phase === 1
          ? `Spokes utilize point-to-point GRE tunnel interfaces requiring all spoke-to-spoke data traffic to traverse the central hub router.`
          : phase === 2
            ? `Spokes utilize multipoint GRE with direct spoke-to-spoke paths while the hub preserves next-hop addresses without route summarization.`
            : `Spokes utilize NHRP shortcut and redirect commands, enabling direct dynamic tunnels even when the hub performs route summarization.`;

      const distractors = [
        `Spokes utilize point-to-point GRE tunnel interfaces and establish direct spoke-to-spoke paths via dynamic NHRP shortcut signaling.`,
        `Spokes utilize multipoint GRE interfaces requiring hub route summarization to trigger dynamic Phase 2 spoke-to-spoke tunnels.`,
        `The hub router configures "no ip next-hop-self" while disabling incoming NHRP registration requests from spoke peers.`,
        `Direct spoke-to-spoke tunnels are fundamentally prohibited across all DMVPN deployment phases by protocol design.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('dmvpn-architecture', `phase-${phase}`),
        certId: 'ccnp-enarsi',
        topicId: 'dmvpn-architecture',
        sectionId,
        conceptTag: `DMVPN Phase 1 vs 2 vs 3`,
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: `Which statement accurately characterizes DMVPN Phase ${phase} tunnel architecture, NHRP signaling, and hub summarization behavior?`,
        options,
        correctOptionIds,
        explanation: `Phase 1 uses P2P GRE on spokes (hub-only forwarding, summary OK). Phase 2 uses mGRE on spokes (direct tunnels, no hub summary/next-hop-self). Phase 3 adds NHRP redirect/shortcut (direct tunnels + hub summarization supported).`,
        commandOrRfcRef: `DMVPN Phase ${phase} Specification`,
      };
    },
  },
  {
    variantKey: 'dmvpn-mtu-mss',
    sectionSlots: ['s6'],
    generate: (sectionId) => {
      const underlayMtu = pick([1500, 1492]);
      const ipMtu = underlayMtu === 1500 ? 1400 : 1392;
      const tcpMss = ipMtu - 40;

      const correctText = `ip mtu ${ipMtu} and ip tcp adjust-mss ${tcpMss}`;
      const distractors = [
        `ip mtu ${underlayMtu} and ip tcp adjust-mss ${underlayMtu - 40}`,
        `ip mtu ${ipMtu} and ip tcp adjust-mss ${ipMtu}`,
        `ip mtu 1524 and ip tcp adjust-mss 1484`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('dmvpn-architecture', 'mtu-mss'),
        certId: 'ccnp-enarsi',
        topicId: 'dmvpn-architecture',
        sectionId,
        conceptTag: 'DMVPN GRE+IPsec MTU & MSS',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `A DMVPN mGRE Tunnel0 interface runs over a ${underlayMtu}-byte WAN underlay with IPsec Transport Mode (GRE + ESP overhead ~80–100 bytes). Which tunnel MTU/MSS pair avoids post-encryption fragmentation?`,
        options,
        correctOptionIds,
        explanation: `Subtracting ~100 bytes for GRE (24B) + IPsec ESP overhead from ${underlayMtu} yields "ip mtu ${ipMtu}", and TCP MSS must be 40 bytes less (20B IP + 20B TCP) -> "ip tcp adjust-mss ${tcpMss}".`,
        commandOrRfcRef: 'ip mtu / ip tcp adjust-mss',
      };
    },
  },
];

// ===========================================================================
// 13. device-access-aaa
// ===========================================================================
const aaaTemplates: DynamicTemplate[] = [
  {
    variantKey: 'aaa-fallback',
    sectionSlots: ['s2', 's6'],
    generate: (sectionId) => {
      const isError = Math.random() > 0.5;
      const listName = pick(['VTY_AUTH', 'SSH_LOGIN', 'ADMIN_AAA']);
      const eventText = isError
        ? 'all servers in TAC_GRP are unreachable and time out (AAA ERROR)'
        : 'the reachable TACACS+ server explicitly rejects the password (AAA FAIL)';

      const correctText = isError
        ? `Fallback occurs: IOS-XE queries the secondary local user database method due to server timeout.`
        : `No fallback: authentication terminates immediately upon receiving an explicit server rejection.`;
      const distractors = [
        isError
          ? `No fallback: IOS-XE immediately denies administrative access whenever the TACACS group times out.`
          : `Fallback occurs: IOS-XE automatically retries authentication against the local database upon failure.`,
        `IOS-XE falls back to validating credentials against the default line password instead of local user accounts.`,
        `IOS-XE automatically queries the configured RADIUS server group when the primary TACACS group encounters an error.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('device-access-aaa', 'aaa-fallback'),
        certId: 'ccnp-enarsi',
        topicId: 'device-access-aaa',
        sectionId,
        conceptTag: 'AAA Method-List Fallback Rules',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `An administrator logs in via SSH on a VTY line bound to "${listName}". During login, ${eventText}. How does IOS-XE proceed?`,
        cliSnippet: `aaa authentication login ${listName} group TAC_GRP local`,
        options,
        correctOptionIds,
        explanation: `AAA method lists advance to the next method ONLY on ERROR (server unreachable/timeout). An explicit FAIL (bad credentials) terminates authentication immediately.`,
        commandOrRfcRef: 'aaa authentication login <list> <methods>',
      };
    },
  },
  {
    variantKey: 'tacacs-vs-radius',
    sectionSlots: ['s4'],
    generate: (sectionId) => {
      const proto = pick(['TACACS+', 'RADIUS'] as const);
      const correctText =
        proto === 'TACACS+'
          ? `TCP port 49; encrypts the entire packet payload beyond the header and decouples authentication, authorization, and accounting.`
          : `UDP ports 1812 and 1813; encrypts exclusively the password attribute while coupling authentication and authorization.`;
      const distractors = [
        proto === 'TACACS+'
          ? `UDP port 1812; encrypts exclusively the User-Password attribute field within the authentication packet.`
          : `TCP port 49; encrypts the entire packet body and provides granular per-command CLI authorization support.`,
        `UDP port 49; combines all three AAA operational phases into a single unencrypted packet exchange sequence.`,
        `TCP port 1812; leaves all protocol payloads unencrypted unless RadSec transport security is explicitly enabled.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('device-access-aaa', 'proto-compare'),
        certId: 'ccnp-enarsi',
        topicId: 'device-access-aaa',
        sectionId,
        conceptTag: 'TACACS+ vs RADIUS Architecture',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Which transport port, encryption scope, and authorization model accurately describe ${proto} in Cisco IOS-XE?`,
        options,
        correctOptionIds,
        explanation: `TACACS+ (RFC 8907) uses TCP/49 with full-body encryption and decoupled AAA (per-command authz). RADIUS (RFC 2865) uses UDP 1812/1813, encrypts only the password attribute, and couples authn+authz.`,
        commandOrRfcRef: 'RFC 8907 (TACACS+) / RFC 2865 (RADIUS)',
      };
    },
  },
];

// ===========================================================================
// 14. router-security-copp-urpf
// ===========================================================================
const securityTemplates: DynamicTemplate[] = [
  {
    variantKey: 'urpf-verdict',
    sectionSlots: ['s3'],
    generate: (sectionId) => {
      const strict = Math.random() > 0.5;
      const srcIp = `198.51.100.${randInt(10, 90)}`;
      const caseType = pick(['symmetric', 'asymmetric', 'null0', 'default-only'] as const);
      const allowDefault = caseType === 'default-only' ? Math.random() > 0.5 : false;

      let fibDesc = '';
      let permitted = false;

      if (caseType === 'symmetric') {
        fibDesc = `a specific /24 route pointing out Gi0/1 (same as ingress interface)`;
        permitted = true;
      } else if (caseType === 'asymmetric') {
        fibDesc = `a specific /24 route pointing out Gi0/2 (different from ingress Gi0/1)`;
        permitted = !strict;
      } else if (caseType === 'null0') {
        fibDesc = `a /24 route pointing to Null0`;
        permitted = false;
      } else {
        fibDesc = `NO specific route—only a 0.0.0.0/0 default route pointing out Gi0/1`;
        permitted = allowDefault;
      }

      const modeCmd = `ip verify unicast source reachable-via ${strict ? 'rx' : 'any'}${allowDefault ? ' allow-default' : ''}`;
      const correctText = permitted
        ? `Permitted, because the routing table entry satisfies the active uRPF verification parameters.`
        : `Dropped, because the routing table lookup fails the active uRPF verification parameters.`;

      const distractors = [
        permitted
          ? `Dropped, because uRPF discards all transit traffic received on multi-homed customer interfaces.`
          : `Permitted, because CEF automatically bypasses uRPF verification checks for standard RFC 5737 subnets.`,
        `Permitted only if the active CoPP policy class-default action is configured for transmit.`,
        `Dropped unconditionally unless CEF switching is disabled globally on the router interface.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('router-security-copp-urpf', 'urpf-verdict'),
        certId: 'ccnp-enarsi',
        topicId: 'router-security-copp-urpf',
        sectionId,
        conceptTag: 'uRPF Strict vs Loose Mode',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Exam-Level',
        prompt: `A packet with source IP ${srcIp} arrives inbound on GigabitEthernet0/1. The router's FIB has ${fibDesc}. Is the packet permitted or dropped?`,
        cliSnippet: `interface GigabitEthernet0/1\n ${modeCmd}`,
        options,
        correctOptionIds,
        explanation: `${strict ? 'Strict ("rx")' : 'Loose ("any")'} uRPF requires a valid non-Null0 FIB entry${strict ? ' via the exact ingress interface Gi0/1' : ''}${allowDefault ? ' (0.0.0.0/0 allowed)' : ' (0.0.0.0/0 ignored without allow-default)'}.`,
        commandOrRfcRef: 'ip verify unicast source reachable-via {rx | any} [allow-default]',
      };
    },
  },
  {
    variantKey: 'copp-policer',
    sectionSlots: ['s4', 's6'],
    generate: (sectionId) => {
      const protocol = pick(['BGP (TCP 179)', 'OSPF (IP 89)', 'LDP (TCP/UDP 646)'] as const);
      const rate = pick([8000, 16000, 32000]);
      const correctText = `${protocol} traffic matches class-default and exceeds the ${rate} bps policer threshold during traffic bursts.`;
      const distractors = [
        `Transit customer data packets passing between physical router interfaces hit the ${rate} bps CoPP policer limit.`,
        `CoPP automatically shuts down the physical GigabitEthernet interfaces when exceed-action drop triggers.`,
        `SSH management traffic in class CM_MGMT preempts ${protocol} packets in hardware ASIC queues.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('router-security-copp-urpf', 'copp-policer'),
        certId: 'ccnp-enarsi',
        topicId: 'router-security-copp-urpf',
        sectionId,
        conceptTag: 'CoPP Class-Default Adjacency Drop',
        isDynamic: true,
        scope: 'cross-topic-interactions',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `After applying this CoPP policy to "control-plane", SSH management stays stable while ${protocol} sessions flap during convergence bursts. Why?`,
        cliSnippet: `policy-map PM_COPP\n class CM_SSH\n  police cir 500000 conform-action transmit exceed-action drop\n class class-default\n  police cir ${rate} conform-action transmit exceed-action drop`,
        options,
        correctOptionIds,
        explanation: `Unclassified control protocols (${protocol}) fall into "class-default". Policing class-default at ${rate} bps with "exceed-action drop" starves routing protocol updates/keepalives during bursts.`,
        commandOrRfcRef: 'control-plane -> service-policy input',
      };
    },
  },
];
// ===========================================================================
// 15. ipv6-first-hop-security
// ===========================================================================
const fhsTemplates: DynamicTemplate[] = [
  {
    variantKey: 'fhs-guard-verdict',
    sectionSlots: ['s3', 's4'],
    generate: (sectionId) => {
      const feature = pick(['raguard', 'dhcpguard'] as const);
      const isTrustedRole = Math.random() > 0.5;

      if (feature === 'raguard') {
        const msg = pick(['ICMPv6 Router Advertisement (Type 134)', 'ICMPv6 Redirect (Type 137)']);
        const permitted = isTrustedRole;
        const correctText = permitted
          ? `Permitted and forwarded by the policy engine.`
          : `Dropped by RA Guard inspection filter.`;
        const distractors = [
          permitted
            ? `Dropped due to strict uplink policy violation checks.`
            : `Permitted under default unauthenticated host profile exceptions.`,
          `Converted into a DHCPv6 Solicit message by IPv6 Snooping translation engine.`,
          `Dropped unless "ipv6 dhcp guard" is explicitly configured on the same interface.`,
        ];
        const { options, correctOptionIds } = buildOptions(correctText, distractors);

        return {
          id: nextDynamicId('ipv6-first-hop-security', 'raguard'),
          certId: 'ccnp-enarsi',
          topicId: 'ipv6-first-hop-security',
          sectionId,
          conceptTag: 'IPv6 RA Guard Role Enforcement',
          isDynamic: true,
          scope: 'cli-commands',
          format: 'cli-analysis',
          difficulty: 'Standard',
          prompt: `Switch port Gi1/0/12 receives an ${msg}. Based on the attached RA Guard policy configuration, what action does the switch perform on this packet?`,
          cliSnippet: `ipv6 nd raguard policy POL_RA\n device-role ${isTrustedRole ? 'router' : 'host'}\n!\ninterface Gi1/0/12\n ipv6 nd raguard attach-policy POL_RA`,
          options,
          correctOptionIds,
          explanation: `IPv6 RA Guard inspects ICMPv6 Type 134 (RA) and Type 137 (Redirect). Under "device-role host", they are dropped; under "device-role router", valid RAs are permitted.`,
          commandOrRfcRef: 'ipv6 nd raguard policy -> device-role {host | router}',
        };
      }

      const msg = pick(['DHCPv6 Advertise', 'DHCPv6 Reply']);
      const permitted = isTrustedRole;
      const correctText = permitted
        ? `Permitted by server-role validation logic.`
        : `Dropped by DHCPv6 Guard security engine.`;
      const distractors = [
        permitted
          ? `Dropped by standard UDP port 546 and 547 rate-limiting mechanisms.`
          : `Permitted under automatic fallback rules for stateless address assignment.`,
        `Permitted conditionally if stateless address autoconfiguration flag A is set to 1.`,
        `Dropped unless unicast Reverse Path Forwarding loose mode verification passes successfully.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ipv6-first-hop-security', 'dhcpguard'),
        certId: 'ccnp-enarsi',
        topicId: 'ipv6-first-hop-security',
        sectionId,
        conceptTag: 'DHCPv6 Guard Relay Port Trust',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Hard',
        prompt: `Switch port Gi1/0/24 receives a ${msg} message from an upstream device. How does the attached DHCPv6 Guard policy handle the received transmission?`,
        cliSnippet: `ipv6 dhcp guard policy POL_DHCP6\n device-role ${isTrustedRole ? 'server' : 'client'}\n!\ninterface Gi1/0/24\n ipv6 dhcp guard attach-policy POL_DHCP6`,
        options,
        correctOptionIds,
        explanation: `DHCPv6 Guard drops server/relay messages (Advertise, Reply, Reconfigure) on ports with "device-role client" (default), and permits them on ports with "device-role server".`,
        commandOrRfcRef: 'ipv6 dhcp guard policy -> device-role {client | server}',
      };
    },
  },
  {
    variantKey: 'fhs-snooping-guards',
    sectionSlots: ['s5'],
    generate: (sectionId) => {
      const isSource = Math.random() > 0.5;
      const correctText = isSource
        ? `IPv6 Source Guard inspection feature.`
        : `IPv6 Destination Guard mitigation feature.`;
      const distractors = [
        isSource
          ? `IPv6 Destination Guard packet inspection mechanism.`
          : `IPv6 Source Guard address validation mechanism.`,
        `IPv6 Router Advertisement Guard operating in host device-role mode.`,
        `Dynamic ARP Inspection protocol adapted for IPv6 neighbor discovery traffic.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('ipv6-first-hop-security', 'fhs-guard'),
        certId: 'ccnp-enarsi',
        topicId: 'ipv6-first-hop-security',
        sectionId,
        conceptTag: 'IPv6 Source & Destination Guard',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Hard',
        prompt: isSource
          ? `Which IPv6 First Hop Security mechanism mitigates IP spoofing attacks on untrusted access ports by checking packet headers against binding tables?`
          : `Which IPv6 First Hop Security mechanism prevents address resolution exhaustion attacks targeting gateway neighbor caches across local subnets?`,
        options,
        correctOptionIds,
        explanation: `Both rely on the IPv6 Snooping binding table: IPv6 Source Guard enforces source address anti-spoofing, while IPv6 Destination Guard blocks NDP resolution floods toward non-existent local-link destinations.`,
        commandOrRfcRef: 'ipv6 source-guard / ipv6 destination-guard',
      };
    },
  },
];

// ===========================================================================
// 16. device-management
// ===========================================================================
const mgmtTemplates: DynamicTemplate[] = [
  {
    variantKey: 'syslog-severity',
    sectionSlots: ['s4'],
    generate: (sectionId) => {
      const levels = [
        { num: 1, name: 'alerts' },
        { num: 2, name: 'critical' },
        { num: 3, name: 'errors' },
        { num: 4, name: 'warnings' },
        { num: 5, name: 'notifications' },
        { num: 6, name: 'informational' },
      ];
      const trap = pick(levels);
      const event = pick([
        { num: 2, label: '%SYS-2-MALLOCFAIL (Critical, level 2)' },
        { num: 3, label: '%BGP-3-NOTIFICATION (Error, level 3)' },
        { num: 4, label: '%OSPF-4-ERRRCV (Warning, level 4)' },
        { num: 5, label: '%LINK-5-CHANGED (Notification, level 5)' },
        { num: 6, label: '%SYS-6-LOGGINGHOST_STARTSTOP (Informational, level 6)' },
      ]);
      const sent = event.num <= trap.num;

      const correctText = sent
        ? `Transmitted to the remote collector based on severity threshold rules.`
        : `Filtered out and dropped by local severity logging filters.`;

      const distractors = [
        sent
          ? `Suppressed by global logging severity boundary constraints.`
          : `Transmitted unconditionally regardless of configured trap severity levels.`,
        `Routed exclusively to local console outputs without remote transmission capability.`,
        `Filtered out unless internal log buffer threshold parameters match precisely.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('device-management', 'syslog-trap'),
        certId: 'ccnp-enarsi',
        topicId: 'device-management',
        sectionId,
        conceptTag: 'Syslog Severity Filtering 0-7',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `A routing device runs with logging trap configured to level ${trap.num}. Is the generated syslog message ${event.label} forwarded to the designated logging server?`,
        options,
        correctOptionIds,
        explanation: `Syslog severity runs 0 (Emergency) to 7 (Debugging). "logging trap <level>" sends all messages from 0 up to and including <level> (0..${trap.num}).`,
        commandOrRfcRef: 'logging trap <severity>',
      };
    },
  },
  {
    variantKey: 'snmpv3-model',
    sectionSlots: ['s3'],
    generate: (sectionId) => {
      const model = pick(['noAuthNoPriv', 'authNoPriv', 'authPriv'] as const);
      const correctText =
        model === 'authPriv'
          ? `Provides cryptographic authentication and payload encryption.`
          : model === 'authNoPriv'
            ? `Enforces message authentication without payload encryption.`
            : `Provides user identification without authentication or encryption.`;

      const distractors = [
        `Applies encryption using legacy community string matching parameters.`,
        `Requires out-of-band management tunneling via TACACS+ connections.`,
        model === 'authPriv'
          ? `Enforces message integrity validation without encryption services.`
          : `Applies full cryptographic payload encryption without authentication checks.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('device-management', 'snmpv3'),
        certId: 'ccnp-enarsi',
        topicId: 'device-management',
        sectionId,
        conceptTag: 'SNMPv3 Security Levels & Views',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `What security services and configuration group association correspond to the SNMPv3 security model parameter set "${model}"?`,
        options,
        correctOptionIds,
        explanation: `SNMPv3 defines three security levels: noAuthNoPriv ("v3 noauth"), authNoPriv ("v3 auth"), and authPriv ("v3 priv", providing both integrity authentication and encryption).`,
        commandOrRfcRef: 'snmp-server group <name> v3 {noauth | auth | priv}',
      };
    },
  },
];

// ===========================================================================
// 17. dhcp-ipv4-ipv6
// ===========================================================================
const dhcpTemplates: DynamicTemplate[] = [
  {
    variantKey: 'ipv6-ra-flags',
    sectionSlots: ['s4', 's6'],
    generate: (sectionId) => {
      const combos = [
        {
          a: 1,
          m: 0,
          o: 0,
          mode: 'Pure SLAAC address autoconfiguration with router advertisement gateway learning.',
        },
        {
          a: 1,
          m: 0,
          o: 1,
          mode: 'Stateless address autoconfiguration combined with DHCPv6 information requests.',
        },
        {
          a: 1,
          m: 1,
          o: 0,
          mode: 'Stateful DHCPv6 address assignment concurrent with SLAAC operation.',
        },
        {
          a: 0,
          m: 1,
          o: 0,
          mode: 'Strict stateful DHCPv6 address allocation without local SLAAC generation.',
        },
      ];
      const c = pick(combos);
      const others = combos.filter((x) => x.mode !== c.mode).map((x) => x.mode);
      const { options, correctOptionIds } = buildOptions(c.mode, others);

      return {
        id: nextDynamicId('dhcp-ipv4-ipv6', 'ra-flags'),
        certId: 'ccnp-enarsi',
        topicId: 'dhcp-ipv4-ipv6',
        sectionId,
        conceptTag: 'DHCPv6 Managed vs Other Flags',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Exam-Level',
        prompt: `An IPv6 host processes a Router Advertisement containing prefix options with flags set to A=${c.a}, M=${c.m}, and O=${c.o}. How does this node configure its addresses and options?`,
        options,
        correctOptionIds,
        explanation: `In IPv6, the default gateway ALWAYS comes from the RA source link-local address. M=1 triggers Stateful DHCPv6, O=1 (with M=0) triggers Stateless DHCPv6, and A=1 enables SLAAC unless cleared via "no-autoconfig".`,
        commandOrRfcRef: 'RFC 4861 / ipv6 nd managed-config-flag / other-config-flag',
      };
    },
  },
  {
    variantKey: 'dhcpv4-giaddr-opt82',
    sectionSlots: ['s3', 's6'],
    generate: (sectionId) => {
      const vlanIp = `10.${randInt(20, 99)}.${randInt(10, 50)}.1`;
      const srvIp = `10.200.0.${randInt(10, 50)}`;
      const opt82Test = Math.random() > 0.5;

      if (opt82Test) {
        const correctText = `Packets are dropped until relay trust verification is enabled.`;
        const distractors = [
          `Option fields are overwritten automatically without administrative commands.`,
          `Packets are flooded across local VLAN interfaces as Layer 2 broadcasts.`,
          `Incoming frames are rejected by the upstream server due to gateway IP mismatch.`,
        ];
        const { options, correctOptionIds } = buildOptions(correctText, distractors);

        return {
          id: nextDynamicId('dhcp-ipv4-ipv6', 'opt82-drop'),
          certId: 'ccnp-enarsi',
          topicId: 'dhcp-ipv4-ipv6',
          sectionId,
          conceptTag: 'DHCPv4 Option 82 Trust-All',
          isDynamic: true,
          scope: 'cli-commands',
          format: 'scenario',
          difficulty: 'Exam-Level',
          prompt: `An upstream layer 2 switch running DHCP Snooping appends Option 82 information to client Discover frames before forwarding them to gateway router R1 (${vlanIp}) configured with helper addressing pointing to ${srvIp}. Without explicit trust configuration on R1, what occurs?`,
          options,
          correctOptionIds,
          explanation: `IOS-XE DHCP relay drops packets arriving with Option 82 already set and giaddr=0.0.0.0 unless "ip dhcp relay information trust-all" (global) or "ip dhcp relay information trusted" (interface) is enabled.`,
          commandOrRfcRef: 'ip dhcp relay information trust-all',
        };
      }

      const correctText = `Unicast UDP forwarding with gateway IP populated in the giaddr field.`;
      const distractors = [
        `Broadcast forwarding with zeroed gateway IP header attributes.`,
        `Unicast forwarding using destination server IP as the giaddr identifier.`,
        `Multicast relay transmission utilizing neighbor discovery mechanisms.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('dhcp-ipv4-ipv6', 'giaddr'),
        certId: 'ccnp-enarsi',
        topicId: 'dhcp-ipv4-ipv6',
        sectionId,
        conceptTag: 'DHCPv4 Relay & Giaddr Mechanics',
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Router R1 receives a broadcast DHCPv4 Discover request on interface Gi0/1 configured with IP address ${vlanIp}/24 and a helper address pointing to ${srvIp}. How does R1 process and forward this request?`,
        options,
        correctOptionIds,
        explanation: `"ip helper-address ${srvIp}" converts the broadcast into a unicast UDP/67 packet to ${srvIp} and sets the DHCP "giaddr" field to the incoming interface's IP (${vlanIp}).`,
        commandOrRfcRef: 'RFC 2131 / ip helper-address',
      };
    },
  },
];

// ===========================================================================
// 18. network-assurance-troubleshooting
// ===========================================================================
const assuranceTemplates: DynamicTemplate[] = [
  {
    variantKey: 'ipsla-track-delay',
    sectionSlots: ['s2', 's6'],
    generate: (sectionId) => {
      const delayDown = pick([10, 15, 20]);
      const delayUp = pick([30, 45, 60]);
      const failDuration = delayDown + randInt(5, 12);
      const recoverAt = failDuration;
      const upAt = recoverAt + delayUp;

      const correctText = `Transitions down at t=${delayDown}s and restores up at t=${upAt}s.`;
      const distractors = [
        `Transitions down instantly at t=0s and restores up immediately upon recovery.`,
        `Transitions down at t=${delayDown}s and restores up at t=${delayUp}s.`,
        `Remains active without going down due to configured delay timers.`,
      ];
      const { options, correctOptionIds } = buildOptions(correctText, distractors);

      return {
        id: nextDynamicId('network-assurance-troubleshooting', 'track-delay'),
        certId: 'ccnp-enarsi',
        topicId: 'network-assurance-troubleshooting',
        sectionId,
        conceptTag: 'IP SLA Track Delay Behavior',
        isDynamic: true,
        scope: 'cli-commands',
        format: 'cli-analysis',
        difficulty: 'Exam-Level',
        prompt: `IP SLA 1 fails continuously starting at t=0s and recovers at t=${recoverAt}s, remaining operational thereafter. Based on the tracking configuration below, at what timeline intervals does Track 1 change state?`,
        cliSnippet: `track 1 ip sla 1 reachability\n delay down ${delayDown} up ${delayUp}`,
        options,
        correctOptionIds,
        explanation: `"delay down ${delayDown}" waits ${delayDown}s of continuous failure (t=${delayDown}s) before marking Track 1 Down. Once IP SLA 1 recovers at t=${recoverAt}s, "delay up ${delayUp}" waits ${delayUp}s of continuous reachability -> t=${upAt}s.`,
        commandOrRfcRef: 'track <id> -> delay down <sec> up <sec>',
      };
    },
  },
  {
    variantKey: 'assurance-tools',
    sectionSlots: ['s4', 's5'],
    generate: (sectionId) => {
      const cases = [
        {
          need: 'mirror full packet payloads across a Layer 3 routed MPLS/OSPF backbone to a remote packet analyzer',
          answer: 'ERSPAN configured with GRE encapsulation.',
          wrongs: [
            'RSPAN operating over routed layer 3 tunnel interfaces.',
            'Flexible NetFlow configured for full payload export.',
            'Local SPAN spanning across routed transport boundaries.',
          ],
          tag: 'SPAN vs RSPAN vs ERSPAN',
        },
        {
          need: 'capture transit packets directly on an IOS-XE router and export a .pcap file without an external sniffer',
          answer: 'Embedded Packet Capture capture definitions.',
          wrongs: [
            'Flexible NetFlow packet capture export options.',
            'Unfiltered routing debug logging piped to NVRAM.',
            'Remote SPAN session targets directed to flash storage.',
          ],
          tag: 'Embedded Packet Capture (EPC)',
        },
      ];
      const chosen = pick(cases);
      const { options, correctOptionIds } = buildOptions(chosen.answer, chosen.wrongs);

      return {
        id: nextDynamicId('network-assurance-troubleshooting', 'tool-select'),
        certId: 'ccnp-enarsi',
        topicId: 'network-assurance-troubleshooting',
        sectionId,
        conceptTag: chosen.tag,
        isDynamic: true,
        scope: 'protocol-mechanics',
        format: 'single-choice',
        difficulty: 'Standard',
        prompt: `Network operations require an engineer to ${chosen.need}. Which Cisco IOS-XE assurance feature satisfies this requirement?`,
        options,
        correctOptionIds,
        explanation: `${chosen.answer}`,
        commandOrRfcRef: chosen.tag,
      };
    },
  },
];
// ===========================================================================
// Registry across all 18 ENARSI topics
// ===========================================================================
export const TOPIC_TEMPLATE_REGISTRY: Record<string, DynamicTemplate[]> = {
  'ad-route-selection': adTemplates,
  'route-maps-pbr': pbrTemplates,
  'loop-prevention': loopTemplates,
  'route-redistribution': redistTemplates,
  'route-summarization': summarizationTemplates,
  'eigrp-advanced': eigrpTemplates,
  'ospf-advanced': ospfTemplates,
  'bgp-advanced': bgpTemplates,
  'vrf-lite': vrfTemplates,
  'mpls-operations': mplsTemplates,
  'mpls-l3vpn': l3vpnTemplates,
  'dmvpn-architecture': dmvpnTemplates,
  'device-access-aaa': aaaTemplates,
  'router-security-copp-urpf': securityTemplates,
  'ipv6-first-hop-security': fhsTemplates,
  'device-management': mgmtTemplates,
  'dhcp-ipv4-ipv6': dhcpTemplates,
  'network-assurance-troubleshooting': assuranceTemplates,
};

/**
 * Generates fresh, parameter-randomized ENARSI questions for a specific topic (and optional sectionId).
 */
export function generateDynamicQuestionsForTopic(
  topicId: string,
  sectionId?: string,
  count = 3
): QuizQuestion[] {
  const templates = TOPIC_TEMPLATE_REGISTRY[topicId];
  if (!templates || templates.length === 0 || count <= 0) {
    return [];
  }

  const slot = resolveSectionSlot(topicId, sectionId);
  const matchingTemplates = slot
    ? templates.filter((tpl) => tpl.sectionSlots.includes(slot))
    : templates;

  const primaryPool = matchingTemplates.length > 0 ? matchingTemplates : templates;
  const secondaryPool = templates.filter((tpl) => !primaryPool.includes(tpl));
  const orderedTemplates = [
    ...shuffleArray(primaryPool),
    ...shuffleArray(secondaryPool),
  ];

  const results: QuizQuestion[] = [];
  const usedPrompts = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    const template = orderedTemplates[i % orderedTemplates.length];
    const resolvedSection = resolveTargetSectionId(topicId, template, sectionId);
    let candidate = template.generate(resolvedSection);

    // Retry up to 3 times if randomized parameters happen to produce an identical prompt
    for (let attempt = 0; attempt < 3 && usedPrompts.has(candidate.prompt); attempt += 1) {
      candidate = template.generate(resolvedSection);
    }

    usedPrompts.add(candidate.prompt);
    results.push(candidate);
  }

  return results;
}

/**
 * Generates a balanced pool of fresh procedural dynamic questions across multiple topic IDs.
 */
export function generateDynamicPool(
  topicIds: string[],
  count: number,
  scopeFilter?: QuestionCoreScope
): QuizQuestion[] {
  if (topicIds.length === 0 || count <= 0) {
    return [];
  }

  const shuffledTopics = shuffleArray(topicIds);
  const collected: QuizQuestion[] = [];
  const usedPrompts = new Set<string>();
  let cursor = 0;
  let safetyIterations = 0;
  const maxIterations = Math.max(count * 5, 25);

  while (collected.length < count && safetyIterations < maxIterations) {
    safetyIterations += 1;
    const topicId = shuffledTopics[cursor % shuffledTopics.length];
    cursor += 1;

    const batch = generateDynamicQuestionsForTopic(topicId, undefined, 2);
    for (const q of batch) {
      if (scopeFilter && q.scope !== scopeFilter) {
        continue;
      }
      if (!usedPrompts.has(q.prompt)) {
        usedPrompts.add(q.prompt);
        collected.push(q);
        break;
      }
    }
  }

  return collected.slice(0, count);
}
