import json

batch_1 = [
  {
    "id": "enarsi-pbr-02",
    "format": "multi-select",
    "prompt": "Which two statements accurately describe Cisco IOS-XE PBR next-hop behavior and local traffic evaluation? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "\"set ip next-hop\" bypasses the routing table, whereas \"set ip default next-hop\" consults the RIB first."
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
    "correctOptionIds": ["a", "c"]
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
    "correctOptionIds": ["a", "c"]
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
        "text": "The route-map lacks a trailing permit statement, causing the implicit deny to drop all routes."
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
    "correctOptionIds": ["b"]
  },
  {
    "id": "enarsi-loop-04",
    "format": "scenario",
    "prompt": "R1 and R2 mutually redistribute between OSPF Area 0 and EIGRP AS 100, with route tagging configured to block feedback loops. However, when a new external route (192.0.2.0/24) is injected into EIGRP on R3, R2 still routes traffic for 192.0.2.0/24 across the OSPF backbone via R1 instead of directly to R3. Which additional change fixes this suboptimal path?",
    "options": [
      {
        "id": "a",
        "text": "Configure modified administrative distance so native EIGRP external routes are preferred over OSPF."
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
    "correctOptionIds": ["a"]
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
    "correctOptionIds": ["d"]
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
    "correctOptionIds": ["a", "c"]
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
    "correctOptionIds": ["a"]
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
    "correctOptionIds": ["a"]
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
    "correctOptionIds": ["b"]
  }
]

for item in batch_1:
    print(f"=== {item['id']} ===")
    lengths = {opt['id']: len(opt['text']) for opt in item['options']}
    for oid, l in lengths.items():
        print(f"  {oid} ({l}): {item['options'][[o['id'] for o in item['options']].index(oid)]['text']}")
