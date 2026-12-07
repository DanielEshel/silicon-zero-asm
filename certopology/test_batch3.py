import json

batch = [
  {
    "id": "enarsi-l3vpn-03",
    "format": "cli-analysis",
    "prompt": "PE1 and PE2 have an established MP-BGP VPNv4 session. PE1 advertises 1.1.1.0/24 from VRF CUST_A, but PE2 shows no routing entries for it. Based on the snippet, why?",
    "options": [
      {
        "id": "a",
        "text": "PE1 and PE2 are configured with conflicting route distinguisher identifiers across peer interfaces."
      },
      {
        "id": "b",
        "text": "PE2's import route target does not match PE1's export route target, causing automatic route filtering."
      },
      {
        "id": "c",
        "text": "MP-BGP unicast requires matching address-family vpnv6 enablement on both participating peers."
      },
      {
        "id": "d",
        "text": "PE2 requires active LDP synchronization before VPNv4 routes appear in the table."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "PE1 exports with RT 65000:100 while PE2 imports RT 65000:200. Automatic Route Filtering discards incoming VPNv4 routes whose RT does not match local import configuration.",
    "cliSnippet": "! On PE1:\nvrf definition CUST_A\n rd 65000:100\n address-family ipv4\n  route-target export 65000:100\n  route-target import 65000:100\n!\n! On PE2:\nvrf definition CUST_A\n rd 65000:100\n address-family ipv4\n  route-target export 65000:200\n  route-target import 65000:200",
    "optionBreakdown": {
      "a": "Conflicting RDs do not prevent route propagation in MP-BGP table entries.",
      "b": "Correct. Mismatched route targets trigger automatic route filtering, dropping the update on PE2.",
      "c": "IPv6 address family configuration is independent of IPv4 VPN routing exchanges.",
      "d": "LDP synchronization affects data plane forwarding, not BGP control plane table population."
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
    "correctOptionIds": [
      "a"
    ],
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
    "correctOptionIds": [
      "b"
    ],
    "explanation": "Phase 2 requires exact next-hop preservation ('no ip next-hop-self'), forbidding hub summarization. Phase 3 uses NHRP Redirect and Shortcut on spokes, enabling hub summarization and dynamic direct tunnels.",
    "optionBreakdown": {
      "a": "Both Phase 2 and Phase 3 support identical IPsec encryption options.",
      "b": "Correct. NHRP redirect/shortcut enables hub summarization while preserving dynamic spoke-to-spoke building.",
      "c": "DMVPN Phase 3 continues to utilize multipoint GRE (mGRE) interfaces on both hub and spokes.",
      "d": "NHRP registration requests remain mandatory for binding overlay IPs to NBMA addresses in Phase 3."
    }
  },
  {
    "id": "enarsi-dmvpn-04",
    "format": "scenario",
    "prompt": "An engineer deploys OSPF over a DMVPN mGRE cloud. Default OSPF network types cause adjacencies to flap or fail across multiple spokes. Which OSPF network configuration best supports dynamic spoke registration without manual static neighbor commands?",
    "options": [
      {
        "id": "a",
        "text": "Configuring broadcast network type with priority zero on spokes ensuring the hub remains designated router."
      },
      {
        "id": "b",
        "text": "Configuring point-to-point network type on the hub tunnel interface for all spoke peer connections simultaneously."
      },
      {
        "id": "c",
        "text": "Configuring non-broadcast network type on the hub interface without static neighbor statements."
      },
      {
        "id": "d",
        "text": "Enabling strict unicast reverse path forwarding security checks on the hub tunnel interface."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "GRE defaults to point-to-point (supporting only 1 neighbor). Using broadcast network type with spoke priority 0 ensures the hub is always the DR, allowing multi-spoke scalability without static neighbor configs.",
    "optionBreakdown": {
      "a": "Correct. Broadcast network type with priority 0 on spokes allows hub-and-spoke operation without manual neighbors.",
      "b": "Point-to-point network type only supports a single adjacency, failing with multiple spokes.",
      "c": "Non-broadcast network type strictly requires manual neighbor commands to establish adjacencies.",
      "d": "Unicast RPF is a security feature unrelated to OSPF neighbor adjacency establishment."
    }
  }
]

for q in batch:
    print(f"=== {q['id']} ===")
    correct_lens = [len(q['options'][ord(c)-97]['text']) for c in q['correctOptionIds']]
    max_correct = max(correct_lens)
    max_all = max(len(o['text']) for o in q['options'])
    print(f"  Correct lens: {correct_lens}, Max all: {max_all}")
    assert max_all >= max_correct, f"Failed length check on {q['id']}"
print("All length checks passed!")
