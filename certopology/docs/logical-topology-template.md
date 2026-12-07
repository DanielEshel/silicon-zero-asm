# Logical Topology Authoring Template & Guide

Use this guide and [`src/lib/topology-template.ts`](../src/lib/topology-template.ts) whenever creating new interactive Step-Ladder lab topologies in Certopology.

---

## Core Design Rules

### 1. Zones vs. Tunnels (Protocol Accuracy)
- **Zones represent routing domains, overlays, security domains, VRFs, or areas** (e.g., `EIGRP Overlay`, `OSPF Area 0`, `AS 65100`, `VRF CORP`, `OOB MGMT Domain`).
  - Always define zones with `defineZone({ id, label, sublabel, color, nodeIds, dashed })`.
  - **Never hardcode `bounds`** — `LabTopologyPlanner` automatically computes member-enclosing zone boxes (including two-row node badges), frames outer/superset zones, staggers overlapping borders, and places zone label pills in Layer 5 (topmost foreground) so labels are never hidden behind devices or links.
  - Always include **every** device that belongs to that domain in `nodeIds`.
- **Tunnels represent actual tunnel or encapsulation data/control paths** (e.g., `IPsec`, `mGRE`, `VXLAN`, `L2TPv3`, `MPLS LDP`, `VPNv4 Service`, `ERSPAN GRE`).
  - **Never put routing protocols (EIGRP, OSPF, etc.) or generic host traffic inside `encapsulationStack`.** Put the routing overlay on the outer **zone** (for example, `EIGRP Overlay · IPsec IKEv2 Protected` on the zone, and `IPsec IKEv2 ⊃ mGRE Tunnel0` on the tunnel).
  - If there is an L2 or service tunnel encapsulated inside GRE/IPsec (e.g. `VXLAN` or `L2TPv3` inside `GRE` inside `IPsec`), include that tunnel layer in `encapsulationStack`.

### 2. Multi-Layer Tunnel Encapsulation (`encapsulationStack`)
- Order layers **outermost → innermost** using `defineEncapsulatedTunnel`:
  - **2-layer DMVPN**: `IPsec IKEv2` ⊃ `mGRE Tunnel0`
  - **3-layer L2 over DMVPN**: `IPsec IKEv2` ⊃ `mGRE Tunnel0` ⊃ `L2TPv3 / VXLAN`
  - **MPLS L3VPN**: `LDP Transport` ⊃ `VPNv4 Service`
  - **ERSPAN**: `GRE (0x88BE)` ⊃ `ERSPAN Type II`
- The renderer automatically draws **concentric nested sleeves** on the SVG arc, a **nested `⊃` chip pill** on the path, and a **Tunnel Encapsulation Stack (Outer → Inner)** Russian-doll breakdown beneath the canvas.
- When a later step wraps an earlier single-layer tunnel in an outer encapsulation (e.g., Step 1 `mGRE` → Step 2 `IPsec ⊃ mGRE`), reuse the same tunnel `id` (which updates it in place) or use `replaceTunnelIds` to replace it cleanly.

### 3. Step-Aware Dynamic Element Movement & Zoom Behavior
- Pick a pre-calibrated layout preset from `TOPOLOGY_LAYOUT_PRESETS` (`linear-5`, `diamond-5`, `hub-spoke-5`, `dual-isp-edge-5`, `star-5`) so base devices start with generous margins.
- **Per-step `devicePositions` option**: Any step in `steps` may optionally include `devicePositions: { [deviceId]: { x, y } }` (in the same unscaled coordinate space as `devices`) to reposition network elements cleanly in more advanced steps (persists cumulatively into later steps unless overridden again).
- **Generic automatic repositioning**: On every step, `computeStepAwareDevices` (`src/lib/topology-layout.ts`) automatically relaxes distances and pushes bystander devices clear of new tunnel arcs, tunnel labels, link overlays, and node badges — even without manual `devicePositions`.
- **Zoom-invariant placement**: Pill positions are solved once at canonical 100% scale so zooming in/out never causes labels to jump or pop.
- Verify any new or edited lab topology across all steps and zoom levels with `npm run topology:check`.

---

## Copy-Paste Template for a New Lab

