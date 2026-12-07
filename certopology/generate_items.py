import json

items = [
  {
    "sourceNum": 40,
    "skip": False,
    "topicId": "bgp-advanced",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "MP-BGP Multi-Protocol Address Families",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "An enterprise network architect is configuring an edge router to exchange both IPv4 unicast and VPNv4 prefixes with a service provider across a single eBGP peering session. Which architectural BGP component enables the multiplexing and independent advertisement of multiple network layer protocols over this single transport session?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "BGP route reflector cluster attributes"
      },
      {
        "id": "b",
        "text": "Address family identifier extensions"
      },
      {
        "id": "c",
        "text": "Multi-protocol session multiplexers"
      },
      {
        "id": "d",
        "text": "BGP dynamic capability negotiation"
      }
    ],
    "correctOptionIds": ["b"],
    "optionBreakdown": {
      "a": "Incorrect. Route reflectors are designed to distribute iBGP routes within an AS without full mesh, not to multiplex network protocols.",
      "b": "Correct. Multiprotocol BGP (MP-BGP) utilizes Address Family Identifiers (AFIs) and Subsequent Address Family Identifiers (SAFIs) to carry multiple network layer protocols.",
      "c": "Incorrect. 'Multi-protocol session multiplexers' is a distractor and not a standard Cisco IOS-XE architectural feature name.",
      "d": "Incorrect. BGP capability negotiation handles features like route refresh or ASN capability, but protocol multiplexing relies on address families."
    },
    "commandOrRfcRef": "RFC 4760"
  },
  {
    "sourceNum": 41,
    "skip": False,
    "topicId": "bgp-advanced",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "BGP Peer Groups CPU Optimization",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "Review the following BGP configuration on router R1. An engineer manages 60 external BGP neighbors that share identical outbound route policies and updates. Which configuration construct reduces CPU utilization by generating routing updates once for the entire group rather than per neighbor?",
    "cliSnippet": "router bgp 65001\n bgp router-id 10.0.0.1\n neighbor CORP_PEERS peer-group\n neighbor CORP_PEERS remote-as 65002\n neighbor 192.0.2.2 peer-group CORP_PEERS\n neighbor 192.0.2.6 peer-group CORP_PEERS",
    "options": [
      {
        "id": "a",
        "text": "BGP dynamic update peer groups"
      },
      {
        "id": "b",
        "text": "BGP policy template inheritance"
      },
      {
        "id": "c",
        "text": "BGP peer group update grouping"
      },
      {
        "id": "d",
        "text": "BGP confederation sub-as peering"
      }
    ],
    "correctOptionIds": ["c"],
    "optionBreakdown": {
      "a": "Incorrect. Dynamic update peer groups are handled automatically by IOS-XE, but the explicit configuration construct shown is a standard BGP peer group.",
      "b": "Incorrect. Policy templates modularize configuration parameters, but peer groups specifically optimize update generation across multiple neighbors.",
      "c": "Correct. BGP peer groups allow multiple neighbors to share identical policy configurations and streamline outbound update generation to save CPU resources.",
      "d": "Incorrect. Confederation sub-AS peering is used to mitigate iBGP full-mesh requirements across large autonomous systems, not for update CPU optimization."
    },
    "commandOrRfcRef": "router bgp peer-group"
  },
  {
    "sourceNum": 42,
    "skip": False,
    "topicId": "bgp-advanced",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "eBGP Default TTL Mechanics",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "An engineer establishes an external BGP session between R1 (AS 65001) and R2 (AS 65002) across two intervening routed transit hops. The BGP session status remains stuck in Active. Why does IOS-XE fail to establish the peering without multihop configuration?",
    "cliSnippet": "R1# show ip bgp summary\nBGP router identifier 10.10.10.1, local AS number 65001\nNeighbor        V AS    MsgRcvd MsgSent TblVer  InQ OutQ Up/Down State/PfxRcd\n172.16.255.2    4 65002       0       0      0    0    00:02:15 Active",
    "options": [
      {
        "id": "a",
        "text": "eBGP packets default to a Time-To-Live of 1 and are dropped by intermediate routers."
      },
      {
        "id": "b",
        "text": "The TCP window size is mismatched between the two peering routers across the transit path."
      },
      {
        "id": "c",
        "text": "OSPF route advertisement is blocking direct TCP port 179 communication across hops."
      },
      {
        "id": "d",
        "text": "Extended community attributes are filtered by default on non-directly connected peers."
      }
    ],
    "correctOptionIds": ["a"],
    "optionBreakdown": {
      "a": "Correct. eBGP packets enforce a default TTL of 1 for security and direct connectivity enforcement, requiring 'ebgp-multihop' when crossing multiple hops.",
      "b": "Incorrect. TCP window size scaling affects throughput and window negotiation, not initial TTL-based packet dropping.",
      "c": "Incorrect. OSPF route advertisements populate the RIB, but BGP packet rejection across hops is caused by IP header TTL expiration.",
      "d": "Incorrect. Extended communities control routing policies and route leaking, not basic TCP session establishment or TTL enforcement."
    },
    "commandOrRfcRef": "neighbor ebgp-multihop"
  },
  {
    "sourceNum": 43,
    "skip": False,
    "topicId": "bgp-advanced",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "iBGP Route Reflector Scaling",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "Within an enterprise autonomous system running internal BGP (iBGP) across 45 core and distribution routers, the traditional full-mesh requirement causes excessive TCP session overhead. Which mechanism allows centralized routing distribution without violating iBGP split-horizon loop prevention rules and without maintaining a full mesh?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "BGP confederation sub-autonomous system boundaries"
      },
      {
        "id": "b",
        "text": "BGP route reflectors with client cluster structuring"
      },
      {
        "id": "c",
        "text": "BGP dynamic neighbor listener range configurations"
      },
      {
        "id": "d",
        "text": "BGP synchronization rule enforcement across the IGPs"
      }
    ],
    "correctOptionIds": ["b"],
    "optionBreakdown": {
      "a": "Incorrect. Confederations divide an AS into sub-ASs, which requires complex external-style peering rather than simple client reflection.",
      "b": "Correct. Route reflectors bypass iBGP split-horizon rules by reflecting routes learned from clients to non-clients (and vice versa), eliminating full mesh.",
      "c": "Incorrect. Dynamic listeners simplify incoming connection acceptance from known subnets, not iBGP loop prevention or full-mesh reduction.",
      "d": "Incorrect. BGP synchronization (requiring IGP to know a route before advertising) is deprecated and does not solve iBGP scaling."
    },
    "commandOrRfcRef": "RFC 4456"
  },
  {
    "sourceNum": 44,
    "skip": False,
    "topicId": "route-summarization",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "BGP Aggregate-Address Summary-Only",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "An administrator aggregates four /26 subnets into a single BGP summary route using \"aggregate-address 198.51.100.0 255.255.255.0\". After checking external eBGP peer tables, the engineer notices that both the aggregate route AND all four component /26 routes are being advertised. Which keyword must be appended to the aggregate-address command to suppress the specific component routes?",
    "cliSnippet": "router bgp 65001\n address-family ipv4 unicast\n  aggregate-address 198.51.100.0 255.255.255.0",
    "options": [
      {
        "id": "a",
        "text": "suppress-map"
      },
      {
        "id": "b",
        "text": "as-set"
      },
      {
        "id": "c",
        "text": "summary-only"
      },
      {
        "id": "d",
        "text": "attribute-map"
      }
    ],
    "correctOptionIds": ["c"],
    "optionBreakdown": {
      "a": "Incorrect. A suppress-map provides conditional selective suppression of specific sub-routes, whereas summary-only suppresses all components unconditionally.",
      "b": "Incorrect. The as-set keyword preserves the origin AS path information in the aggregate route to prevent loops, but does not suppress components.",
      "c": "Correct. Appending 'summary-only' ensures that BGP advertises only the summarized aggregate route and suppresses all more-specific component prefixes.",
      "d": "Incorrect. An attribute-map modifies path attributes of the generated aggregate route rather than suppressing component advertisements."
    },
    "commandOrRfcRef": "aggregate-address summary-only"
  },
  {
    "sourceNum": 45,
    "skip": False,
    "topicId": "bgp-advanced",
    "sectionSlot": "s3",
    "scope": "cross-topic-interactions",
    "conceptTag": "BGP Allowas-In Loop Override",
    "difficulty": "Hard",
    "format": "scenario",
    "prompt": "In a complex dual-hub MPLS VPN deployment where a customer branch site connects back into its own autonomous system (ASN 65100) via a backup broadband path, incoming BGP updates are silently discarded by the customer edge router. Investigation reveals the router's own ASN appears within the AS_PATH attribute. Which BGP neighbor configuration command allows the router to accept updates containing its own local ASN?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "neighbor 192.0.2.2 allowas-in"
      },
      {
        "id": "b",
        "text": "neighbor 192.0.2.2 as-override"
      },
      {
        "id": "c",
        "text": "neighbor 192.0.2.2 local-as 65100"
      },
      {
        "id": "d",
        "text": "neighbor 192.0.2.2 bypass-as-check"
      }
    ],
    "correctOptionIds": ["a"],
    "optionBreakdown": {
      "a": "Correct. The 'allowas-in' command instructs BGP to permit incoming routes even if the local router's ASN appears in the AS_PATH, overriding the default loop check.",
      "b": "Incorrect. 'as-override' replaces the customer's ASN with the provider's ASN on outbound advertisements toward the customer, used on PE routers.",
      "c": "Incorrect. 'local-as' allows a router to appear as a different AS to a specific peer during migration or dual-homing designs.",
      "d": "Incorrect. 'bypass-as-check' is not a valid Cisco IOS-XE BGP neighbor command for overriding AS-path inspection."
    },
    "commandOrRfcRef": "neighbor allowas-in"
  },
  {
    "sourceNum": 46,
    "skip": False,
    "topicId": "mpls-operations",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "LDP Label Distribution Protocol",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "Which core routing protocol is utilized within an MPLS core network to dynamically generate, bind, and exchange label mappings for network prefixes among Label Switch Routers (LSRs)?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "Label Forwarding Information Base protocol"
      },
      {
        "id": "b",
        "text": "Label Distribution Protocol"
      },
      {
        "id": "c",
        "text": "MPLS Label Signaling Protocol"
      },
      {
        "id": "d",
        "text": "Tag Distribution Protocol"
      }
    ],
    "correctOptionIds": ["b"],
    "optionBreakdown": {
      "a": "Incorrect. The LFIB is a local forwarding table data structure on an LSR, not a dynamic protocol for exchanging labels.",
      "b": "Correct. Label Distribution Protocol (LDP) is the standard signaling protocol used by LSRs to establish neighbor adjacencies and exchange label bindings.",
      "c": "Incorrect. 'MPLS Label Signaling Protocol' is a distractor and not the correct name of the standard protocol.",
      "d": "Incorrect. Tag Distribution Protocol (TDP) was Cisco's proprietary precursor to standard LDP and is largely obsolete."
    },
    "commandOrRfcRef": "RFC 5036"
  },
  {
    "sourceNum": 47,
    "skip": False,
    "topicId": "mpls-l3vpn",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "MPLS L3VPN Route Target Import",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "In an MPLS Layer 3 VPN environment, when a Provider Edge (PE) router receives VPNv4 prefix updates via MP-BGP from a remote PE router, which attached attribute determines into which local Virtual Routing and Forwarding (VRF) instance the prefix is imported?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "Route Distinguisher"
      },
      {
        "id": "b",
        "text": "Route Target community"
      },
      {
        "id": "c",
        "text": "VPN forwarding label"
      },
      {
        "id": "d",
        "text": "BGP local preference"
      }
    ],
    "correctOptionIds": ["b"],
    "optionBreakdown": {
      "a": "Incorrect. The Route Distinguisher (RD) only makes IPv4 prefixes unique within the VPNv4 address family; it does not control import policy.",
      "b": "Correct. Route Target (RT) extended communities dictate import and export policies between PE routers, determining which VRF receives the VPNv4 route.",
      "c": "Incorrect. The VPN label is used in the data plane to identify the egress VRF or customer interface after forwarding across the MPLS core.",
      "d": "Incorrect. Local preference is a standard BGP path selection attribute used to influence exit path selection within an AS, not VRF import."
    },
    "commandOrRfcRef": "route-target import"
  },
  {
    "sourceNum": 48,
    "skip": False,
    "topicId": "mpls-l3vpn",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "Route Distinguisher Syntax Formats",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "An administrator is configuring a new Virtual Routing and Forwarding (VRF) instance named 'VRF_FINANCE' on an IOS-XE router and needs to define a Route Distinguisher (RD). Which of the following is an INVALID format for specifying a Route Distinguisher?",
    "cliSnippet": "ip vrf VRF_FINANCE\n rd 65001:100",
    "options": [
      {
        "id": "a",
        "text": "Autonomous System Number format (ASN:nn)"
      },
      {
        "id": "b",
        "text": "IP address-based format (IP-address:nn)"
      },
      {
        "id": "c",
        "text": "MAC address-based format (MAC-address:nn)"
      },
      {
        "id": "d",
        "text": "Four-byte ASN format (4BASN:nn)"
      }
    ],
    "correctOptionIds": ["c"],
    "optionBreakdown": {
      "a": "Incorrect (this format is valid). ASN:nn (e.g., 65001:100) is a standard and fully supported Route Distinguisher format.",
      "b": "Incorrect (this format is valid). IP-address:nn (e.g., 192.0.2.1:50) is a standard supported Route Distinguisher format.",
      "c": "Correct. MAC address-based formatting is not a supported syntax option for configuring an MPLS VPN Route Distinguisher on Cisco IOS-XE.",
      "d": "Incorrect (this format is valid). Four-byte ASN format (e.g., 65536500:1) is supported in modern Cisco IOS-XE software."
    },
    "commandOrRfcRef": "rd (VRF configuration)"
  },
  {
    "sourceNum": 49,
    "skip": False,
    "topicId": "dmvpn-architecture",
    "sectionSlot": "s1",
    "scope": "protocol-mechanics",
    "conceptTag": "NHRP Resolution Protocol for DMVPN",
    "difficulty": "Standard",
    "format": "single-choice",
    "prompt": "Which core protocol operates in a client-server architecture within a Dynamic Multipoint VPN (DMVPN) deployment to allow spoke routers to dynamically query and map peer public IP addresses for direct tunnel establishment?",
    "cliSnippet": "",
    "options": [
      {
        "id": "a",
        "text": "Next Hop Resolution Protocol"
      },
      {
        "id": "b",
        "text": "Non-Broadcast Multiple Access protocol"
      },
      {
        "id": "c",
        "text": "Dynamic Multipoint Client protocol"
      },
      {
        "id": "d",
        "text": "Inverse Address Resolution Protocol"
      }
    ],
    "correctOptionIds": ["a"],
    "optionBreakdown": {
      "a": "Correct. Next Hop Resolution Protocol (NHRP) acts as an ARP-like mechanism allowing DMVPN spokes to register with the hub and resolve remote spoke public IPs.",
      "b": "Incorrect. NBMA describes a network topology type where multiple routers can connect over a shared medium, not a dynamic resolution protocol.",
      "c": "Incorrect. 'Dynamic Multipoint Client protocol' is a distractor and not an actual networking protocol.",
      "d": "Incorrect. Inverse ARP resolves Layer 3 addresses from Layer 2 addresses in frame relay/ATM, whereas NHRP is used specifically for DMVPN mapping."
    },
    "commandOrRfcRef": "RFC 2332"
  },
  {
    "sourceNum": 50,
    "skip": False,
    "topicId": "dmvpn-architecture",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "DMVPN Dynamic Multicast Mapping",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "An administrator configures a DMVPN hub router (Tunnel0), but remote spoke routers fail to establish dynamic OSPF neighbor adjacencies across the mGRE cloud. Which NHRP mapping command must be configured on the hub to permit dynamic multicast and broadcast replication to registered spokes?",
    "cliSnippet": "interface Tunnel0\n ip address 10.100.100.1 255.255.255.0\n tunnel source GigabitEthernet0/1\n tunnel mode gre multipoint\n ip nhrp map 10.100.100.0 198.51.100.1",
    "options": [
      {
        "id": "a",
        "text": "ip nhrp multicast tunnel"
      },
      {
        "id": "b",
        "text": "ip nhrp map multicast dynamic"
      },
      {
        "id": "c",
        "text": "ip nhrp traffic-type multicast enable"
      },
      {
        "id": "d",
        "text": "ip nhrp broadcast replication dynamic"
      }
    ],
    "correctOptionIds": ["b"],
    "optionBreakdown": {
      "a": "Incorrect. 'ip nhrp multicast tunnel' is not a valid Cisco IOS-XE command syntax.",
      "b": "Correct. 'ip nhrp map multicast dynamic' enables the hub to dynamically replicate multicast and broadcast routing protocol packets to all registered spoke tunnels.",
      "c": "Incorrect. 'ip nhrp traffic-type multicast enable' is an invalid CLI syntax distractor.",
      "d": "Incorrect. 'ip nhrp broadcast replication dynamic' is a distractor and not a recognized IOS-XE command."
    },
    "commandOrRfcRef": "ip nhrp map multicast dynamic"
  },
  {
    "sourceNum": 51,
    "skip": False,
    "topicId": "device-access-aaa",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "VTY Line Local Authentication",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "An engineer is hardening remote SSH management access on router R1. After creating local usernames and passwords, which command must be applied under line VTY configuration mode to ensure incoming terminal sessions authenticate against the router's local database?",
    "cliSnippet": "line vty 0 15\n transport input ssh",
    "options": [
      {
        "id": "a",
        "text": "local authentication"
      },
      {
        "id": "b",
        "text": "vty local-database"
      },
      {
        "id": "c",
        "text": "login local"
      },
      {
        "id": "d",
        "text": "aaa login local-auth"
      }
    ],
    "correctOptionIds": ["c"],
    "optionBreakdown": {
      "a": "Incorrect. 'local authentication' is not valid command syntax under VTY line configuration mode in IOS-XE.",
      "b": "Incorrect. 'vty local-database' is an invalid command distractor.",
      "c": "Correct. The 'login local' command configures VTY lines to authenticate inbound connections using the local username and password database configured on the router.",
      "d": "Incorrect. 'aaa login local-auth' is incorrect; AAA method lists use 'aaa authentication login default local'."
    },
    "commandOrRfcRef": "login local"
  },
  {
    "sourceNum": 52,
    "skip": False,
    "topicId": "device-access-aaa",
    "sectionSlot": "s2",
    "scope": "cli-commands",
    "conceptTag": "TACACS+ Source Interface Binding",
    "difficulty": "Standard",
    "format": "cli-analysis",
    "prompt": "An administrator deploys TACACS+ authentication on an IOS-XE router. Because physical interface IP addresses frequently change during maintenance, the administrator wants outgoing TACACS+ authentication packets to use the router's Loopback0 IP address as the source. Which global configuration command accomplishes this?",
    "cliSnippet": "router bgp 65001\n...",
    "options": [
      {
        "id": "a",
        "text": "tacacs-server source-interface Loopback0"
      },
      {
        "id": "b",
        "text": "tacacs session source Loopback0"
      },
      {
        "id": "c",
        "text": "ip tacacs source-interface Loopback0"
      },
      {
        "id": "d",
        "text": "aaa authentication source-interface Loopback0"
      }
    ],
    "correctOptionIds": ["c"],
    "optionBreakdown": {
      "a": "Incorrect. 'tacacs-server source-interface' is not the correct global IOS-XE command syntax.",
      "b": "Incorrect. 'tacacs session source' is an invalid configuration syntax distractor.",
      "c": "Correct. The global configuration command 'ip tacacs source-interface Loopback0' binds TACACS+ client packets to the specified loopback interface IP address.",
      "d": "Incorrect. AAA authentication has separate source-interface commands for specific protocols, but TACACS+ uses 'ip tacacs source-interface'."
    },
    "commandOrRfcRef": "ip tacacs source-interface"
  }
]

with open('items_output.json', 'w') as f:
    json.dump(items, f, indent=2)

print("Generated successfully!")
