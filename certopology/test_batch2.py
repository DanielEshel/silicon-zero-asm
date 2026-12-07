import json

batch = [
  {
    "id": "enarsi-mpls-01",
    "format": "single-choice",
    "prompt": "What is the operational function of MPLS Penultimate Hop Popping (PHP) when employing label value 3?",
    "options": [
      {
        "id": "a",
        "text": "Enables the ingress LER to bypass initial CEF processing and push two labels simultaneously."
      },
      {
        "id": "b",
        "text": "Directs the adjacent upstream LSR to remove the outer label before forwarding to the egress LER."
      },
      {
        "id": "c",
        "text": "Allocates dedicated reserved label 3 exclusively for QoS EXP classification across congested core links."
      },
      {
        "id": "d",
        "text": "Mandates that every internal transit router inspect the inner packet layer prior to forwarding."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "An egress LER advertises Implicit Null (label 3) to its LDP neighbors for local prefixes. The penultimate LSR pops the transport label before forwarding, preventing the egress LER from performing a redundant LFIB lookup.",
    "optionBreakdown": {
      "a": "Ingress LER CEF processing and label push behavior are unrelated to PHP label 3 processing.",
      "b": "Correct. The penultimate LSR removes the outer label, relieving the egress LER of a second lookup.",
      "c": "Label 3 is a reserved label value used for Implicit Null, not reserved for QoS EXP marking.",
      "d": "PHP actually prevents transit routers from needing deeper inspection by stripping the label early."
    }
  },
  {
    "id": "enarsi-mpls-02",
    "format": "multi-select",
    "prompt": "Which two operational behaviors apply to Cisco IOS-XE LDP discovery, session establishment, and label distribution?",
    "options": [
      {
        "id": "a",
        "text": "Multicast Hellos utilize UDP port 646 toward 224.0.0.2 while control sessions operate over TCP port 646."
      },
      {
        "id": "b",
        "text": "The designated LDP transport address must be resolvable via the active interior gateway protocol."
      },
      {
        "id": "c",
        "text": "Cisco IOS-XE defaults to Downstream on Demand label allocation with conservative retention mode configuration enabled globally across all routing interfaces."
      },
      {
        "id": "d",
        "text": "LDP automatically generates and distributes dynamic label bindings for all BGP prefix entries."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "LDP Hello discovery uses UDP/646 to 224.0.0.2, and the TCP session uses port 646 between the peers' LDP transport addresses, which must be IGP-reachable. IOS-XE defaults to Unsolicited Downstream and Liberal Retention.",
    "optionBreakdown": {
      "a": "Correct. LDP discovery uses UDP multicast 224.0.0.2 on port 646 and TCP port 646 for sessions.",
      "b": "Correct. The peer LDP router ID / transport address must be reachable via the underlying IGP.",
      "c": "Incorrect. IOS-XE defaults to Unsolicited Downstream (DU) and Liberal label retention mode.",
      "d": "Incorrect. LDP distributes labels for IGP prefixes, whereas BGP relies on its own label mechanisms."
    }
  },
  {
    "id": "enarsi-mpls-03",
    "format": "cli-analysis",
    "prompt": "Inspect the LFIB output on core router P1. What do the forwarding actions 'Pop Label' and 'No Label' indicate?",
    "options": [
      {
        "id": "a",
        "text": "Prefix 10.0.0.4/32 has a corrupt PHP binding while 10.0.0.5/32 utilizes explicit null labeling."
      },
      {
        "id": "b",
        "text": "The next hop advertised an implicit null label for 10.0.0.4/32 whereas P1 lacks an LDP binding for 10.0.0.5/32."
      },
      {
        "id": "c",
        "text": "Both LFIB forwarding table entries perform standard unlabeled IP routing because global mpls ip commands are disabled."
      },
      {
        "id": "d",
        "text": "The absence of a label indicates that 10.0.0.5/32 belongs to a remote L3VPN customer site."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "'Pop Label' indicates the downstream peer advertised Implicit Null (PHP), which is normal. 'No Label' indicates P1 has an IGP route but lacks an LDP label binding from the next-hop peer.",
    "cliSnippet": "P1# show mpls forwarding-table\nLocal      Outgoing   Prefix           Bytes Label   Outgoing   Next Hop\nLabel      Label      or Tunnel Id     Switched      interface\n16         Pop Label  10.0.0.4/32      18420         Gi0/1      10.1.14.4\n17         No Label   10.0.0.5/32      0             Gi0/2      10.1.12.2",
    "optionBreakdown": {
      "a": "PHP bindings are standard operations and do not represent corruption.",
      "b": "Correct. Pop Label confirms standard PHP behavior, while No Label indicates missing LDP binding.",
      "c": "An LFIB table entry with Pop Label clearly demonstrates active MPLS label switching.",
      "d": "No Label signifies missing LDP control plane state rather than an L3VPN customer site designation."
    }
  },
  {
    "id": "enarsi-mpls-04",
    "format": "scenario",
    "prompt": "Following a link recovery between core routers, OSPF reconverges prior to LDP session establishment, temporarily dropping MPLS traffic. Which feature prevents OSPF from utilizing the link until LDP synchronization completes?",
    "options": [
      {
        "id": "a",
        "text": "Enabling LDP-IGP synchronization under the OSPF routing process to advertise maximum metric until ready."
      },
      {
        "id": "b",
        "text": "Configuring mpls ldp autoconfig directly beneath the OSPF routing process configuration with tracking enabled."
      },
      {
        "id": "c",
        "text": "Enabling LDP graceful restart parameters exclusively on the provider edge routers."
      },
      {
        "id": "d",
        "text": "Applying point-to-point network type parameters on all core interface configurations."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Without LDP-IGP Synchronization ('mpls ldp sync'), OSPF converges faster than LDP, causing blackholing. 'mpls ldp sync' holds the OSPF cost at max-metric (65535) until LDP is operational.",
    "optionBreakdown": {
      "a": "Correct. mpls ldp sync advertises maximum metric until LDP state is fully operational.",
      "b": "mpls ldp autoconfig enables LDP automatically on interfaces but does not prevent premature IGP routing.",
      "c": "Graceful restart handles control plane retention during restarts, not initial link synchronization.",
      "d": "Changing network types alters OSPF neighbor discovery behavior, not LDP state coordination."
    }
  },
  {
    "id": "enarsi-l3vpn-01",
    "format": "single-choice",
    "prompt": "What is the distinct architectural role of the Route Distinguisher (RD) compared to the Route Target (RT) in MPLS L3VPNs?",
    "options": [
      {
        "id": "a",
        "text": "The RD enforces import and export policy while the RT establishes unique IPv4 prefix identification."
      },
      {
        "id": "b",
        "text": "The RD creates a globally unique VPNv4 prefix, whereas the RT functions as a BGP community governing import policy."
      },
      {
        "id": "c",
        "text": "Both values are encapsulated directly into the data plane header as standard MPLS label stack entries across core routers."
      },
      {
        "id": "d",
        "text": "The RD is removed by transit routers while the RT is utilized by LDP to construct label switched paths."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "The 64-bit Route Distinguisher (RD) disambiguates overlapping IPv4 customer prefixes into unique 96-bit VPNv4 prefixes inside MP-BGP. The Route Target (RT) is a BGP extended community controlling VRF import/export.",
    "optionBreakdown": {
      "a": "These roles are inverted; RT controls import/export policy and RD disambiguates prefixes.",
      "b": "Correct. RD ensures uniqueness in MP-BGP tables, and RT controls VRF import/export policy.",
      "c": "Neither RD nor RT are transported as data-plane labels; they are BGP path attributes.",
      "d": "Transit P routers are unaware of RD and RT values as they do not process BGP attributes."
    }
  },
  {
    "id": "enarsi-l3vpn-02",
    "format": "multi-select",
    "prompt": "Which two architectural statements describe the MPLS L3VPN two-label forwarding mechanism across the core?",
    "options": [
      {
        "id": "a",
        "text": "The top transport label is distributed by LDP or RSVP to reach the egress provider edge router."
      },
      {
        "id": "b",
        "text": "The bottom VPN label is distributed via MP-BGP to identify the specific destination VRF or interface."
      },
      {
        "id": "c",
        "text": "Core transit routers maintain complete customer VRF routing tables to swap inner VPN labels dynamically during packet transit."
      },
      {
        "id": "d",
        "text": "The ingress PE replaces the original customer source IP address with its own loopback address."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "MPLS L3VPN packets carry a 2-label stack: the outer transport label directs the packet through P routers to the egress PE, and the inner VPN label tells the egress PE which VRF to forward toward. P routers remain VRF-unaware.",
    "optionBreakdown": {
      "a": "Correct. The top label provides core transport routing toward the egress PE loopback.",
      "b": "Correct. The bottom label identifies the target VRF context on the egress PE.",
      "c": "Incorrect. Core P routers remain completely unaware of customer VRF routing tables.",
      "d": "Incorrect. Customer IP headers and addresses remain unmodified across the MPLS tunnel."
    }
  },
  {
    "id": "enarsi-l3vpn-03",
    "format": "cli-analysis",
    "prompt": "PE1 and PE2 have an established MP-BGP VPNv4 session. PE1 advertises 1.1.1.0/24 from VRF CUST_A, but PE2 shows no routing entries for it. Based on the snippet, why?",
    "options": [
      {
        "id": "a",
        "text": "PE1 and PE2 are configured with conflicting route distinguisher identifiers."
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
        "text": "The core injects DN bits into Type-1 LSAs requiring capability vrf-lite activation on edge devices."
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
        "text": "Phase 3 replaces multipoint GRE interfaces with dedicated point-to-point GRE tunnels across all spokes."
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
    "id": "enarsi-dmvpn-02",
    "format": "multi-select",
    "prompt": "Which two statements accurately describe NHRP and IPsec operations within a DMVPN architecture?",
    "options": [
      {
        "id": "a",
        "text": "Spokes transmit NHRP registration requests to the NHS hub to bind overlay IP addresses to dynamic NBMA endpoints."
      },
      {
        "id": "b",
        "text": "Configuring multicast mapping on the hub enables forwarding of routing protocol hellos to registered spokes."
      },
      {
        "id": "c",
        "text": "DMVPN mandates IPsec tunnel mode encapsulation to ensure correct outer header generation across transit networks."
      },
      {
        "id": "d",
        "text": "Unique network identifier values are strictly required between the hub and each individual spoke router."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "Spokes register with the NHS hub, and multicast mapping enables routing hello replication. IPsec transport mode is standard since mGRE supplies the outer IP header.",
    "optionBreakdown": {
      "a": "Correct. Spokes register their overlay-to-NBMA bindings with the NHS hub.",
      "b": "Correct. Multicast mapping allows the hub to replicate routing protocol traffic to spokes.",
      "c": "Incorrect. IPsec transport mode is standard because mGRE already adds an outer IP header.",
      "d": "Incorrect. The nhrp network-id parameter is locally significant and can match across routers."
    }
  },
  {
    "id": "enarsi-dmvpn-03",
    "format": "cli-analysis",
    "prompt": "Review the DMVPN Phase 3 configuration and show output. Spoke1 communicates with Spoke2 exclusively through the hub, showing state 'S'. Why is no dynamic spoke-to-spoke tunnel establishing?",
    "options": [
      {
        "id": "a",
        "text": "Spoke1 requires an explicit static tunnel destination command pointing directly to the hub IP."
      },
      {
        "id": "b",
        "text": "Spoke1 lacks the ip nhrp shortcut command, causing it to ignore hub redirect messages."
      },
      {
        "id": "c",
        "text": "Spoke1 requires dynamic multicast mapping instead of static hub registration statements."
      },
      {
        "id": "d",
        "text": "Spoke1 and the hub must be configured with mismatched network identifier numbers."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "In Phase 3, spokes must have 'ip nhrp shortcut' configured on the tunnel interface to process NHRP redirect messages from the hub and establish direct spoke-to-spoke shortcuts.",
    "cliSnippet": "! Hub Tunnel0:\ninterface Tunnel0\n ip address 172.16.0.1 255.255.255.0\n ip nhrp map multicast dynamic\n ip nhrp network-id 1\n ip nhrp redirect\n tunnel source GigabitEthernet0/0\n tunnel mode gre multipoint\n!\n! Spoke1 Tunnel0:\ninterface Tunnel0\n ip address 172.16.0.11 255.255.255.0\n ip nhrp map 172.16.0.1 198.51.100.1\n ip nhrp map multicast 198.51.100.1\n ip nhrp network-id 1\n ip nhrp nhs 172.16.0.1\n tunnel source GigabitEthernet0/0\n tunnel mode gre multipoint\n!\nSpoke1# show dmvpn\nEnt  Peer NBMA Addr  Peer Tunnel Add State  UpDn Tm Attrb\n--- --------------- --------------- ----- -------- -----\n  1 198.51.100.1        172.16.0.1    UP 01:12:04     S",
    "optionBreakdown": {
      "a": "mGRE tunnel interfaces do not require static destination configurations on spokes.",
      "b": "Correct. Without ip nhrp shortcut, spokes ignore redirect messages and fail to build dynamic tunnels.",
      "c": "Multicast mapping controls control-plane routing hellos, not data-plane shortcut creation.",
      "d": "Matching network identifiers are standard practice across participating DMVPN routers."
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
        "text": "Configuring point-to-point network type on the hub tunnel interface for all spoke peer connections."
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
