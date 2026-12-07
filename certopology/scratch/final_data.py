import json

questions = [
  {
    "id": "enarsi-redist-x02",
    "format": "single-choice",
    "prompt": "R1 runs EIGRP on Gi0/1 (10.1.12.0/24) and OSPF on Gi0/2 (10.1.23.0/24), and redistributes EIGRP into OSPF. Why does 10.1.12.0/24 appear in OSPF on downstream R3 even though \\\"redistribute connected\\\" was NOT configured on R1?",
    "options": [
      {
        "id": "a",
        "text": "OSPF automatically redistributes active connected interfaces on every ASBR regardless of configuration."
      },
      {
        "id": "b",
        "text": "Connected interfaces matched by active EIGRP network statements are automatically included."
      },
      {
        "id": "c",
        "text": "EIGRP automatically converts all local connected interfaces into static routing entries."
      },
      {
        "id": "d",
        "text": "Only loopback interfaces require explicit redistribute connected command statements in IOS-XE."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "Redistribution inspects the RIB for routes owned by the source protocol AND connected interfaces that are actively enabled under that source protocol's \"network\" statements. A connected interface NOT covered by EIGRP (or filtered with passive/other protocol) would require \"redistribute connected\".",
    "optionBreakdown": {
      "a": "OSPF automatically redistributes active connected interfaces on every ASBR regardless of configuration.",
      "b": "Connected interfaces matched by active EIGRP network statements are automatically included.",
      "c": "EIGRP automatically converts all local connected interfaces into static routing entries.",
      "d": "Only loopback interfaces require explicit redistribute connected command statements in IOS-XE."
    }
  },
  {
    "id": "enarsi-redist-x03",
    "format": "multi-select",
    "prompt": "Which two conditions must ALL be met (alongside a non-point-to-point/non-passive interface) for an OSPF ASBR to populate a non-zero Forwarding Address (FA) in a Type-5 External LSA? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "The next-hop interface toward the external destination runs OSPF and is not passive."
      },
      {
        "id": "b",
        "text": "The OSPF network type configured on that next-hop interface is Broadcast or Non-Broadcast."
      },
      {
        "id": "c",
        "text": "The external route is injected as Metric Type 1 with an assigned administrative tag."
      },
      {
        "id": "d",
        "text": "The deploying ASBR device must be configured with an active loopback interface in OSPF area zero."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "Per RFC 2328, an ASBR sets a non-zero Forwarding Address in a Type-5 LSA when: (1) OSPF is enabled on the ASBR's next-hop interface, (2) the interface is not passive, (3) the OSPF network type is Broadcast or NBMA (not P2P/P2MP), and (4) the next-hop IP falls in the interface's OSPF network range. This eliminates an extra hop through the ASBR on shared segments.",
    "optionBreakdown": {
      "a": "The next-hop interface toward the external destination runs OSPF and is not passive.",
      "b": "The OSPF network type configured on that next-hop interface is Broadcast or Non-Broadcast.",
      "c": "The external route is injected as Metric Type 1 with an assigned administrative tag.",
      "d": "The deploying ASBR device must be configured with an active loopback interface in OSPF area zero."
    }
  },
  {
    "id": "enarsi-redist-x04",
    "format": "cli-analysis",
    "prompt": "In EIGRP Named Mode, where must \\\"redistribute ospf 1 metric 100000 10 255 1 1500\\\" be configured?",
    "options": [
      {
        "id": "a",
        "text": "Configured directly underneath the af-interface default configuration sub-mode hierarchy."
      },
      {
        "id": "b",
        "text": "Configured inside topology base under active address-family ipv4 unicast."
      },
      {
        "id": "c",
        "text": "Configured directly underneath router eigrp ENTERPRISE global configuration mode."
      },
      {
        "id": "d",
        "text": "Configured inside service-family ipv4 configuration mode under the routing process."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "In EIGRP Named Mode, RIB-interaction commands (`redistribute`, `default-metric`, `variance`, `maximum-paths`, `distribute-list`, `distance`) live inside `topology base` under `address-family ipv4|ipv6 unicast autonomous-system <as>`.",
    "cliSnippet": "router eigrp ENTERPRISE\n address-family ipv4 unicast autonomous-system 100\n  !\n  topology base\n   redistribute ospf 1 metric 100000 10 255 1 1500\n  exit-af-topology",
    "optionBreakdown": {
      "a": "Configured directly underneath the af-interface default configuration sub-mode hierarchy.",
      "b": "Configured inside topology base under active address-family ipv4 unicast.",
      "c": "Configured directly underneath router eigrp ENTERPRISE global configuration mode.",
      "d": "Configured inside service-family ipv4 configuration mode under the routing process."
    }
  },
  {
    "id": "enarsi-redist-x05",
    "format": "scenario",
    "prompt": "An edge router has a static default route \\\"ip route 0.0.0.0 0.0.0.0 198.51.100.1\\\". The engineer configures \\\"redistribute static subnets\\\" under \\\"router ospf 1\\\", expecting 0.0.0.0/0 to flood to internal OSPF routers. Why does 0.0.0.0/0 NOT appear in OSPF?",
    "options": [
      {
        "id": "a",
        "text": "OSPF prohibits redistribute static from injecting default routes; use default-information originate."
      },
      {
        "id": "b",
        "text": "Static default routes require metric-type 1 explicitly configured before OSPF route redistribution takes effect."
      },
      {
        "id": "c",
        "text": "OSPF requires ip classless disabled globally before redistributing default gateway routes."
      },
      {
        "id": "d",
        "text": "The prefix 0.0.0.0/0 can only be redistributed into OSPF directly from BGP routing tables."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "In Cisco IOS-XE, OSPF never injects 0.0.0.0/0 via \"redistribute static\" or \"redistribute bgp\" (unlike EIGRP, which DOES redistribute a static 0.0.0.0/0 via \"redistribute static\"). OSPF requires \"default-information originate\" (or \"always\") to originate a Type-5 0.0.0.0/0 LSA.",
    "optionBreakdown": {
      "a": "OSPF prohibits redistribute static from injecting default routes; use default-information originate.",
      "b": "Static default routes require metric-type 1 explicitly configured before OSPF route redistribution takes effect.",
      "c": "OSPF requires ip classless disabled globally before redistributing default gateway routes.",
      "d": "The prefix 0.0.0.0/0 can only be redistributed into OSPF directly from BGP routing tables."
    }
  },
  {
    "id": "enarsi-sum-x04",
    "format": "multi-select",
    "prompt": "When aggregating BGP routes from two downstream customer ASNs (AS 65101 and AS 65102) using \\\"aggregate-address 198.18.0.0 255.254.0.0 as-set summary-only\\\", which two effects occur? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Inject an unordered AS_SET path attribute containing contributing ASNs for routing loops."
      },
      {
        "id": "b",
        "text": "Attach ATOMIC_AGGREGATE path attribute automatically when the as-set keyword is enabled globally."
      },
      {
        "id": "c",
        "text": "Inherit any no-export community present on component subnets into aggregate routes."
      },
      {
        "id": "d",
        "text": "Remove the default Null0 discard route created by the aggregate-address command."
      }
    ],
    "correctOptionIds": [
      "a",
      "c"
    ],
    "explanation": "Using \"as-set\" embeds an unordered AS_SET of contributing ASNs (for loop prevention, dropping ATOMIC_AGGREGATE) AND inherits communities (like no-export or no-advertise) and origin attributes from all component prefixes!",
    "optionBreakdown": {
      "a": "Inject an unordered AS_SET path attribute containing contributing ASNs for routing loops.",
      "b": "Attach ATOMIC_AGGREGATE path attribute automatically when the as-set keyword is enabled globally.",
      "c": "Inherit any no-export community present on component subnets into aggregate routes.",
      "d": "Remove the default Null0 discard route created by the aggregate-address command."
    }
  },
  {
    "id": "enarsi-sum-x06",
    "format": "cli-analysis",
    "prompt": "An engineer configures an EIGRP summary 10.40.0.0/22 on Gi0/1, which suppresses all four /24 component routes, but wants to simultaneously advertise 10.40.2.0/24 explicitly for traffic engineering. Which command pattern accomplishes this?",
    "options": [
      {
        "id": "a",
        "text": "Configuring a leak-map referencing a route-map permitting specific sub-prefixes."
      },
      {
        "id": "b",
        "text": "The leak-map requires an explicit deny statement inside RM_LEAK to permit sub-prefixes."
      },
      {
        "id": "c",
        "text": "EIGRP requires no auto-summary globally before leak-map commands become active."
      },
      {
        "id": "d",
        "text": "OSPF and EIGRP utilize entirely different command syntax for summary leak-maps."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "EIGRP's \\\"ip summary-address eigrp <as> <prefix> <mask> leak-map <rm>\\\" advertises the aggregate prefix AND leaks any specific component prefix permitted by the referenced route-map.",
    "cliSnippet": "ip prefix-list PFX_LEAK seq 5 permit 10.40.2.0/24\nroute-map RM_LEAK permit 10\n match ip address prefix-list PFX_LEAK\n!\ninterface GigabitEthernet0/1\n ip summary-address eigrp 100 10.40.0.0 255.255.252.0 leak-map RM_LEAK",
    "optionBreakdown": {
      "a": "Configuring a leak-map referencing a route-map permitting specific sub-prefixes.",
      "b": "The leak-map requires an explicit deny statement inside RM_LEAK to permit sub-prefixes.",
      "c": "EIGRP requires no auto-summary globally before leak-map commands become active.",
      "d": "OSPF and EIGRP utilize entirely different command syntax for summary leak-maps."
    }
  }
]
