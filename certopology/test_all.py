import json

questions = [
  {
    "id": "enarsi-loop-x01",
    "format": "multi-select",
    "prompt": "Which two native loop-prevention rules prevent control-plane loops within a single routing protocol domain? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "An eBGP speaker drops incoming updates containing its local autonomous system in the AS_PATH attribute."
      },
      {
        "id": "b",
        "text": "OSPF border routers drop inter-area summaries learned from non-backbone areas during backbone evaluation."
      },
      {
        "id": "c",
        "text": "OSPF Type-5 external router advertisements automatically increment metric hop counters at area border routers."
      },
      {
        "id": "d",
        "text": "iBGP route reflection servers read advertised paths from non-client peers and propagate internal updates."
      }
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "BGP uses AS_PATH loop detection for eBGP (and split-horizon for iBGP). OSPF prevents inter-area loops by requiring all inter-area Type-3 LSAs to traverse Area 0 and ignoring Type-3 LSAs received from a non-backbone area on an ABR with an active Area 0 adjacency.",
    "optionBreakdown": {
      "a": "An eBGP speaker drops incoming updates containing its local autonomous system in the AS_PATH attribute.",
      "b": "OSPF border routers drop inter-area summaries learned from non-backbone areas during backbone evaluation.",
      "c": "OSPF Type-5 external router advertisements automatically increment metric hop counters at area border routers.",
      "d": "iBGP route reflection servers read advertised paths from non-client peers and propagate internal updates."
    }
  },
  {
    "id": "enarsi-loop-x02",
    "format": "single-choice",
    "prompt": "Why is EIGRP split-horizon insufficient on an mGRE hub interface in DMVPN Phase 1/2 if disabled, and what prevents permanent loops when split-horizon is turned off?",
    "options": [
      {
        "id": "a",
        "text": "DUAL feasibility metric rules guarantee loop-free convergence across identical mGRE interfaces."
      },
      {
        "id": "b",
        "text": "EIGRP automatically converts all dynamic mGRE routing updates into OSPF Type-3 Summary LSAs at hubs."
      },
      {
        "id": "c",
        "text": "EIGRP silently drops any network update after exactly two hop traversals whenever split-horizon is off."
      },
      {
        "id": "d",
        "text": "EIGRP automatically activates route tagging on all mGRE tunnels to suppress routing feedback loops."
      }
    ],
    "correctOptionIds": ["a"],
    "explanation": "While split-horizon is a fast-path optimization that must be disabled on an mGRE hub so Spoke1 routes can reach Spoke2, DUAL's Feasibility Condition (RD < FD) and diffusing Query/Reply state machine guarantee loop-free convergence.",
    "optionBreakdown": {
      "a": "DUAL feasibility metric rules guarantee loop-free convergence across identical mGRE interfaces.",
      "b": "EIGRP automatically converts all dynamic mGRE routing updates into OSPF Type-3 Summary LSAs at hubs.",
      "c": "EIGRP silently drops any network update after exactly two hop traversals whenever split-horizon is off.",
      "d": "EIGRP automatically activates route tagging on all mGRE tunnels to suppress routing feedback loops."
    }
  },
  {
    "id": "enarsi-loop-x03",
    "format": "cli-analysis",
    "prompt": "R1 and R2 mutually redistribute between OSPF and EIGRP using the symmetric tagging policy shown on R1 (R2 is identical). A route 10.80.1.0/24 originates natively in OSPF and is redistributed into EIGRP on R1. What happens when R2 evaluates 10.80.1.0/24 for redistribution back into OSPF?",
    "options": [
      {
        "id": "a",
        "text": "R2 redistributes 10.80.1.0/24 back into OSPF with tag 170 applied by outbound route-map policy rules."
      },
      {
        "id": "b",
        "text": "R2 matches deny statement matching tag 110 in EIGRP_TO_OSPF route-map and blocks redistribution."
      },
      {
        "id": "c",
        "text": "R1 drops 10.80.1.0/24 locally because tag 110 statements directly conflict with OSPF administrative distance."
      },
      {
        "id": "d",
        "text": "R2 converts tag 110 into an equivalent BGP AS_PATH segment and rejects it as a locally originated loop."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Symmetric tagging assigns tag 110 to routes leaving OSPF into EIGRP, and blocks tag 110 from returning from EIGRP back into OSPF (and vice versa with tag 170). This cleanly breaks two-way domain feedback loops across multiple ASBRs.",
    "cliSnippet": "route-map OSPF_TO_EIGRP deny 10\n match tag 170\nroute-map OSPF_TO_EIGRP permit 20\n set tag 110\n!\nroute-map EIGRP_TO_OSPF deny 10\n match tag 110\nroute-map EIGRP_TO_OSPF permit 20\n set tag 170",
    "optionBreakdown": {
      "a": "R2 redistributes 10.80.1.0/24 back into OSPF with tag 170 applied by outbound route-map policy rules.",
      "b": "R2 matches deny statement matching tag 110 in EIGRP_TO_OSPF route-map and blocks redistribution.",
      "c": "R1 drops 10.80.1.0/24 locally because tag 110 statements directly conflict with OSPF administrative distance.",
      "d": "R2 converts tag 110 into an equivalent BGP AS_PATH segment and rejects it as a locally originated loop."
    }
  },
  {
    "id": "enarsi-loop-x04",
    "format": "single-choice",
    "prompt": "During two-way redistribution, an engineer relies on OSPF route tags to stop loops. Under what OSPF condition could the external route tag be lost or overwritten?",
    "options": [
      {
        "id": "a",
        "text": "When a Type-5 External LSA crosses an Area Border Router into another standard OSPF non-backbone area."
      },
      {
        "id": "b",
        "text": "Summarizing external prefixes via summary-address without explicit tags or NSSA Type-7 translation."
      },
      {
        "id": "c",
        "text": "Whenever OSPF runs over point-to-point Ethernet links utilizing multicast destination addresses."
      },
      {
        "id": "d",
        "text": "OSPF Type-5 LSAs only carry 8-bit route tags, causing tags above 255 to wrap around automatically."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Both OSPF Type-5/Type-7 External LSAs and EIGRP external routes carry a 32-bit unsigned route tag. However, summarizing external prefixes at an ASBR (\"summary-address\") creates a new aggregate LSA with tag 0 unless a tag is explicitly set, and VRF-enabled OSPF processes may interact with domain-tag checks.",
    "optionBreakdown": {
      "a": "When a Type-5 External LSA crosses an Area Border Router into another standard OSPF non-backbone area.",
      "b": "Summarizing external prefixes via summary-address without explicit tags or NSSA Type-7 translation.",
      "c": "Whenever OSPF runs over point-to-point Ethernet links utilizing multicast destination addresses.",
      "d": "OSPF Type-5 LSAs only carry 8-bit route tags, causing tags above 255 to wrap around automatically."
    }
  },
  {
    "id": "enarsi-loop-x05",
    "format": "scenario",
    "prompt": "An NSSA has two ABRs (ABR1 and ABR2) connecting to Area 0, and an internal ASBR redistributing EIGRP routes into the NSSA as Type-7 LSAs. How does OSPF prevent a Type-7-to-Type-5 translation loop between ABR1 and ABR2?",
    "options": [
      {
        "id": "a",
        "text": "Both ABR1 and ABR2 independently translate every Type-7 LSA into Type-5 LSAs, and Area 0 relies on BGP."
      },
      {
        "id": "b",
        "text": "Only the single elected NSSA translator router translates Type-7 LSAs with P-bit active."
      },
      {
        "id": "c",
        "text": "ABR1 clears the Propagate bit on Type-5 LSAs before flooding them back into the NSSA to prevent loops."
      },
      {
        "id": "d",
        "text": "OSPF protocol specifications strictly prohibit more than one Area Border Router from attaching to NSSA."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Per RFC 3101, when multiple ABRs serve an NSSA, they elect a single Type-7-to-Type-5 translator (highest OSPF Router ID, unless overridden with \"area X nssa translate type7 always\"). Only Type-7 LSAs with the Propagate (P) bit set are translated into Type-5 LSAs, preventing duplicate/looped external flooding.",
    "optionBreakdown": {
      "a": "Both ABR1 and ABR2 independently translate every Type-7 LSA into Type-5 LSAs, and Area 0 relies on BGP.",
      "b": "Only the single elected NSSA translator router translates Type-7 LSAs with P-bit active.",
      "c": "ABR1 clears the Propagate bit on Type-5 LSAs before flooding them back into the NSSA to prevent loops.",
      "d": "OSPF protocol specifications strictly prohibit more than one Area Border Router from attaching to NSSA."
    }
  },
  {
    "id": "enarsi-loop-x06",
    "format": "scenario",
    "prompt": "R1 and R2 perform mutual redistribution between EIGRP (AS 100) and OSPF (Area 0) with symmetric route-tag filtering configured. A native EIGRP internal prefix 10.4.0.0/24 (AD 90) originates on R3. Will R2 experience AD-driven suboptimal routing through R1 for 10.4.0.0/24?",
    "options": [
      {
        "id": "a",
        "text": "Yes, because OSPF administrative distance of 110 strictly overrides internal EIGRP distance of 90."
      },
      {
        "id": "b",
        "text": "No, because native EIGRP internal AD of 90 is lower than OSPF AD of 110; AD inversion affects external routes."
      },
      {
        "id": "c",
        "text": "Yes, unless distance ospf external 175 is explicitly configured globally on router R3 to adjust path preferences."
      },
      {
        "id": "d",
        "text": "No, because OSPF routers never accept or redistribute EIGRP internal routes under standard RFC routing rules."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "For native EIGRP internal routes (AD 90), R2 prefers its direct EIGRP path (AD 90) over the redistributed OSPF O E2 route (AD 110). The classic AD inversion problem only strikes EIGRP EXTERNAL routes (D EX, AD 170 > OSPF 110) or RIP routes (AD 120 > OSPF 110).",
    "optionBreakdown": {
      "a": "Yes, because OSPF administrative distance of 110 strictly overrides internal EIGRP distance of 90.",
      "b": "No, because native EIGRP internal AD of 90 is lower than OSPF AD of 110; AD inversion affects external routes.",
      "c": "Yes, unless distance ospf external 175 is explicitly configured globally on router R3 to adjust path preferences.",
      "d": "No, because OSPF routers never accept or redistribute EIGRP internal routes under standard RFC routing rules."
    }
  }
]

for q in questions:
    correct_lens = [len(opt['text']) for opt in q['options'] if opt['id'] in q['correctOptionIds']]
    wrong_lens = [len(opt['text']) for opt in q['options'] if opt['id'] not in q['correctOptionIds']]
    max_correct = max(correct_lens)
    max_wrong = max(wrong_lens)
    min_len = min(len(opt['text']) for opt in q['options'])
    max_len = max(len(opt['text']) for opt in q['options'])
    spread = (max_len - min_len) / min_len * 100
    print(f"ID: {q['id']} | Max Correct: {max_correct} | Max Wrong: {max_wrong} | Wrong > Correct: {max_wrong > max_correct} | Spread: {spread:.1f}%")
