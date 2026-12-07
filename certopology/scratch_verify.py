import json

data = [
  {
    "id": "enarsi-aaa-01",
    "format": "single-choice",
    "prompt": "Why is TACACS+ generally preferred over RADIUS for network device CLI administration (SSH/console access) in Cisco IOS-XE?",
    "options": [
      {"id": "a", "text": "TACACS+ utilizes UDP port 1812 for transport reliability and automated failback."},
      {"id": "b", "text": "TACACS+ uses TCP port 49 for full body encryption and separates AAA functions."},
      {"id": "c", "text": "RADIUS natively supports static shared secrets between the NAS and the AAA server."},
      {"id": "d", "text": "TACACS+ combines authentication and authorization into a single datagram message."}
    ],
    "correctOptionIds": ["b"],
    "explanation": "TACACS+ uses TCP port 49, encrypts the entire payload body (leaving only the 12-byte header unencrypted), and decouples Authentication, Authorization, and Accounting—allowing granular per-command CLI authorization. RADIUS uses UDP (1812/1813), encrypts only the password field in Access-Request packets, and bundles authentication with authorization.",
    "optionBreakdown": {
      "a": "TACACS+ operates over TCP port 49 rather than UDP port 1812.",
      "b": "TACACS+ uses TCP port 49 for full body encryption and separates AAA functions.",
      "c": "RADIUS does support shared secrets between NAS and server.",
      "d": "TACACS+ combines authentication and authorization into a single datagram message."
    }
  },
  {
    "id": "enarsi-aaa-04",
    "format": "multi-select",
    "prompt": "An enterprise isolates out-of-band management on GigabitEthernet0/0 inside \"vrf definition Mgmt-intf\". The TACACS+ server (10.250.0.10) is reachable only via Mgmt-intf, and SSH access to VTY lines is restricted by \"access-class MGMT_ACL in\". Administrators report TACACS+ timeouts AND inability to SSH to Gi0/0. Which two configuration fixes are required? (Choose two.)",
    "options": [
      {"id": "a", "text": "Configure vrf forwarding and tacacs source-interface inside the TACACS server group."},
      {"id": "b", "text": "Append the vrf-also keyword parameter directly to the VTY line access-class statement."},
      {"id": "c", "text": "Enable capability vrf-lite inside the global TACACS+ server configuration blocks."},
      {"id": "d", "text": "Configure transport input telnet on line vty to bypass active cryptographic SSH restrictions."}
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "By default, AAA server groups send requests via the global routing table, and VTY \"access-class\" blocks incoming connections arriving on VRF interfaces! Binding the TACACS+ group to the management VRF (\"ip vrf forwarding Mgmt-intf\" + source-interface) allows AAA reachability, while appending \"vrf-also\" to \"access-class MGMT_ACL in vrf-also\" permits VTY SSH connections arriving through non-global VRFs.",
    "optionBreakdown": {
      "a": "Configure vrf forwarding and tacacs source-interface inside the TACACS server group.",
      "b": "Append the vrf-also keyword parameter directly to the VTY line access-class statement.",
      "c": "Vrf-lite capability is for routing protocols, not TACACS server blocks.",
      "d": "Telnet transport does not resolve VRF socket isolation issues."
    }
  },
  {
    "id": "enarsi-sec-01",
    "format": "single-choice",
    "prompt": "What is the critical behavioral difference between Unicast Reverse Path Forwarding (uRPF) Strict Mode and Loose Mode?",
    "options": [
      {"id": "a", "text": "Strict mode inspects the ARP cache whereas Loose mode validates entries in the BGP routing table."},
      {"id": "b", "text": "Strict mode requires matching ingress interface in FIB, whereas Loose mode accepts any FIB entry."},
      {"id": "c", "text": "Loose mode drops packets matching default routes, whereas Strict mode unconditionally permits them."},
      {"id": "d", "text": "Strict mode operates entirely without CEF enabled, whereas Loose mode strictly requires ip cef active."}
    ],
    "correctOptionIds": ["b"],
    "explanation": "uRPF Strict mode (\"reachable-via rx\") verifies both FIB existence and symmetric return interface matching, which breaks asymmetric routing. uRPF Loose mode (\"reachable-via any\") only verifies that the source IP is present in the FIB via any valid non-Null0 interface, making it safe for asymmetric multi-homed links. Both modes require CEF.",
    "optionBreakdown": {
      "a": "uRPF checks the forwarding information base (FIB), not ARP or BGP tables.",
      "b": "Strict mode requires matching ingress interface in FIB, whereas Loose mode accepts any FIB entry.",
      "c": "Loose mode does not evaluate default route matching behavior this way.",
      "d": "Both strict and loose modes strictly require CEF enabled on the router."
    }
  },
  {
    "id": "enarsi-sec-04",
    "format": "scenario",
    "prompt": "Immediately after deploying a new CoPP policy on a core router, BGP peers flap and OSPF adjacencies drop during routing table updates, while SSH remains stable. Inspection shows the CoPP policy matches SSH in class-map CM_MGMT, has no explicit class for BGP or OSPF, and applies \"police 8000 conform-action transmit exceed-action drop\" in \"class-default\". What caused the outage?",
    "options": [
      {"id": "a", "text": "Unclassified OSPF and BGP packets hit class-default and were dropped by the strict policer."},
      {"id": "b", "text": "Control Plane Policing drops all multicast protocol traffic automatically unless uRPF is disabled."},
      {"id": "c", "text": "Secure shell uses TCP port 22, which preempts BGP port 179 in hardware control-plane queues."},
      {"id": "d", "text": "CoPP policies applied to control-plane drop transit BGP packets forwarded between interfaces."}
    ],
    "correctOptionIds": ["a"],
    "explanation": "Any control-plane protocol not explicitly matched in an earlier CoPP class falls into \"class-default\". An 8 kbps (\"police 8000\") limit on class-default starves BGP TCP/179 updates and OSPF IP protocol 89 LSAs/Hellos during normal bursts, tearing down routing adjacencies. Routing protocols must have dedicated permit/high-rate classes above class-default.",
    "optionBreakdown": {
      "a": "Unclassified OSPF and BGP packets hit class-default and were dropped by the strict policer.",
      "b": "CoPP does not drop multicast traffic automatically based on uRPF status.",
      "c": "SSH and BGP utilize separate control queues and do not preempt each other this way.",
      "d": "CoPP applied to control-plane protects the CPU, not hardware forwarding paths."
    }
  },
  {
    "id": "enarsi-fhs-02",
    "format": "multi-select",
    "prompt": "Which two IPv6 First Hop Security (FHS) features collaborate with the IPv6 Snooping binding table to prevent address spoofing and NDP cache exhaustion attacks? (Choose two.)",
    "options": [
      {"id": "a", "text": "IPv6 Source Guard validates source addresses against the snooped binding table entries."},
      {"id": "b", "text": "IPv6 Destination Guard drops packets to unknown addresses to prevent NDP exhaustion."},
      {"id": "c", "text": "IPv6 Prefix Guard validates DHCPv6 leasequery replies against BGP RPKI Route Origin Authorizations."},
      {"id": "d", "text": "IPv6 RA Guard automatically populates dynamic IPv4 ARP inspection binding tables on switches."}
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "IPv6 Snooping monitors NDP and DHCPv6 messages to maintain a Layer 2-to-IPv6 binding table. IPv6 Source Guard enforces source address anti-spoofing using that binding table, while IPv6 Destination Guard prevents NDP cache exhaustion (scanning/flooding non-existent link addresses) by dropping packets toward destinations absent from the binding table.",
    "optionBreakdown": {
      "a": "IPv6 Source Guard validates source addresses against the snooped binding table entries.",
      "b": "IPv6 Destination Guard drops packets to unknown addresses to prevent NDP exhaustion.",
      "c": "Prefix guard is not related to DHCPv6 leasequery and BGP RPKI ROAs.",
      "d": "RA guard does not populate dynamic IPv4 ARP inspection binding tables."
    }
  },
  {
    "id": "enarsi-fhs-04",
    "format": "scenario",
    "prompt": "A VLAN uses SLAAC with Stateless DHCPv6 (O-flag=1, M-flag=0) to deliver DNS server addresses from a centralized DHCPv6 server reachable across a relay router on Gi1/0/48. After enabling \"ipv6 dhcp guard\" across the switch, clients get SLAAC IPv6 addresses but fail to receive DNS options. What must be configured on Gi1/0/48?",
    "options": [
      {"id": "a", "text": "Apply a DHCPv6 Guard server policy directly on uplink interface Gi1/0/48."},
      {"id": "b", "text": "Modify router RA configuration flags to mandate M=1 and O=0 settings on the VLAN."},
      {"id": "c", "text": "Disable IPv6 Snooping globally across all designated host access ports on the switch."},
      {"id": "d", "text": "Configure ipv6 nd raguard policy with device-role host directly on interface Gi1/0/48."}
    ],
    "correctOptionIds": ["a"],
    "explanation": "DHCPv6 Guard defaults to \"device-role client\", which drops all DHCPv6 server-to-client messages (Advertise and Reply). Because the relay router sends DHCPv6 Reply messages carrying the stateless DNS options back into the switch on Gi1/0/48, Gi1/0/48 must have a DHCPv6 Guard policy with \"device-role server\" (or \"trusted-port\").",
    "optionBreakdown": {
      "a": "Apply a DHCPv6 Guard server policy directly on uplink interface Gi1/0/48.",
      "b": "Changing router RA flags does not address DHCPv6 guard message dropping.",
      "c": "Disabling IPv6 snooping removes binding state and does not fix guard drops.",
      "d": "RA guard manages router advertisements, not DHCPv6 options and replies."
    }
  },
  {
    "id": "enarsi-mgmt-02",
    "format": "multi-select",
    "prompt": "Which two statements accurately describe SNMPv3 security models and Cisco IOS-XE configuration archive/rollback features? (Choose two.)",
    "options": [
      {"id": "a", "text": "SNMPv3 authPriv enforces message authentication and AES payload encryption."},
      {"id": "b", "text": "SNMPv3 noAuthNoPriv utilizes community strings to encrypt the entire SNMP payload."},
      {"id": "c", "text": "Archive snapshots startup configurations upon write memory for atomic rollbacks."},
      {"id": "d", "text": "Configuring confirm immediately replaces running configuration with startup files."}
    ],
    "correctOptionIds": ["a", "c"],
    "explanation": "SNMPv3 provides three security levels: noAuthNoPriv (username only), authNoPriv (hash authentication), and authPriv (authentication + encryption such as AES). In IOS-XE, the \"archive\" subsystem supports automated backups on \"write memory\" and atomic diff-based rollback with \"configure replace\" (and \"configure terminal revert timer <min>\" + \"configure confirm\" to lock in risky remote changes).",
    "optionBreakdown": {
      "a": "SNMPv3 authPriv enforces message authentication and AES payload encryption.",
      "b": "SNMPv3 noAuthNoPriv utilizes community strings to encrypt the entire SNMP payload.",
      "c": "Archive snapshots startup configurations upon write memory for atomic rollbacks.",
      "d": "Configuring confirm immediately replaces running configuration with startup files."
    }
  },
  {
    "id": "enarsi-pbr-x04",
    "format": "single-choice",
    "prompt": "An engineer applies \"ip policy route-map PBR_WAN2\" inbound on Gi0/0 (LAN) to force traffic out WAN2. Transit LAN hosts take WAN2, but when the engineer runs \"ping 8.8.8.8 source 10.1.1.1\" directly on the router CLI, packets still leave via WAN1. Why?",
    "options": [
      {"id": "a", "text": "Internet Control Message Protocol traffic bypasses Cisco Express Forwarding and policy routing mechanisms."},
      {"id": "b", "text": "Interface policy maps evaluate transit traffic only, requiring a global local policy for router packets."},
      {"id": "c", "text": "Local router ping operations match interface set parameters while ignoring next-hop routing statements."},
      {"id": "d", "text": "Policy-based routing configurations must be applied in both inbound and outbound directions on WAN links."}
    ],
    "correctOptionIds": ["b"],
    "explanation": "Router-originated packets (ping, traceroute, IP SLA, Syslog, TACACS+) do not enter through an inbound physical interface, so interface \"ip policy route-map\" never sees them. Applying \"ip local policy route-map <name>\" in global config forces locally originated IP traffic through PBR.",
    "optionBreakdown": {
      "a": "ICMP traffic does not bypass PBR; interface policy maps only evaluate transit traffic.",
      "b": "Interface policy maps evaluate transit traffic only, requiring a global local policy for router packets.",
      "c": "Local router pings do not ignore next-hop routing statements due to interface set parameters.",
      "d": "PBR does not require application in both inbound and outbound directions."
    }
  },
  {
    "id": "enarsi-pbr-x06",
    "format": "multi-select",
    "prompt": "Which two verification and packet-processing statements about PBR in Cisco IOS-XE are accurate? (Choose two.)",
    "options": [
      {"id": "a", "text": "Route map verification commands display packet and byte match counters for each sequence entry."},
      {"id": "b", "text": "Inbound policy routing is evaluated prior to destination routing table lookups on interfaces."},
      {"id": "c", "text": "Policy routing is applied outbound on egress interfaces prior to traffic shaping execution."},
      {"id": "d", "text": "Configuring an interface destination of Null0 causes matching packets to follow default routing paths."}
    ],
    "correctOptionIds": ["a", "b"],
    "explanation": "PBR always runs on ingress (before destination-based routing lookup) or locally via \"ip local policy\". \"show route-map\" reports exact packet/byte policy routing matches per sequence. \"set interface Null0\" drops matching packets.",
    "optionBreakdown": {
      "a": "Route map verification commands display packet and byte match counters for each sequence entry.",
      "b": "Inbound policy routing is evaluated prior to destination routing table lookups on interfaces.",
      "c": "Policy routing is not applied outbound prior to traffic shaping.",
      "d": "Interface Null0 drops matching packets rather than following default routing paths."
    }
  }
]

for idx, q in enumerate(data):
    print(f"--- Q{idx+1}: {q['id']} ---")
    lengths = {opt['id']: len(opt['text']) for opt in q['options']}
    correct_lens = [lengths[cid] for cid in q['correctOptionIds']]
    max_corr = max(correct_lens)
    print(f"Lengths: {lengths}")
    print(f"Max correct length: {max_corr}")
    
    all_lens = list(lengths.values())
    avg_len = sum(all_lens) / len(all_lens)
    min_allowed = avg_len * 0.85
    max_allowed = avg_len * 1.15
    print(f"Avg len: {avg_len:.1f}, allowed range [{min_allowed:.1f}, {max_allowed:.1f}]")
    
    in_range = all(min_allowed <= l <= max_allowed for l in all_lens)
    print(f"All within ±15%? {in_range}")
    
    wrong_ids = [opt['id'] for opt in q['options'] if opt['id'] not in q['correctOptionIds']]
    wrong_lens = [lengths[wid] for wid in wrong_ids]
    has_longer_wrong = any(wl > max_corr for wl in wrong_lens)
    print(f"Has wrong distractor strictly longer than max correct ({max_corr})? {has_longer_wrong} (Wrong lens: {wrong_lens})")
    assert in_range, f"Question {q['id']} failed ±15% rule"
    assert has_longer_wrong, f"Question {q['id']} failed longer distractor rule"

print("All assertions passed successfully!")
