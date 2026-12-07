import json

questions = [
  {
    "id": "enarsi-l3vpn-x01",
    "format": "single-choice",
    "prompt": "On an MPLS L3VPN PE router, why must community propagation be configured under MP-BGP VPNv4 address-family peering toward remote PE routers?",
    "options": [
      {
        "id": "a",
        "text": "To ensure Route Targets are successfully exchanged in BGP updates."
      },
      {
        "id": "b",
        "text": "To transport Route Distinguishers across the provider core."
      },
      {
        "id": "c",
        "text": "To encode inner VPN labels inside BGP extended attributes."
      },
      {
        "id": "d",
        "text": "To propagate LDP transport labels through MP-BGP sessions."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Route Targets are encoded as 8-byte BGP Extended Communities. By default, BGP does not send extended communities to peers unless explicitly enabled with 'send-community extended' or 'send-community both', which breaks VRF import/export matching.",
    "optionBreakdown": {
      "a": "Correct. Route Targets and other attributes are carried as BGP Extended Communities, which require explicit send-community configuration.",
      "b": "Incorrect. Route Distinguishers are carried within the MP_REACH_NLRI attribute, not as BGP Extended Communities.",
      "c": "Incorrect. Inner VPN labels are allocated locally and signaled via MP-BGP NLRI, not encoded in BGP Extended Communities.",
      "d": "Incorrect. LDP transport labels are distributed via LDP signaling and IP routing, completely independent of BGP extended communities."
    }
  },
  {
    "id": "enarsi-l3vpn-x02",
    "format": "cli-analysis",
    "prompt": "A dedicated MPLS VPNv4 Route Reflector (RR1) has no local customer VRFs defined. PE1 sends VPNv4 updates for VRF CUST_A (RT 65000:100) to RR1, but 'show bgp vpnv4 unicast all' on RR1 is completely empty. Which command is missing on RR1?",
    "options": [
      {
        "id": "a",
        "text": "no bgp default route-target filter"
      },
      {
        "id": "b",
        "text": "neighbor 10.0.0.11 next-hop-self"
      },
      {
        "id": "c",
        "text": "mpls ldp automatic-sync-igp"
      },
      {
        "id": "d",
        "text": "capability vrf-lite-forwarding"
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "By default, IOS-XE enables Automatic Route Filtering for VPNv4: it drops any incoming VPNv4 update whose Route Target does not match a local VRF's import policy. A Route Reflector without local VRFs requires 'no bgp default route-target filter'.",
    "optionBreakdown": {
      "a": "Correct. Disables automatic Route Target filtering so the Route Reflector stores VPNv4 routes without local matching VRFs.",
      "b": "Incorrect. Next-hop-self modifies the BGP next hop for advertised routes, but does not affect the acceptance of incoming VPNv4 updates.",
      "c": "Incorrect. LDP sync ensures IGPs wait for LDP convergence, unrelated to BGP VPNv4 Route Target filtering on a route reflector.",
      "d": "Incorrect. This command is fictional; capability vrf-lite does not exist in standard Cisco IOS-XE BGP configuration syntax."
    },
    "cliSnippet": "router bgp 65000\n bgp log-neighbor-changes\n neighbor 10.0.0.11 remote-as 65000\n neighbor 10.0.0.11 update-source Loopback0\n !\n address-family vpnv4\n  neighbor 10.0.0.11 activate\n  neighbor 10.0.0.11 send-community extended\n  neighbor 10.0.0.11 route-reflector-client"
  },
  {
    "id": "enarsi-l3vpn-x03",
    "format": "single-choice",
    "prompt": "In topology CE1 -> PE1 -> P1 -> P2 -> PE2 -> CE2, PE1 pushes transport label 240 and VPN label 512. P1 swaps 240 to 310. P2 has Implicit Null (Pop) from PE2. What MPLS label state is present on the packet as it leaves P2 toward PE2?",
    "options": [
      {
        "id": "a",
        "text": "Both transport label 310 and VPN label 512 remain present in the stack."
      },
      {
        "id": "b",
        "text": "Only the inner VPN label 512 is present after penultimate hop popping."
      },
      {
        "id": "c",
        "text": "Only transport label 310 remains after the inner VPN label is popped."
      },
      {
        "id": "d",
        "text": "All MPLS labels are removed, resulting in a pure unlabelled IPv4 packet."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "With Penultimate Hop Popping (PHP), P2 pops the outer transport label (310) before forwarding to PE2, leaving only the inner MP-BGP VPN label (512). PE2 subsequently processes and pops the VPN label before forwarding to CE2.",
    "optionBreakdown": {
      "a": "Incorrect. PHP removes the outer transport label at the penultimate router, so two labels are no longer present on the link.",
      "b": "Correct. P2 performs PHP on the outer transport label, forwarding the packet to PE2 with only the inner VPN label intact.",
      "c": "Incorrect. The transport label is popped, leaving the VPN label, not the other way around.",
      "d": "Incorrect. The inner VPN label is still present until PE2 processes it and strips it before egress to the CE interface."
    }
  },
  {
    "id": "enarsi-l3vpn-x04",
    "format": "multi-select",
    "prompt": "A dual-homed customer site runs EIGRP to two MPLS L3VPN PE routers (PE1 and PE2) and maintains an internal EIGRP backdoor link between its CE routers. Which two mechanisms are used to prevent routing loops and ensure optimal path selection in this design? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Carrying EIGRP metric attributes inside BGP Cost Community values."
      },
      {
        "id": "b",
        "text": "Applying Site-of-Origin extended community filtering on PE interfaces."
      },
      {
        "id": "c",
        "text": "Establishing an OSPF Sham-Link across PE router loopback interfaces."
      },
      {
        "id": "d",
        "text": "Enabling the EIGRP DN-bit on PE routers running multi-protocol BGP."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "PE-CE EIGRP uses BGP Extended Communities for EIGRP metrics + Cost Community (to influence BGP best-path before IGP comparison) and Site-of-Origin on PE VRF interfaces to prevent loops at multi-homed customer sites.",
    "optionBreakdown": {
      "a": "Correct. BGP Cost Community preserves EIGRP metric preference across the MPLS backbone before standard BGP path selection.",
      "b": "Correct. Site-of-Origin (SoO) ensures that routes originating from a specific customer site are not looped back to that same site.",
      "c": "Incorrect. Sham-Links are specific to OSPF PE-CE integrations to prevent intra-area routing over the backbone, not EIGRP.",
      "d": "Incorrect. The DN-bit is used in OSPF PE-CE integration (to prevent loops between OSPF and BGP PE-CE), not EIGRP."
    }
  },
  {
    "id": "enarsi-l3vpn-x05",
    "format": "scenario",
    "prompt": "Customer Site-1 runs OSPF process 10 inside a VRF on PE1, while Site-2 runs OSPF process 20 inside the same VRF on PE2 without manual domain ID configuration. Routes from Site-1 appear at Site-2 CE as O E2 instead of O IA. What causes this behavior?",
    "options": [
      {
        "id": "a",
        "text": "Mismatched OSPF Domain IDs derived from different local OSPF process numbers."
      },
      {
        "id": "b",
        "text": "Incompatible OSPF process identifiers across autonomous system boundary routers."
      },
      {
        "id": "c",
        "text": "Automatic translation of all OSPF Type-1 LSAs into Type-5 external routes by MP-BGP."
      },
      {
        "id": "d",
        "text": "Missing VRF lite capability configuration on the receiving PE router interface."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Per RFC 4577, each PE encodes its OSPF Domain ID (defaulting to the local OSPF process ID if not explicitly configured) in an MP-BGP Extended Community. If PE Domain IDs match, routes become Type-3 O IA; if they differ, they become Type-5 O E2.",
    "optionBreakdown": {
      "a": "Correct. Default Domain IDs match local OSPF process IDs (10 vs 20), causing the receiving PE to inject routes as Type-5 external instead of Inter-Area.",
      "b": "Incorrect. OSPF process IDs are locally significant and do not need to match across different PE routers for inter-site communication.",
      "c": "Incorrect. MP-BGP preserves route types if domain IDs match; conversion to external only occurs due to domain ID mismatch or redistribution rules.",
      "d": "Incorrect. VRF-lite applies to local forwarding separation, not BGP domain ID signaling behavior."
    }
  },
  {
    "id": "enarsi-l3vpn-x06",
    "format": "scenario",
    "prompt": "When an MPLS provider configures AS number override on PE router interfaces facing a dual-homed customer site, why is configuring Site-of-Origin strongly recommended?",
    "options": [
      {
        "id": "a",
        "text": "AS override alters the AS path, disabling standard loop detection and requiring SoO."
      },
      {
        "id": "b",
        "text": "AS override strips internal MPLS labels, causing packet forwarding loops in the core."
      },
      {
        "id": "c",
        "text": "Site-of-Origin is a mandatory protocol requirement for establishing VPNv4 peer sessions."
      },
      {
        "id": "d",
        "text": "AS override functions exclusively with internal BGP peering sessions and breaks eBGP."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Replacing the customer's ASN with the provider's ASN via 'as-override' weakens BGP's native AS_PATH loop check on multi-homed sites. Tagging each site with a unique BGP SoO extended community blocks routes from looping back into their originating site.",
    "optionBreakdown": {
      "a": "Correct. Replacing customer ASNs in the AS_PATH removes standard loop prevention, making Site-of-Origin necessary to prevent routing loops.",
      "b": "Incorrect. AS override is a BGP control plane feature and has no effect on MPLS data plane label encapsulation.",
      "c": "Incorrect. Site-of-Origin is optional for basic VPNv4 sessions, used specifically for loop prevention in multi-homed designs.",
      "d": "Incorrect. AS override is specifically designed for eBGP peering sessions with customer routers sharing duplicate or overlapping ASNs."
    }
  },
  {
    "id": "enarsi-dmvpn-x01",
    "format": "single-choice",
    "prompt": "Which DMVPN architecture utilizes traditional point-to-point GRE tunnels on spoke routers, thereby requiring all inter-spoke transit traffic to pass through the central hub?",
    "options": [
      {
        "id": "a",
        "text": "DMVPN Phase 1 architecture implementation."
      },
      {
        "id": "b",
        "text": "DMVPN Phase 2 architecture implementation."
      },
      {
        "id": "c",
        "text": "DMVPN Phase 3 architecture implementation."
      },
      {
        "id": "d",
        "text": "DMVPN Phase 2 and Phase 3 implementations."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "In DMVPN Phase 1, only the hub uses multipoint GRE (mGRE), while spokes use standard point-to-point GRE tunnels pointing solely to the hub. Dynamic direct spoke-to-spoke tunnels require mGRE on spokes (introduced in Phase 2 and enhanced in Phase 3).",
    "optionBreakdown": {
      "a": "Correct. Phase 1 uses point-to-point GRE on spokes, forcing traffic between spokes to hairpin through the hub.",
      "b": "Incorrect. Phase 2 uses multipoint GRE on spokes, enabling direct spoke-to-spoke tunnels using next-hop preservation.",
      "c": "Incorrect. Phase 3 also uses multipoint GRE on spokes and introduces NHRP shortcuts for optimal routing.",
      "d": "Incorrect. Neither Phase 2 nor Phase 3 rely on point-to-point GRE on spokes for their core forwarding design."
    }
  },
  {
    "id": "enarsi-dmvpn-x02",
    "format": "multi-select",
    "prompt": "Which two statements accurately characterize Next Hop Resolution Protocol operations between a DMVPN spoke and hub? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Spokes transmit NHRP Registration requests to their designated Next Hop Server."
      },
      {
        "id": "b",
        "text": "Static NHRP mapping commands are required on spokes to define hub NBMA parameters."
      },
      {
        "id": "c",
        "text": "Hub routers must be manually configured with static NBMA maps for every individual spoke."
      },
      {
        "id": "d",
        "text": "NHRP holdtime configuration permanently disables cache expiration for dynamic tunnels."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "Spokes need static 'ip nhrp map' + 'ip nhrp map multicast' + 'ip nhrp nhs' pointing to the hub's fixed NBMA IP so they can send NHRP Registration Requests. The hub learns spoke NBMA mappings dynamically without per-spoke static maps.",
    "optionBreakdown": {
      "a": "Correct. Spokes register their tunnel IP and public NBMA address with the hub acting as the Next Hop Server.",
      "b": "Correct. Spokes require static mapping statements pointing to the hub's NBMA address to establish initial communication.",
      "c": "Incorrect. The hub learns spoke NBMA addresses dynamically when spokes register, eliminating the need for manual static maps on the hub.",
      "d": "Incorrect. Holdtime defines the cache timeout duration; it does not permanently disable dynamic tunnel expiration."
    }
  },
  {
    "id": "enarsi-dmvpn-x03",
    "format": "single-choice",
    "prompt": "In DMVPN Phase 3, Spoke1 initially forwards packets destined for Spoke2 toward the hub because the hub advertises a summarized route. What control and data plane sequence establishes the direct Spoke1-to-Spoke2 tunnel?",
    "options": [
      {
        "id": "a",
        "text": "Hub sends NHRP redirect, spoke triggers resolution, learns remote NBMA IP, and installs CEF shortcut."
      },
      {
        "id": "b",
        "text": "Hub withdraws summary route and disables next-hop-self across all spoke routing peer sessions."
      },
      {
        "id": "c",
        "text": "Spoke1 learns remote spoke public IP addresses directly from dynamic routing protocol hello messages."
      },
      {
        "id": "d",
        "text": "Spoke1 establishes a direct BGP VPNv4 peering session across the WAN with Spoke2."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Phase 3 decouples control-plane routing from data-plane forwarding: the hub forwards the first packet(s) and sends an NHRP Traffic Indication ('ip nhrp redirect') back to Spoke1. Spoke1 ('ip nhrp shortcut') triggers NHRP Resolution, learns Spoke2's NBMA address, and installs an NHRP route/CEF shortcut directly to Spoke2.",
    "optionBreakdown": {
      "a": "Correct. The hub redirects initial traffic, prompting the spoke to resolve the remote NBMA address and install a direct CEF shortcut.",
      "b": "Incorrect. Phase 3 relies on summarized routes and next-hop modification at the hub, rather than withdrawing summary routes.",
      "c": "Incorrect. Routing protocols exchange overlay network information, while underlay NBMA mapping is resolved via NHRP.",
      "d": "Incorrect. DMVPN spokes do not establish direct BGP peering sessions with each other; routing is maintained via the hub."
    }
  },
  {
    "id": "enarsi-dmvpn-x04",
    "format": "single-choice",
    "prompt": "When configuring a DMVPN tunnel over an Ethernet underlay protected by IPsec transport mode, why are customized tunnel MTU and TCP MSS adjustments recommended?",
    "options": [
      {
        "id": "a",
        "text": "To accommodate outer IP, GRE, and IPsec ESP encapsulation overhead and prevent packet fragmentation."
      },
      {
        "id": "b",
        "text": "To ensure NHRP registration messages do not exceed standard Ethernet transmission limitations."
      },
      {
        "id": "c",
        "text": "To compensate for additional MPLS label stacking introduced by IPsec transport encryption."
      },
      {
        "id": "d",
        "text": "To maintain strict synchronization of interior gateway protocol hello transmission timers."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Outer IP (20B) + GRE (4B) + IPsec ESP header/IV/padding/ICV (~52-60B) consumes up to ~84 bytes. Setting 'ip mtu 1400' and 'ip tcp adjust-mss 1360' prevents DF-bit drops and costly post-encryption packet fragmentation.",
    "optionBreakdown": {
      "a": "Correct. Encapsulation adds significant header overhead, requiring MTU and MSS tuning to avoid fragmentation of packets with the DF bit set.",
      "b": "Incorrect. NHRP messages are small control packets and do not dictate interface MTU requirements.",
      "c": "Incorrect. MPLS is not involved in standard IPsec transport mode DMVPN designs over internet underlays.",
      "d": "Incorrect. Timer synchronization is managed by routing protocols independently of interface MTU settings."
    }
  },
  {
    "id": "enarsi-dmvpn-x05",
    "format": "scenario",
    "prompt": "A DMVPN spoke connects to the internet via a physical interface placed inside a specific VRF, while the GRE tunnel overlay operates in the global routing table. Without proper configuration, the tunnel interface flaps due to recursive routing. Which solution resolves this issue?",
    "options": [
      {
        "id": "a",
        "text": "Configuring the corresponding tunnel vrf command pointing to the underlay transport VRF."
      },
      {
        "id": "b",
        "text": "Moving the physical WAN interface from the transport VRF back into the global table."
      },
      {
        "id": "c",
        "text": "Disabling Cisco Express Forwarding processing on the physical WAN interface."
      },
      {
        "id": "d",
        "text": "Enabling virtual routing and forwarding lite capability directly on the tunnel."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Recursive routing happens when the overlay learns a better/more-specific route to the hub's public NBMA IP through the tunnel itself! Placing the physical WAN interface in FVRF and adding 'tunnel vrf' separates underlay transport from overlay routing.",
    "optionBreakdown": {
      "a": "Correct. 'tunnel vrf' ensures that GRE destination lookups reference the underlay transport VRF rather than the overlay routing table.",
      "b": "Incorrect. Moving the WAN interface to the global table defeats the purpose of VRF separation for transport isolation.",
      "c": "Incorrect. Disabling CEF impairs router forwarding performance and does not resolve routing recursion.",
      "d": "Incorrect. VRF-lite capability commands are not valid configuration syntax for resolving DMVPN recursive routing."
    }
  },
  {
    "id": "enarsi-dmvpn-x06",
    "format": "scenario",
    "prompt": "Why is configuring point-to-multipoint OSPF network type generally less optimal than broadcast network type in DMVPN Phase 3 deployments?",
    "options": [
      {
        "id": "a",
        "text": "Point-to-multipoint overwrites next-hop addresses to the hub and generates individual host routes for every spoke."
      },
      {
        "id": "b",
        "text": "Point-to-multipoint requires explicit static OSPF neighbor statement configuration for each spoke."
      },
      {
        "id": "c",
        "text": "Broadcast network type disables multicast messaging, preventing successful NHRP registration."
      },
      {
        "id": "d",
        "text": "Point-to-multipoint restricts multipoint GRE interfaces to a maximum of one active spoke adjacency."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "OSPF 'point-to-multipoint' sets next-hop to the hub and injects /32 host routes (preventing Phase 2 direct tunnels and cluttering LSDBs, though Phase 3 NHRP shortcut can still override CEF). 'broadcast' preserves original next-hops as long as spokes set 'ip ospf priority 0'.",
    "optionBreakdown": {
      "a": "Correct. Point-to-multipoint alters next-hop behavior and floods /32 host routes, increasing LSDB size and complicating direct forwarding.",
      "b": "Incorrect. Point-to-multipoint discovers neighbors dynamically via multicast Hello packets, avoiding manual neighbor statements.",
      "c": "Incorrect. Broadcast network type supports multicast, which is required for dynamic OSPF discovery across mGRE interfaces.",
      "d": "Incorrect. Point-to-multipoint supports multiple spoke adjacencies, but inefficiently manages next-hop forwarding for DMVPN."
    }
  }
]

print(json.dumps(questions, indent=2))