```ts
import {
  createTopologyPlan,
  defineEncapsulatedTunnel,
  defineTunnel,
  defineZone,
} from '@/lib/topology-template';
import type { LabTopologyPlan } from '@/types/lab';

export const MY_NEW_LAB_PLAN: LabTopologyPlan = createTopologyPlan({
  topicId: 'my-topic-id',
  title: 'My Lab Title (e.g., DMVPN + L2TPv3 over IPsec)',
  baseSummary:
    'Base physical underlay and loopback reachability before overlay tunnels.',
  goalSummary:
    'Complete multi-layer tunnel encapsulation with routing overlay verified.',
  layout: 'hub-spoke-5', // 'linear-5' | 'diamond-5' | 'hub-spoke-5' | 'dual-isp-edge-5' | 'star-5'
  devices: [
    {
      id: 'HUB1',
      hostname: 'HUB1',
      role: 'DMVPN Hub & NHS',
      deviceType: 'router',
      platform: 'Cisco IOS-XE CSR1000v',
      loopbackIp: '10.0.0.1/32',
      interfaces: [
        { name: 'GigabitEthernet1', ipAddress: '203.0.113.1/30', connectedTo: 'ISP-WAN Gi1' },
      ],
      baseConfig: ['hostname HUB1'],
    },
    // ... remaining devices (coordinates auto-assigned from layout preset; override x/y only if needed)
  ],
  links: [
    {
      id: 'L1-HUB-ISP',
      source: 'HUB1',
      target: 'ISP-WAN',
      sourceIntf: 'Gi1',
      targetIntf: 'Gi1',
      subnet: '203.0.113.0/30',
      sourceIp: '203.0.113.1',
      targetIp: '203.0.113.2',
    },
  ],
  steps: [
    {
      stepNumber: 1,
      title: 'Configure Underlay & mGRE Tunnels',
      goalSummary: 'Build mGRE Tunnel0 between HUB1 and Spokes.',
      zones: [
        defineZone({
          id: 'zone-eigrp-overlay',
          label: 'EIGRP Overlay (AS 100)',
          sublabel: 'Dynamic Routing over DMVPN Tunnel0',
          color: 'emerald',
          nodeIds: ['HUB1', 'SPOKE1', 'SPOKE2', 'SPOKE3'],
          dashed: true,
        }),
      ],
      tunnels: [
        defineTunnel({
          id: 'tun-sp1',
          source: 'HUB1',
          target: 'SPOKE1',
          label: 'mGRE Tunnel0',
          sublabel: '172.16.0.1 ⇄ .11',
          color: 'cyan',
          style: 'dashed',
          curveOffset: 62,
          bidirectional: true,
        }),
      ],
      configDeltaByNode: {
        HUB1: ['interface Tunnel0', ' tunnel mode gre multipoint'],
      },
      verificationChecklist: [
        {
          device: 'HUB1',
          command: 'show dmvpn',
          expected: 'Spokes registered in UP state',
        },
      ],
    },
    {
      stepNumber: 2,
      title: 'Wrap Tunnels with IPsec IKEv2 (and Optional L2 Tunnel)',
      goalSummary: 'Protect mGRE with IPsec ESP and show outer-to-inner tunnel encapsulation.',
      replaceZoneIds: ['zone-eigrp-overlay'],
      zones: [
        defineZone({
          id: 'zone-eigrp-ipsec',
          label: 'EIGRP Overlay · IPsec IKEv2 Protected',
          sublabel: 'EIGRP AS 100 | AES-GCM-256 Transport Mode',
          color: 'amber',
          nodeIds: ['HUB1', 'SPOKE1', 'SPOKE2', 'SPOKE3'],
          dashed: true,
        }),
      ],
      tunnels: [
        defineEncapsulatedTunnel({
          id: 'tun-sp1', // Same ID upgrades Step 1's tunnel in place
          source: 'HUB1',
          target: 'SPOKE1',
          curveOffset: 62,
          bidirectional: true,
          layers: [
            { name: 'IPsec IKEv2', detail: 'ESP AES-GCM-256', color: 'amber' },
            { name: 'mGRE Tunnel0', detail: 'Proto 47 · 172.16.0.0/24', color: 'cyan' },
            // Only add a 3rd layer if an actual inner L2/service tunnel exists (e.g. VXLAN / L2TPv3)
          ],
        }),
      ],
      configDeltaByNode: {
        HUB1: ['interface Tunnel0', ' tunnel protection ipsec profile DMVPN_PROF'],
      },
      verificationChecklist: [
        {
          device: 'HUB1',
          command: 'show crypto ipsec sa',
          expected: 'pkts encaps / decaps incrementing with AES-GCM-256',
        },
      ],
    },
  ],
});
```
