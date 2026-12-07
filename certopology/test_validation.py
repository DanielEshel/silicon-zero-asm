import json

batch_1 = [
  {
    "id": "enarsi-pbr-02",
    "format": "multi-select",
    "prompt": "Which two statements accurately describe Cisco IOS-XE PBR next-hop behavior and local traffic evaluation? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "\"set ip next-hop\" bypasses the routing table, whereas \"set ip default next-hop\" consults RIB first."
      },
      {
        "id": "b",
        "text": "Applying \"ip policy route-map\" on an inbound interface also evaluates packets originating from router CPU."
      },
      {
        "id": "c",
        "text": "\"ip local policy route-map\" applies PBR specifically to control-plane and router-generated IP packets."
      },
      {
        "id": "d",
        "text": "PBR policies are evaluated strictly after destination-based Cisco Express Forwarding table lookups."
      }
    ],
    "correctOptionIds": ["a", "c"],
    "explanation": "\"set ip next-hop\" forces the next hop prior to consulting the routing table. \"set ip default next-hop\" checks the RIB first and only applies if there is no explicit match (ignoring any 0.0.0.0/0 default route). Interface \"ip policy route-map\" affects transit traffic arriving inbound, while \"ip local policy route-map\" is required for router-originated packets.",
    "optionBreakdown": {
      "a": "Correct. set ip next-hop bypasses RIB, whereas set ip default next-hop consults RIB first.",
      "b": "Incorrect. Interface policy route-map only affects transit traffic, not router-generated traffic.",
      "c": "Correct. ip local policy route-map applies PBR to control-plane and router-generated packets.",
      "d": "Incorrect. PBR policies are evaluated before destination-based CEF table lookups."
    }
  },
  {
    "id": "enarsi-loop-02",
    "format": "multi-select",
    "prompt": "Which two techniques effectively prevent a route learned from Protocol A and redistributed into Protocol B at ASBR1 from being redistributed back into Protocol A at ASBR2? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Applying redistribution route-maps to set unique tags and denying those tags on reverse paths."
      },
      {
        "id": "b",
        "text": "Enabling \"ip split-horizon\" explicitly on all autonomous system boundary router transit interfaces."
      },
      {
        "id": "c",
        "text": "Using prefix-lists in redistribution route-maps so ASBRs only advertise native domain subnets."
      },
      {
        "id": "d",
        "text": "Configuring identical seed metrics on both boundary routers participating in redistribution."
      }
    ],
    "correctOptionIds": ["a", "c"],
    "explanation": "Route tagging (marking redistributed routes with a tag and denying that tag from being redistributed back into the originating protocol) and explicit prefix filtering (permitting only native subnets of each domain) both stop domain feedback loops. Split-horizon and identical seed metrics do not prevent cross-ASBR redistribution loops.",
    "optionBreakdown": {
      "a": "Correct. Route-maps set unique tags and deny them on reverse redistribution to prevent loops.",
      "b": "Incorrect. Split-horizon does not prevent redistribution feedback loops between different routing protocols.",
      "c": "Correct. Distribute-lists and prefix-lists ensure each ASBR only redistributes native domain prefixes.",
      "d": "Incorrect. Seed metrics affect route selection and path cost, not redistribution looping prevention."
    }
  },
  {
    "id": "enarsi-loop-03",
    "format": "cli-analysis",
    "prompt": "An engineer configures route tagging on R1 to prevent OSPF routes from looping back into OSPF when redistributing EIGRP into OSPF. After applying the configuration, NO EIGRP routes appear in the OSPF database at all. What is the root cause?",
    "options": [
      {
        "id": "a",
        "text": "OSPF route-maps cannot evaluate tag attributes assigned to EIGRP internal routing entries."
      },
      {
        "id": "b",
        "text": "Route-map lacks a trailing permit statement, causing the implicit deny to drop all routes."
      },
      {
        "id": "c",
        "text": "The subnets keyword is syntactically incompatible with route-maps under OSPF processes."
      },
      {
        "id": "d",
        "text": "Tag 110 is a reserved system identifier reserved exclusively for OSPF Area 0 LSAs."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Every Cisco route-map ends with an implicit \"deny any\". Because EIGRP_TO_OSPF only contains \"deny 10\" and lacks a subsequent \"permit 20\" clause (with no match statement to allow all untagged routes), every EIGRP prefix is dropped during redistribution.",
    "cliSnippet": "route-map EIGRP_TO_OSPF deny 10\n match tag 110\n!\nrouter ospf 1\n redistribute eigrp 100 subnets route-map EIGRP_TO_OSPF",
    "optionBreakdown": {
      "a": "Incorrect. OSPF route-maps can match tag values on external and internal routes alike.",
      "b": "Correct. The missing trailing permit sequence causes the implicit deny to drop all other routes.",
      "c": "Incorrect. Subnets keyword can be combined with route-maps without syntax restrictions.",
      "d": "Incorrect. Tag values are arbitrary integers and carry no architectural reservations."
    }
  },
  {
    "id": "enarsi-loop-04",
    "format": "scenario",
    "prompt": "R1 and R2 mutually redistribute between OSPF Area 0 and EIGRP AS 100, with route tagging configured to block feedback loops. However, when a new external route (192.0.2.0/24) is injected into EIGRP on R3, R2 still routes traffic for 192.0.2.0/24 across the OSPF backbone via R1 instead of directly to R3. Which additional change fixes this suboptimal path?",
    "options": [
      {
        "id": "a",
        "text": "Configure modified administrative distance so native EIGRP external routes are preferred."
      },
      {
        "id": "b",
        "text": "Change the OSPF external metric type from Type-2 to Type-1 on both boundary routers."
      },
      {
        "id": "c",
        "text": "Enable stub routing configuration on both boundary routers for the EIGRP domain."
      },
      {
        "id": "d",
        "text": "Remove all route tag filters on R1 and R2 to allow lowest-cost path selection."
      }
    ],
    "correctOptionIds": ["a"],
    "explanation": "Route tagging stops redistribution loops, but does not fix AD-driven suboptimal routing. Because OSPF external AD (110) is lower than EIGRP external AD (170), R2 prefers the OSPF O E2 route from R1 over its direct EIGRP D EX route to R3. Raising OSPF external AD above 170 (e.g., 175) or lowering EIGRP external AD below 110 (e.g., 105) restores optimal direct forwarding.",
    "optionBreakdown": {
      "a": "Correct. Raising OSPF external AD above 170 ensures EIGRP external routes are preferred locally.",
      "b": "Incorrect. Changing metric type from E2 to E1 affects metric cost calculation, not administrative distance.",
      "c": "Incorrect. EIGRP stub configuration restricts query propagation but does not alter path preference.",
      "d": "Incorrect. Removing tags would reintroduce redistribution routing loops."
    }
  },
  {
    "id": "enarsi-ospf-01",
    "format": "single-choice",
    "prompt": "Which OSPF area configuration blocks Type-3, Type-4, and Type-5 LSAs while allowing an internal ASBR to inject redistributed external routes into the area as Type-7 LSAs?",
    "options": [
      {
        "id": "a",
        "text": "Standard stub area suppressing external LSAs and advertising default summary routes."
      },
      {
        "id": "b",
        "text": "Totally stubby area suppressing summary LSAs and filtering external LSAs."
      },
      {
        "id": "c",
        "text": "Not-so-stubby area supporting ASBR translation and processing Type-7 LSAs."
      },
      {
        "id": "d",
        "text": "Totally NSSA suppressing summary and external LSAs while allowing Type-7."
      }
    ],
    "correctOptionIds": ["d"],
    "explanation": "A standard NSSA blocks Type-4 and Type-5 LSAs and allows Type-7 LSAs, but still permits Type-3 inter-area Summary LSAs from the ABR. Adding \"no-summary\" on the ABR creates a Totally NSSA, which blocks Type-3 LSAs (except a single Type-3 default route 0.0.0.0/0) in addition to Type-4 and Type-5 LSAs, while still permitting Type-7 LSAs inside the area.",
    "optionBreakdown": {
      "a": "Stub areas block external Type-5 LSAs but still permit summary and external routes depending on configuration.",
      "b": "Totally stubby areas block Type-3, Type-4, and Type-5 LSAs, but do not support Type-7 NSSA translation for ASBRs.",
      "c": "Standard NSSA allows Type-7 LSAs and blocks Type-5, but still permits Type-3 inter-area summaries unless no-summary is added.",
      "d": "Correct. Totally NSSA blocks Type-3, Type-4, and Type-5 LSAs while permitting internal ASBRs to inject Type-7 LSAs."
    }
  },
  {
    "id": "enarsi-ospf-02",
    "format": "multi-select",
    "prompt": "Which two statements about OSPF adjacency states and network types are true? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Two OSPF routers on a broadcast segment remaining in 2-WAY/DROTHER state with each other reflects standard network behavior."
      },
      {
        "id": "b",
        "text": "An OSPF neighbor state getting permanently stuck in EXSTART or EXCHANGE phase is primarily caused by hello timer mismatches."
      },
      {
        "id": "c",
        "text": "Mismatched link types of Broadcast and Point-to-Point with matching timers form full adjacencies but fail SPF route installation."
      },
      {
        "id": "d",
        "text": "The OSPF Point-to-Multipoint network type mandates an active Designated Router and Backup Designated Router election process."
      }
    ],
    "correctOptionIds": ["a", "c"],
    "explanation": "On broadcast segments, DROTHER routers only form FULL adjacencies with the DR and BDR, staying in 2-WAY with other DROTHERs. Mismatched OSPF network types (Broadcast vs Point-to-Point) with matching Hello/Dead timers (10s/40s) reach FULL, but their Type-1 Router LSAs disagree on link type (transit network vs p2p link), breaking SPF route calculation. EXSTART/EXCHANGE stalls are normally caused by MTU mismatch (or duplicate Router ID).",
    "optionBreakdown": {
      "a": "Correct. DROTHER routers on broadcast segments maintain 2-WAY adjacency state with each other during normal operation.",
      "b": "Incorrect. EXSTART or EXCHANGE stalls are primarily caused by MTU mismatches or duplicate Router IDs rather than hello timer mismatches.",
      "c": "Correct. Mismatched broadcast and point-to-point network types with matching timers form full adjacencies but fail SPF route calculation due to link-type disagreement.",
      "d": "Incorrect. Point-to-Multipoint network types do not elect a Designated Router or Backup Designated Router."
    }
  },
  {
    "id": "enarsi-vrf-04",
    "format": "scenario",
    "prompt": "On a single VRF-Lite router (no MPLS backbone), an engineer needs to leak shared-services prefix 10.99.0.0/24 from VRF_SHARED into VRF_CORP locally without an external hairpin cable. Which set of configurations enables local VRF-to-VRF route leaking via MP-BGP?",
    "options": [
      {
        "id": "a",
        "text": "Define matching route distinguishers and route targets under both VRF definitions, then advertise prefixes under BGP IPv4 VRF address family."
      },
      {
        "id": "b",
        "text": "Configure capability vrf-lite under both virtual routing instances and run OSFR routing process instance one inside both VRF tables."
      },
      {
        "id": "c",
        "text": "Configure static routing entries pointing shared services prefix toward Null0 interface and enable CEF switching across the device."
      },
      {
        "id": "d",
        "text": "Enable MPLS IP transport services across loopback interfaces so label distribution protocol distributes local virtual routing labels."
      }
    ],
    "correctOptionIds": ["a"],
    "explanation": "Even on a single standalone VRF-Lite router with no MPLS peers, local MP-BGP (\"router bgp <as>\" with \"address-family ipv4 vrf VRF_SHARED\" and \"VRF_CORP\") uses each VRF's Route Distinguisher (rd) and Route Targets (export/import) to leak routes between VRFs in the control plane and install cross-VRF CEF entries.",
    "optionBreakdown": {
      "a": "Correct. Defining route targets and advertising prefixes under BGP VRF address family enables local route leaking.",
      "b": "Incorrect. OSPF multi-instance configuration inside separate VRFs does not leak routes without explicit redistribution.",
      "c": "Incorrect. Pointing static routes to Null0 discards traffic rather than leaking routes between separate VRFs.",
      "d": "Incorrect. MPLS IP transport and LDP are unnecessary for local VRF route leaking on a single router device."
    }
  },
  {
    "id": "enarsi-l3vpn-04",
    "format": "scenario",
    "prompt": "Customer sites running OSPF Area 0 across an MPLS L3VPN backbone also maintain a direct Ethernet backdoor link in Area 0. Despite a lower OSPF cost across the MPLS core, traffic persistently traverses the slower backdoor link. Why, and how is it resolved?",
    "options": [
      {
        "id": "a",
        "text": "MPLS converts OSPF to inter-area Type-3 LSAs while the backdoor uses intra-area Type-1 LSAs; configuring a sham-link resolves it."
      },
      {
        "id": "b",
        "text": "The core injects DN bits into Type-1 LSAs requiring capability vrf-lite activation on edge routing devices."
      },
      {
        "id": "c",
        "text": "MP-BGP converts all PE-CE OSPF routes into external E2 routes requiring E1 metric adjustments."
      },
      {
        "id": "d",
        "text": "LDP filtering drops OSPF multicast traffic requiring explicit neighbor command configurations."
      }
    ],
    "correctOptionIds": ["a"],
    "explanation": "OSPF routes across MPLS L3VPN appear as Inter-Area Type-3 LSAs, while backdoor links carry Intra-Area Type-1 LSAs. OSPF always prefers Intra-Area over Inter-Area. An OSPF Sham-Link makes the MPLS path appear as Intra-Area.",
    "optionBreakdown": {
      "a": "Correct. Type-1 intra-area paths beat Type-3 inter-area paths; a sham-link forces intra-area treatment.",
      "b": "DN bits prevent routing loops in shared service architectures, not path selection preferences.",
      "c": "PE-CE OSPF interaction rules depend on sham-links rather than E1/E2 metric type modifications.",
      "d": "Multicast filtering does not alter OSPF LSA type generation across PE routers."
    }
  },
  {
    "id": "enarsi-dmvpn-01",
    "format": "single-choice",
    "prompt": "What primary architectural capability distinguishes DMVPN Phase 3 from DMVPN Phase 2 deployments?",
    "options": [
      {
        "id": "a",
        "text": "Phase 3 introduces mandatory IPsec transport mode encryption while Phase 2 relies on plaintext GRE."
      },
      {
        "id": "b",
        "text": "Phase 3 utilizes NHRP redirect and shortcut mechanisms allowing hub route summarization with dynamic spoke-to-spoke tunnels."
      },
      {
        "id": "c",
        "text": "Phase 3 replaces multipoint GRE interfaces with dedicated point-to-point GRE tunnels across all spoke routers."
      },
      {
        "id": "d",
        "text": "Phase 3 completely eliminates NHRP registration messaging requirements between spokes and the hub router."
      }
    ],
    "correctOptionIds": ["b"],
    "explanation": "Phase 2 requires exact next-hop preservation (\"no ip next-hop-self\"), forbidding hub summarization. Phase 3 uses NHRP Redirect and Shortcut on spokes, enabling hub summarization and dynamic direct tunnels.",
    "optionBreakdown": {
      "a": "Both Phase 2 and Phase 3 support identical IPsec encryption options.",
      "b": "Correct. NHRP redirect/shortcut enables hub summarization while preserving dynamic spoke-to-spoke building.",
      "c": "DMVPN Phase 3 continues to utilize multipoint GRE (mGRE) interfaces on both hub and spokes.",
      "d": "NHRP registration requests remain mandatory for binding overlay IPs to NBMA addresses in Phase 3."
    }
  }
]

for item in batch_1:
    print(f"=== {item['id']} ==p")
    lengths = [(opt['id'], len(opt['text']), opt['id'] in item['correctOptionIds']) for opt in item['options']]
    max_len = max(l[1] for l in lengths)
    min_len = min(l[1] for l in lengths)
    print(f"Lengths: {lengths}")
    print(f"Min: {min_len}, Max: {max_len}, Diff %: {(max_len - min_len) / min_len * 100:.1f}%")
    correct_lens = [l[1] for l in lengths if l[2]]
    wrong_lens = [l[1] for l in lengths if not l[2]]
    max_corr = max(correct_lens)
    max_wrong = max(wrong_lens)
    print(f"Max Correct: {max_corr}, Max Wrong: {max_wrong}")
    if max_wrong > max_corr:
        print("PASS: At least one wrong option has strictly more characters than the longest correct option.")
    else:
        print("FAIL: No wrong option is longer than the longest correct option!")
