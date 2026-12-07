import { ENARSI_TOPICS } from '../../src/data/enarsi/index';
import type { PacketHeaderDiagram, Topic } from '../../src/types/curriculum';

const KNOWN_ACRONYMS = new Set([
  'OSPF', 'OSPFV2', 'OSPFV3', 'EIGRP', 'DUAL', 'DMVPN', 'NHRP', 'FVRF', 'IVRF',
  'MPLS', 'MPBGP', 'VPNV4', 'VPNV6', 'L3VPN', 'L2VPN', 'EVPN', 'VPLS', 'IGRP',
  'ISIS', 'RIPV1', 'RIPV2', 'RIPNG', 'LSDB', 'ASBR', 'DROTHER', 'LSA', 'LSAS',
  'LSACK', 'LSR', 'LSU', 'DBD', 'NBMA', 'P2MP', 'NSSA', 'VLSM', 'CIDR', 'ECMP',
  'LPM', 'CEF', 'FIB', 'RIB', 'LIB', 'LFIB', 'TCAM', 'ASIC', 'DRAM', 'NVRAM',
  'VLAN', 'SVI', 'VTP', 'STP', 'RSTP', 'MSTP', 'LACP', 'PAGP', 'UDLD', 'HSRP',
  'VRRP', 'GLBP', 'DHCP', 'DHCPV4', 'DHCPV6', 'SLAAC', 'DORA', 'ICMP', 'ICMPV6',
  'IGMP', 'MLD', 'PIM', 'MSDP', 'GRE', 'MGRE', 'IPSEC', 'ISAKMP', 'IKEV1',
  'IKEV2', 'HMAC', 'SHA1', 'SHA2', 'SHA256', 'SHA384', 'SHA512', 'AES', 'DES',
  '3DES', 'RSA', 'ECDSA', 'ECDH', 'PKCS', 'X509', 'TACACS', 'RADIUS', 'LDAP',
  'SAML', 'OAUTH', 'RBAC', 'EXEC', 'PRIV', 'LINE', 'VTY', 'AUX', 'HTTP', 'HTTPS',
  'TFTP', 'SFTP', 'FTPS', 'SCP', 'SSHV1', 'SSHV2', 'SNMP', 'SNMPV1', 'SNMPV2C',
  'SNMPV3', 'VACM', 'OID', 'MIB', 'SYSLOG', 'NTPV3', 'NTPV4', 'IPFIX', 'SPAN',
  'RSPAN', 'ERSPAN', 'EPC', 'IP SLA', 'IPSLA', 'MQC', 'COPP', 'URPF', 'GTSM',
  'TTLS', 'SEND', 'CGA', 'DAD', 'ND', 'NDP', 'FHS', 'RAGUARD', 'SAVI', 'IEEE',
  'IETF', 'RFC', 'RFCS', 'ANSI', 'ASCII', 'IANA', 'ARIN', 'RIPE', 'APNIC',
  'CISCO', 'IOSXE', 'NXOS', 'ENARSI', 'ENCOR', 'CCNP', 'CCNA', 'CCIE', 'JSON',
  'YAML', 'XML', 'HTML', 'REST', 'GRPC', 'NETCONF', 'RESTCONF', 'YANG', 'IPV4',
  'IPV6', 'IP', 'TCP', 'UDP', 'SCTP', 'ARP', 'RARP', 'NAT', 'PAT', 'CGNAT',
  'DNS', 'MDNS', 'SMTP', 'IMAP', 'POP3', 'BGP4', 'IBGP', 'EBGP', 'NLRI', 'AFI',
  'SAFI', 'RD', 'RT', 'SOO', 'AS_PATH', 'LOCAL_PREF', 'NEXT_HOP', 'ATOMIC_AGGREGATE',
  'AGGREGATOR', 'ORIGINATOR_ID', 'CLUSTER_LIST', 'MP_REACH_NLRI', 'MP_UNREACH_NLRI',
  'AS_TRANS', 'AS_SET', 'AS_SEQUENCE', 'MED', 'IGP', 'EGP', 'INCOMPLETE',
  'EXSTART', 'EXCHANGE', 'LOADING', 'FULL', 'INIT', '2WAY', 'DOWN', 'ATTEMPT',
  'IDLE', 'CONNECT', 'ACTIVE', 'OPENSENT', 'OPENCONFIRM', 'ESTABLISHED',
  'OPEN', 'KEEPALIVE', 'UPDATE', 'NOTIFICATION', 'REFRESH', 'HELLO',
  'NULL', 'NULL0', 'LOOPBACK', 'BPSK', 'QPSK', 'TPID', 'DEI', 'PCP', 'VID',
  'DSCP', 'TOS', 'ECN', 'DF', 'MF', 'TTL', 'MTU', 'MSS', 'PMTU', 'PMTUD',
  'HDLC', 'PPP', 'PPPOE', 'L2TP', 'L2TPV3', 'VXLAN', 'GENEVE', 'TRILL',
  'MAC', 'OUI', 'EUI', 'EUI64', 'DUID', 'IAID', 'IA_NA', 'IA_TA', 'IA_PD',
  'GIADDR', 'CIADDR', 'YIADDR', 'SIADDR', 'CHADDR', 'BOOTP', 'T1', 'T2',
  'TLV', 'TLVS', 'AVP', 'AVPS', 'VSA', 'VSAS', 'CHAP', 'PAP', 'MSCHAP',
  'USM', 'PDU', 'PDUS', 'STRATUM', 'UTC', 'TAI', 'UUID', 'GUID',
  'ACL', 'ACLS', 'PBR', 'SIA', 'RTP', 'FD', 'RD', 'AD', 'FA', 'DR', 'BDR',
  'ABR', 'LSR', 'LER', 'PHP', 'LDP', 'TDP', 'RSVP', 'FEC', 'LSP', 'LSPS',
  'VRF', 'VRFS', 'PE', 'CE', 'P', 'RR', 'RRS', 'AS', 'ASN', 'ASNS', 'RID',
  'CPU', 'RAM', 'WAN', 'LAN', 'MAN', 'SOHO', 'VPN', 'VPNS', 'GRE', 'DMZ',
  'AAA', 'ACL', 'NAT', 'PAT', 'SSH', 'NTP', 'EEM', 'SPAN', 'PCAP',
]);

