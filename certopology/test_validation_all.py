import json

batch_1 = [
  {
    "id": "enarsi-pbr-02",
    "options": [
      {"id": "a", "text": "\"set ip next-hop\" bypasses the routing table, whereas \"set ip default next-hop\" consults RIB first."},
      {"id": "b", "text": "Applying \"ip policy route-map\" on an inbound interface also evaluates packets originating from router CPU."},
      {"id": "c", "text": "\"ip local policy route-map\" applies PBR specifically to control-plane and router-generated IP packets."},
      {"id": "d", "text": "PBR policies are evaluated strictly after destination-based Cisco Express Forwarding table lookups."}
    ],
    "correctOptionIds": ["a", "c"]
  },
  {
    "id": "enarsi-loop-02",
    "options": [
      {"id": "a", "text": "Applying redistribution route-maps to set unique tags and denying those tags on reverse paths."},
      {"id": "b", "text": "Enabling \"ip split-horizon\" explicitly on all autonomous system boundary router transit interfaces."},
      {"id": "c", "text": "Using prefix-lists in redistribution route-maps so ASBRs only advertise native domain subnets."},
      {"id": "d", "text": "Configuring identical seed metrics on both boundary routers participating in redistribution."}
    ],
    "correctOptionIds": ["a", "c"]
  },
  {
    "id": "enarsi-loop-03",
    "options": [
      {"id": "a", "text": "OSPF route-maps cannot evaluate tag attributes assigned to EIGRP internal routing table entries."},
      {"id": "b", "text": "Route-map lacks a trailing permit statement, causing the implicit deny to drop all routes."},
      {"id": "c", "text": "The subnets keyword is syntactically incompatible with route-maps under OSPF processes."},
      {"id": "d", "text": "Tag 110 is a reserved system identifier reserved exclusively for OSPF Area 0 LSAs."}
    ],
    "correctOptionIds": ["b"]
  },
  {
    "id": "enarsi-loop-04",
    "options": [
      {"id": "a", "text": "Configure modified AD so native EIGRP routes are preferred."},
      {"id": "b", "text": "Change the OSPF external metric type from Type-2 to Type-1 across both boundary routers."},
      {"id": "c", "text": "Enable stub routing configuration on both boundary routers for the EIGRP domain."},
      {"id": "d", "text": "Remove all route tag filters on R1 and R2 to allow lowest-cost path selection."}
    ],
    "correctOptionIds": ["a"]
  },
  {
    "id": "enarsi-ospf-01",
    "options": [
      {"id": "a", "text": "Standard stub area suppressing external LSAs and advertising default summary routes."},
      {"id": "b", "text": "Totally stubby area suppressing summary LSAs and filtering external LSAs."},
      {"id": "c", "text": "Not-so-stubby area supporting ASBR translation and processing Type-7 LSAs."},
      {"id": "d", "text": "Totally NSSA suppressing summary and external LSAs while allowing Type-7."}
    ],
    "correctOptionIds": ["d"]
  },
  {
    "id": "enarsi-ospf-02",
    "options": [
      {"id": "a", "text": "DROTHER routers on broadcast segments maintain 2-WAY adjacency states with each other."},
      {"id": "b", "text": "An OSPF neighbor state getting permanently stuck in EXSTART or EXCHANGE phase is primarily caused by hello timer mismatches."},
      {"id": "c", "text": "Mismatched link types of Broadcast and Point-to-Point with matching timers form full adjacencies but fail SPF route calculation."},
      {"id": "d", "text": "The OSPF Point-to-Multipoint network type mandates an active Designated Router and Backup Designated Router election process across interface links."}
    ],
    "correctOptionIds": ["a", "c"]
  },
  {
    "id": "enarsi-vrf-04",
    "options": [
      {"id": "a", "text": "Configure matching route targets and advertise prefixes under BGP routing address family."},
      {"id": "b", "text": "Configure capability vrf-lite under both virtual routing instances and run OSFR routing process instance one inside both VRF tables."},
      {"id": "c", "text": "Configure static routing entries pointing shared services prefix toward Null0 interface and enable CEF switching across device."},
      {"id": "d", "text": "Enable MPLS IP transport services across loopback interfaces so label distribution protocol distributes local virtual routing labels."}
    ],
    "correctOptionIds": ["a"]
  },
  {
    "id": "enarsi-l3vpn-04",
    "options": [
      {"id": "a", "text": "MPLS converts OSPF to Type-3 LSAs; deploying an OSPF sham-link resolves it."},
      {"id": "b", "text": "The core injects DN bits into Type-1 LSAs requiring capability vrf-lite activation on edge routing devices across core infrastructure."},
      {"id": "c", "text": "MP-BGP converts all PE-CE OSPF routes into external E2 routes requiring E1 metric adjustments across redistribution boundary routers."},
      {"id": "d", "text": "LDP filtering drops OSPF multicast traffic requiring explicit neighbor command configurations across all participating PE-CE interfaces."}
    ],
    "correctOptionIds": ["a"]
  },
  {
    "id": "enarsi-dmvpn-01",
    "options": [
      {"id": "a", "text": "Phase 3 introduces mandatory IPsec transport mode encryption while Phase 2 relies entirely on plaintext GRE tunneling protocols."},
      {"id": "b", "text": "Phase 3 utilizes NHRP redirect and shortcut mechanisms to enable routing optimization."},
      {"id": "c", "text": "Phase 3 replaces multipoint GRE interfaces with dedicated point-to-point GRE tunnels across all participating spoke routers."},
      {"id": "d", "text": "Phase 3 completely eliminates NHRP registration messaging requirements between spokes and the hub router."}
    ],
    "correctOptionIds": ["b"]
  }
]

for item in batch_1:
    qid = item["id"]
    lengths = [(opt["id"], len(opt["text"]), opt["id"] in item["correctOptionIds"]) for opt in item["options"]]
    correct_lens = [l[1] for l in lengths if l[2]]
    wrong_lens = [l[1] for l in lengths if not l[2]]
    max_corr = max(correct_lens)
    max_wrong = max(wrong_lens)
    all_lens = [l[1] for l in lengths]
    avg = sum(all_lens) / len(all_lens)
    max_diff_pct = max(abs(l - avg) / avg * 100 for l in all_lens)
    
    print(f"[{qid}] Lengths: {dict((l[0], l[1]) for l in lengths)} | Max Correct: {max_corr} | Max Wrong: {max_wrong} | Max deviation from avg: {max_diff_pct:.1f}%")
    assert max_wrong > max_corr, f"[{qid}] FAIL: no wrong option longer than max correct!"
    assert max_diff_pct <= 25.0 or (max(all_lens) - min(all_lens)) / min(all_lens) <= 0.50, f"[{qid}] FAIL: length variance too high!"
print("\nALL ITEMS PASSED VALIDATION CHECKS!")
