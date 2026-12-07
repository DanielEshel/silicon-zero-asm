import json

questions = [
  {
    "id": "enarsi-sec-04",
    "options": [
      {"id": "a", "text": "OSPF and BGP packets exceeded strict policer limits in class-default."},
      {"id": "b", "text": "CoPP drops multicast traffic automatically unless uRPF is disabled on interfaces."},
      {"id": "c", "text": "Secure shell uses TCP port 22, which preempts BGP port 179 in router queues."},
      {"id": "d", "text": "CoPP policies applied to control-plane drop transit BGP packets across interfaces."}
    ],
    "correctOptionIds": ["a"]
  },
  {
    "id": "enarsi-fhs-02",
    "options": [
      {"id": "a", "text": "IPv6 Source Guard validates source addresses against binding table."},
      {"id": "b", "text": "IPv6 Destination Guard drops unknown packets to prevent NDP exhaustion."},
      {"id": "c", "text": "IPv6 Prefix Guard validates DHCPv6 leasequery replies against BGP RPKI ROAs."},
      {"id": "d", "text": "IPv6 RA Guard automatically populates dynamic ARP inspection binding tables."}
    ],
    "correctOptionIds": ["a", "b"]
  },
  {
    "id": "enarsi-fhs-04",
    "options": [
      {"id": "a", "text": "Attach DHCPv6 Guard policy configured with server role on Gi1/0/48."},
      {"id": "b", "text": "Change router RA configuration flags to mandate M=1 and O=0 settings."},
      {"id": "c", "text": "Disable IPv6 Snooping globally across all host access ports on switch."},
      {"id": "d", "text": "Configure ipv6 nd raguard policy with device-role host on Gi1/0/48."}
    ],
    "correctOptionIds": ["a"]
  },
  {
    "id": "enarsi-mgmt-02",
    "options": [
      {"id": "a", "text": "SNMPv3 authPriv enforces strict authentication and payload encryption."},
      {"id": "b", "text": "SNMPv3 noAuthNoPriv utilizes community strings to encrypt SNMP payloads."},
      {"id": "c", "text": "Configuring archive snapshots to store startup configs on write memory."},
      {"id": "d", "text": "Configuring confirm immediately replaces running config with startup."}
    ],
    "correctOptionIds": ["a", "c"]
  },
  {
    "id": "enarsi-pbr-x04",
    "options": [
      {"id": "a", "text": "ICMP traffic bypasses CEF and policy routing mechanisms entirely and directly."},
      {"id": "b", "text": "Interface policy maps evaluate transit traffic, requiring global policy."},
      {"id": "c", "text": "Local router ping operations match interface set parameters without routing."},
      {"id": "d", "text": "Policy-based routing configurations must be applied in both directions."}
    ],
    "correctOptionIds": ["b"]
  },
  {
    "id": "enarsi-pbr-x06",
    "options": [
      {"id": "a", "text": "Route map verification commands display packet match and byte counters."},
      {"id": "b", "text": "Inbound policy routing is evaluated prior to destination routing lookups."},
      {"id": "c", "text": "Policy routing is applied outbound on egress interfaces before traffic shaping."},
      {"id": "d", "text": "Configuring an interface destination of Null0 forces dropping matching packets."}
    ],
    "correctOptionIds": ["a", "b"]
  }
]

for q in questions:
    print(f"\n=== {q['id']} ===")
    correct_ids = q['correctOptionIds']
    lens = {o['id']: len(o['text']) for o in q['options']}
    correct_lens = [lens[cid] for cid in correct_ids]
    max_correct = max(correct_lens)
    wrong_lens = [l for cid, l in lens.items() if cid not in correct_ids]
    max_wrong = max(wrong_lens)
    min_len = min(lens.values())
    max_len = max(lens.values())
    spread = max_len / min_len
    print(f"Lengths: {lens}")
    print(f"Max correct: {max_correct}, Max wrong: {max_wrong}")
    print(f"Min: {min_len}, Max: {max_len}, Spread ratio: {spread:.3f}")
    assert max_wrong > max_correct, f"Failed max_wrong > max_correct for {q['id']}"
    assert spread <= 1.25, f"Failed spread <= 1.25 for {q['id']} (got {spread:.3f})"

print("\nAll 6 questions successfully met all length and rebalancing criteria!")
