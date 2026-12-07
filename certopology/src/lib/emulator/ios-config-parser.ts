import type { ProtocolLayer, TopologyInterface } from '@/types/topology';

export interface ParsedIosConfig {
  hostname: string;
  interfaces: TopologyInterface[];
  activeProtocols: ProtocolLayer[];
  vrfs: string[];
  ospfAreas: string[];
  bgpAsn?: number;
  eigrpAsn?: number;
  routeMaps: string[];
  acls: string[];
  warnings: string[];
}

const PROTOCOL_ORDER: ProtocolLayer[] = [
  'OSPF',
  'EIGRP',
  'BGP',
  'MPLS',
  'DMVPN',
  'VRF',
  'IPv6',
  'Security',
  'Management',
];

export function parseIosRunningConfig(rawConfig: string): ParsedIosConfig {
  const lines = rawConfig.replace(/\r\n/g, '\n').split('\n');

  let hostname = 'Router';
  let hasExplicitHostname = false;
  const interfaces: TopologyInterface[] = [];
  const protocolSet = new Set<ProtocolLayer>();
  const vrfSet = new Set<string>();
  const ospfAreaSet = new Set<string>();
  const routeMapSet = new Set<string>();
  const aclSet = new Set<string>();
  const warnings: string[] = [];

  let bgpAsn: number | undefined;
  let eigrpAsn: number | undefined;

  let currentBlock:
    | { type: 'interface'; iface: TopologyInterface; hasTunnelGreMultipoint: boolean; hasTunnelProtection: boolean }
    | { type: 'router-ospf' }
    | { type: 'router-eigrp' }
    | { type: 'router-bgp' }
    | { type: 'control-plane'; hasServicePolicy: boolean }
    | { type: 'other' }
    | null = null;

  let hasControlPlaneSection = false;
  let hasCoppServicePolicy = false;

  const finalizeBlock = () => {
    if (!currentBlock) return;
    if (currentBlock.type === 'interface') {
      interfaces.push(currentBlock.iface);
      if (currentBlock.iface.status === 'admin-down') {
        warnings.push(`Interface ${currentBlock.iface.name} has shutdown configured`);
      }
      if (
        currentBlock.hasTunnelGreMultipoint &&
        !currentBlock.hasTunnelProtection
      ) {
        warnings.push(
          `DMVPN interface ${currentBlock.iface.name} has no IPsec tunnel protection profile`
        );
      }
    } else if (currentBlock.type === 'control-plane') {
      if (!currentBlock.hasServicePolicy) {
        warnings.push(
          'Control-plane section detected without an inbound CoPP service-policy'
        );
      }
    }
    currentBlock = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const isIndented = /^\s+/.test(rawLine);
    if (!trimmed || trimmed === '!' || trimmed.startsWith('! ')) {
      if (
        trimmed === '!' &&
        !isIndented &&
        currentBlock &&
        currentBlock.type !== 'other'
      ) {
        finalizeBlock();
      }
      continue;
    }

    if (!isIndented) {
      finalizeBlock();

      // Hostname
      const hostMatch = trimmed.match(/^hostname\s+(\S+)/i);
      if (hostMatch) {
        hostname = hostMatch[1];
        hasExplicitHostname = true;
        continue;
      }

      // VRF definition / legacy ip vrf
      const vrfDefMatch = trimmed.match(/^(?:vrf\s+definition|ip\s+vrf)\s+(\S+)/i);
      if (vrfDefMatch) {
        vrfSet.add(vrfDefMatch[1]);
        protocolSet.add('VRF');
        currentBlock = { type: 'other' };
        continue;
      }

      // Interface block
      const ifaceMatch = trimmed.match(/^interface\s+(.+)$/i);
      if (ifaceMatch) {
        const ifaceName = ifaceMatch[1].trim();
        currentBlock = {
          type: 'interface',
          iface: {
            name: ifaceName,
            status: 'up',
          },
          hasTunnelGreMultipoint: false,
          hasTunnelProtection: false,
        };
        continue;
      }

      // Router OSPF / OSPFv3
      if (/^router\s+ospfv?3?\b/i.test(trimmed)) {
        protocolSet.add('OSPF');
        if (/^router\s+ospfv3\b/i.test(trimmed)) {
          protocolSet.add('IPv6');
        }
        currentBlock = { type: 'router-ospf' };
        continue;
      }

      // Router EIGRP
      const eigrpMatch = trimmed.match(/^router\s+eigrp\s+(\S+)/i);
      if (eigrpMatch) {
        protocolSet.add('EIGRP');
        const maybeAsn = Number(eigrpMatch[1]);
        if (Number.isInteger(maybeAsn) && maybeAsn > 0) {
          eigrpAsn = maybeAsn;
        }
        currentBlock = { type: 'router-eigrp' };
        continue;
      }

      // Router BGP
      const bgpMatch = trimmed.match(/^router\s+bgp\s+(\d+)/i);
      if (bgpMatch) {
        protocolSet.add('BGP');
        bgpAsn = Number(bgpMatch[1]);
        currentBlock = { type: 'router-bgp' };
        continue;
      }

      // Route-map
      const routeMapMatch = trimmed.match(/^route-map\s+(\S+)/i);
      if (routeMapMatch) {
        routeMapSet.add(routeMapMatch[1]);
        currentBlock = { type: 'other' };
        continue;
      }

      // Named IPv4/IPv6 ACLs
      const namedAclMatch = trimmed.match(
        /^ip(?:v6)?\s+access-list\s+(?:(?:standard|extended)\s+)?(\S+)/i
      );
      if (namedAclMatch) {
        aclSet.add(namedAclMatch[1]);
        protocolSet.add('Security');
        currentBlock = { type: 'other' };
        continue;
      }

      // Numbered ACLs
      const numberedAclMatch = trimmed.match(/^access-list\s+(\d+)\b/i);
      if (numberedAclMatch) {
        aclSet.add(numberedAclMatch[1]);
        protocolSet.add('Security');
        continue;
      }

      // Control-plane
      if (/^control-plane\b/i.test(trimmed)) {
        hasControlPlaneSection = true;
        protocolSet.add('Security');
        currentBlock = { type: 'control-plane', hasServicePolicy: false };
        continue;
      }

      // MPLS global commands
      if (/^mpls\s+(?:ldp|ip|label)\b/i.test(trimmed)) {
        protocolSet.add('MPLS');
      }

      // Crypto / AAA / Security global commands
      if (
        /^(?:crypto\s+(?:isakmp|ikev2|ipsec)|aaa\s+new-model|tacacs\s+server|radius\s+server|ip\s+dhcp\s+snooping|ipv6\s+nd\s+raguard|ipv6\s+dhcp\s+guard)/i.test(
          trimmed
        )
      ) {
        protocolSet.add('Security');
        if (/^crypto\s+(?:isakmp|ikev2|ipsec)/i.test(trimmed)) {
          currentBlock = { type: 'other' };
        }
      }

      // IPv6 global commands
      if (/^ipv6\s+(?:unicast-routing|dhcp|nd|route)/i.test(trimmed)) {
        protocolSet.add('IPv6');
        if (/^ipv6\s+(?:nd\s+raguard|dhcp\s+guard)/i.test(trimmed)) {
          protocolSet.add('Security');
        }
        if (/^ipv6\s+dhcp\s+pool/i.test(trimmed)) {
          protocolSet.add('Management');
          currentBlock = { type: 'other' };
        }
      }

      // Management / Assurance / DHCP global commands
      if (
        /^(?:snmp-server|logging|ip\s+sla|flow\s+(?:monitor|exporter|record)|ntp\s+server|ip\s+dhcp\s+pool|ip\s+dhcp\s+excluded-address)/i.test(
          trimmed
        )
      ) {
        protocolSet.add('Management');
        if (/^(?:ip\s+sla|flow\s+|ip\s+dhcp\s+pool)/i.test(trimmed)) {
          currentBlock = { type: 'other' };
        }
      }

      continue;
    }

    // Indented sub-commands inside currentBlock
    if (!currentBlock) continue;

    if (currentBlock.type === 'interface') {
      const { iface } = currentBlock;

      const descMatch = trimmed.match(/^description\s+(.+)$/i);
      if (descMatch) {
        iface.description = descMatch[1].trim();
        continue;
      }

      const ipMatch = trimmed.match(
        /^ip\s+address\s+(\d+\.\d+\.\d+\.\d+)\s+(\d+\.\d+\.\d+\.\d+)/i
      );
      if (ipMatch) {
        iface.ipAddress = ipMatch[1];
        iface.subnetMask = ipMatch[2];
        continue;
      }

      const ipv6Match = trimmed.match(/^ipv6\s+address\s+(\S+)/i);
      if (ipv6Match) {
        iface.ipv6Address = ipv6Match[1];
        protocolSet.add('IPv6');
        continue;
      }

      const vrfFwdMatch = trimmed.match(/^(?:ip\s+)?vrf\s+forwarding\s+(\S+)/i);
      if (vrfFwdMatch) {
        iface.vrf = vrfFwdMatch[1];
        protocolSet.add('VRF');
        continue;
      }

      const ospfIfaceMatch = trimmed.match(
        /^ip(?:v6)?\s+ospf\s+\S+\s+area\s+(\S+)/i
      );
      if (ospfIfaceMatch) {
        iface.area = ospfIfaceMatch[1];
        ospfAreaSet.add(ospfIfaceMatch[1]);
        protocolSet.add('OSPF');
        continue;
      }

      if (/^mpls\s+ip\b/i.test(trimmed)) {
        iface.mplsEnabled = true;
        protocolSet.add('MPLS');
        continue;
      }

      if (/^shutdown$/i.test(trimmed)) {
        iface.status = 'admin-down';
        continue;
      }

      if (/^no\s+shutdown$/i.test(trimmed)) {
        iface.status = 'up';
        continue;
      }

      if (/^tunnel\s+mode\s+gre\s+multipoint/i.test(trimmed)) {
        currentBlock.hasTunnelGreMultipoint = true;
        protocolSet.add('DMVPN');
        continue;
      }

      if (/^ip\s+nhrp\b/i.test(trimmed)) {
        protocolSet.add('DMVPN');
        continue;
      }

      if (/^tunnel\s+protection\s+ipsec\b/i.test(trimmed)) {
        currentBlock.hasTunnelProtection = true;
        protocolSet.add('Security');
        continue;
      }

      if (
        /^(?:ip\s+verify\s+unicast|ipv6\s+nd\s+raguard|ipv6\s+dhcp\s+guard|ip\s+access-group|ip\s+dhcp\s+snooping)/i.test(
          trimmed
        )
      ) {
        protocolSet.add('Security');
        if (/^ipv6\b/i.test(trimmed)) {
          protocolSet.add('IPv6');
        }
        continue;
      }

      if (/^(?:ip\s+helper-address|ipv6\s+dhcp\s+relay|ip\s+flow\b)/i.test(trimmed)) {
        protocolSet.add('Management');
        if (/^ipv6\b/i.test(trimmed)) {
          protocolSet.add('IPv6');
        }
        continue;
      }

      if (/^ip\s+policy\s+route-map\s+(\S+)/i.test(trimmed)) {
        const pbrMatch = trimmed.match(/^ip\s+policy\s+route-map\s+(\S+)/i);
        if (pbrMatch) routeMapSet.add(pbrMatch[1]);
      }
    } else if (currentBlock.type === 'router-ospf') {
      const netAreaMatch = trimmed.match(
        /^network\s+\S+\s+\S+\s+area\s+(\S+)/i
      );
      if (netAreaMatch) {
        ospfAreaSet.add(netAreaMatch[1]);
      }
      const areaCfgMatch = trimmed.match(/^area\s+(\S+)\s+/i);
      if (areaCfgMatch) {
        ospfAreaSet.add(areaCfgMatch[1]);
      }
      const redistRmMatch = trimmed.match(/route-map\s+(\S+)/i);
      if (redistRmMatch) {
        routeMapSet.add(redistRmMatch[1]);
      }
    } else if (currentBlock.type === 'router-eigrp') {
      const afAsMatch = trimmed.match(
        /^address-family\s+\S+\s+unicast(?:\s+vrf\s+\S+)?\s+autonomous-system\s+(\d+)/i
      );
      if (afAsMatch) {
        eigrpAsn = Number(afAsMatch[1]);
      }
      if (/^address-family\s+ipv6/i.test(trimmed)) {
        protocolSet.add('IPv6');
      }
      if (/\bvrf\s+(\S+)/i.test(trimmed)) {
        protocolSet.add('VRF');
      }
      const redistRmMatch = trimmed.match(/route-map\s+(\S+)/i);
      if (redistRmMatch) {
        routeMapSet.add(redistRmMatch[1]);
      }
    } else if (currentBlock.type === 'router-bgp') {
      if (/^address-family\s+vpnv[46]/i.test(trimmed)) {
        protocolSet.add('MPLS');
      }
      const vrfAfMatch = trimmed.match(/^address-family\s+ipv[46]\s+vrf\s+(\S+)/i);
      if (vrfAfMatch) {
        protocolSet.add('VRF');
        vrfSet.add(vrfAfMatch[1]);
      }
      if (/^address-family\s+ipv6/i.test(trimmed)) {
        protocolSet.add('IPv6');
      }
      const rmMatch = trimmed.match(/route-map\s+(\S+)/i);
      if (rmMatch) {
        routeMapSet.add(rmMatch[1]);
      }
    } else if (currentBlock.type === 'control-plane') {
      if (/^service-policy\s+input\s+/i.test(trimmed)) {
        currentBlock.hasServicePolicy = true;
        hasCoppServicePolicy = true;
      }
    }
  }

  finalizeBlock();

  // Cross-check VRF definitions
  for (const iface of interfaces) {
    if (iface.vrf && !vrfSet.has(iface.vrf)) {
      warnings.push(
        `Interface ${iface.name} references VRF '${iface.vrf}' which is not defined`
      );
    }
  }

  // Informational CoPP warning when routing is configured without control-plane CoPP
  const hasRoutingControlPlane =
    protocolSet.has('OSPF') ||
    protocolSet.has('EIGRP') ||
    protocolSet.has('BGP');
  if (hasRoutingControlPlane && !hasControlPlaneSection && !hasCoppServicePolicy) {
    warnings.push('No CoPP policy detected on control-plane');
  }

  if (!rawConfig.trim() || (!hasExplicitHostname && interfaces.length === 0)) {
    warnings.push('No hostname or interfaces parsed from configuration');
  }

  const activeProtocols = PROTOCOL_ORDER.filter((p) => protocolSet.has(p));

  return {
    hostname,
    interfaces,
    activeProtocols,
    vrfs: Array.from(vrfSet),
    ospfAreas: Array.from(ospfAreaSet),
    bgpAsn,
    eigrpAsn,
    routeMaps: Array.from(routeMapSet),
    acls: Array.from(aclSet),
    warnings,
  };
}
