import type { Topic } from '@/types/curriculum';

export const deviceManagementTopic: Topic = {
  id: 'device-management',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d4',
  blueprintCode: '4.1',
  title: 'Device Management: SSH, SNMPv3 & Syslog',
  subtitle: 'Console/VTY & File Transfer, SSHv2 Binary Framing, SNMPv3 USM & VACM, Syslog RFC 5424, and NTPv4 Authentication',
  summary:
    'Securing and operating the Cisco IOS-XE management plane across console/VTY access, SCP and archive rollback, SSHv2 transport and VRF binding, SNMPv3 authPriv/VACM/EngineID, Syslog RFC 5424 severities and discriminators, and NTPv4 hierarchy and symmetric authentication.',
  difficulty: 'Intermediate',
  estimatedMinutes: 60,
  protocolTags: ['Services', 'Security'],
  rfcReferences: [
    'RFC 4251 (SSHv2 Transport)',
    'RFC 3414 (SNMPv3 USM)',
    'RFC 5424 (Syslog Protocol)',
    'RFC 5905 (NTPv4)',
    'RFC 4253 (SSHv2 Binary Packet & Transport)',
    'RFC 3412 (SNMPv3 Message Processing)',
    'RFC 3415 (SNMPv3 VACM)',
  ],
  officialDocs: [
    {
      title: 'Security Configuration Guide: Secure Shell (SSH), IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_usr_ssh/configuration/xe-17/sec-usr-ssh-xe-17-book.html',
      note: 'Covers RSA/ECDSA key generation, SSHv2 cipher/HMAC hardening, source-interface binding, and VRF-aware VTY access-class.',
    },
    {
      title: 'SNMP Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/snmp/configuration/xe-17/snmp-xe-17-book.html',
      note: 'Details SNMPv3 USM groups, views, SHA-2/AES privacy, engineID persistence, and VRF trap destinations.',
    },
    {
      title: 'System Management & Embedded Event Manager (Syslog), IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/esm/configuration/xe-17/esm-xe-17-book.html',
      note: 'Syslog severity filtering, logging discriminators, buffered/console/monitor targets, and RFC 5424 formatting.',
    },
    {
      title: 'Basic System Management (NTPv4) Configuration Guide, IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/bsm/configuration/xe-17/bsm-xe-17-book.html',
      note: 'NTPv4 symmetric authentication keys, trusted-key enforcement, ntp master, and ntp peer.',
    },
    {
      title: 'RFC 3414: User-based Security Model (USM) for SNMPv3',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc3414',
    },
    {
      title: 'RFC 4253: The Secure Shell (SSH) Transport Layer Protocol',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc4253',
    },
    {
      title: 'RFC 5424: The Syslog Protocol',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5424',
    },
    {
      title: 'RFC 5905: Network Time Protocol Version 4 (NTPv4)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc5905',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Managed IOS-XE Router / Switch',
      roleInDomain: 'Management Plane Target, SSH Server, SNMPv3 Agent, Syslog Client & NTP Client/Peer',
      protocolExchange:
        'Accepts SSHv2 (TCP 22) over MGMT VRF, answers SNMPv3 USM Get/Bulk (UDP 161) and emits Traps (UDP 162), streams RFC 5424 Syslogs (UDP 514), and synchronizes via NTPv4 (UDP 123).',
      failureImpact:
        'Missing RSA >= 768-bit keys, omitted `vrf-also` on VTY ACLs, or unauthenticated/untrusted NTP keys silently break remote access, NMS polling, and log timestamp correlation.',
    },
    {
      equipmentType: 'Admin Workstation / Bastion Jump Host',
      roleInDomain: 'SSHv2 Client & CLI Operator',
      protocolExchange:
        'Negotiates SSHv2 KEX/cipher/HMAC over TCP 22 to the router Loopback0 or MGMT VRF interface and receives VTY debug/log messages only when `terminal monitor` is active.',
      failureImpact:
        'Strict `ip ssh server algorithm` settings without matching client ciphers block SSH login even when AAA and ACLs permit the session.',
    },
    {
      equipmentType: 'NMS / SNMPv3 & Syslog Collector',
      roleInDomain: 'Centralized Telemetry Poller & Log Aggregator',
      protocolExchange:
        'Polls MIB trees using localized SNMPv3 `authPriv` USM keys tied to the router EngineID, and ingests UDP 514/TCP Syslog streams from deterministic `logging source-interface` IPs.',
      failureImpact:
        'EngineID duplication or reload-induced user loss causes USM authentication failures, while missing `logging source-interface` breaks per-device log indexing.',
    },
    {
      equipmentType: 'Stratum-1 / Stratum-2 NTP Master',
      roleInDomain: 'Authoritative Time Reference',
      protocolExchange:
        'Exchanges NTPv4 timestamps and symmetric HMAC-SHA2-256 / MD5 digests on UDP 123; rejects untrusted peers and indicates sync via Stratum < 16.',
      failureImpact:
        'NTP falling to Stratum 16 (`unsynchronized`) skews NetFlow/Syslog forensics and invalidates time-based ACLs or PKI/IPsec certificate checks.',
    },
  ],
  prerequisites: ['device-access-aaa'],
  relatedTopicIds: ['device-access-aaa', 'network-assurance-troubleshooting', 'vrf-lite'],
  sections: [
    {
      id: 'device-management-s1',
      heading: 'Management Plane Access Methods, Line Config & File Transfer',
      summary:
        'Compare local and remote IOS-XE management channels, configure console, AUX, and VTY line behavior, secure web and file transfers, and protect changes with archive rollback.',
      content: [
        'Every Cisco IOS-XE router exposes management-plane access paths for interactive CLI administration, automated configuration backups, and telemetry export. This part examines physical and virtual terminal lines, contrasts cleartext versus encrypted access and file-transfer protocols, and covers configuration archive rollback. Because IOS-XE management daemons default to the global routing table, out-of-band designs isolate traffic inside a dedicated management VRF using `vrf-also` on VTY ACLs (Part 2) and explicit `vrf` keywords on SNMP (Part 3), Syslog (Part 4), and NTP (Part 5) commands.',
      ],
      lessons: [
        {
          id: 'device-management-s1-l1',
          heading: 'Console, AUX & VTY Line Access Controls',
          summary:
            'Understand how physical console, auxiliary, and virtual terminal lines deliver local and network CLI access.',
          content: [
            'Cisco IOS-XE separates interactive CLI sessions across three line types: the local serial console (`line con 0`), the legacy modem auxiliary port (`line aux 0`), and network virtual terminal lines (`line vty 0 15`). Protecting and tuning these lines prevents unauthorized local logins, stale sessions, and interrupted command input.',
            'The console port connects directly to a terminal or out-of-band console server over EIA/TIA-232 serial cabling, remaining reachable even when IP interfaces or routing tables are down. VTY lines terminate IP-based Telnet and SSH sessions across production interfaces or an isolated management VRF such as `Mgmt-intf`.',
            'On IOS-XE, default line `exec-timeout` is `10` minutes `0` seconds (`exec-timeout 0 0` disables timeout and risks leaving privileged sessions open indefinitely). Always enable `logging synchronous` so asynchronous Syslog (Part 4) messages do not split typed CLI commands, and disable unused `line aux 0` access with `transport input none` and `no exec`.',
          ],
          comparisonTable: {
            headers: ['Line Type', 'Access Path', 'Primary Role', 'Recommended IOS-XE Hardening'],
            rows: [
              ['`line con 0`', 'Direct physical RJ-45 / USB serial', 'Emergency recovery and local console server access', '`logging synchronous`, `exec-timeout 10 0`, AAA login'],
              ['`line aux 0`', 'Legacy EIA-232 modem port', 'Unused on modern routed deployments', '`no exec`, `transport input none`, `exec-timeout 0 1`'],
              ['`line vty 0 15`', 'IP network (in-band or `Mgmt-intf` VRF)', 'Remote CLI access via SSHv2 (Part 2)', '`transport input ssh`, `access-class ... in vrf-also`, `logging synchronous`'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Prevent Command Interruption with logging synchronous',
            body: 'Without `logging synchronous` under `line con 0` and `line vty 0 15`, console and Syslog notifications print directly across the current input buffer. Enabling `logging synchronous` forces IOS-XE to re-echo the prompt and partial command cleanly on a new line.',
          },
          keyTakeaways: [
            '`line con 0` provides IP-independent out-of-band recovery, while `line vty 0 15` handles network CLI sessions.',
            'IOS-XE defaults to a 10-minute `exec-timeout`; avoid `0 0` in production so idle privileged sessions terminate cleanly.',
            'Disable `line aux 0` (`no exec` and `transport input none`) and enable `logging synchronous` on console and VTY lines.',
          ],
        },
        {
          id: 'device-management-s1-l2',
          heading: 'Telnet vs. SSH & HTTP vs. HTTPS Management Services',
          summary:
            'Eliminate cleartext CLI and web management protocols in favor of encrypted SSHv2 and HTTPS channels.',
          content: [
            'Remote administration over IP can use either legacy cleartext services (`Telnet` on `TCP 23` and `HTTP` on `TCP 80`) or encrypted transports (`SSHv2` on `TCP 22` and `HTTPS` over TLS on `TCP 443`). Because management credentials and running configurations cross shared network segments, cleartext channels expose administrative control to passive eavesdropping.',
            'IOS-XE controls which inbound protocols VTY lines accept via `transport input` under `line vty 0 15` (and outbound CLI initiations via `transport output`). Many baseline configurations permit `telnet` or `all` until replaced with `transport input ssh` once host keys exist (Part 2).',
            'Similarly, web and RESTCONF/device-UI services use `ip http server` (`TCP 80`) and `ip http secure-server` (`TCP 443`). Hardened IOS-XE deployments disable cleartext HTTP via `no ip http server`, enforce TLS with `ip http secure-server`, and restrict clients using `ip http access-class` and `ip http authentication aaa`.',
          ],
          comparisonTable: {
            headers: ['Management Protocol', 'Transport Port', 'Wire Confidentiality', 'IOS-XE Control Command'],
            rows: [
              ['`Telnet`', '`TCP 23`', 'None (cleartext credentials and CLI)', 'Disabled when `transport input ssh` is set on `line vty`'],
              ['`SSHv2`', '`TCP 22`', 'Encrypted + integrity protected (Part 2)', '`ip ssh version 2` + `transport input ssh`'],
              ['`HTTP`', '`TCP 80`', 'None (cleartext basic/token auth)', 'Disable with `no ip http server`'],
              ['`HTTPS`', '`TCP 443`', 'TLS-encrypted web and management API', '`ip http secure-server` + `ip http access-class`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'transport input none Locks Out All VTY Access',
            body: 'Setting `transport input ssh` restricts VTY lines to SSH while blocking Telnet. Setting `transport input none` rejects all inbound network terminal protocols—always verify SSH readiness (Part 2) before removing Telnet.',
          },
          keyTakeaways: [
            'Replace cleartext `Telnet` (`TCP 23`) and `HTTP` (`TCP 80`) with `SSHv2` (`TCP 22`) and `HTTPS` (`TCP 443`).',
            'Configure `transport input ssh` under `line vty 0 15` to block Telnet while allowing SSHv2 logins.',
            'Use `no ip http server` with `ip http secure-server` and `ip http access-class` when web/API access is required.',
          ],
        },
        {
          id: 'device-management-s1-l3',
          heading: 'File Transfer Protocols & Configuration Archive Rollback',
          summary:
            'Compare TFTP, FTP, SCP, and SFTP for image and config transfers, and automate safe rollbacks with IOS-XE archive.',
          content: [
            'Administrators routinely push IOS-XE software images and pull configuration backups across the network using `TFTP`, `FTP`, `SCP`, or `SFTP`. Legacy `TFTP` (`UDP 69`) has zero authentication or encryption, and `FTP` (`TCP 20/21`) sends usernames, passwords, and file contents in plaintext.',
            'Secure Copy Protocol (`SCP`) and `SFTP` run inside an encrypted `SSHv2` session on `TCP 22`, authenticating operators through local or AAA credentials before transferring files. To let remote clients copy startup or running configurations to or from a router via `SCP`, enable the server daemon with `ip scp server enable` alongside SSHv2 and AAA authorization.',
            'When applying risky remote configuration changes such as BGP or ACL updates, IOS-XE configuration `archive` provides a hitless safety net without rebooting. Defining `archive` with `path flash:backup-cfg` and `write-memory` saves snapshots on every save, enabling atomic diff rollback via `configure replace` or auto-revert timers via `configure terminal revert timer <minutes>` cleared by `configure confirm`.',
          ],
          sequence: [
            {
              label: 'Configure Archive Path',
              detail: 'Enter `archive`, set `path flash:backup-cfg`, and add `write-memory` so every `write memory` or `copy running-config startup-config` creates a timestamped snapshot.',
            },
            {
              label: 'Start Timed Change Session',
              detail: 'Enter configuration mode with `configure terminal revert timer 5` before altering WAN filters or routing policies.',
            },
            {
              label: 'Verify Reachability',
              detail: 'Apply the policy changes and test SSH management connectivity from the remote management station.',
            },
            {
              label: 'Confirm or Auto-Revert',
              detail: 'Run `configure confirm` in Privileged EXEC to commit the changes; if SSH access breaks, IOS-XE rolls back cleanly when the 5-minute timer expires.',
            },
          ],
          comparisonTable: {
            headers: ['Protocol', 'Port / Transport', 'Auth & Encryption', 'Primary Use Case'],
            rows: [
              ['`TFTP`', '`UDP 69`', 'None / Cleartext', 'Isolated LAN / ROMMON image recovery only'],
              ['`FTP`', '`TCP 20 / 21`', 'Cleartext credentials & payload', 'Legacy unencrypted bulk image transfers'],
              ['`SCP`', '`TCP 22` (over SSH)', 'SSHv2 + AAA authenticated & encrypted', 'Secure scriptable config backup and IOS-XE image copy (`ip scp server enable`)'],
              ['`SFTP`', '`TCP 22` (SSH subsystem)', 'SSHv2 authenticated & encrypted', 'Interactive secure file management and directory browsing'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Use configure terminal revert timer Instead of reload in',
            body: 'Unlike `reload in 5`, which reboots the entire router and drops all production traffic to recover a locked-out session, `configure terminal revert timer 5` restores only the pre-change configuration state without interrupting forwarding.',
          },
          keyTakeaways: [
            'Use `SCP` (`TCP 22`, `ip scp server enable`) over `TFTP` or `FTP` so configuration files and credentials stay encrypted.',
            '`archive` with `path` and `write-memory` captures configuration snapshots automatically on save.',
            '`configure terminal revert timer <min>` reverts unconfirmed remote edits automatically unless `configure confirm` is entered.',
          ],
        },
      ],
      keyTakeaways: [
        'Tune `line con 0` and `line vty 0 15` with `logging synchronous` and finite `exec-timeout`, while disabling `line aux 0`.',
        'Enforce encrypted management channels (`SSHv2` via `transport input ssh`, `HTTPS` via `ip http secure-server`, and `SCP` via `ip scp server enable`).',
        'Pair `archive` (`path` + `write-memory`) with `configure terminal revert timer` and `configure confirm` for zero-downtime remote rollback protection.',
      ],
      equipmentDiagram: {
        id: 'diag-mgmt-plane-interactions',
        title: 'Management Plane Telemetry & Control Architecture',
        caption: 'Out-of-band / VRF MGMT flows between a managed IOS-XE router and centralized management servers.',
        nodes: [
          { id: 'r1', label: 'R1 (IOS-XE)', role: 'Managed Router (MGMT VRF)', x: 45, y: 50, tone: 'blue' },
          { id: 'admin', label: 'Bastion / Admin', role: 'SSHv2 & SCP Client (TCP 22)', x: 12, y: 22, tone: 'emerald' },
          { id: 'nms', label: 'SNMPv3 Manager', role: 'Poller & Trap Rx (UDP 161/162)', x: 82, y: 20, tone: 'violet' },
          { id: 'syslog', label: 'Syslog Collector', role: 'RFC 5424 Receiver (UDP 514)', x: 82, y: 52, tone: 'amber' },
          { id: 'ntp', label: 'NTP Stratum-1', role: 'Auth Time Source (UDP 123)', x: 82, y: 82, tone: 'cyan' },
        ],
        links: [
          { fromId: 'admin', toId: 'r1', label: 'SSHv2 / SCP (vrf-also ACL)', protocol: 'TCP/22', bidirectional: true },
          { fromId: 'nms', toId: 'r1', label: 'SNMPv3 authPriv / Traps', protocol: 'UDP/161-162', bidirectional: true },
          { fromId: 'r1', toId: 'syslog', label: 'logging host vrf MGMT', protocol: 'UDP/514', bidirectional: false },
          { fromId: 'r1', toId: 'ntp', label: 'HMAC-SHA2 NTPv4 Auth', protocol: 'UDP/123', bidirectional: true },
        ],
      },
    },
    {
      id: 'device-management-s2',
      heading: 'SSHv2 Architecture, Binary Packet Framing & Hardening',
      summary:
        'Explore the three-layer SSHv2 protocol architecture, inspect the RFC 4253 binary packet layout, and configure hardened RSA/ECDSA keys and VRF-aware SSH on IOS-XE.',
      content: [
        'Secure Shell version 2 (SSHv2) replaces cleartext Telnet and vulnerable SSHv1 with modular cryptographic transport, server authentication, and multiplexed channels over TCP port 22. This part covers SSHv2 protocol layers, binary packet wire framing, key exchange, and IOS-XE hardening including VRF binding.',
      ],
      lessons: [
        {
          id: 'device-management-s2-l1',
          heading: 'SSHv2 Architecture Layers & Key Exchange Handshake',
          summary:
            'Trace the three modular SSHv2 protocol layers and how Diffie-Hellman key exchange establishes an encrypted channel.',
          content: [
            'Unlike monolithic SSHv1, RFC 4251 divides SSHv2 into three independent layers over `TCP 22`: the Transport Layer (`RFC 4253`), User Authentication Layer (`RFC 4252`), and Connection Layer (`RFC 4254`). Separating encryption from login and channel multiplexing allows secure CLI sessions and `SCP`/`SFTP` file transfers to share one authenticated tunnel.',
            'Before any login prompt appears, client and server exchange plaintext ASCII protocol banners (such as `SSH-2.0-Cisco-1.25`) and negotiate key-exchange, host-key, encryption, and MAC algorithms in `SSH_MSG_KEXINIT`. An ephemeral Diffie-Hellman (or ECDH) exchange then derives shared session keys while the server signs the exchange hash with its RSA or ECDSA private key to prove host identity.',
            'Once both endpoints send `SSH_MSG_NEWKEYS`, symmetric encryption and integrity protection take effect for all remaining traffic. The User Authentication Layer then verifies operator credentials against IOS-XE AAA or local databases before the Connection Layer allocates an interactive VTY shell or `SCP` channel.',
          ],
          sequence: [
            {
              label: 'TCP Handshake & Version Exchange',
              detail: 'Client connects to `TCP 22` and both peers exchange `SSH-2.0-...` protocol identification strings.',
            },
            {
              label: 'Algorithm Negotiation (SSH_MSG_KEXINIT)',
              detail: 'Peers advertise supported key-exchange (`kex`), host-key (`rsa`/`ecdsa`), encryption (`aes256-ctr`), and MAC (`hmac-sha2-256`) lists and select the first mutually supported algorithms.',
            },
            {
              label: 'Ephemeral Diffie-Hellman & Host Verification',
              detail: 'Peers compute a shared secret via DH/ECDH; the router signs the session hash with its host private key so the client detects spoofing or man-in-the-middle attacks.',
            },
            {
              label: 'Activate Keys (SSH_MSG_NEWKEYS)',
              detail: 'Both sides transition to the negotiated symmetric cipher and HMAC keys for all subsequent packets.',
            },
            {
              label: 'User Authentication & Channel Open',
              detail: 'The client authenticates via password, keyboard-interactive, or public key (`RFC 4252`), then opens an interactive shell or `SCP` subsystem (`RFC 4254`).',
            },
          ],
          comparisonTable: {
            headers: ['SSHv2 Layer', 'RFC Spec', 'Responsibility'],
            rows: [
              ['Transport Layer', '`RFC 4253`', 'Version banner, server host-key authentication, DH/ECDH key exchange, cipher/MAC negotiation, binary packet framing'],
              ['User Authentication Layer', '`RFC 4252`', 'Client identity verification (`password`, `keyboard-interactive`, `publickey`) backed by IOS-XE local DB or AAA'],
              ['Connection Layer', '`RFC 4254`', 'Multiplexes logical channels over one encrypted session (`shell` for VTY CLI, `exec` for `SCP`, `subsystem` for `SFTP`)'],
            ],
          },
          keyTakeaways: [
            'SSHv2 separates Transport (`RFC 4253`), User Authentication (`RFC 4252`), and Connection (`RFC 4254`) layers over `TCP 22`.',
            'Ephemeral Diffie-Hellman generates forward-secret session keys while the router RSA/ECDSA key authenticates server identity.',
            'Encryption and MAC protection activate immediately after `SSH_MSG_NEWKEYS`, before user credentials are sent.',
          ],
        },
        {
          id: 'device-management-s2-l2',
          heading: 'SSHv2 Binary Packet Protocol & Wire Framing',
          summary:
            'Inspect every field of the RFC 4253 Section 6 Binary Packet Protocol carried inside TCP port 22.',
          content: [
            'Because TCP delivers an unstructured byte stream, the SSHv2 Transport Layer (`RFC 4253` Section 6) encapsulates every control message and keystroke inside a Binary Packet Protocol frame. This structure tells the receiver exact frame boundaries while concealing payload length through random padding.',
            'Each binary packet begins with a 4-byte `packet_length` and 1-byte `padding_length`, followed by `n1` bytes of `payload` and `n2` bytes of `random padding` (`4` to `255` bytes) so `(4 + packet_length)` aligns to a multiple of the cipher block size (or `8` bytes minimum). After `SSH_MSG_NEWKEYS`, the entire block up through `random padding` is encrypted.',
            'A trailing `mac` protects integrity across an implicit 32-bit packet `sequence_number` (incremented per packet, never transmitted on the wire) and the packet contents. In standard RFC 4253 Encrypt-and-MAC, `packet_length` is encrypted and the MAC covers the plaintext; in Encrypt-then-MAC (`-etm`) extensions, `packet_length` remains readable as authenticated header data and the MAC protects the ciphertext.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-device-management-ssh-bpp',
              title: 'SSHv2 Binary Packet Protocol (RFC 4253 Section 6)',
              subtitle: 'Encrypted framing, random cipher alignment padding, and MAC integrity tag over TCP 22',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) / IPv6 (Next Header 6)',
                'TCP (Port 22)',
                'SSHv2 Binary Packet (RFC 4253)',
              ],
              totalOverheadBytes: '5-byte prefix + 4–255 B random padding + MAC (e.g., 32 B for hmac-sha2-256)',
              fields: [
                {
                  name: 'packet_length',
                  bits: '32 bits',
                  offset: 'Bytes 0–3',
                  valueExample: '0x0000003C (60 bytes)',
                  description: 'Unsigned 32-bit length of the packet in bytes, excluding mac and the 4-byte packet_length field itself. Encrypted once cipher keys activate (plaintext AAD only in -etm modes).',
                  colorTone: 'blue',
                },
                {
                  name: 'padding_length',
                  bits: '8 bits',
                  offset: 'Byte 4',
                  valueExample: '11',
                  description: 'Byte length (n2) of random padding at the end of the encrypted block. Must be at least 4 bytes and at most 255 bytes.',
                  colorTone: 'cyan',
                },
                {
                  name: 'payload',
                  bits: 'Variable (n1 bytes)',
                  offset: 'Bytes 5 .. 4+n1',
                  valueExample: 'SSH_MSG_USERAUTH_REQUEST (48 bytes)',
                  description: 'Actual SSH message payload (n1 = packet_length - padding_length - 1), compressed if compression was negotiated before encryption.',
                  colorTone: 'emerald',
                },
                {
                  name: 'random padding',
                  bits: 'Variable (4–255 bytes)',
                  offset: 'Bytes 5+n1 .. 3+packet_length',
                  valueExample: '11 random bytes',
                  description: 'Random padding bytes ensuring total encrypted length (4 + packet_length) is a multiple of max(8, cipher block size) and obscuring payload lengths.',
                  colorTone: 'amber',
                },
                {
                  name: 'mac',
                  bits: 'Variable (e.g., 256 bits)',
                  offset: 'Byte 4+packet_length ..',
                  valueExample: 'HMAC-SHA2-256 (32 bytes)',
                  description: 'Message Authentication Code computed over the implicit 32-bit sequence_number concatenated with the unencrypted packet (or ciphertext in -etm modes) to prevent tampering and replay.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            'RFC 4253 frames SSHv2 payloads with `packet_length` (4 bytes), `padding_length` (1 byte), `payload`, `random padding` (4–255 bytes), and trailing `mac`.',
            'Total encrypted block size `(4 + packet_length)` must align to at least 8 bytes or the negotiated cipher block size (16 bytes for AES).',
            'The `mac` covers an implicit 32-bit `sequence_number` that never travels on the wire, preventing packet injection and replay.',
          ],
        },
        {
          id: 'device-management-s2-l3',
          heading: 'IOS-XE SSHv2 Provisioning, RSA/ECDSA Keys & Algorithm Hardening',
          summary:
            'Configure hostname/domain prerequisites, RSA >= 2048 or ECDSA keys, SSHv2-only enforcement, and cipher/KEX hardening.',
          content: [
            'Cisco IOS-XE keeps the SSH server disabled until the router has a non-default `hostname`, a configured `ip domain name`, and an asymmetric host key pair. Generating an RSA key pair via `crypto key generate rsa modulus 2048` (or an ECDSA key on supported platforms) creates the server identity key stored in NVRAM/crypto storage.',
            'To disable legacy SSHv1 fallback (`version 1.99`), configure `ip ssh version 2` globally and tighten brute-force limits from their IOS-XE defaults (`ip ssh time-out` 120 seconds, `ip ssh authentication-retries` 3) such as `ip ssh time-out 60`. IOS-XE strictly requires at least a `768`-bit RSA modulus before SSHv2 will activate; `512`-bit keys only support SSHv1, and production baselines mandate `2048`-bit RSA or ECDSA keys.',
            'Modern IOS-XE releases allow explicit algorithm hardening to remove weak CBC ciphers and SHA-1 algorithms required by security audits. Configure `ip ssh server algorithm encryption aes256-ctr aes128-ctr`, `ip ssh server algorithm mac hmac-sha2-256`, and `ip ssh server algorithm kex diffie-hellman-group14-sha256` (or ECDH), then verify active state via `show ip ssh` and live sessions via `show ssh`.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'RSA Key Size Requirement for SSHv2',
            body: 'IOS-XE refuses to transition to SSHv2 if the RSA modulus is under `768` bits (such as a legacy `512`-bit key) or if `hostname` and `ip domain name` are unset. Even with `ip ssh version 2` entered, `show ip ssh` reports SSH disabled or `1.99` until a >= `768`-bit (`2048`-bit recommended) key exists.',
          },
          keyTakeaways: [
            'SSHv2 requires a non-default `hostname`, `ip domain name`, and an RSA key of at least `768` bits (`2048` bits recommended).',
            'Enforce `ip ssh version 2`, `ip ssh time-out`, `ip ssh authentication-retries`, and `transport input ssh` on `line vty 0 15`.',
            'Harden algorithms with `ip ssh server algorithm encryption`, `mac`, and `kex`, and verify with `show ip ssh`.',
          ],
        },
        {
          id: 'device-management-s2-l4',
          heading: 'SSH Source-Interface Binding & Management VRF Isolation',
          summary:
            'Ensure deterministic outbound SSH client source IPs and permit VRF-isolated inbound SSH sessions on VTY lines.',
          content: [
            'Out-of-band management designs frequently isolate router telemetry and SSH access inside a dedicated management VRF (such as `Mgmt-intf`) or terminate SSH on a stable loopback address. Because IOS-XE defaults outbound CLI sessions to the global routing table and rejects VRF-sourced inbound VTY traffic under standard ACLs, explicit VRF and source-interface bindings are required.',
            'When an administrator initiates an outbound SSH connection from the router CLI to a remote jump host inside a management VRF, global `ssh -l <user> <ip>` fails because it checks the global RIB. Instead, specify the VRF with `ssh -vrf Mgmt-intf -l admin 10.250.0.50`, and bind `ip ssh source-interface Loopback0` (or the management interface) globally so outbound SSH packets always carry a predictable source IP matching remote ACLs.',
            'For inbound SSH sessions arriving on an interface assigned to a VRF, IOS-XE VTY `access-class <ACL> in` drops VRF-originated traffic by default—even when the client IP matches a `permit` ACE. Appending `vrf-also` (`access-class MGMT_ACL in vrf-also` under `line vty 0 15`) tells IOS-XE to evaluate the VTY ACL for both global and VRF interfaces.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Missing vrf-also Silently Rejects VRF SSH Logins',
            body: 'Applying `access-class MGMT_ACL in` without `vrf-also` on `line vty 0 15` rejects all SSH packets arriving inside `vrf Mgmt-intf`, even if `MGMT_ACL` explicitly permits the administrator’s source subnet.',
          },
          keyTakeaways: [
            'Append `vrf-also` to `access-class <ACL> in vrf-also` on `line vty 0 15` to permit inbound SSH inside a management VRF.',
            'Use `ip ssh source-interface <intf>` to pin the source IP of outbound SSH client connections initiated from the router.',
            'Use `ssh -vrf <vrf-name> -l <user> <dest>` in Privileged EXEC when connecting out through a non-global VRF.',
          ],
        },
      ],
      keyTakeaways: [
        'SSHv2 modularizes Transport (`RFC 4253`), User Authentication (`RFC 4252`), and Connection (`RFC 4254`) layers over `TCP 22`.',
        'RFC 4253 binary packets encapsulate payloads with `packet_length`, `padding_length`, random cipher-aligned padding, and a `mac` over an implicit `sequence_number`.',
        'IOS-XE requires `hostname`, `ip domain name`, and a >= `768`-bit RSA key (`2048`-bit standard) before `ip ssh version 2` activates.',
        'VRF-isolated management requires `access-class <ACL> in vrf-also` inbound and `ssh -vrf <name>` plus `ip ssh source-interface` outbound.',
      ],
    },
    {
      id: 'device-management-s3',
      heading: 'SNMP Architecture, Versions & SNMPv3 USM',
      summary:
        'Master SNMP manager/agent/MIB/OID roles, compare SNMPv1, v2c, and v3 PDUs, inspect the SNMPv3 USM wire message, and configure VACM views, authPriv security, and EngineID rules.',
      content: [
        'Simple Network Management Protocol (SNMP) enables Network Management Systems (NMS) to poll device metrics, modify variables, and receive asynchronous fault alerts. This part covers the MIB/OID hierarchy, SNMP versions and PDUs, the RFC 3412/3414 SNMPv3 USM packet format, VACM access control, and EngineID localization.',
      ],
      lessons: [
        {
          id: 'device-management-s3-l1',
          heading: 'SNMP Manager, Agent, MIB & OID Hierarchy',
          summary:
            'Understand how an NMS manager queries managed router agents using standardized MIB trees and hierarchical OIDs.',
          content: [
            'SNMP follows a manager-agent model over UDP. The NMS acts as the SNMP manager issuing polling requests to `UDP 161` on the IOS-XE agent, while the router runs the SNMP agent process and emits asynchronous alerts toward `UDP 162` on the NMS.',
            'Every manageable router metric—such as interface octets, CPU utilization, or BGP peer state—is defined inside a Management Information Base (MIB) schema using Structure of Management Information (SMI). Each variable occupies a unique numeric Object Identifier (OID) path in the global ISO tree, such as `1.3.6.1.2.1` (`mib-2` standard objects) and `1.3.6.1.4.1.9` (Cisco enterprise objects).',
            'Like SSH (Part 2), IOS-XE SNMP binds to the global routing table by default. In out-of-band deployments, configure `snmp-server source-interface traps <intf>` (and `informs`) and add `vrf <name>` on `snmp-server host` targets so alerts leave via the management VRF with a deterministic source address.',
          ],
          keyTakeaways: [
            'SNMP managers poll agents on `UDP 161` and receive asynchronous Traps or Informs on `UDP 162`.',
            'MIBs organize device variables into hierarchical OID trees (`1.3.6.1.2.1` for standard MIB-II, `1.3.6.1.4.1.9` for Cisco).',
            'Use `snmp-server source-interface traps` and `vrf <name>` on `snmp-server host` for VRF-isolated notifications.',
          ],
        },
        {
          id: 'device-management-s3-l2',
          heading: 'SNMP Versions (v1, v2c, v3) & PDU Operations',
          summary:
            'Compare SNMPv1, SNMPv2c, and SNMPv3 capabilities and distinguish unacknowledged Traps from confirmed Informs.',
          content: [
            'SNMP evolved across three primary versions. `SNMPv1` introduced `GetRequest`, `GetNextRequest`, `SetRequest`, `GetResponse`, and unacknowledged `Trap` PDUs authenticated only by cleartext community strings.',
            '`SNMPv2c` retained cleartext communities (`ro`/`rw`) but added two major PDUs: `GetBulkRequest` (retrieving large interface tables efficiently in a single request instead of repeated `GetNextRequest` round-trips) and `InformRequest` (reliable notifications). `SNMPv3` kept the SNMPv2 PDU operations while replacing cleartext communities with the cryptographic User-based Security Model (`USM`, `RFC 3414`) and View-based Access Control (`VACM`, `RFC 3415`).',
            'Choosing between `Trap` and `InformRequest` determines notification reliability. Both travel from the router agent to the NMS on `UDP 162`, but a `Trap` is fire-and-forget without delivery confirmation, whereas an `InformRequest` requires the NMS to return an SNMP `Response` PDU acknowledgment and triggers router retransmission if unacknowledged.',
          ],
          comparisonTable: {
            headers: ['SNMP Version', 'Authentication / Encryption', 'Key New PDUs & Features', 'Production Posture'],
            rows: [
              ['`SNMPv1`', 'Cleartext community string', '`Get`, `GetNext`, `Set`, `Response`, unacknowledged `Trap`', 'Legacy — avoid in production'],
              ['`SNMPv2c`', 'Cleartext community string', 'Added `GetBulkRequest` and acknowledged `InformRequest` (`UDP 162`)', 'Acceptable only inside isolated non-sensitive lab segments'],
              ['`SNMPv3`', 'USM (`noAuthNoPriv`, `authNoPriv`, `authPriv` HMAC + AES)', 'Full cryptographic integrity/confidentiality + VACM MIB view control', 'ENARSI and enterprise production standard (`authPriv`)'],
            ],
          },
          callout: {
            type: 'rfc-note',
            title: 'InformRequest Was Introduced in SNMPv2c',
            body: 'Although heavily used with SNMPv3, the `InformRequest` PDU was introduced in `SNMPv2c` (`RFC 3416` / `RFC 1905`) alongside `GetBulkRequest`. Both Traps and Informs use `UDP 162`, with Informs confirmed by an NMS `Response` PDU.',
          },
          keyTakeaways: [
            '`SNMPv2c` introduced `GetBulkRequest` for efficient table polling and `InformRequest` for acknowledged `UDP 162` alerts.',
            '`SNMPv3` replaces cleartext community strings with USM cryptographic security and VACM authorization views.',
            'Traps are unacknowledged `UDP 162` notifications; Informs require an NMS `Response` acknowledgment and retransmit on timeout.',
          ],
        },
        {
          id: 'device-management-s3-l3',
          heading: 'SNMPv3 Message Format & USM Header (RFC 3412 / 3414)',
          summary:
            'Examine the ASN.1 BER structure of an SNMPv3 message, msgGlobalData flags, USM anti-replay fields, and encrypted ScopedPDU.',
          content: [
            'RFC 3412 defines the outer SNMPv3 message envelope encoded in ASN.1 Basic Encoding Rules (BER) TLV fields, and RFC 3414 embeds the User-based Security Model (`USM`) parameters inside `msgSecurityParameters`. Every polling and notification packet carries plaintext metadata so the receiver can locate the correct user keys before decrypting the inner payload.',
            'The header starts with `msgVersion` (`3`) and `msgGlobalData`, which holds `msgID`, `msgMaxSize`, `msgFlags` (bits for authentication, privacy encryption, and reportable errors), and `msgSecurityModel` (`3` for USM). Note that RFC 3412 forbids setting the privacy bit without the authentication bit (`auth=0, priv=1` is invalid).',
            'Next, `msgSecurityParameters` carries `msgAuthoritativeEngineID`, `EngineBoots`, `EngineTime` (enforcing a 150-second anti-replay window), `msgUserName`, the truncated HMAC digest (`msgAuthenticationParameters`), and the encryption salt (`msgPrivacyParameters`). Only the inner `ScopedPDU`—containing `contextEngineID`, `contextName`, and the SNMPv2-PDU—is encrypted when `authPriv` is active.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-device-management-snmpv3-usm',
              title: 'SNMPv3 Message & USM Header (RFC 3412 / RFC 3414)',
              subtitle: 'ASN.1 BER-encoded global header, USM authentication/privacy parameters, and encrypted ScopedPDU over UDP 161/162',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) / IPv6 (Next Header 17)',
                'UDP (Port 161 Polls / Port 162 Notifications)',
                'SNMPv3 Message + USM Parameters (RFC 3412 / 3414)',
              ],
              totalOverheadBytes: 'Variable ASN.1 BER (~60–110 B header + USM fields before ScopedPDU)',
              fields: [
                {
                  name: 'msgVersion',
                  bits: '8 bits value (24 bits BER TLV)',
                  offset: 'ASN.1 Field 1 (BER Int)',
                  valueExample: '3',
                  description: 'Integer identifying SNMP version 3.',
                  colorTone: 'blue',
                },
                {
                  name: 'msgID',
                  bits: '8–32 bits value (1–4 B BER Int)',
                  offset: 'ASN.1 Field 2.1 (inside msgGlobalData)',
                  valueExample: '1042',
                  description: 'Correlation identifier (0–2147483647) used to match SNMPv3 requests and responses.',
                  colorTone: 'cyan',
                },
                {
                  name: 'msgMaxSize',
                  bits: '16–32 bits value (2–4 B BER Int)',
                  offset: 'ASN.1 Field 2.2 (inside msgGlobalData)',
                  valueExample: '1500',
                  description: 'Maximum SNMP message size in bytes (484–2147483647) that the sender can accept.',
                  colorTone: 'cyan',
                },
                {
                  name: 'msgFlags (authFlag, privFlag, reportableFlag)',
                  bits: '8 bits (1-byte Octet String)',
                  offset: 'ASN.1 Field 2.3 (inside msgGlobalData)',
                  valueExample: '0x07 (auth=1, priv=1, reportable=1)',
                  description: 'Bit 0 (0x01) enables authentication, bit 1 (0x02) enables privacy encryption (requires bit 0=1), and bit 2 (0x04) requests Report PDUs on error or discovery.',
                  colorTone: 'amber',
                },
                {
                  name: 'msgSecurityModel',
                  bits: '8–32 bits value (1–4 B BER Int)',
                  offset: 'ASN.1 Field 2.4 (inside msgGlobalData)',
                  valueExample: '3 (USM)',
                  description: 'Security model identifier (1–2147483647); value 3 selects the User-based Security Model (USM).',
                  colorTone: 'cyan',
                },
                {
                  name: 'msgAuthoritativeEngineID',
                  bits: '40–256 bits (5–32 bytes)',
                  offset: 'USM Param 1 (BER Octet String)',
                  valueExample: '0x800000090300AABBCC001100',
                  description: 'Unique identifier of the authoritative SNMP engine (agent for Get/Trap, NMS for Inform) used to localize USM auth and priv keys.',
                  colorTone: 'violet',
                },
                {
                  name: 'msgAuthoritativeEngineBoots',
                  bits: '8–32 bits value (1–4 B BER Int)',
                  offset: 'USM Param 2 (BER Int)',
                  valueExample: '4',
                  description: 'Reboot counter of the authoritative engine; paired with EngineTime for RFC 3414 anti-replay checks.',
                  colorTone: 'amber',
                },
                {
                  name: 'msgAuthoritativeEngineTime',
                  bits: '8–32 bits value (1–4 B BER Int)',
                  offset: 'USM Param 3 (BER Int)',
                  valueExample: '86420 s',
                  description: 'Seconds elapsed since EngineBoots last incremented; authenticated packets outside a 150-second window are rejected.',
                  colorTone: 'amber',
                },
                {
                  name: 'msgUserName',
                  bits: '0–256 bits (0–32 bytes)',
                  offset: 'USM Param 4 (BER Octet String)',
                  valueExample: 'NMS_USER',
                  description: 'USM security principal mapped by VACM to an snmp-server group and MIB views (empty during EngineID discovery).',
                  colorTone: 'emerald',
                },
                {
                  name: 'msgAuthenticationParameters',
                  bits: '96–384 bits (12–48 bytes)',
                  offset: 'USM Param 5 (BER Octet String)',
                  valueExample: '12 B HMAC-SHA-96 / 24 B SHA-256',
                  description: 'Truncated HMAC computed across the entire serialized SNMPv3 message to verify integrity and sender identity (empty when authFlag=0).',
                  colorTone: 'rose',
                },
                {
                  name: 'msgPrivacyParameters',
                  bits: '64 bits (8 bytes)',
                  offset: 'USM Param 6 (BER Octet String)',
                  valueExample: '0x4A91000012F0B819',
                  description: 'Random 64-bit salt/IV combined with EngineBoots and EngineTime to initialize AES-128 CFB or DES encryption (empty when privFlag=0).',
                  colorTone: 'amber',
                },
                {
                  name: 'ScopedPDU (msgData)',
                  bits: 'Variable',
                  offset: 'ASN.1 Field 4 (Plaintext or Encrypted)',
                  valueExample: 'contextEngineID + contextName + GetBulk/Inform PDU',
                  description: 'Contains contextEngineID, contextName (such as VRF or VLAN context), and the inner SNMPv2-PDU; encrypted as an Octet String when privFlag=1.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Only the inner `ScopedPDU` is encrypted under `authPriv`; `msgGlobalData` and USM parameters travel unencrypted so the engine can verify HMAC integrity first.',
            '`msgFlags` bit 0 enables authentication, bit 1 enables privacy (valid only when bit 0 is set), and bit 2 permits `Report` PDUs.',
            'USM enforces a 150-second anti-replay window using `EngineBoots` and `EngineTime`.',
          ],
        },
        {
          id: 'device-management-s3-l4',
          heading: 'SNMPv3 Security Levels, VACM Views & Hidden User Persistence',
          summary:
            'Configure VACM groups and MIB views, compare noAuthNoPriv, authNoPriv, and authPriv, and verify hidden USM users.',
          content: [
            'Cisco IOS-XE separates SNMPv3 authorization from user credentials using View-based Access Control (`VACM`, `RFC 3415`). First define optional OID filters via `snmp-server view <VIEW> <OID> {included | excluded}`, then create a group via `snmp-server group <GRP> v3 {noauth | auth | priv} [read <V>] [write <V>] [notify <V>] [access <ACL>]`.',
            'Next, assign users to that group using `snmp-server user <USER> <GRP> v3 auth {md5 | sha | sha-2 <256|...>} <AUTH_PW> [priv {des | 3des | aes {128|192|256}} <PRIV_PW>]`. Every user’s security level must meet or exceed the group’s minimum requirement: a `v3 priv` group rejects users lacking both `auth` and `priv` parameters.',
            'For security, IOS-XE never displays `snmp-server user` passwords or localized keys inside `show running-config`; instead, it stores localized digests in NVRAM/private configuration. Always inspect active users with `show snmp user` and group permissions with `show snmp group`, and bind VRF notification targets via `snmp-server host <ip> vrf <name> version 3 priv <user>`.',
          ],
          comparisonTable: {
            headers: ['Security Level', 'CLI Keyword', 'Authentication', 'Encryption', 'Production Guidance'],
            rows: [
              ['`noAuthNoPriv`', '`noauth`', 'Username match only (no HMAC)', 'None', 'Avoid — vulnerable to spoofing and capture'],
              ['`authNoPriv`', '`auth`', 'HMAC-MD5 / SHA-1 / SHA-2', 'None (ScopedPDU visible)', 'Acceptable only when MIB payloads are non-sensitive'],
              ['`authPriv`', '`priv`', 'HMAC-MD5 / SHA-1 / SHA-2', 'DES / 3DES / AES-128/192/256', 'Recommended ENARSI and production standard'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'SNMPv3 Users Are Hidden from show running-config',
            body: 'Because `snmp-server user` entries are converted into localized NVRAM keys and omitted from `show running-config`, restoring a backup `running-config` onto replacement hardware restores `snmp-server group` definitions with zero users. Verify active accounts with `show snmp user`.',
          },
          keyTakeaways: [
            'Define `snmp-server view` (optional), `snmp-server group ... v3 priv`, and `snmp-server user ... v3 auth sha ... priv aes 128 ...` in order.',
            'A group configured with `v3 priv` requires users to supply both authentication and privacy encryption parameters.',
            'Use `show snmp user` rather than `show running-config` to audit active SNMPv3 USM accounts.',
          ],
        },
        {
          id: 'device-management-s3-l5',
          heading: 'EngineID Localization & Trap vs. Inform EngineID Rules',
          summary:
            'Understand how RFC 3414 EngineID localization binds USM keys and why Traps and Informs require different EngineIDs.',
          content: [
            'RFC 3414 never stores raw user passwords as global keys; instead, IOS-XE hashes each password together with the authoritative `EngineID` to derive localized authentication and privacy keys. Consequently, every managed router must maintain a globally unique `snmp-server engineID local` (`show snmp engineID`).',
            'Because localized keys depend on the local `EngineID` present when `snmp-server user` is entered, changing `snmp-server engineID local <hex>` afterward invalidates all existing SNMPv3 users. Likewise, cloning router configurations with duplicate EngineIDs causes NMS discovery caches and replay counters to collide.',
            'Authoritative EngineID ownership also differs between `SNMPv3 Traps` and `SNMPv3 Informs`. For a Trap, the sending router is authoritative and uses its own local EngineID; for an Inform, the receiving NMS is authoritative because it generates the acknowledging `Response`, so the router must use the NMS’s remote EngineID (`snmp-server engineID remote <ip> <hex>`) when defining the Inform user.',
          ],
          comparisonTable: {
            headers: ['Notification Type', 'Transport & Ack', 'Authoritative EngineID', 'User Key Binding'],
            rows: [
              ['`SNMPv3 Trap`', '`UDP 162`, unacknowledged', 'Router agent (`localEngineID`)', 'User created on router under local EngineID'],
              ['`SNMPv3 Inform`', '`UDP 162`, NMS returns `Response`', 'Receiving NMS (`remoteEngineID`)', 'Requires `snmp-server engineID remote <ip> <hex>` before creating Inform user'],
            ],
          },
          keyTakeaways: [
            'Always set a unique `snmp-server engineID local` before creating `snmp-server user` entries; changing EngineID later invalidates existing keys.',
            'SNMPv3 Traps authenticate using the router agent’s local EngineID (`show snmp engineID`).',
            'SNMPv3 Informs require the remote NMS EngineID (`snmp-server engineID remote`) because the NMS is authoritative.',
          ],
        },
      ],
      keyTakeaways: [
        'SNMPv3 replaces cleartext community strings with USM cryptographic security (`authPriv` via HMAC-SHA/SHA-2 and AES) and VACM views.',
        'SNMPv2c added `GetBulkRequest` and acknowledged `InformRequest` (`UDP 162`); Traps remain unacknowledged.',
        'RFC 3412/3414 headers protect integrity across the full message while encrypting only the inner `ScopedPDU`.',
        'Verify hidden users with `show snmp user`, keep `EngineID` unique and immutable, and configure remote EngineIDs for SNMPv3 Informs.',
      ],
    },
    {
      id: 'device-management-s4',
      heading: 'Syslog Protocol, Severity Filtering & Log Management',
      summary:
        'Inspect the RFC 5424 Syslog packet format and PRI calculation, master severity 0–7 threshold filtering, and configure console, buffered, monitor, and VRF-aware Syslog targets with discriminators and timestamps.',
      content: [
        'Syslog provides real-time operational and security visibility by recording router state changes locally and exporting structured event messages to remote collectors. This part covers the RFC 5424 message format, severity levels 0 through 7, logging destinations, source/VRF binding, discriminators, and timestamp formatting.',
      ],
      lessons: [
        {
          id: 'device-management-s4-l1',
          heading: 'Syslog Architecture & RFC 5424 Wire Message Format',
          summary:
            'Decode the RFC 5424 Syslog header fields and compute the PRI value from Facility and Severity.',
          content: [
            'Cisco IOS-XE generates event notifications using the Syslog protocol (`RFC 5424`, superseding legacy BSD `RFC 3164`). Remote export defaults to `UDP 514`, with optional `TCP 514` or TLS-encrypted `TCP 6514` when reliable or confidential delivery to a central collector is required.',
            'Every Syslog datagram begins with an ASCII Priority (`PRI`) token inside angle brackets computed as `(Facility * 8) + Severity`. Cisco IOS-XE defaults to facility `local7` (numeric code `23`), so a severity `5` (`notifications`) message such as `%OSPF-5-ADJCHG` produces `PRI = (23 * 8) + 5 = 189`, transmitted on the wire as `<189>`.',
            'Immediately after `PRI`, `RFC 5424` formats space-delimited header fields—`VERSION`, `TIMESTAMP`, `HOSTNAME`, `APP-NAME`, `PROCID`, and `MSGID`—followed by `STRUCTURED-DATA` (or `-` if absent) and the UTF-8 event `MSG` payload.',
          ],
          headerDiagrams: [
            {
              id: 'hdr-device-management-syslog-rfc5424',
              title: 'Syslog Protocol Message Format (RFC 5424)',
              subtitle: 'Priority calculation, ISO-8601 timestamp, origin identity, and structured event text over UDP 514',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) / IPv6 (Next Header 17)',
                'UDP (Port 514) / TCP (Port 514 or 6514 TLS)',
                'Syslog Message (RFC 5424)',
              ],
              totalOverheadBytes: 'Variable ASCII/UTF-8 header (~45–90 B before MSG payload)',
              fields: [
                {
                  name: 'PRI',
                  bits: '24–40 bits (3–5 ASCII chars)',
                  offset: 'Bytes 0–4 (Start of UDP payload)',
                  valueExample: '<189> (Facility 23 × 8 + Severity 5)',
                  description: 'Angle-bracketed Priority integer computed as (Facility × 8) + Severity (0–7). Cisco IOS-XE defaults to facility local7 (23).',
                  colorTone: 'rose',
                },
                {
                  name: 'VERSION',
                  bits: '8 bits (1 ASCII char)',
                  offset: 'Immediately after > of PRI',
                  valueExample: '1',
                  description: 'Syslog protocol version (1 for RFC 5424), followed by an ASCII space delimiter.',
                  colorTone: 'blue',
                },
                {
                  name: 'TIMESTAMP',
                  bits: 'Variable (ISO-8601 ASCII)',
                  offset: 'Header token 2',
                  valueExample: '2026-12-07T20:15:04.128Z',
                  description: 'Synchronized wall-clock timestamp with fractional seconds and timezone offset (requires NTP in Part 5 plus service timestamps log datetime msec).',
                  colorTone: 'cyan',
                },
                {
                  name: 'HOSTNAME',
                  bits: '8–2040 bits (1–255 ASCII chars)',
                  offset: 'Header token 3',
                  valueExample: 'R1.corp.internal',
                  description: 'Originating router domain name or IP address (controlled via logging origin-id and logging source-interface).',
                  colorTone: 'emerald',
                },
                {
                  name: 'APP-NAME',
                  bits: '8–384 bits (1–48 ASCII chars)',
                  offset: 'Header token 4',
                  valueExample: 'IOS-XE',
                  description: 'Originating application or subsystem name (- when unavailable).',
                  colorTone: 'violet',
                },
                {
                  name: 'PROCID',
                  bits: '8–1024 bits (1–128 ASCII chars)',
                  offset: 'Header token 5',
                  valueExample: '4821',
                  description: 'Process identifier, PID, or sequence identifier (- when omitted).',
                  colorTone: 'amber',
                },
                {
                  name: 'MSGID',
                  bits: '8–256 bits (1–32 ASCII chars)',
                  offset: 'Header token 6',
                  valueExample: 'OSPF-5-ADJCHG',
                  description: 'Message type identifier such as the IOS-XE facility-severity-mnemonic token (- when omitted).',
                  colorTone: 'amber',
                },
                {
                  name: 'STRUCTURED-DATA',
                  bits: 'Variable (ASCII, min 1 byte -)',
                  offset: 'Header token 7',
                  valueExample: '[meta sequenceId="4821"]',
                  description: 'Zero or more bracketed [id key="val"] metadata elements for machine parsing, or - when absent.',
                  colorTone: 'cyan',
                },
                {
                  name: 'MSG',
                  bits: 'Variable (UTF-8 payload, optional)',
                  offset: 'Trailing after STRUCTURED-DATA',
                  valueExample: 'Neighbor 10.0.12.2 on Gi1 from LOADING to FULL',
                  description: 'Optional free-form UTF-8 event text describing the operational state change.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          keyTakeaways: [
            'Syslog exports over `UDP 514` by default (or `TCP 514`/`6514` TLS) and encodes `PRI = (Facility * 8) + Severity`.',
            'With IOS-XE default facility `local7` (`23`), a level `5` notification emits `<189>` (`23 * 8 + 5`).',
            'RFC 5424 embeds `VERSION`, `TIMESTAMP`, `HOSTNAME`, `APP-NAME`, `PROCID`, `MSGID`, `STRUCTURED-DATA`, and `MSG`.',
          ],
        },
        {
          id: 'device-management-s4-l2',
          heading: 'Syslog Severity Levels (0–7) & Threshold Filtering',
          summary:
            'Classify all eight Syslog severity levels and evaluate cumulative 0-through-N threshold filtering.',
          content: [
            'Syslog classifies events into eight numbered severity levels from `0` (`emergencies`) down to `7` (`debugging`). Numerically lower values represent higher operational urgency, while higher numbers represent routine or verbose diagnostic output.',
            'When an IOS-XE logging destination is configured with severity level `N` (using either the keyword or integer), IOS-XE logs level `N` plus every numerically lower, more severe level (`0` through `N`). For example, `logging trap warnings` (`4`) forwards levels `0–4`, and `logging trap notifications` (`5`) forwards levels `0–5`.',
            'Conversely, raising urgency by setting `logging trap errors` (`3`) transmits only levels `0–3` and drops level `5` interface events such as `%LINK-5-CHANGED` and `%LINEPROTO-5-UPDOWN`. Always verify exact numeric severities embedded directly inside each IOS-XE mnemonic (`%FACILITY-SEVERITY-MNEMONIC`).',
          ],
          comparisonTable: {
            headers: ['Level', 'Keyword', 'Meaning', 'Typical IOS-XE Example'],
            rows: [
              ['`0`', '`emergencies`', 'System is unusable', 'Kernel panic or imminent hardware shutdown'],
              ['`1`', '`alerts`', 'Immediate action required', 'Critical thermal or power threshold alert'],
              ['`2`', '`critical`', 'Critical conditions', 'Memory allocation failure'],
              ['`3`', '`errors`', 'Error conditions', 'Interface link error (`%LINK-3-UPDOWN`) or `%SYS-3-CPUHOG`'],
              ['`4`', '`warnings`', 'Warning conditions', 'Duplicate IP detection (`%IP-4-DUPADDR`) or configuration warning'],
              ['`5`', '`notifications`', 'Normal but significant events', '`%LINK-5-CHANGED`, `%LINEPROTO-5-UPDOWN`, `%OSPF-5-ADJCHG`'],
              ['`6`', '`informational`', 'Informational messages', 'ACL match log (`%SEC-6-IPACCESSLOGP`) or `%SYS-6-LOGGINGHOST_STARTSTOP`'],
              ['`7`', '`debugging`', 'Debug-level diagnostics', '`debug ip ospf adj`, `debug ip packet`'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Severity Level N Includes Levels 0 Through N',
            body: 'Configuring `logging trap errors` (`3`) filters out `%LINK-5-CHANGED` and `%LINEPROTO-5-UPDOWN` because severity `5` is numerically higher (less severe) than `3`. Use `notifications` (`5`) or `informational` (`6`) to capture link and routing transitions.',
          },
          keyTakeaways: [
            'Severities run from `0` (`emergencies`, highest) to `7` (`debugging`, lowest).',
            'Configuring threshold `N` exports levels `0` through `N` (e.g., `warnings` sends `0–4`; `notifications` sends `0–5`).',
            'IOS-XE mnemonics embed the exact numeric severity in the middle field (`%LINK-5-CHANGED` = severity `5`).',
          ],
        },
        {
          id: 'device-management-s4-l3',
          heading: 'Logging Destinations, Discriminators & Timestamps',
          summary:
            'Configure console, buffered, monitor, and VRF-aware remote Syslog targets with source binding, noise discriminators, and millisecond timestamps.',
          content: [
            'IOS-XE supports four primary logging targets configured independently: `logging console <level>` (local serial port, defaults to `debugging`), `logging buffered <size> <level>` (local DRAM ring buffer viewed with `show logging`), `logging monitor <level>` (remote VTY sessions, defaults to `debugging`), and `logging host <ip> [vrf <name>]` controlled by `logging trap <level>` (defaults to `informational`). Keep `logging console` at `warnings` or `errors`, because writing level `7` debugs to a slow serial console can starve the CPU during routing flaps.',
            'Remote collectors require deterministic device identification and VRF reachability. Bind `logging source-interface Loopback0` (or the management interface) so multi-homed routers always emit Syslogs from one consistent source IP, add `vrf <name>` on `logging host` when the collector resides in a management VRF, and remember that SSH operators only see `logging monitor` output after running `terminal monitor` in Privileged EXEC.',
            'To suppress repetitive benign messages without raising global severity thresholds, attach a `logging discriminator <name> msg-body drops <regex>` (or `mnemonics drops`) to specific targets such as `logging buffered` or `logging host`. Finally, enable `service timestamps log datetime msec localtime show-timezone` (and `debug datetime msec ...`) alongside `service sequence-numbers` so logs record accurate wall-clock time instead of router uptime.',
          ],
          comparisonTable: {
            headers: ['Destination', 'IOS-XE Command', 'Recommended Level', 'Operational Note'],
            rows: [
              ['Console', '`logging console warnings`', '`warnings` (`4`) or `errors` (`3`)', 'Serial output blocks CPU if flooded with `debugging` (`7`)'],
              ['DRAM Buffer', '`logging buffered 65536 informational`', '`informational` (`6`)', 'Persists local crash/flap history for `show logging`'],
              ['VTY Monitor', '`logging monitor debugging`', '`debugging` (`7`)', 'Requires EXEC `terminal monitor` per SSH session to display'],
              ['Remote Server', '`logging host <ip> vrf <vrf>` + `logging trap informational`', '`notifications` (`5`) or `informational` (`6`)', 'Pair with `logging source-interface` and optional `logging discriminator`'],
            ],
          },
          keyTakeaways: [
            'SSH/VTY sessions display `logging monitor` and `debug` messages only after issuing `terminal monitor` in Privileged EXEC.',
            'Use `logging source-interface`, `logging host <ip> vrf <name>`, and `logging discriminator` for clean VRF-aware centralized logging.',
            'Configure `service timestamps log datetime msec localtime show-timezone` so logs include millisecond dates rather than uptime.',
          ],
        },
      ],
      keyTakeaways: [
        'RFC 5424 formats Syslog messages with `PRI = (Facility * 8) + Severity` (`<189>` for `local7` + severity `5`) over `UDP 514`.',
        'Syslog severity filtering `N` logs levels `0` (`emergencies`) through `N`, stopping before higher-numbered less-severe levels.',
        'VTY terminals require `terminal monitor` in EXEC mode alongside `logging monitor`; keep `logging console` conservative to protect CPU.',
        'Always bind `logging source-interface`, `vrf`, `logging discriminator`, and `service timestamps log datetime msec` for production correlation.',
      ],
    },
    {
      id: 'device-management-s5',
      heading: 'NTPv4 Architecture, Packet Format & Authentication',
      summary:
        'Understand NTPv4 stratum hierarchy and modes, inspect the 48-byte RFC 5905 header and four-timestamp offset math, and configure symmetric-key authentication, VRF sourcing, and ntp access-group controls.',
      content: [
        'Network Time Protocol version 4 (NTPv4, RFC 5905) synchronizes router clocks across the enterprise so Syslog timelines, PKI certificate lifetimes, and routing key chains align accurately. This part examines NTP stratum hierarchy and operating modes, the 48-byte UDP 123 packet format, and symmetric authentication and ACL security.',
      ],
      lessons: [
        {
          id: 'device-management-s5-l1',
          heading: 'NTPv4 Stratum Hierarchy & Operating Modes',
          summary:
            'Understand Stratum 0–16 distance ranking and select safely among client/server, symmetric peer, broadcast, and fallback master modes.',
          content: [
            'NTPv4 prevents timing loops using a hierarchical Stratum tree (`0` through `16`) measuring hop distance from a physical reference source. `Stratum 0` represents hardware clocks such as GPS or atomic oscillators directly wired to `Stratum 1` primary time servers; each downstream NTP hop adds `1` to its Stratum value up to `15`.',
            'A router operating at `Stratum 16` is unsynchronized and refuses to serve valid time downstream. IOS-XE supports four main operating modes: Client/Server (`ntp server <ip>`), Symmetric Active/Passive (`ntp peer <ip>`), Broadcast/Multicast (`ntp broadcast` / `ntp multicast`), and Local Reference Master (`ntp master <stratum>`).',
            'Use `ntp peer` between core routers at the same stratum so they back each other up if one loses upstream reachability. Reserve `ntp master <stratum>` strictly as an isolated fallback with a high stratum (such as the default `8`)—configuring `ntp master 2` alongside a `Stratum 3` WAN reference causes the router to ignore the real server and advertise its own drifting hardware clock.',
          ],
          comparisonTable: {
            headers: ['NTP Mode', 'IOS-XE Command', 'Directionality', 'Recommended Use'],
            rows: [
              ['Client / Server', '`ntp server [vrf <vrf>] <ip> [prefer]`', 'Client polls server; server never syncs to client', 'Standard hierarchical sync toward Stratum-1/2 clocks'],
              ['Symmetric Active / Passive', '`ntp peer [vrf <vrf>] <ip>`', 'Bidirectional sync between equal-tier peers', 'Core/distribution peer backup if one WAN feed drops'],
              ['Local Reference Fallback', '`ntp master <stratum>`', 'Uses internal hardware clock as fallback', 'Disconnected island or high-stratum (`8+`) backup only'],
              ['Broadcast / Multicast', '`ntp broadcast` / `ntp multicast`', 'One-way LAN advertisement', 'Legacy LAN segments; always pair with authentication'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Low ntp master Stratum Overrides Real Upstream Clocks',
            body: 'Because NTP prefers numerically lower strata, configuring `ntp master 2` on a router receiving `Stratum 3` upstream time causes the router to select its own internal clock over the upstream server and propagate time drift downstream.',
          },
          keyTakeaways: [
            'Valid synchronized NTP clocks operate at Stratum `1–15`; `Stratum 16` means the clock is unsynchronized.',
            '`ntp server` forms a one-way client-server relationship, while `ntp peer` allows equal-tier routers to back up each other.',
            'Keep `ntp master` at a high stratum (such as `8`) or omit it so the local hardware clock never outranks real upstream servers.',
          ],
        },
        {
          id: 'device-management-s5-l2',
          heading: 'NTPv4 Packet Header & Four-Timestamp Offset Math',
          summary:
            'Inspect every field of the 48-byte RFC 5905 NTPv4 header over UDP 123 and trace T1–T4 delay and offset calculation.',
          content: [
            'Every standard NTPv4 transaction exchanges a fixed 48-byte header inside `UDP 123` (`RFC 5905` Section 7.3), optionally followed by extension fields or a Key ID and HMAC authenticator. The first four bytes carry `LI` (Leap Indicator), `VN` (Version `4`), `Mode`, `Stratum`, `Poll` (`log2` seconds), and `Precision` (`log2` seconds).',
            'To synchronize despite variable network latency, NTP exchanges four 64-bit timestamps: the client records `Origin Timestamp` (`T1`) on transmit, the server stamps `Receive Timestamp` (`T2`) on arrival and `Transmit Timestamp` (`T3`) on reply, and the client records destination arrival `T4` locally. From these values, NTP calculates `delay = (T4 - T1) - (T3 - T2)` and `offset = ((T2 - T1) + (T3 - T4)) / 2`.',
            'Verify clock lock in IOS-XE with `show ntp status` (`Clock is synchronized`, Stratum `< 16`) and `show ntp associations`. In association output, `reach 377` (octal for binary `11111111`) confirms the last eight polls succeeded, while leading symbols mark peer state (`*` `sys.peer`, `+` `candidate`, `#` `selected`, `x` `falseticker`, `~` `configured`).',
          ],
          headerDiagrams: [
            {
              id: 'hdr-device-management-ntpv4',
              title: 'NTPv4 Packet Header (RFC 5905 Section 7.3)',
              subtitle: 'Fixed 48-byte timing header carrying four 64-bit timestamps over UDP 123 (plus optional Key ID + MAC)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) / IPv6 (Next Header 17)',
                'UDP (Port 123)',
                'NTPv4 Packet Header (48 B, RFC 5905)',
              ],
              totalOverheadBytes: '48 bytes fixed (+ 20/24/36 B optional Key ID & HMAC suffix)',
              fields: [
                {
                  name: 'LI (Leap Indicator)',
                  bits: '2 bits',
                  offset: 'Byte 0, bits 0–1',
                  valueExample: '0 (no warning)',
                  description: 'Warns of an impending leap second: 0=none, 1=last minute has 61s, 2=last minute has 59s, 3=unknown (clock unsynchronized).',
                  colorTone: 'amber',
                },
                {
                  name: 'VN (Version Number)',
                  bits: '3 bits',
                  offset: 'Byte 0, bits 2–4',
                  valueExample: '4 (NTPv4)',
                  description: 'NTP protocol version number (4 for NTPv4, 3 for NTPv3).',
                  colorTone: 'blue',
                },
                {
                  name: 'Mode',
                  bits: '3 bits',
                  offset: 'Byte 0, bits 5–7',
                  valueExample: '3 (Client) / 4 (Server)',
                  description: 'Association mode: 1=Symmetric Active, 2=Symmetric Passive, 3=Client, 4=Server, 5=Broadcast, 6=NTP Control, 7=Private.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Stratum',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '2 (Secondary Reference)',
                  description: 'Hierarchical clock distance: 0=unspecified/Kiss-o-Death, 1=primary reference, 2–15=secondary reference, 16=unsynchronized.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Poll',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '6 (2^6 = 64 s)',
                  description: 'Signed 8-bit integer specifying maximum poll interval in log2 seconds (typical range 4=16s to 10=1024s).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Precision',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '-20 (~1 microsecond)',
                  description: 'Signed 8-bit integer expressing local system clock precision in log2 seconds.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Root Delay',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x00000142 (~4.9 ms)',
                  description: 'NTP short fixed-point (16-bit integer + 16-bit fraction seconds) total round-trip delay to the Stratum-1 reference.',
                  colorTone: 'blue',
                },
                {
                  name: 'Root Dispersion',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '0x00000310 (~12.0 ms)',
                  description: 'NTP short fixed-point maximum accumulated clock error relative to the primary reference source.',
                  colorTone: 'blue',
                },
                {
                  name: 'Reference ID',
                  bits: '32 bits',
                  offset: 'Bytes 12–15',
                  valueExample: 'GPS\\0 (Stratum 1) / 10.255.10.20',
                  description: 'Identifies the upstream reference: 4-char ASCII string (e.g., GPS, PPS) at Stratum 1, or IPv4 address / MD5 hash of IPv6 server at Stratum 2–15.',
                  colorTone: 'violet',
                },
                {
                  name: 'Reference Timestamp',
                  bits: '64 bits',
                  offset: 'Bytes 16–23',
                  valueExample: '32-bit sec + 32-bit frac',
                  description: '64-bit NTP timestamp (seconds since 1900-01-01 plus fractional seconds) when the transmitter clock was last set or corrected.',
                  colorTone: 'emerald',
                },
                {
                  name: 'Origin Timestamp (T1)',
                  bits: '64 bits',
                  offset: 'Bytes 24–31',
                  valueExample: 'Client transmit time',
                  description: 'Client Transmit Timestamp copied into the server reply so the client can validate freshness and calculate round-trip delay.',
                  colorTone: 'amber',
                },
                {
                  name: 'Receive Timestamp (T2)',
                  bits: '64 bits',
                  offset: 'Bytes 32–39',
                  valueExample: 'Server receive time',
                  description: 'Time recorded at the server when the client request arrived.',
                  colorTone: 'amber',
                },
                {
                  name: 'Transmit Timestamp (T3)',
                  bits: '64 bits',
                  offset: 'Bytes 40–47',
                  valueExample: 'Server reply transmit time',
                  description: 'Time the packet departed the transmitter; combined with local client arrival time T4 to compute delay and clock offset.',
                  colorTone: 'rose',
                },
              ],
            },
          ],
          keyTakeaways: [
            'The RFC 5905 NTPv4 header is 48 bytes fixed over `UDP 123` and carries four timestamps (`T1`, `T2`, `T3`, plus local `T4`) to isolate latency from clock offset.',
            'In `show ntp associations`, `reach 377` confirms eight consecutive successful polls and `*` marks the active `sys.peer`.',
            '`LI=3` or `Stratum 16` marks an unsynchronized clock that cannot serve valid time to downstream devices.',
          ],
        },
        {
          id: 'device-management-s5-l3',
          heading: 'NTPv4 Symmetric Authentication, VRF Binding & Access Groups',
          summary:
            'Configure four-step NTPv4 symmetric-key authentication, bind source interfaces and VRFs, and restrict peers with ntp access-group.',
          content: [
            'Unauthenticated NTP leaves devices open to spoofed `UDP 123` time manipulation that breaks Syslog correlation and cryptographic validation. IOS-XE secures NTP exchanges with symmetric keys (`md5` or `hmac-sha2-256`) appended as a Key ID and MAC after the 48-byte NTP header.',
            'Enabling symmetric authentication requires four explicit configuration steps: enable `ntp authenticate`, define `ntp authentication-key <id> hmac-sha2-256 <key>`, explicitly mark the key trusted with `ntp trusted-key <id>`, and attach it with `ntp server [vrf <name>] <ip> key <id> [prefer]`. Always pin `ntp source Loopback0` (or the management interface) so outbound NTP polls carry a consistent source IP.',
            'To restrict which hosts can query or adjust router time, apply `ntp access-group {query-only | serve-only | serve | peer} <ACL>`. IOS-XE evaluates access groups from least restrictive (`peer`) to most restrictive (`query-only`), and once any `ntp access-group` is configured, unmatched IP addresses are implicitly denied.',
          ],
          comparisonTable: {
            headers: ['Access-Group Level', 'Control Queries', 'Serve Time to Client', 'Sync Local Router Clock'],
            rows: [
              ['`query-only`', 'Allowed', 'Denied', 'Denied'],
              ['`serve-only`', 'Denied', 'Allowed', 'Denied'],
              ['`serve`', 'Allowed', 'Allowed', 'Denied (allows time + control queries, no local sync)'],
              ['`peer`', 'Allowed', 'Allowed', 'Allowed (required for authorized `ntp server` / `ntp peer` IPs)'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Missing ntp trusted-key Leaves NTP at Stratum 16',
            body: 'If `ntp authenticate` is enabled and `ntp server <ip> key 1` is configured without `ntp trusted-key 1`, `show ntp associations` shows `reach 377` as packets arrive, yet `show ntp status` stays `Clock is unsynchronized, stratum 16` because the router refuses to trust the key.',
          },
          keyTakeaways: [
            'NTPv4 authentication requires all four commands: `ntp authenticate`, `ntp authentication-key`, `ntp trusted-key`, and `ntp server ... key`.',
            'Use `ntp source <intf>` and `vrf <name>` on `ntp server` / `ntp peer` when synchronizing inside a management VRF.',
            'Order `ntp access-group` permissions carefully: `peer` is required for upstream servers that synchronize the router clock, whereas `serve-only` suits downstream clients.',
          ],
        },
      ],
      keyTakeaways: [
        'NTPv4 ranks clocks from `Stratum 1` to `15` (`16` = unsynchronized); keep `ntp master` at a high stratum (`8+`) to prevent split-brain drift.',
        'The 48-byte RFC 5905 header over `UDP 123` uses `T1–T4` timestamps to compute delay and offset; `reach 377` and `*` verify active lock.',
        'Symmetric NTP authentication requires `ntp authenticate`, `ntp authentication-key`, `ntp trusted-key`, and `ntp server ... key`.',
        'Restrict NTP interactions with `ntp access-group` (`query-only`, `serve-only`, `serve`, `peer`), `ntp source`, and VRF bindings.',
      ],
    },
    {
      id: 'device-management-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Systematically diagnose SSHv2 key and VTY VRF drops, hidden SNMPv3 USM user and EngineID mismatches, Syslog severity/monitor blind spots, and NTPv4 Stratum 16 synchronization failures.',
      content: [
        'Management-plane failures rarely occur silently without leaving clear counter or state evidence in IOS-XE verification output. This part connects common SSHv2, SNMPv3, Syslog, and NTPv4 failure symptoms back to the protocol mechanisms covered in Parts 1 through 5.',
      ],
      lessons: [
        {
          id: 'device-management-s6-l1',
          heading: 'Diagnosing SSHv2 & VTY Management Access Failures',
          summary:
            'Triage key-size prerequisites, VTY vrf-also ACL rejections, outbound source/VRF mismatches, and cipher/KEX negotiation errors.',
          content: [
            'When remote SSH connections fail before displaying a login prompt, isolate whether the session is blocked at VTY transport/ACL admission (Part 1 and Part 2) or rejected during RFC 4253 cryptographic negotiation (Part 2). Verify daemon state first with `show ip ssh` and active listeners with `show control-plane host open-ports`.',
            'If `show ip ssh` reports `SSH Disabled` or version `1.99` despite `ip ssh version 2`, inspect `hostname`, `ip domain name`, and RSA key modulus (`show crypto key mypubkey rsa`). An RSA key under `768` bits prevents SSHv2 activation until zeroized and regenerated at `2048` bits.',
            'If TCP port 22 connects in global routing yet drops inside an out-of-band management VRF, verify `access-class <ACL> in vrf-also` under `line vty 0 15`. For router-initiated outbound sessions, confirm `ssh -vrf <name>` and `ip ssh source-interface` align with firewall and jump-host ACL policies.',
          ],
          sequence: [
            {
              label: 'Verify SSH Daemon & Key Size',
              detail: 'Run `show ip ssh` and `show crypto key mypubkey rsa` to confirm version `2.0` is active with an RSA modulus >= `768` bits (`2048` recommended).',
            },
            {
              label: 'Inspect VTY Transport & VRF ACL',
              detail: 'Check `show running-config | section line vty` for `transport input ssh` and `access-class <ACL> in vrf-also` when management arrives via a VRF.',
            },
            {
              label: 'Validate Negotiated Algorithms',
              detail: 'Compare `show ip ssh` encryption, MAC, and KEX lists against client capabilities if `no matching cipher/kex` disconnects occur.',
            },
            {
              label: 'Confirm Outbound Source & VRF',
              detail: 'For router-originated SSH, verify `ip ssh source-interface` and use `ssh -vrf <vrf-name>` to reach hosts inside non-global VRFs.',
            },
          ],
          comparisonTable: {
            headers: ['Observed Symptom', 'Root Cause', 'Diagnostic Command & Fix'],
            rows: [
              ['`Please create RSA keys` / `version 1.99`', 'Missing `ip domain name` or RSA key < `768` bits (Part 2)', '`show ip ssh`; run `crypto key generate rsa modulus 2048`'],
              ['Connection refused on VRF IP only', 'VTY `access-class` omits `vrf-also` (Part 2)', '`show running-config | section line vty`; add `vrf-also`'],
              ['TCP 22 closes before auth prompt', 'Hardened `ip ssh server algorithm` rejects legacy client (Part 2)', '`show ip ssh`; align cipher, MAC, or KEX policy'],
              ['Outbound `ssh` from router times out', 'Missing `-vrf` or wrong egress IP (Part 2)', 'Use `ssh -vrf <vrf>` and configure `ip ssh source-interface`'],
            ],
          },
          keyTakeaways: [
            '`show ip ssh` immediately exposes disabled SSHv2, weak RSA key prerequisites, and allowed encryption/MAC/KEX algorithms.',
            'VTY `access-class` drops VRF management connections unless `vrf-also` is explicitly appended.',
            'Remember outbound router SSH requires `ssh -vrf <name>` and `ip ssh source-interface` for VRF reachability and source predictability.',
          ],
        },
        {
          id: 'device-management-s6-l2',
          heading: 'Diagnosing SNMPv3, Syslog & NTPv4 Telemetry Failures',
          summary:
            'Interpret SNMP USM error counters, Syslog threshold/monitor blind spots, and NTP Stratum 16 authentication or split-brain states.',
          content: [
            'Telemetry outages leave distinct signatures across `show snmp`, `show logging`, and `show ntp status`. Because IOS-XE hides `snmp-server user` accounts from `show running-config` (Part 3), always check `show snmp user`, `show snmp group`, and `show snmp engineID` first when polling fails after a config restore or EngineID edit.',
            'Inspect USM counters in `show snmp`: `usmStatsUnsupportedSecLevels` points to a group/user mismatch (such as `authNoPriv` polling a `v3 priv` group), `usmStatsWrongDigests` indicates wrong auth passwords or stale localized keys after changing `EngineID`, and `usmStatsNotInTimeWindows` flags replay-window or clock-sync drift exceeding 150 seconds.',
            'For Syslog gaps, verify `logging trap` numeric severity (`0..N` in `show logging`, Part 4), confirm `logging host ... vrf` and `logging source-interface`, check `logging discriminator` filters, and ensure `terminal monitor` is active on VTY sessions. For NTPv4 (Part 5), `reach 377` paired with `Stratum 16` in `show ntp status` signals a missing `ntp trusted-key` or key/HMAC mismatch, while a misconfigured fallback `ntp master 2` can outrank legitimate `Stratum 3` servers.',
          ],
          comparisonTable: {
            headers: ['Service & Symptom', 'Underlying Mechanism', 'Verification & Remediation'],
            rows: [
              ['SNMPv3 users missing after RMA restore', '`snmp-server user` hidden from `running-config` (Part 3)', 'Audit `show snmp user`; re-apply user commands post-restore'],
              ['`usmStatsWrongDigests` / `UnsupportedSecLevels`', 'Post-user `EngineID` change or `v3 priv` level mismatch (Part 3)', '`show snmp` + `show snmp engineID`; match `auth`/`priv` and recreate users'],
              ['Syslog missing `%LINK-5` or VTY debug lines', '`logging trap errors` (`0–3`) or `terminal monitor` off (Part 4)', '`show logging`; set `logging trap notifications` and run `terminal monitor`'],
              ['NTP `reach 377` yet `Stratum 16` unsynced', '`ntp authenticate` active without `ntp trusted-key` (Part 5)', '`show ntp status` / `associations detail`; add `ntp trusted-key <id>`'],
            ],
          },
          keyTakeaways: [
            'Use `show snmp user` and `show snmp` USM counters rather than `show running-config` when diagnosing SNMPv3 failures.',
            'Verify Syslog severity ranges (`0..N`), `vrf` keyword, `logging discriminator`, and EXEC `terminal monitor` in `show logging`.',
            'Compare `show ntp status` against `show ntp associations` to catch missing `ntp trusted-key`, `ntp access-group` blocks, and low `ntp master` split-brain.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'RSA Modulus Below 768 Bits Blocks SSHv2 Activation',
          triggerCondition:
            '`ip ssh version 2` is configured with an existing `512`-bit RSA key (or without `hostname` / `ip domain name`).',
          behavior:
            '`show ip ssh` reports SSH Disabled or `version 1.99`, and SSHv2 clients fail to connect despite `transport input ssh` on VTY lines (see Part 2).',
          remediation:
            'Configure `hostname` and `ip domain name`, run `crypto key generate rsa modulus 2048`, and verify `SSH Enabled - version 2.0` via `show ip ssh`.',
          relatedProtocol: 'SSHv2',
        },
        {
          title: 'Missing vrf-also Silently Drops VRF Management SSH',
          triggerCondition:
            '`access-class MGMT_ACL in` is applied on `line vty 0 15`, and an administrator connects to an interface inside `vrf Mgmt-intf`.',
          behavior:
            'IOS-XE VTY `access-class` rejects all packets arriving on non-global VRF interfaces by default, even when the client IP is explicitly permitted in `MGMT_ACL` (see Part 2).',
          remediation:
            'Append `vrf-also` (`access-class MGMT_ACL in vrf-also`) on VTY lines and configure `ip ssh source-interface` and `ssh -vrf` for outbound sessions.',
          relatedProtocol: 'SSHv2 / VRF',
        },
        {
          title: 'SSH Cipher / KEX Algorithm Hardening Mismatch',
          triggerCondition:
            'Strict `ip ssh server algorithm` encryption, MAC, or KEX policies reject older SSH clients or jump hosts.',
          behavior:
            'TCP port 22 completes the handshake, then the router sends an SSH disconnect (`no matching cipher/kex found`) before user authentication begins (see Part 2).',
          remediation:
            'Upgrade the client or inspect allowed server algorithms via `show ip ssh` and align `ip ssh server algorithm` settings.',
          relatedProtocol: 'SSHv2',
        },
        {
          title: 'SNMPv3 User Hidden From running-config & EngineID Localization Loss',
          triggerCondition:
            'A `running-config` backup is restored onto replacement hardware, or `snmp-server engineID local` is changed after creating `snmp-server user` entries.',
          behavior:
            'Because IOS-XE omits `snmp-server user` from `running-config` and RFC 3414 binds keys to `localEngineID`, restored devices boot with zero users and modified EngineIDs break existing keys with `usmStatsWrongDigests` (see Part 3).',
          remediation:
            'Verify accounts with `show snmp user`, keep unique `snmp-server engineID local` values configured before creating users, and re-enter user commands whenever EngineID changes.',
          relatedProtocol: 'SNMPv3 USM',
        },
        {
          title: 'SNMPv3 Security-Level or Inform Remote EngineID Mismatch',
          triggerCondition:
            'An NMS polls with `authNoPriv` against a `v3 priv` group, or `SNMPv3 Informs` lack the NMS’s remote EngineID.',
          behavior:
            'IOS-XE increments `usmStatsUnsupportedSecLevels` and drops requests, or fails to authenticate Inform acknowledgments because Informs are authoritative on the receiving NMS (see Part 3).',
          remediation:
            'Align `v3 priv` auth/priv algorithms across `show snmp group`, `show snmp user`, and the NMS, and configure `snmp-server engineID remote` when using SNMPv3 Informs.',
          relatedProtocol: 'SNMPv3 USM',
        },
        {
          title: 'Syslog Threshold Cutoff, Source Drift & Missing terminal monitor',
          triggerCondition:
            '`logging trap errors` (`3`) is active during link flaps, `logging source-interface` is omitted, or an SSH operator enables `debug` without `terminal monitor`.',
          behavior:
            'Severity `5` messages (`%LINK-5-CHANGED`) are dropped above level `3`, multi-homed Syslog packets shift source IPs across collector records, and VTY SSH users see zero live debug output (see Part 4).',
          remediation:
            'Set `logging trap notifications` or `informational`, bind `logging source-interface` + `vrf`, apply `logging discriminator` to filter benign noise, and run `terminal monitor` in EXEC.',
          relatedProtocol: 'Syslog',
        },
        {
          title: 'NTPv4 Stratum 16 Unsynchronized Trap Despite reach 377',
          triggerCondition:
            '`ntp authenticate` is enabled and `show ntp associations` shows `reach 377`, yet `*` never appears and `show ntp status` stays at `Stratum 16`.',
          behavior:
            'UDP 123 replies reach the router, but IOS-XE rejects synchronization because `ntp trusted-key <id>` is missing, the key/HMAC mismatches, or `ntp access-group` denies `peer` access (see Part 5).',
          remediation:
            'Verify matching `ntp trusted-key <id>` and `ntp server ... key <id>`, check `ntp access-group peer`, and inspect `show ntp associations detail`.',
          relatedProtocol: 'NTPv4',
        },
        {
          title: 'Low ntp master Stratum Overriding Upstream WAN Clocks',
          triggerCondition:
            'An engineer configures `ntp master 2` on a router receiving `Stratum 3` time from WAN NTP servers.',
          behavior:
            'Because Stratum `2` beats Stratum `3`, the router selects its own drifting local clock as `sys.peer` and propagates inaccurate time downstream (see Part 5).',
          remediation:
            'Remove `ntp master` on client routers or set a high fallback stratum (`ntp master 8`) above all legitimate upstream clocks.',
          relatedProtocol: 'NTPv4',
        },
      ],
      keyTakeaways: [
        'Triage SSHv2 failures from `show ip ssh` (`>= 768`-bit RSA key, algorithms) down to VTY `transport input ssh` and `access-class ... vrf-also`.',
        'Audit SNMPv3 via `show snmp user`, `show snmp engineID`, and `show snmp` USM counters rather than `show running-config`.',
        'Verify Syslog cumulative thresholds (`0..N`), `logging source-interface`, `vrf`, `logging discriminator`, and EXEC `terminal monitor`.',
        'Resolve NTPv4 `Stratum 16` (`reach 377`) by confirming `ntp trusted-key`, `ntp access-group peer`, and removing low `ntp master` split-brain values.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'ssh-snmpv3-cli',
      title: 'SSHv2 & SNMPv3 AuthPriv Configuration',
      mode: 'Global Config',
      syntax:
        'ip ssh version 2\nsnmp-server group <GRP> v3 priv [access <ACL>]\nsnmp-server user <USR> <GRP> v3 auth sha <AUTH> priv aes 128 <PRIV>',
      purpose:
        'Configures hardened SSHv2 transport, VRF-aware VTY access, and encrypted SNMPv3 polling and traps inside a management VRF.',
      exampleConfig: `hostname R1
ip domain name corp.internal
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
ip ssh source-interface GigabitEthernet0/0
ip ssh server algorithm encryption aes256-ctr aes128-ctr
ip ssh server algorithm mac hmac-sha2-256

line vty 0 15
 access-class MGMT_ACL in vrf-also
 transport input ssh
 logging synchronous

snmp-server engineID local 800000090300AABBCC001100
snmp-server view ISO_READ iso included
snmp-server group NMS_V3_GRP v3 priv read ISO_READ access MGMT_ACL
snmp-server user NMS_USER NMS_V3_GRP v3 auth sha S3cureAuth! priv aes 128 S3curePriv!
snmp-server source-interface traps GigabitEthernet0/0
snmp-server host 10.255.10.20 vrf MGMT version 3 priv NMS_USER
snmp-server enable traps bgp snmp ospf`,
      sampleOutput: `R1# show snmp user
User name: NMS_USER
Engine ID: 800000090300AABBCC001100
storage-type: nonvolatile        active
Authentication Protocol: SHA
Privacy Protocol: AES128
Group-name: NMS_V3_GRP`,
      annotations: [
        { token: 'vrf-also', explanation: 'Allows VTY `access-class` to match management traffic arriving inside `vrf MGMT`.' },
        { token: 'v3 priv', explanation: 'Enforces `authPriv`—rejects any SNMPv3 requests lacking both authentication and privacy.' },
        { token: 'auth sha ... priv aes 128', explanation: 'Uses HMAC-SHA for integrity and AES-128 CFB for payload confidentiality.' },
        { token: 'show snmp user', explanation: 'Required verification command because SNMPv3 users are omitted from `show running-config`.' },
      ],
    },
    {
      id: 'syslog-ntp-cli',
      title: 'Syslog Discriminator/Traps & Authenticated NTPv4',
      mode: 'Global Config',
      syntax:
        'logging discriminator <NAME> msg-body drops <REGEX>\nlogging host <IP> [vrf <VRF>]\nlogging trap <LEVEL>\nntp authenticate\nntp authentication-key <ID> hmac-sha2-256 <KEY>\nntp trusted-key <ID>\nntp server <IP> key <ID>',
      purpose:
        'Standardizes millisecond Syslog telemetry with noise discrimination and secures NTPv4 clock synchronization.',
      exampleConfig: `clock timezone EST -5 0
service timestamps debug datetime msec localtime show-timezone
service timestamps log datetime msec localtime show-timezone
service sequence-numbers

logging discriminator DROP_SSH_NOISE msg-body drops SSH2_SESSION
logging buffered discriminator DROP_SSH_NOISE 65536 informational
logging console warnings
logging monitor debugging
logging source-interface GigabitEthernet0/0
logging host 10.255.10.20 vrf MGMT transport udp port 514
logging trap informational

ntp authenticate
ntp authentication-key 10 hmac-sha2-256 NtpS3cretKey!
ntp trusted-key 10
ntp source GigabitEthernet0/0
ntp server vrf MGMT 10.255.10.20 key 10 prefer`,
      sampleOutput: `R1# show ntp associations
address         ref clock       st   when   poll reach  delay  offset   disp
*~10.255.10.20    .GPS.            1     18     64   377  0.842  -0.114  0.312
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured`,
      annotations: [
        { token: 'logging discriminator', explanation: 'Filters repetitive Syslog mnemonics or body patterns before buffering or exporting.' },
        { token: 'service timestamps log datetime msec', explanation: 'Prepends accurate wall-clock time with milliseconds to every Syslog line.' },
        { token: 'logging trap informational', explanation: 'Forwards severity levels 0–6 to the Syslog collector while excluding debug (7).' },
        { token: 'reach 377', explanation: 'Octal 377 (binary 11111111) confirms the last 8 NTP polls succeeded; `*` marks the active synced peer.' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'device-access-aaa',
      targetTitle: 'Device Access Security & AAA',
      relationship: 'depends-on',
      explanation:
        'SSHv2 provides encrypted VTY transport while AAA method lists authenticate the SSH user and authorize CLI commands.',
      examScenario:
        'An engineer configures `transport input ssh` without generating an RSA key or enabling `aaa new-model` local credentials, locking out remote VTY management.',
    },
    {
      targetTopicId: 'network-assurance-troubleshooting',
      targetTitle: 'Network Assurance: IP SLA, NetFlow & Debugs',
      relationship: 'monitors',
      explanation:
        'Syslog captures IP SLA threshold/tracking state transitions (`%TRACK-6-STATE`) and `debug condition` output when `terminal monitor` is active.',
      examScenario:
        'Debugging over SSH produces zero output because `terminal monitor` was not executed or `logging monitor` is set to `errors` instead of `debugging`.',
    },
  ],
  labGuide: {
    title: 'Hardening Management Telemetry: SSHv2, SNMPv3 AuthPriv, Syslog & NTPv4',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Enable SSHv2 with a 2048-bit RSA key, VRF-aware VTY ACLs, and verify Telnet is blocked.',
      'Configure SNMPv3 `authPriv` (SHA + AES-128) with unique EngineID and verify MIB walk + trap delivery.',
      'Configure NTPv4 authentication (`hmac-sha2-256`) and Syslog severity level 6 (`informational`) export.',
    ],
    devices: [
      { name: 'R1', role: 'Managed IOS-XE Router', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi0/0 (MGMT VRF)', 'Lo0'] },
      { name: 'NMS-1', role: 'Syslog / SNMPv3 / NTP Server', platform: 'Linux Management Server', interfaces: ['eth0 (10.255.10.20/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Enable SSHv2 & Verify Key Generation',
        instruction:
          'Configure `ip domain name`, generate a 2048-bit RSA key, enable `ip ssh version 2`, bind `ip ssh source-interface Gi0/0`, and set `transport input ssh` + `access-class MGMT_ACL in vrf-also` on `line vty 0 15`.',
        cliHint: 'crypto key generate rsa modulus 2048',
        verificationCommand: 'show ip ssh',
        expectedResult: '`SSH Enabled - version 2.0` appears with authentication timeout and retries.',
      },
      {
        stepNumber: 2,
        title: 'Configure SNMPv3 AuthPriv Group & User',
        instruction:
          'Create `NMS_V3_GRP` (`v3 priv`), create `NMS_USER` with SHA auth and AES-128 priv, and configure the SNMPv3 trap destination to `NMS-1` inside `vrf MGMT`.',
        verificationCommand: 'show snmp user',
        expectedResult: '`NMS_USER` displays `Authentication Protocol: SHA`, `Privacy Protocol: AES128`.',
      },
      {
        stepNumber: 3,
        title: 'Configure Authenticated NTPv4 & Syslog',
        instruction:
          'Configure NTP key 10 (`hmac-sha2-256`) and trusted-key 10 pointing to `10.255.10.20`, then enable `service timestamps log datetime msec`, `logging source-interface Gi0/0`, and `logging trap informational`.',
        verificationCommand: 'show ntp status',
        expectedResult: '`Clock is synchronized, stratum 2, reference is 10.255.10.20`.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'SNMPv3 queries from `NMS-1` using `NMS_USER` fail with authorization/security errors, and the admin cannot find the user in `show running-config`.',
        rootCause: 'SNMPv3 USM users are intentionally hidden from `show running-config`; additionally, `NMS-1` was configured with `authNoPriv` while `NMS_V3_GRP` enforces `v3 priv`.',
        fix: 'Verify configuration with `show snmp user` and `show snmp group`, and update the NMS poller to use AES-128 privacy matching `v3 priv`.',
      },
      {
        symptom: 'NTP shows `reach 377` in `show ntp associations`, yet `show ntp status` stays `unsynchronized` at stratum 16 (`*` never appears).',
        rootCause: '`ntp authenticate` is enabled on R1, but `ntp trusted-key 10` was omitted or the key ID/algorithm mismatches `NMS-1`.',
        fix: 'Add `ntp trusted-key 10` and verify matching key ID and HMAC algorithm on both R1 and `NMS-1`.',
      },
    ],
  },
};
