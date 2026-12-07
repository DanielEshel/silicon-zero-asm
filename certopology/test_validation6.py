import json

batch_1 = [
  {
    "id": "enarsi-ospf-02",
    "format": "multi-select",
    "prompt": "Which two statements about OSPF adjacency states and network types are true? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "DROTHER routers on broadcast segments maintain 2-WAY adjacency states with each other."
      },
      {
        "id": "b",
        "text": "An OSPF neighbor state getting permanently stuck in EXSTART or EXCHANGE phase is primarily caused by hello timer mismatches."
      },
      {
        "id": "c",
        "text": "Mismatched link types of Broadcast and Point-to-Point with matching timers form full adjacencies but fail SPF route calculation."
      },
      {
        "id": "d",
        "text": "The OSPF Point-to-Multipoint network type mandates an active Designated Router and Backup Designated Router election process across interface links."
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
        "text": "Configure matching route targets and advertise prefixes under BGP routing address family."
      },
      {
        "id": "b",
        "text": "Configure capability vrf-lite under both virtual routing instances and run OSFR routing process instance one inside both VRF tables."
      },
      {
        "id": "c",
        "text": "Configure static routing entries pointing shared services prefix toward Null0 interface and enable CEF switching across device."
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
        "text": "MPLS converts OSPF to Type-3 LSAs; deploying an OSPF sham-link resolves it."
      },
      {
        "id": "b",
        "text": "The core injects DN bits into Type-1 LSAs requiring capability vrf-lite activation on edge routing devices across core infrastructure."
      },
      {
        "id": "c",
        "text": "MP-BGP converts all PE-CE OSPF routes into external E2 routes requiring E1 metric adjustments across redistribution boundary routers."
      },
      {
        "id": "d",
        "text": "LDP filtering drops OSPF multicast traffic requiring explicit neighbor command configurations across all participating PE-CE interfaces."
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
        "text": "Phase 3 introduces mandatory IPsec transport mode encryption while Phase 2 relies entirely on plaintext GRE tunneling protocols."
      },
      {
        "id": "b",
        "text": "Phase 3 utilizes NHRP redirect and shortcut mechanisms to enable routing optimization."
      },
      {
        "id": "c",
        "text": "Phase 3 replaces multipoint GRE interfaces with dedicated point-to-point GRE tunnels across all participating spoke routers."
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
    lengths = [len(opt['text']) for opt in item['options']]
    avg_len = sum(lengths) / len(lengths)
    print(f"Lengths: {lengths}, Avg: {avg_len:.1f}")
    for opt in item['options']:
        diff = abs(len(opt['text']) - avg_len) / avg_len * 100
        print(f"  {opt['id']} ({len(opt['text'])} chars, {diff:.1f}% from avg): {opt['text']}")