function stripBackticks(text: string): string {
  return text.replace(/`[^`]*`/g, ' ');
}

function checkProseText(
  text: string,
  location: string,
  errors: string[],
  warnings: string[]
) {
  if (text.length > 900) {
    errors.push(`${location}: paragraph/text exceeds 900 chars (${text.length} chars)`);
  }
  const plain = stripBackticks(text);
  // Check exclamation mark ending a sentence or exclamation emphasis (ignore !=)
  if (/(?:^|[^!])!(?:\s|$)/.test(plain) || /[a-zA-Z0-9)\]"']!/.test(plain)) {
    errors.push(`${location}: contains '!' outside code spans`);
  }
  // Warn on ALL-CAPS words >= 4 letters not in known acronyms
  const words = plain.match(/\b[A-Z][A-Z0-9_]{3,}\b/g) ?? [];
  for (const w of words) {
    // Ignore pure hex or numbers with prefixes if any, or known acronyms
    if (/^0X[0-9A-F]+$/.test(w)) continue;
    if (!KNOWN_ACRONYMS.has(w)) {
      warnings.push(`${location}: ALL-CAPS word "${w}"`);
    }
  }
}

function checkHeaderDiagram(
  diagram: PacketHeaderDiagram,
  location: string,
  topicId: string,
  seenDiagramIds: Map<string, string>,
  errors: string[]
) {
  if (!diagram.id || !diagram.id.trim()) {
    errors.push(`${location}: headerDiagram missing id`);
  } else {
    const prev = seenDiagramIds.get(diagram.id);
    if (prev) {
      errors.push(`${location}: duplicate diagram id "${diagram.id}" (already in ${prev})`);
    } else {
      seenDiagramIds.set(diagram.id, `${topicId} (${location})`);
    }
  }

  if (!diagram.fields || diagram.fields.length < 2) {
    errors.push(`${location} (${diagram.id}): headerDiagram has <2 fields`);
    return;
  }

  diagram.fields.forEach((field, idx) => {
    if (!field.bits || !field.bits.trim()) {
      errors.push(`${location} (${diagram.id}) field[${idx}] "${field.name}": missing bits`);
    }
    if (!field.description || !field.description.trim()) {
      errors.push(`${location} (${diagram.id}) field[${idx}] "${field.name}": missing description`);
    }
  });
}

function parseTopicFilter(argv: string[]): string | null {
  for (const arg of argv) {
    if (arg.startsWith('--topic=')) {
      return arg.slice('--topic='.length).trim() || null;
    }
  }
  return null;
}

function main() {
  const topicFilter = parseTopicFilter(process.argv.slice(2));
  const topicsToCheck: Topic[] = topicFilter
    ? ENARSI_TOPICS.filter((t) => t.id === topicFilter)
    : ENARSI_TOPICS;

  if (topicFilter && topicsToCheck.length === 0) {
    console.error(`Unknown topic id: ${topicFilter}`);
    process.exit(1);
  }

  const seenLessonIds = new Map<string, string>();
  const seenDiagramIds = new Map<string, string>();
  const errors: string[] = [];
  const warnings: string[] = [];

  console.log('ENARSI Lesson QA Summary');
  console.log('========================');

  for (const topic of topicsToCheck) {
    const topicErrors: string[] = [];
    let lessonCount = 0;
    let diagramCount = 0;

    if (!topic.sections || topic.sections.length === 0) {
      topicErrors.push(`${topic.id}: has 0 parts`);
    }

    topic.sections.forEach((part, partIdx) => {
      const expectedPartId = `${topic.id}-s${partIdx + 1}`;
      const partIdRegex = new RegExp(`^${topic.id}-s\\d+$`);
      if (!partIdRegex.test(part.id) || part.id !== expectedPartId) {
        topicErrors.push(
          `${topic.id} part[${partIdx}]: id "${part.id}" does not match sequential "${expectedPartId}"`
        );
      }

      part.content.forEach((p, pIdx) => {
        checkProseText(p, `${part.id}.content[${pIdx}]`, topicErrors, warnings);
      });

      if (part.headerDiagram) {
        diagramCount += 1;
        checkHeaderDiagram(
          part.headerDiagram,
          `${part.id}.headerDiagram`,
          topic.id,
          seenDiagramIds,
          topicErrors
        );
      }

      const lessons = part.lessons ?? [];
      if (lessons.length < 2) {
        topicErrors.push(
          `${part.id} ("${part.heading}"): has ${lessons.length} lessons (requires >=2)`
        );
      }

      lessons.forEach((lesson, lIdx) => {
        lessonCount += 1;
        if (!lesson.id.startsWith(`${part.id}-`)) {
          topicErrors.push(
            `${part.id} lesson[${lIdx}]: id "${lesson.id}" is not prefixed by "${part.id}-"`
          );
        }
        const prevLesson = seenLessonIds.get(lesson.id);
        if (prevLesson) {
          topicErrors.push(
            `${part.id}: duplicate lesson id "${lesson.id}" (already in ${prevLesson})`
          );
        } else {
          seenLessonIds.set(lesson.id, topic.id);
        }

        if (!lesson.content || lesson.content.length === 0) {
          topicErrors.push(`${lesson.id}: empty content`);
        } else {
          lesson.content.forEach((p, pIdx) => {
            if (!p.trim()) {
              topicErrors.push(`${lesson.id}.content[${pIdx}]: blank paragraph`);
            } else {
              checkProseText(p, `${lesson.id}.content[${pIdx}]`, topicErrors, warnings);
            }
          });
        }

        lesson.sequence?.forEach((step, sIdx) => {
          checkProseText(
            step.detail,
            `${lesson.id}.sequence[${sIdx}]`,
            topicErrors,
            warnings
          );
        });

        lesson.headerDiagrams?.forEach((diag, dIdx) => {
          diagramCount += 1;
          checkHeaderDiagram(
            diag,
            `${lesson.id}.headerDiagrams[${dIdx}]`,
            topic.id,
            seenDiagramIds,
            topicErrors
          );
        });
      });
    });

    const status = topicErrors.length === 0 ? 'PASS' : `FAIL (${topicErrors.length})`;
    console.log(
      `${topic.blueprintCode.padEnd(4)} ${topic.id.padEnd(34)} | parts=${String(topic.sections.length).padStart(2)} | lessons=${String(lessonCount).padStart(2)} | diagrams=${String(diagramCount).padStart(2)} | ${status}`
    );
    errors.push(...topicErrors);
  }

  if (warnings.length > 0) {
    console.log(`\nWarnings (${warnings.length}):`);
    for (const w of warnings.slice(0, 40)) {
      console.log(`  WARN: ${w}`);
    }
    if (warnings.length > 40) {
      console.log(`  ... and ${warnings.length - 40} more warnings`);
    }
  }

  if (errors.length > 0) {
    console.error(`\nFailures (${errors.length}):`);
    for (const e of errors.slice(0, 60)) {
      console.error(`  ERR: ${e}`);
    }
    if (errors.length > 60) {
      console.error(`  ... and ${errors.length - 60} more errors`);
    }
    process.exit(1);
  }

  console.log('\nAll checked ENARSI lessons passed QA.');
}

main();
