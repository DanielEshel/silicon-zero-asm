import json

batch3 = [
  {
    "id": "enarsi-loop-x01",
    "format": "multi-select",
    "prompt": "Which two native loop-prevention rules prevent control-plane loops within a single routing protocol domain? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "An eBGP speaker rejects any incoming UPDATE carrying an AS_PATH attribute that contains its own local AS number."
      },
      {
        "id": "b",
        "text": "OSPF ABRs drop Type-3 Summary LSAs received from non-backbone areas when evaluating inter-area routing paths."
      },
      {
        "id": "c",
        "text": "OSPF Type-5 External LSAs increment their internal metric hop count at every transit ABR and discard packets at hop 15."
      },
      {
        "id": "d",
        "text": "iBGP route reflection rules automatically redistribute dynamic updates between non-client peers using standard split-horizon."
      }
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "BGP uses AS_PATH loop detection for eBGP (and split-horizon for iBGP). OSPF prevents inter-area loops by requiring all inter-area Type-3 LSAs to traverse Area 0 and ignoring Type-3 LSAs received from a non-backbone area on an ABR with an active Area 0 adjacency.",
    "optionBreakdown": {
      "a": "An eBGP speaker rejects incoming updates with its own AS in AS_PATH.",
      "b": "OSPF ABRs drop Type-3 LSAs received from non-backbone areas.",
      "c": "OSPF Type-5 LSAs increment hop count and drop at hop 15.",
      "d": "iBGP peers reflect routes between non-client peers by default."
    }
  },
  {
    "id": "enarsi-loop-x02",
    "format": "single-choice",
    "prompt": "Why is EIGRP split-horizon insufficient on an mGRE hub interface in DMVPN Phase 1/2 if disabled, and what prevents permanent loops when split-horizon is turned off?",
    "options": [
      {
        "id": "a",
        "text": "DUAL Feasibility Condition and diffusing computations prevent routing feedback loops across active spoke interfaces."
      },
      {
        "id": "b",
        "text": "EIGRP automatically converts all dynamic mGRE routing updates into OSPF Type-3 Summary LSAs at the hub router interface."
      },
      {
        "id": "c",
        "text": "EIGRP silently drops any network update after exactly two hop traversals whenever split-horizon is globally disabled on hubs."
      },
      {
        "id": "d",
        "text": "EIGRP automatically activates route tagging and metric overriding on all mGRE tunnels to suppress routing feedback loops."
      }
    ],
    "correctOptionIds": ["a"],
    "explanation": "While split-horizon is a fast-path optimization that must be disabled on an mGRE hub so Spoke1 routes can reach Spoke2, DUAL's Feasibility Condition (RD < FD) and diffusing Query/Reply state machine guarantee loop-free convergence.",
    "optionBreakdown": {
      "a": "DUAL Feasibility Condition and diffusing computations prevent routing feedback loops across active spoke interfaces.",
      "b": "EIGRP automatically converts all dynamic mGRE routing updates into OSPF Type-3 Summary LSAs at the hub router interface.",
      "c": "EIGRP silently drops any network update after exactly two hop traversals whenever split-horizon is globally disabled on hubs.",
      "d": "EIGRP automatically activates route tagging and metric overriding on all mGRE tunnels to suppress routing feedback loops."
    }
  },
  {
    "id": "enarsi-loop-x03",
    "format": "cli-analysis",
    "prompt": "R1 and R2 mutually redistribute between OSPF and EIGRP using the symmetric tagging policy shown on R1 (R2 is identical). A route 10.80.1.0/24 originates natively in OSPF and is redistributed into EIGRP on R1. What happens when R2 evaluates 10.80.1.0/24 for redistribution back into OSPF?",
    "options": [
      {
        "id": "a",
        "text": "R2 redistributes 10.80.1.0/24 back into OSPF with tag 170 applied by the outbound route-map policy rules."
      },
      {
        "id": "b",
        "text": "R2 matches deny 10 against tag 110 inside EIGRP_TO_OSPF route-map and blocks the incoming redistribution."
      },
      {
        "id": "c",
        "text": "R1 drops 10.80.1.0/24 locally because the set tag 110 statement directly conflicts with administrative distance of 110."
      },
      {
        "id": "d",
        "text": "R2 converts incoming tag 110 into an equivalent BGP AS_PATH segment and rejects it as an inter-domain routing loop."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Symmetric tagging assigns tag 110 to routes leaving OSPF into EIGRP, and blocks tag 110 from returning from EIGRP back into OSPF (and vice versa with tag 170). This cleanly breaks two-way domain feedback loops across multiple ASBRs.",
    "cliSnippet": "route-map OSPF_TO_EIGRP deny 10\n match tag 170\nroute-map OSPF_TO_EIGRP permit 20\n set tag 110\n!\nroute-map EIGRP_TO_OSPF deny 10\n match tag 110\nroute-map EIGRP_TO_OSPF permit 20\n set tag 170",
    "optionBreakdown": {
      "a": "R2 redistributes 10.80.1.0/24 back into OSPF with tag 170 applied by the outbound route-map policy rules.",
      "b": "R2 matches deny 10 against tag 110 inside EIGRP_TO_OSPF route-map and blocks the incoming redistribution.",
      "c": "R1 drops 10.80.1.0/24 locally because the set tag 110 statement directly conflicts with administrative distance of 110.",
      "d": "R2 converts incoming tag 110 into an equivalent BGP AS_PATH segment and rejects it as an inter-domain routing loop."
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
        "text": "Routes summarized via summary-address without explicit tags, or NSSA ABR translating Type-7 to Type-5 LSAs."
      },
      {
        "id": "c",
        "text": "Whenever OSPF runs over a point-to-point Ethernet link utilizing standard multicast destination IP addresses."
      },
      {
        "id": "d",
        "text": "OSPF Type-5 LSAs only carry 8-bit route tags natively, causing tag values above 255 to wrap around automatically."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Both OSPF Type-5/Type-7 External LSAs and EIGRP external routes carry a 32-bit unsigned route tag. However, summarizing external prefixes at an ASBR (\"summary-address\") creates a new aggregate LSA with tag 0 unless a tag is explicitly set, and VRF-enabled OSPF processes may interact with domain-tag checks.",
    "optionBreakdown": {
      "a": "When a Type-5 External LSA crosses an Area Border Router into another standard OSPF non-backbone area.",
      "b": "Routes summarized via summary-address without explicit tags, or NSSA ABR translating Type-7 to Type-5 LSAs.",
      "c": "Whenever OSPF runs over a point-to-point Ethernet link utilizing standard multicast destination IP addresses.",
      "d": "OSPF Type-5 LSAs only carry 8-bit route tags natively, causing tag values above 255 to wrap around automatically."
    }
  },
  {
    "id": "enarsi-loop-x05",
    "format": "scenario",
    "prompt": "An NSSA has two ABRs (ABR1 and ABR2) connecting to Area 0, and an internal ASBR redistributing EIGRP routes into the NSSA as Type-7 LSAs. How does OSPF prevent a Type-7-to-Type-5 translation loop between ABR1 and ABR2?",
    "options": [
      {
        "id": "a",
        "text": "Both ABR1 and ABR2 independently translate every Type-7 LSA into Type-5 LSAs, and Area 0 relies on BGP path ties."
      },
      {
        "id": "b",
        "text": "Only the single elected NSSA Translator ABR translates Type-7 LSAs with P-bit set into Type-5 LSAs."
      },
      {
        "id": "c",
        "text": "ABR1 clears the Propagate bit on Type-5 LSAs before flooding them back into the NSSA area to prevent loops."
      },
      {
        "id": "d",
        "text": "OSPF protocol specifications strictly prohibit more than one Area Border Router from attaching to an NSSA."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Per RFC 3101, when multiple ABRs serve an NSSA, they elect a single Type-7-to-Type-5 translator (highest OSPF Router ID, unless overridden with \"area X nssa translate type7 always\"). Only Type-7 LSAs with the Propagate (P) bit set are translated into Type-5 LSAs, preventing duplicate/looped external flooding.",
    "optionBreakdown": {
      "a": "Both ABR1 and ABR2 independently translate every Type-7 LSA into Type-5 LSAs, and Area 0 relies on BGP path ties.",
      "b": "Only the single elected NSSA Translator ABR translates Type-7 LSAs with P-bit set into Type-5 LSAs.",
      "c": "ABR1 clears the Propagate bit on Type-5 LSAs before flooding them back into the NSSA area to prevent loops.",
      "d": "OSPF protocol specifications strictly prohibit more than one Area Border Router from attaching to an NSSA."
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
        "text": "No, because internal EIGRP administrative distance of 90 is lower than OSPF metric distance of 110."
      },
      {
        "id": "c",
        "text": "Yes, unless distance ospf external 175 is explicitly configured globally on router R3 to adjust paths."
      },
      {
        "id": "d",
        "text": "No, because OSPF routers never accept or redistribute EIGRP internal routes under RFC specifications."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "For native EIGRP internal routes (AD 90), R2 prefers its direct EIGRP path (AD 90) over the redistributed OSPF O E2 route (AD 110). The classic AD inversion problem only strikes EIGRP EXTERNAL routes (D EX, AD 170 > OSPF 110) or RIP routes (AD 120 > OSPF 110).",
    "optionBreakdown": {
      "a": "Yes, because OSPF administrative distance of 110 strictly overrides internal EIGRP distance of 90.",
      "b": "No, because internal EIGRP administrative distance of 90 is lower than OSPF metric distance of 110.",
      "c": "Yes, unless distance ospf external 175 is explicitly configured globally on router R3 to adjust paths.",
      "d": "No, because OSPF routers never accept or redistribute EIGRP internal routes under RFC specifications."
    }
  },
  {
    "id": "enarsi-redist-x02",
    "format": "single-choice",
    "prompt": "R1 runs EIGRP on Gi0/1 (10.1.12.0/24) and OSPF on Gi0/2 (10.1.23.0/24), and redistributes EIGRP into OSPF. Why does 10.1.12.0/24 appear in OSPF on downstream R3 even though \"redistribute connected\" was NOT configured on R1?",
    "options": [
      {
        "id": "a",
        "text": "OSPF automatically redistributes all active connected interfaces on every ASBR regardless of settings."
      },
      {
        "id": "b",
        "text": "Connected interface Gi0/1 participates in EIGRP via network statement configuration."
      },
      {
        "id": "c",
        "text": "EIGRP automatically converts all local connected interfaces into static routes prior to redistribution."
      },
      {
        "id": "d",
        "text": "Only loopback interfaces require explicit redistribute connected statements in Cisco IOS software."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Redistribution inspects the RIB for routes owned by the source protocol AND connected interfaces that are actively enabled under that source protocol's \"network\" statements. A connected interface NOT covered by EIGRP (or filtered with passive/other protocol) would require \"redistribute connected\".",
    "optionBreakdown": {
      "a": "OSPF automatically redistributes all active connected interfaces on every ASBR regardless of settings.",
      "b": "Connected interface Gi0/1 participates in EIGRP via network statement configuration.",
      "c": "EIGRP automatically converts all local connected interfaces into static routes prior to redistribution.",
      "d": "Only loopback interfaces require explicit redistribute connected statements in Cisco IOS software."
    }
  },
  {
    "id": "enarsi-redist-x03",
    "format": "multi-select",
    "prompt": "Which two conditions must ALL be met (alongside a non-point-to-point/non-passive interface) for an OSPF ASBR to populate a non-zero Forwarding Address (FA) in a Type-5 External LSA? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "The next-hop routing interface actively participates in OSPF protocol operations and is not configured passive."
      },
      {
        "id": "b",
        "text": "The OSPF network type configured on that specific next-hop interface is Broadcast or NBMA."
      },
      {
        "id": "c",
        "text": "The external route is injected as Metric Type 1 (E1) with an explicit metric tag greater than zero."
      },
      {
        "id": "d",
        "text": "The ASBR device must be located inside a Totally Stubby Area configured with summary aggregation and metric filtering."
      }
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "Per RFC 2328, an ASBR sets a non-zero Forwarding Address in a Type-5 LSA when: (1) OSPF is enabled on the ASBR's next-hop interface, (2) the interface is not passive, (3) the OSPF network type is Broadcast or NBMA (not P2P/P2MP), and (4) the next-hop IP falls in the interface's OSPF network range. This eliminates an extra hop through the ASBR on shared segments.",
    "optionBreakdown": {
      "a": "The next-hop routing interface actively participates in OSPF protocol operations and is not configured passive.",
      "b": "The OSPF network type configured on that specific next-hop interface is Broadcast or NBMA.",
      "c": "The external route is injected as Metric Type 1 (E1) with an explicit metric tag greater than zero.",
      "d": "The ASBR device must be located inside a Totally Stubby Area configured with summary aggregation and metric filtering."
    }
  },
  {
    "id": "enarsi-redist-x04",
    "format": "cli-analysis",
    "prompt": "In EIGRP Named Mode, where must \"redistribute ospf 1 metric 100000 10 255 1 1500\" be configured?",
    "options": [
      {
        "id": "a",
        "text": "Directly under the af-interface default configuration sub-mode parameters."
      },
      {
        "id": "b",
        "text": "Inside topology base under address-family ipv4 unicast context."
      },
      {
        "id": "c",
        "text": "Directly under router eigrp ENTERPRISE global configuration mode."
      },
      {
        "id": "d",
        "text": "Inside service-family ipv4 configuration mode under routing process."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "In EIGRP Named Mode, RIB-interaction commands (`redistribute`, `default-metric`, `variance`, `maximum-paths`, `distribute-list`, `distance`) live inside `topology base` under `address-family ipv4|ipv6 unicast autonomous-system <as>`.",
    "cliSnippet": "router eigrp ENTERPRISE\n address-family ipv4 unicast autonomous-system 100\n  !\n  topology base\n   redistribute ospf 1 metric 100000 10 255 1 1500\n  exit-af-topology",
    "optionBreakdown": {
      "a": "Directly under the af-interface default configuration sub-mode parameters.",
      "b": "Inside topology base under address-family ipv4 unicast context.",
      "c": "Directly under router eigrp ENTERPRISE global configuration mode.",
      "d": "Inside service-family ipv4 configuration mode under routing process."
    }
  }
]

for idx, item in enumerate(batch3):
    lens = [len(o['text']) for o in item['options']]
    avg = sum(lens) / len(lens)
    max_corr = max(len(o['text']) for o in item['options'] if o['id'] in item['correctOptionIds'])
    max_wrong = max(len(o['text']) for o in item['options'] if o['id'] not in item['correctOptionIds'])
    print(f"Item {item['id']}: avg={avg:.1f}, lens={lens}, max_corr={max_corr}, max_wrong={max_wrong}")
    for l in lens:
        assert abs(l - avg) / avg <= 0.16, f"Item {item['id']} option len {l} is too far from avg {avg:.1f}"
    assert max_wrong > max_corr, f"Item {item['id']} max_wrong not > max_corr"

print("All validations passed successfully!")
