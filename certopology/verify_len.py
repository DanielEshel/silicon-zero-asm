import json

questions = [
  {
    "id": "enarsi-eigrp-x01",
    "format": "single-choice",
    "prompt": "Why does EIGRP Named Mode use 64-bit Wide Metrics (with K6 and picosecond delay) and apply a default \\\"metric rib-scale 128\\\" divisor before installing metrics into the IPv4 RIB?",
    "options": [
      {
        "id": "a",
        "text": "Classic metrics fail above 10 Gbps; wide metrics scale up while rib-scale scales down."
      },
      {
        "id": "b",
        "text": "Wide metrics automatically adjust and shorten default EIGRP Hello timer intervals to 128 ms."
      },
      {
        "id": "c",
        "text": "Rib-scale 128 dynamically changes the default EIGRP Administrative Distance metric value."
      },
      {
        "id": "d",
        "text": "K6 constants are utilized exclusively for calculating external OSPF Type-5 route metrics."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Classic EIGRP divides 10^7 by Kbps, causing 10G, 40G, and 100G interfaces to tie at minimum bandwidth metric 1 (and 10G/1G delays tie at 10 usec). Wide Metrics (Named Mode) use 65,536 * 10^7 / Kbps and picosecond latency, then divide by \\\"rib-scale\\\" (default 128) to fit the 32-bit RIB."
  },
  {
    "id": "enarsi-eigrp-x04",
    "format": "cli-analysis",
    "prompt": "R1 has a Successor with FD 20,000 and a Feasible Successor with FD 35,000 (RD 15,000). The engineer configures \\\"variance 2\\\" alongside \\\"traffic-share min across-interfaces\\\". How does R1 forward traffic to this destination?",
    "options": [
      {
        "id": "a",
        "text": "It distributes outgoing data packets equally across both qualified paths in a 1:1 ratio."
      },
      {
        "id": "b",
        "text": "It installs both paths in RIB but forwards exclusively over the primary Successor."
      },
      {
        "id": "c",
        "text": "It forwards outgoing traffic proportionally based on the inverse metric ratio calculation."
      },
      {
        "id": "d",
        "text": "It disables the Feasible Successor completely until variance is set back to 1."
      }
    ],
    "correctOptionIds": [
      "b"
    ],
    "explanation": "While \\\"traffic-share balanced\\\" (the default) load-shares packets inversely proportional to each path's metric, \\\"traffic-share min across-interfaces\\\" places all qualified paths into the RIB/FIB (for instant convergence) while directing traffic exclusively across the minimum-cost path(s).",
    "cliSnippet": "router eigrp 100\n variance 2\n traffic-share min across-interfaces"
  },
  {
    "id": "enarsi-eigrp-x05",
    "format": "scenario",
    "prompt": "A branch router is configured with \\\"eigrp stub receive-only\\\" on its WAN uplink. What is the exact routing impact on the branch router and upstream distribution router?",
    "options": [
      {
        "id": "a",
        "text": "Branch suppresses all route advertisements while receiving routes and blocking queries."
      },
      {
        "id": "b",
        "text": "Branch advertises connected and summary routes while dropping all incoming routing updates."
      },
      {
        "id": "c",
        "text": "Branch advertises static routes exclusively and transmits custom SIA-Queries to the hub."
      },
      {
        "id": "d",
        "text": "The receive-only keyword prevents the underlying EIGRP neighbor adjacency from reaching Full."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Unlike default \\\"eigrp stub\\\" (which equals \\\"connected summary\\\"), \\\"eigrp stub receive-only\\\" prevents the stub router from sharing ANY routes upstream (useful when the hub already routes to the branch via a static or summary route) while blocking upstream Queries."
  },
  {
    "id": "enarsi-eigrp-x06",
    "format": "scenario",
    "prompt": "Over a subrate MPLS or DMVPN hub interface where \\\"bandwidth 1000\\\" (1 Mbps) is configured, an engineer notices EIGRP control packets consuming excessive bandwidth during large topology updates, or alternatively failing to keep pace on a shaped subinterface. Which command controls EIGRP's maximum control-plane bandwidth share (default 50%)?",
    "options": [
      {
        "id": "a",
        "text": "ip bandwidth-percent eigrp <as> <percent>"
      },
      {
        "id": "b",
        "text": "ip hello-interval eigrp <as> timer <seconds>"
      },
      {
        "id": "c",
        "text": "metric weights 0 1 0 1 0 0 default values"
      },
      {
        "id": "d",
        "text": "maximum-paths variance eigrp load-balancing 1"
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "By default, EIGRP caps its control-plane traffic (Hellos, Updates, Queries, Replies) at 50% of the configured interface \\\"bandwidth\\\" value. \\\"ip bandwidth-percent eigrp <as> <percent>\\\" (or \\\"bandwidth-percent\\\" in Named Mode af-interface) adjusts that pacing ceiling."
  },
  {
    "id": "enarsi-ospf-x04",
    "format": "multi-select",
    "prompt": "Which two rules must be satisfied when configuring an OSPF Virtual Link across a transit area to repair a discontiguous Area 0? (Choose two.)",
    "options": [
      {
        "id": "a",
        "text": "Commands must specify peer Router IDs rather than interface addresses."
      },
      {
        "id": "b",
        "text": "Transit area must operate as a standard non-stub region."
      },
      {
        "id": "c",
        "text": "The transit segment must be designated strictly as the core backbone Area 0 itself."
      },
      {
        "id": "d",
        "text": "Inter-area packet forwarding requires the complete suppression of native Type-1 LSAs."
      }
    ],
    "correctOptionIds": [
      "a",
      "b"
    ],
    "explanation": "OSPF Virtual Links must traverse a standard (non-stub, non-NSSA) transit area and are configured using the remote ABR's OSPF Router ID (\"area <transit> virtual-link <rid>\")."
  },
  {
    "id": "enarsi-vrf-x01",
    "format": "single-choice",
    "prompt": "An engineer configures \\\"ip vrf GUEST\\\" on an IOS-XE router and attempts to assign an IPv6 address to an interface bound to that VRF. The router rejects it. What is the correct modern VRF configuration?",
    "options": [
      {
        "id": "a",
        "text": "Use vrf definition with ipv4 and ipv6 address-families and vrf forwarding."
      },
      {
        "id": "b",
        "text": "Configure global routing to auto-convert legacy VRF instances for IPv6 support."
      },
      {
        "id": "c",
        "text": "Define ipv6 unicast routing directly in global mode before interface assignment."
      },
      {
        "id": "d",
        "text": "Append route distinguisher under the existing vrf context to unlock dual stack."
      }
    ],
    "correctOptionIds": [
      "a"
    ],
    "explanation": "Legacy \\\"ip vrf <name>\\\" + \\\"ip vrf forwarding <name>\\\" is strictly IPv4-only. Modern \\\"vrf definition <name>\\\" + \\\"vrf forwarding <name>\\\" supports independent \\\"address-family ipv4\\\" and \\\"address-family ipv6\\\" instances inside the same VRF."
  }
]

for q in questions:
    print(f"\nQuestion: {q['id']}")
    correct_texts = [o['text'] for o in q['options'] if o['id'] in q['correctOptionIds']]
    max_correct_len = max(len(t) for t in correct_texts)
    print(f"  Max correct length: {max_correct_len}")
    has_longer_distractor = False
    for o in q['options']:
        l = len(o['text'])
        is_corr = o['id'] in q['correctOptionIds']
        print(f"    - [{o['id']}] ({'CORRECT' if is_corr else 'DISTRACTOR'}): {l} chars -> {o['text']}")
        if not is_corr and l > max_correct_len:
            has_longer_distractor = True
    print(f"  Has distractor > max correct? {has_longer_distractor}")
