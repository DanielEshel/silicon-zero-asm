import type { Topic } from '@/types/curriculum';

export const deviceAccessAaaTopic: Topic = {
  id: 'device-access-aaa',
  certId: 'ccnp-enarsi',
  domainId: 'enarsi-d3',
  blueprintCode: '3.1',
  title: 'Device Access Security & AAA',
  subtitle: 'Local Lines & Parser Views, AAA Method Lists, TACACS+ & RADIUS Packet Mechanics, VRF-Aware Server Groups, and Troubleshooting',
  summary:
    'Master Cisco IOS-XE administrative access from local lines and Role-Based CLI views through AAA method-list evaluation, RFC 8907 TACACS+ and RFC 2865/2866 RADIUS packet structures, VRF-aware server groups, VTY access-class vrf-also enforcement, and systematic failure isolation.',
  difficulty: 'Exam-Critical',
  estimatedMinutes: 60,
  protocolTags: ['AAA', 'Security'],
  rfcReferences: ['RFC 8907 (TACACS+)', 'RFC 2865 (RADIUS Auth)', 'RFC 2866 (RADIUS Accounting)'],
  officialDocs: [
    {
      title: 'Authentication, Authorization, and Accounting Configuration Guide, Cisco IOS XE 17',
      source: 'Cisco IOS XE 17 Config Guide',
      url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_usr_aaa/configuration/xe-17/sec-usr-aaa-xe-17-book.html',
      note: 'Covers TACACS+/RADIUS server groups, method lists, Role-Based CLI views, and VTY access control.',
    },
    {
      title: 'RFC 8907 — The Terminal Access Controller Access-Control System Plus (TACACS+) Protocol',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc8907',
    },
    {
      title: 'RFC 2865 — Remote Authentication Dial In User Service (RADIUS)',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2865',
    },
    {
      title: 'RFC 2866 — RADIUS Accounting',
      source: 'IETF RFC',
      url: 'https://datatracker.ietf.org/doc/html/rfc2866',
    },
  ],
  equipmentInteractions: [
    {
      equipmentType: 'Administrator Workstation (SSHv2 Client)',
      roleInDomain:
        'Initiates encrypted SSHv2 management sessions toward the router management IP or Loopback inside the MGMT VRF.',
      protocolExchange:
        'Performs SSHv2 handshake and user/password or public-key prompt against IOS-XE VTY lines.',
      failureImpact:
        'Rejected if VTY `access-class` lacks `vrf-also` or SSH key/source IP violates VTY ACL policy.',
    },
    {
      equipmentType: 'IOS-XE Router (AAA Client / NAS)',
      roleInDomain:
        'Enforces VTY ACLs, evaluates AAA method lists left-to-right, caches local scrypt fallback credentials, and restricts CLI syntax via privilege levels or Parser Views.',
      protocolExchange:
        'Exchanges encrypted TCP/49 TACACS+ (or UDP/1812-1813 RADIUS) packets sourced from `ip tacacs source-interface` inside `vrf MGMT`.',
      failureImpact:
        'Misconfigured `if-authenticated` or missing `local` fallback locks out operators during TACACS+ outages.',
    },
    {
      equipmentType: 'Cisco ISE / Centralized TACACS+ & RADIUS Server',
      roleInDomain:
        'Evaluates user identity, returns per-command authorization decisions, and logs accounting records for audit compliance.',
      protocolExchange:
        'Listens on TCP/49 (TACACS+) and UDP/1812-1813 (RADIUS); returns PASS/FAIL/AV-Pairs using the configured shared secret.',
      failureImpact:
        'Shared-secret mismatch produces authentication rejections (`FAIL`), whereas network/VRF unreachability produces `ERROR` triggering fallback.',
    },
  ],
  prerequisites: ['vrf-lite'],
  relatedTopicIds: ['device-management', 'router-security-copp-urpf', 'vrf-lite'],
  sections: [
    {
      id: 'device-access-aaa-s1',
      heading: 'Local Access, Password Security & Role-Based CLI',
      summary:
        'Secure console, auxiliary, and VTY terminal lines, hash local credentials with scrypt, contrast privilege levels 0–15, and enforce Role-Based CLI views.',
      content: [
        'Every Cisco IOS-XE router exposes administrative terminal lines before centralized AAA (Part 2) is ever enabled, and those local controls remain the survivability layer when remote servers fail. This part covers physical and virtual line configuration, local credential hashing, legacy privilege levels 0–15, and Role-Based CLI parser views.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s1-l1',
          heading: 'Console, Auxiliary & VTY Line Access',
          summary:
            'Configure line authentication, permitted transport protocols, and idle timeouts across console, auxiliary, and VTY lines.',
          content: [
            'Cisco IOS-XE separates interactive CLI management into three line classes: the physical console port (`line con 0`), the legacy auxiliary serial port (`line aux 0`), and virtual terminal lines (`line vty 0 4` or `0 15`) used for remote SSH and Telnet sessions. Without explicit line authentication and transport restrictions, any caller reaching an open line gains access to EXEC mode.',
            'Before enabling centralized AAA (`aaa new-model`, Part 2), line authentication relies either on a shared line password (`login` paired with `password <pw>`) or the router’s local user database (`login local`). Configuring `login local` under `line vty 0 15` forces remote SSH connections to authenticate against locally defined `username` accounts.',
            'To harden VTY lines, configure `transport input ssh` so cleartext Telnet is disabled, and configure `exec-timeout <min> <sec>` (Cisco IOS-XE defaults to `10` minutes `0` seconds) to disconnect idle sessions automatically. Unused `line aux 0` ports should apply `transport input none` and `no exec` so no EXEC process can attach to the auxiliary port.',
          ],
          comparisonTable: {
            headers: ['Line Interface', 'Access Path', 'Recommended Transport', 'Local Auth & Hardening'],
            rows: [
              ['`line con 0`', 'Direct RS-232 / USB serial console', 'Physical port (N/A)', '`login local` (or AAA fallback, Part 2), `exec-timeout`'],
              ['`line aux 0`', 'Legacy serial auxiliary port', '`transport input none`', '`no exec` and `exec-timeout 0 1` to block serial sessions'],
              ['`line vty 0 15`', 'Network SSH / Telnet sessions', '`transport input ssh`', '`login local` (or AAA list), `access-class ... in` (Part 5), `exec-timeout 10 0`'],
            ],
          },
          keyTakeaways: [
            'Entering `login local` under `line vty` authenticates incoming SSH sessions against the router’s local `username` database.',
            'Configuring `transport input ssh` disables cleartext Telnet on VTY lines.',
            'Cisco IOS-XE defaults `exec-timeout` to `10` minutes `0` seconds; disable unused `line aux 0` with `no exec`.',
          ],
        },
        {
          id: 'device-access-aaa-s1-l2',
          heading: 'Password Hashing Types & Local User Accounts',
          summary:
            'Compare IOS-XE password and secret storage types (0, 5, 7, 8, and 9) and configure scrypt local fallback users.',
          content: [
            'Storing administrative credentials in plain text inside the running configuration exposes the router whenever a backup file or `show running-config` output is read. Cisco IOS-XE tags every configured credential with a numeric type prefix (`0`, `5`, `7`, `8`, or `9`) indicating whether it is cleartext, obfuscated, or cryptographically hashed.',
            'Legacy `password` commands store Type `0` cleartext unless `service password-encryption` converts them into Type `7` strings using a reversible Vigenère cipher that anyone can decode in seconds. By contrast, `secret` commands perform one-way hashing: Type `5` uses salted MD5, Type `8` uses `PBKDF2-HMAC-SHA256`, and Type `9` uses `scrypt` (`algorithm-type scrypt`) to resist offline GPU cracking.',
            'On Cisco IOS-XE 17, configure both `enable algorithm-type scrypt secret <pw>` and `username <name> algorithm-type scrypt secret <pw>` (adding `privilege 15` for full administrative access, covered next) before deploying AAA (Part 2). Always choose `secret` over `password`, because `enable secret` overrides `enable password` and IOS-XE forbids combining `username ... secret` with `username ... password` on the same account.',
          ],
          comparisonTable: {
            headers: ['Type Code', 'Algorithm / Format', 'CLI Keyword', 'Security Posture'],
            rows: [
              ['Type `0`', 'Unencrypted cleartext', '`password <pw>` (default)', 'Insecure; readable directly in configuration'],
              ['Type `7`', 'Reversible Vigenère cipher', '`service password-encryption` + `password`', 'Weak obfuscation; trivially decoded offline'],
              ['Type `5`', 'Salted MD5 hash (`$1$`)', '`secret` / `algorithm-type md5`', 'Legacy one-way hash; vulnerable to fast GPU cracking'],
              ['Type `8`', '`PBKDF2-HMAC-SHA256` (`$8$`)', '`algorithm-type sha256`', 'Strong key-derivation hash supported on IOS-XE'],
              ['Type `9`', 'Salted `scrypt` (`$9$`)', '`algorithm-type scrypt`', 'Recommended memory-hard hash for IOS-XE local secrets'],
            ],
          },
          callout: {
            type: 'best-practice',
            title: 'Stage Scrypt Credentials Before Enabling AAA',
            body: 'Create a local administrative user with `algorithm-type scrypt secret` and verify `enable algorithm-type scrypt secret` before running `aaa new-model` (Part 2) so local fallback always works.',
          },
          keyTakeaways: [
            'Type `7` strings from `service password-encryption` are reversible obfuscation, not cryptographic hashes.',
            'Use Type `9` (`algorithm-type scrypt secret`) for `enable` and local `username` accounts on modern IOS-XE.',
            'IOS-XE ignores `enable password` when `enable secret` exists and rejects mixing `password` and `secret` on one `username`.',
          ],
        },
        {
          id: 'device-access-aaa-s1-l3',
          heading: 'Privilege Levels (0–15) & Command Granularity Limits',
          summary:
            'Understand default IOS-XE privilege tiers 0, 1, and 15, command inheritance, and why levels 2–14 lack granular isolation.',
          content: [
            'Classic Cisco IOS-XE access control assigns every command and user session a privilege level from `0` to `15`. After logging into User EXEC, an operator types `enable` (or `enable <level>`) and supplies the matching secret to elevate available commands.',
            'By default, IOS-XE uses three tiers: level `0` exposes only `disable`, `enable`, `exit`, `help`, and `logout`; level `1` is User EXEC (`>`) with non-disruptive status checks; and level `15` is Privileged EXEC (`#`) with unrestricted configuration control. Levels `2` through `14` remain empty until an administrator moves commands manually with `privilege <mode> level <n> <cmd>`.',
            'Privilege levels suffer from rigid inheritance: any user at level `5` automatically inherits all commands from levels `0` through `4`, and promoting `show running-config` to level `5` either reveals sensitive configuration lines or omits nested interface blocks unless sub-modes are reassigned too. Role-Based CLI views and TACACS+ command authorization (Part 3) eliminate that maintenance burden.',
          ],
          comparisonTable: {
            headers: ['Privilege Level', 'Default Role', 'Prompt', 'Operational Limitation'],
            rows: [
              ['Level `0`', 'Minimal session control (`disable`, `enable`, `exit`, `help`, `logout`)', '`>`', 'Cannot view interface or routing status'],
              ['Level `1`', 'User EXEC (default login level unless elevated)', '`>`', 'Limited read-only `show`, `ping`, and `traceroute`'],
              ['Levels `2–14`', 'Custom administrator-defined tiers', '`#`', 'Inherits all lower levels; fragile `privilege` subcommand tuning'],
              ['Level `15`', 'Privileged EXEC (full system and configuration access)', '`#`', 'Grants unrestricted configuration changes and `reload`'],
            ],
          },
          keyTakeaways: [
            'Default IOS-XE privilege levels are `0` (minimal), `1` (User EXEC), and `15` (full Privileged EXEC), with `2–14` customizable.',
            'Higher privilege levels automatically inherit every command from lower levels.',
            'Setting `username <user> privilege 15` places an authenticated administrator directly into `#` mode at login.',
          ],
        },
        {
          id: 'device-access-aaa-s1-l4',
          heading: 'Role-Based CLI Views & Superviews',
          summary:
            'Build explicit command whitelists with parser views and combine roles cleanly using superviews.',
          content: [
            'Role-Based CLI Access (Parser Views) replaces coarse numeric privilege levels with explicit per-mode command whitelists and blacklists. Instead of granting broad privilege `5` or `15` access, an administrator defines a `parser view` that permits only specific diagnostic commands such as `show ip bgp` and `ping` while hiding everything else.',
            'Parser views depend on `aaa new-model` (Part 2) being active. Before creating or editing any view, the administrator must enter the `root` view from Privileged EXEC by running `enable view` and supplying the `enable secret`; attempting `parser view <name>` from ordinary privilege `15` mode fails with `% No views are allowed unless root view is enabled` or `% Authenticated root view is required to configure views`.',
            'Inside a view, `commands <mode> include <cmd>` permits a command and allows other views to include it, whereas `include-exclusive` reserves that command solely for the current view and `exclude` blocks subcommands. Multiple standard views can be bundled into a `superview` (`parser view <name> superview` -> `view <member>`); however, IOS-XE forbids placing direct `commands` statements inside a `superview`.',
          ],
          sequence: [
            {
              label: 'Activate AAA & Enter Root View',
              detail: 'Confirm `aaa new-model` (Part 2) is enabled, run `enable view` in Privileged EXEC, and enter the `enable secret` to authenticate into the `root` view.',
            },
            {
              label: 'Create Standard Parser Views',
              detail: 'Run `parser view <name>`, define its `secret`, and populate `commands <mode> {include | include-exclusive | exclude} [all] <cmd>` rules.',
            },
            {
              label: 'Combine Roles With Superviews',
              detail: 'Create `parser view <super> superview`, set its `secret`, and reference member views with `view <member>` (never direct `commands` statements).',
            },
            {
              label: 'Assign & Verify Session View',
              detail: 'Switch interactively via `enable view <name>`, bind locally via `username <user> view <name>`, or push `cli-view-name=<name>` from TACACS+ (Part 3); verify with `show parser view`.',
            },
          ],
          callout: {
            type: 'exam-trap',
            title: 'Enter Root View via enable view First',
            body: 'Privilege level `15` alone cannot create parser views. You must authenticate into `root` view using `enable view` and the `enable secret` before IOS-XE accepts `parser view <name>` in global configuration mode.',
          },
          keyTakeaways: [
            'Creating parser views requires `aaa new-model` and authenticating into `root` view via `enable view`.',
            'A `superview` aggregates member views with `view <name>` and cannot contain direct `commands` lines.',
            'Assign views via `username ... view <name>`, TACACS+ `cli-view-name`, or `enable view <name>`, and verify with `show parser view`.',
          ],
        },
      ],
      keyTakeaways: [
        'Harden terminal lines with `transport input ssh`, `exec-timeout`, `no exec` on `line aux 0`, and `login local` before AAA.',
        'Store `enable` and local fallback accounts using Type `9` `algorithm-type scrypt secret` rather than reversible Type `7` passwords.',
        'Privilege levels `0–15` inherit lower-level commands coarsely, whereas Role-Based CLI parser views whitelist exact commands.',
        'Enter the `root` view via `enable view` before configuring any `parser view`, and never add direct `commands` lines inside a `superview`.',
      ],
    },
    {
      id: 'device-access-aaa-s2',
      heading: 'AAA Framework & Method-List Evaluation',
      summary:
        'Enable centralized AAA with aaa new-model, bind default and named method lists to lines, evaluate Error vs. Fail fallback rules, and prevent administrator lockouts.',
      content: [
        'Once local line controls and scrypt fallback accounts are staged (Part 1), enabling centralized Authentication, Authorization, and Accounting (AAA) transitions IOS-XE from static line passwords to ordered method lists. This part explains what changes immediately under `aaa new-model`, how named lists attach to lines, why `Error` differs from `Fail`, and how to prevent console or command-authorization lockouts.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s2-l1',
          heading: 'The AAA Model & Enabling aaa new-model',
          summary:
            'Understand how IOS-XE separates Authentication, Authorization, and Accounting and what aaa new-model activates immediately.',
          content: [
            'Cisco IOS-XE divides device access control into three independent functions: Authentication verifies who the administrator is, Authorization determines which EXEC mode or CLI commands that identity may execute, and Accounting records session and command activity for auditing. Separating these planes lets enterprises enforce uniform policy across hundreds of routers without managing local accounts on every node.',
            'Issuing `aaa new-model` in global configuration mode immediately activates AAA across the entire router and replaces legacy line `login` and `login local` behaviors with AAA method lists. At that exact moment, IOS-XE enforces an implicit `default` login method list across every console, auxiliary, and VTY line lacking an explicit binding.',
            'Before typing `aaa new-model`, ensure a local privilege-15 `username` secret and `enable secret` are configured (Part 1) and keep an active management session open while staging method lists. Dropping an active session before fallback lists are verified can lock administrators out immediately.',
          ],
          sequence: [
            {
              label: 'Authentication (AuthN)',
              detail: 'Prompts for username and password against the line’s bound authentication method list before granting shell access.',
            },
            {
              label: 'EXEC Authorization (AuthZ)',
              detail: 'Evaluates `aaa authorization exec` when the shell launches to assign privilege level (`priv-lvl`), Role-Based CLI view (`cli-view-name`), or idle timeouts.',
            },
            {
              label: 'Command Authorization (AuthZ)',
              detail: 'Evaluates `aaa authorization commands <level>` for every CLI command issued at that privilege level (Part 3).',
            },
            {
              label: 'Session & Command Accounting (Acct)',
              detail: 'Emits `start-stop` or `stop-only` audit records to centralized AAA servers tracking logins, privilege changes, and commands.',
            },
          ],
          keyTakeaways: [
            'Issuing `aaa new-model` globally activates AAA at once and applies `default` method lists across unbound terminal lines.',
            'AAA separates Authentication (identity), Authorization (permitted actions), and Accounting (audit trail).',
            'Always stage local `scrypt` fallback credentials before activating `aaa new-model`.',
          ],
        },
        {
          id: 'device-access-aaa-s2-l2',
          heading: 'Default vs. Named Method Lists & Line Binding',
          summary:
            'Distinguish automatic default lists from named lists requiring line attachment, and enable config-mode command authorization.',
          content: [
            'IOS-XE uses method lists to define the ordered sequence of mechanisms checked for authentication, authorization, or accounting. Every AAA list is either the `default` list—which applies automatically to all lines—or a custom named list (such as `VTY_AUTH` or `CMD_15`) tailored to specific access lines.',
            'A critical IOS-XE rule separates `default` from named lists: defining a named method list globally has zero operational effect until you bind it explicitly under `line con 0` or `line vty 0 15`. If `aaa authorization commands 15 CMD_15 group TAC_SERVERS local` is defined globally without `authorization commands 15 CMD_15` under `line vty`, VTY sessions receive no named command authorization.',
            'Command authorization (`aaa authorization commands <level>`) checks only EXEC-mode commands by default; sub-commands typed inside `configure terminal` (such as `interface Gi0/1` followed by `shutdown`) bypass authorization unless you enable `aaa authorization config-commands`. Pair this with `aaa accounting commands 15 default start-stop group <grp>` so both privilege-15 EXEC and configuration commands are logged.',
          ],
          comparisonTable: {
            headers: ['AAA List Type', 'Global Configuration Syntax', 'Line Binding Behavior'],
            rows: [
              ['`default` Authentication', '`aaa authentication login default <methods>`', 'Applies automatically to every line lacking a named `login authentication`'],
              ['Named Authentication', '`aaa authentication login <NAME> <methods>`', 'Inactive until bound via `login authentication <NAME>` under `line con`/`vty`'],
              ['EXEC Authorization', '`aaa authorization exec {<NAME> | default} <methods>`', 'Named list requires `authorization exec <NAME>` on target lines'],
              ['Command Authorization', '`aaa authorization commands 15 {<NAME> | default} <methods>`', 'Named list requires `authorization commands 15 <NAME>`; add `aaa authorization config-commands` for config sub-modes'],
              ['Command Accounting', '`aaa accounting commands 15 {<NAME> | default} start-stop <methods>`', 'Named list requires `accounting commands 15 <NAME>`; `default` logs automatically'],
            ],
          },
          callout: {
            type: 'exam-trap',
            title: 'Named Method Lists Have No Effect Without Line Binding',
            body: 'Configuring `aaa authorization commands 15 CMD_15 group TAC_SERVERS local` globally without entering `authorization commands 15 CMD_15` under `line vty` leaves VTY command authorization unbound or falling back to `default`.',
          },
          keyTakeaways: [
            '`default` method lists apply automatically across lines; named lists remain inactive until explicitly attached under `line con` or `line vty`.',
            'Without `aaa authorization config-commands`, sub-commands typed inside `configure terminal` are not sent for authorization.',
            'Use `aaa accounting commands 15 ... start-stop group <grp>` to audit privilege-15 command execution.',
          ],
        },
        {
          id: 'device-access-aaa-s2-l3',
          heading: 'Method-List Fallback Rules (Error vs. Fail)',
          summary:
            'Trace left-to-right method evaluation and understand why only server Error triggers fallback while explicit Fail denies immediately.',
          content: [
            'Each AAA method list evaluates up to four configured methods strictly left to right (for example, `group TAC_SERVERS local`). The order controls which primary server group validates sessions first and what backup mechanism steps in during an outage.',
            'IOS-XE advances to the next method in a list only when the preceding method returns an `ERROR`—meaning every server in that group timed out, suffered a socket abort, or was unreachable on the network. When a reachable server responds cleanly with a `FAIL` (invalid username, wrong password, or shared-secret rejection), IOS-XE halts method evaluation immediately and rejects the session without consulting `local`.',
            'This strict `Error`-only fallback stops an attacker from deliberately failing centralized authentication to force a weaker local check. Within local methods, `local` checks usernames case-insensitively whereas `local-case` requires exact casing; `enable` checks the enable secret, `line` checks the line password, `none` permits unconditionally, and `if-authenticated` grants authorization only if login authentication succeeded.',
          ],
          comparisonTable: {
            headers: ['Method / Response', 'Operational Meaning', 'Next Method Evaluated?'],
            rows: [
              ['Server `ERROR`', 'All servers in `group` unreachable, timed out, or socket failed', 'Yes — advances left-to-right to the next method (such as `local`)'],
              ['Server `FAIL`', 'Reachable AAA server explicitly rejected credentials (`Access-Reject` / TACACS+ `FAIL`)', 'No — halts immediately and denies access'],
              ['`local` vs. `local-case`', 'Checks local `username` database (`local` = case-insensitive; `local-case` = exact case)', 'Advances only on `ERROR`, never on wrong password (`FAIL`)'],
              ['`if-authenticated`', 'Authorization-only fallback permitting action if login AuthN passed', 'Terminates list with permit when session is authenticated'],
              ['`none`', 'Permits login or authorization without further validation', 'Terminates list immediately with permit'],
            ],
          },
          keyTakeaways: [
            'Method lists fall back to the next entry only on `ERROR` (server timeout or unreachability), never on `FAIL` (explicit password rejection).',
            'Choose `local` for case-insensitive local username checks or `local-case` when exact username capitalization must match.',
            'Avoid placing `none` in untrusted authentication lists because any server outage permits unauthenticated entry.',
          ],
        },
        {
          id: 'device-access-aaa-s2-l4',
          heading: 'Lockout Prevention & Console Survivability',
          summary:
            'Isolate console lines with explicit local method lists and include if-authenticated or local fallback on EXEC and command authorization.',
          content: [
            'Misconfigured AAA method lists can lock administrators out of both remote SSH sessions and physical console ports at once. Two mistakes drive most operational lockouts: allowing `line con 0` to inherit a remote `default` login list, and omitting local fallback from EXEC or privilege-15 command authorization.',
            'Any terminal line without an explicit `login authentication <named-list>` inherits the `default` authentication list automatically. To ensure physical console recovery always works even if TACACS+ policies fail, create a dedicated list (`aaa authentication login CON_LOCAL local`) and bind `login authentication CON_LOCAL` explicitly under `line con 0`.',
            'Command authorization requires the same safeguard. If `aaa authorization commands 15 VTY_CMD15 group TAC_SERVERS` omits `if-authenticated` or `local`, an operator who logs in via `local` authentication fallback during a server outage reaches an EXEC prompt and then hits `Command authorization failed` on every privilege-15 command.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Pair local AuthN Fallback With if-authenticated AuthZ',
            body: 'Always include `if-authenticated` (or `local if-authenticated`) after `group <grp>` in `aaa authorization exec` and `aaa authorization commands 15` so emergency `local` logins keep full remediation access during AAA outages.',
          },
          keyTakeaways: [
            'Bind `line con 0` to an explicit local method list (`login authentication CON_LOCAL`) so it never inherits a broken `default` remote list.',
            'Omitting `if-authenticated` or `local` from `aaa authorization commands 15` triggers `Command authorization failed` during TACACS+ outages.',
            'Keep an active console or secondary SSH session open until new AAA line bindings are tested.',
          ],
        },
      ],
      keyTakeaways: [
        'Activating `aaa new-model` immediately applies `default` method lists across all unbound lines.',
        'Named method lists have no effect until bound under `line con` or `line vty`; `aaa authorization config-commands` extends checks into `configure terminal`.',
        'Method lists fall back only on server `ERROR` (unreachable/timeout), never on `FAIL` (wrong password).',
        'Protect survivability by binding `line con 0` to a local list and appending `if-authenticated` or `local` to authorization lists.',
      ],
    },
    {
      id: 'device-access-aaa-s3',
      heading: 'TACACS+ Protocol & Per-Command Control (RFC 8907)',
      summary:
        'Examine TCP port 49 transport, every field of the 12-byte TACACS+ header, MD5 body obfuscation, independent AuthN/AuthZ/Acct exchanges, and per-command CLI authorization.',
      content: [
        'Terminal Access Controller Access-Control System Plus (TACACS+, RFC 8907) is built specifically for network device CLI administration across Cisco IOS-XE consoles and VTY lines. This part walks through its TCP port 49 framing, the 12-byte fixed header, MD5 body obfuscation, decoupled AAA packet types, and per-command CLI authorization.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s3-l1',
          heading: 'TACACS+ Transport, 12-Byte Header & Body Obfuscation',
          summary:
            'Inspect every field of the 12-byte TACACS+ header over TCP port 49 and understand how the MD5 pseudo-random pad obscures the entire body.',
          content: [
            'TACACS+ (RFC 8907) operates over connection-oriented TCP port `49`, providing reliable ordered delivery and segmentation for interactive prompts, AV-pairs, and CLI command strings. Unlike RADIUS (Part 4), TACACS+ sends only a fixed 12-byte outer header in cleartext and obfuscates the entire remaining payload body.',
            'To start a TACACS+ exchange, the client picks a random 32-bit `session_id` and opens a TCP port `49` connection—or multiplexes onto an existing TCP socket when `single-connection` (`0x04` flag) is negotiated. Both endpoints then XOR every body byte after Byte `11` with an iterative MD5 pad seeded by `session_id`, the shared `key`, `version`, and `seq_no` (`MD5(session_id + key + version + seq_no)` chained with previous digest blocks).',
            'Because usernames, passwords, AV-pairs, CLI commands, and accounting payloads all reside inside the obfuscated body, passive observers see only the 12-byte header. Still, RFC 8907 cautions that MD5 XOR obfuscation lacks modern integrity verification, so TACACS+ traffic should traverse an isolated management VRF (Part 5) or encrypted IPsec/TLS transport over untrusted links.',
          ],
          headerDiagrams: [
            {
              id: 'device-access-aaa-tacacs-header',
              title: 'TACACS+ 12-Byte Fixed Header (TCP Port 49, RFC 8907)',
              subtitle: 'Cleartext 12-byte header preceding the MD5-obfuscated authentication, authorization, or accounting body',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 6) / IPv6 (Next Header 6)',
                'TCP (Port 49)',
                'TACACS+ 12-Byte Fixed Header',
              ],
              totalOverheadBytes: '12 bytes (fixed cleartext header)',
              fields: [
                {
                  name: 'major_version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 0–3',
                  valueExample: '0xC (12)',
                  description: 'Upper 4 bits of Byte 0 identifying the TACACS+ major protocol version, fixed at 0xC (12) per RFC 8907. Receivers discard packets with unsupported major versions.',
                  colorTone: 'zinc',
                },
                {
                  name: 'minor_version',
                  bits: '4 bits',
                  offset: 'Byte 0, bits 4–7',
                  valueExample: '0x0 (Default)',
                  description: 'Lower 4 bits of Byte 0 specifying minor_version (0x0 standard, or 0x1 for single-step PAP/CHAP authentication). Together with major_version, forms the 1-byte version field hashed into the MD5 body pad.',
                  colorTone: 'zinc',
                },
                {
                  name: 'type',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '1 (TAC_PLUS_AUTHEN)',
                  description: 'Identifies the AAA plane: 1 = Authentication, 2 = Authorization, 3 = Accounting. Separates each AAA function into independent exchanges.',
                  colorTone: 'blue',
                },
                {
                  name: 'seq_no',
                  bits: '8 bits',
                  offset: 'Byte 2',
                  valueExample: '1 (Client) / 2 (Server)',
                  description: 'Packet sequence counter within the session starting at 1 (max 255). Client packets strictly use odd values (1, 3, 5…) and server replies use even values (2, 4, 6…); feeds into the MD5 pad to prevent replay.',
                  colorTone: 'cyan',
                },
                {
                  name: 'flags',
                  bits: '8 bits',
                  offset: 'Byte 3',
                  valueExample: '0x04 (Single-Connection)',
                  description: 'Bitmapped flags: bit 7 (0x01, TAC_PLUS_UNENCRYPTED_FLAG) disables body obfuscation (unsafe for production); bit 5 (0x04, TAC_PLUS_SINGLE_CONNECT_FLAG) negotiates multiplexing multiple sessions on one TCP socket. Bits 0–4 and bit 6 must be 0 on write and ignored on read.',
                  colorTone: 'amber',
                },
                {
                  name: 'session_id',
                  bits: '32 bits',
                  offset: 'Bytes 4–7',
                  valueExample: '0x8F214A09',
                  description: 'Random 32-bit identifier chosen by the client at session start. Ties all packets of one AAA exchange together and seeds the MD5 obfuscation pad.',
                  colorTone: 'violet',
                },
                {
                  name: 'length',
                  bits: '32 bits',
                  offset: 'Bytes 8–11',
                  valueExample: '64 (bytes)',
                  description: 'Unsigned 32-bit length in bytes of the obfuscated TACACS+ body following Byte 11, excluding the 12-byte header.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'RFC 8907 Single-Connection & Cleartext Flag Behavior',
            body: 'Enabling `single-connection` under `tacacs server` sets header flag `0x04` so IOS-XE reuses one TCP port `49` socket across requests. Flag `0x01` (`TAC_PLUS_UNENCRYPTED_FLAG`) leaves credentials in plaintext and must remain disabled in production.',
          },
          keyTakeaways: [
            'TACACS+ uses TCP port `49` with a 12-byte cleartext header (`version`, `type`, `seq_no`, `flags`, `session_id`, `length`).',
            'The entire body after Byte `11`—usernames, passwords, AV-pairs, and CLI commands—is XOR-obfuscated via chained MD5 digests.',
            'Client packets carry odd `seq_no` values (`1, 3, 5…`) and server replies carry even values (`2, 4, 6…`).',
          ],
        },
        {
          id: 'device-access-aaa-s3-l2',
          heading: 'Independent Authentication, Authorization & Accounting Exchanges',
          summary:
            'Trace how TACACS+ decouples Type 1 Authentication, Type 2 Authorization, and Type 3 Accounting into modular packet flows.',
          content: [
            'A core architectural advantage of TACACS+ is that `type 1` (Authentication), `type 2` (Authorization), and `type 3` (Accounting) operate as independent client-server sessions. An IOS-XE router can authenticate a user locally or with one server method while querying TACACS+ independently for shell authorization, per-command control, and command logging.',
            'Each exchange opens its own `session_id` (either on a fresh TCP socket or multiplexed over an active `single-connection` socket). In Authentication (`type 1`), the server can return `GETUSER`, `GETPASS`, or `GETDATA` in `REPLY` packets so the client prompts the user interactively through `CONTINUE` messages until the server responds with `PASS`, `FAIL`, `RESTART`, or `ERROR`.',
          ],
          sequence: [
            {
              label: 'Authentication Exchange (Type 1)',
              detail: 'Router sends `START` (`seq_no 1`); server replies with `GETUSER` or `GETPASS` (`seq_no 2`), router answers with `CONTINUE` (`seq_no 3`), and server terminates with `PASS` or `FAIL` (`seq_no 4`).',
            },
            {
              label: 'Authorization Request (Type 2)',
              detail: 'For EXEC startup or each typed CLI command, router opens a new `session_id` (`type = 2`) containing user identity, port, remote IP, and `service=shell` / `cmd` AV-pairs (`seq_no 1`).',
            },
            {
              label: 'Authorization Response (Type 2)',
              detail: 'Server replies (`seq_no 2`) with `PASS_ADD` (append attributes), `PASS_REPL` (replace attributes), `FAIL` (deny command or shell), or `ERROR`.',
            },
            {
              label: 'Accounting Record (Type 3)',
              detail: 'Router sends `type = 3` packets with body flags `START` (`0x02`), `STOP` (`0x04`), or `WATCHDOG` (`0x08`) (`seq_no 1`); server acknowledges with `SUCCESS` (`seq_no 2`).',
            },
          ],
          comparisonTable: {
            headers: ['TACACS+ Type', 'Role', 'Packet Exchange & Flags', 'Key Server Status Codes'],
            rows: [
              ['`1` (`AUTHEN`)', 'Interactive login and `enable` verification', '`START` -> `REPLY` -> `CONTINUE` -> `REPLY`', '`PASS`, `FAIL`, `GETUSER`, `GETPASS`, `GETDATA`, `ERROR`'],
              ['`2` (`AUTHOR`)', 'Shell parameters and per-command control', '`REQUEST` -> `RESPONSE` carrying `service=shell` AV-pairs', '`PASS_ADD`, `PASS_REPL`, `FAIL`, `ERROR`'],
              ['`3` (`ACCT`)', 'Session start/stop and command audit logs', '`REQUEST` (`START` `0x02`, `STOP` `0x04`, `WATCHDOG` `0x08`) -> `REPLY`', '`SUCCESS`, `ERROR`'],
            ],
          },
          keyTakeaways: [
            'TACACS+ isolates Authentication (`type 1`), Authorization (`type 2`), and Accounting (`type 3`) into separate sessions.',
            '`type 1` enables multi-step interactive prompting (`GETUSER`/`GETPASS`/`CONTINUE`) rather than single-packet checks.',
            'Authorization returns `PASS_ADD` or `PASS_REPL` with AV-pairs, or `FAIL` to block the specific command.',
          ],
        },
        {
          id: 'device-access-aaa-s3-l3',
          heading: 'Per-Command Authorization, Config Commands & Accounting',
          summary:
            'Understand how IOS-XE submits individual EXEC and configure-terminal commands to TACACS+ and logs executed actions.',
          content: [
            'Because TACACS+ decouples authorization from login authentication, Cisco IOS-XE can ask the TACACS+ server whether each typed CLI command is permitted before executing it. This lets Cisco ISE allow a Tier-1 engineer to run `show ip bgp` and `ping` while rejecting `configure terminal` or `reload`—something standard RADIUS (Part 4) cannot do natively.',
            'Whenever `aaa authorization commands <level> <list> group <grp> ...` is bound to a line, IOS-XE intercepts every command at that privilege tier and sends a `type 2` Authorization `REQUEST` carrying `service=shell`, `cmd=<verb>`, and each keyword argument as `cmd-arg=<arg>`. During initial shell launch (`aaa authorization exec`), the server returns attributes such as `priv-lvl=15` or `cli-view-name=<VIEW>` (Part 1).',
            'By default, IOS-XE authorizes only EXEC-level commands and skips configuration sub-commands typed inside `configure terminal` (such as `interface Gi0/1` and `shutdown`). Adding `aaa authorization config-commands` extends real-time TACACS+ authorization into configuration sub-modes, while `aaa accounting commands 15 <list> start-stop group <grp>` records every executed privilege-15 command for audit compliance.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Authorize Both EXEC and Config-Mode Commands',
            body: 'Pair `aaa authorization commands 15 <list> group <grp> if-authenticated` with `aaa authorization config-commands` and `aaa accounting commands 15 default start-stop group <grp>` so interface and routing changes inside `configure terminal` are both authorized and logged.',
          },
          keyTakeaways: [
            'TACACS+ natively supports per-command authorization by submitting `cmd` and `cmd-arg` AV-pairs in `type 2` packets.',
            'Enabling `aaa authorization config-commands` is required to authorize sub-commands entered inside `configure terminal`.',
            'TACACS+ EXEC authorization can push `priv-lvl` and `cli-view-name` AV-pairs to attach Role-Based CLI views automatically.',
          ],
        },
      ],
      keyTakeaways: [
        'TACACS+ uses TCP port `49` with a 12-byte cleartext header (`version`, `type`, `seq_no`, `flags`, `session_id`, `length`) and MD5-obfuscated body.',
        'Authentication (`type 1`), Authorization (`type 2`), and Accounting (`type 3`) run as independent exchanges with odd client and even server sequence numbers.',
        'Per-command CLI authorization sends `cmd` and `cmd-arg` AV-pairs in `type 2` requests; `aaa authorization config-commands` covers sub-mode commands.',
        'Use `single-connection` (`0x04` flag) to multiplex sessions over one TCP `49` socket, and run TACACS+ inside an isolated management path (Part 5).',
      ],
    },
    {
      id: 'device-access-aaa-s4',
      heading: 'RADIUS Protocol, AVPs & Protocol Selection (RFC 2865 / 2866)',
      summary:
        'Inspect UDP 1812/1813 transport, the 20-byte RADIUS header and codes, password-only hiding, Cisco VSA Attribute 26, and TACACS+ vs. RADIUS architecture.',
      content: [
        'Remote Authentication Dial-In User Service (RADIUS, RFC 2865 and RFC 2866) is an open IETF protocol designed primarily for network edge access such as 802.1X and remote-access VPNs, though IOS-XE also supports it for basic router logins. This part examines the 20-byte RADIUS packet, message codes, password obfuscation, Cisco Vendor-Specific Attribute 26, and how RADIUS contrasts with TACACS+.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s4-l1',
          heading: 'RADIUS UDP Transport, 20-Byte Header & Packet Codes',
          summary:
            'Inspect every field of the 20-byte RADIUS packet over UDP 1812/1813 and understand why Access-Accept combines AuthN and AuthZ.',
          content: [
            'RADIUS runs over stateless UDP rather than connection-oriented TCP: IETF RFC 2865 assigns UDP port `1812` for Authentication and Authorization, while RFC 2866 assigns UDP port `1813` for Accounting (older pre-RFC implementations used UDP `1645` and `1646`). Because UDP provides no reliable delivery or ordering, the Network Access Server (NAS) relies on retransmission timers and an 8-bit `Identifier` field to match incoming replies.',
            'Unlike TACACS+ (Part 3), RADIUS bundles Authentication and Authorization into a single exchange. When credentials pass validation, the server returns `Access-Accept` (`Code 2`) carrying all session authorization attributes inside that same reply, leaving no built-in per-command authorization request loop.',
          ],
          headerDiagrams: [
            {
              id: 'device-access-aaa-radius-header',
              title: 'RADIUS 20-Byte Fixed Header & Attributes (UDP 1812 / 1813, RFC 2865)',
              subtitle: 'Stateless UDP packet header carrying Request/Response Authenticators and Attribute-Value Pairs (AVPs)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) / IPv6 (Next Header 17)',
                'UDP (Ports 1812 Auth / 1813 Acct)',
                'RADIUS 20-Byte Header',
              ],
              totalOverheadBytes: '20 bytes (fixed header; total RADIUS packet 20–4096 bytes with AVPs)',
              fields: [
                {
                  name: 'Code',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '1 (Access-Request)',
                  description: 'Identifies the RADIUS message type: 1 = Access-Request, 2 = Access-Accept, 3 = Access-Reject, 4 = Accounting-Request, 5 = Accounting-Response, 11 = Access-Challenge.',
                  colorTone: 'blue',
                },
                {
                  name: 'Identifier',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '0x4A',
                  description: '8-bit correlation tag copied from request into reply so the NAS matches stateless UDP responses to pending requests.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Length',
                  bits: '16 bits',
                  offset: 'Bytes 2–3',
                  valueExample: '84',
                  description: 'Total byte length of the RADIUS packet including the 20-byte header and all AVPs (valid range 20 to 4096 octets per RFC 2865).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Authenticator',
                  bits: '128 bits',
                  offset: 'Bytes 4–19',
                  valueExample: '16-byte nonce / MD5 digest',
                  description: 'In Access-Request: 16-byte random nonce (Request Authenticator) used to hide User-Password. In Access-Accept/Reject/Challenge and Accounting-Response: MD5(Code + ID + Length + ReqAuth + Attributes + Secret). In Accounting-Request: MD5(Code + ID + Length + 16 zero bytes + Attributes + Secret).',
                  colorTone: 'amber',
                },
                {
                  name: 'Attributes (AVPs)',
                  bits: 'Variable',
                  offset: 'Bytes 20+',
                  valueExample: 'Type 1 User-Name, Type 2 User-Password, Type 26 VSA',
                  description: 'Variable list of Type-Length-Value attributes carrying cleartext usernames, XOR-hidden password, NAS-IP-Address, Service-Type, and vendor extensions.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          comparisonTable: {
            headers: ['RADIUS Code', 'Message Type', 'Standard Port', 'Protocol Role'],
            rows: [
              ['`1`', '`Access-Request`', 'UDP `1812` (legacy `1645`)', 'NAS sends user identity, hidden password, and NAS attributes'],
              ['`2`', '`Access-Accept`', 'UDP `1812` (reply)', 'Server approves login and returns session authorization AVPs together'],
              ['`3`', '`Access-Reject`', 'UDP `1812` (reply)', 'Server explicitly denies access (`FAIL`; stops method-list fallback)'],
              ['`11`', '`Access-Challenge`', 'UDP `1812` (reply)', 'Server requests extra challenge input such as OTP token or EAP exchange'],
              ['`4` / `5`', '`Accounting-Request` / `Response`', 'UDP `1813` (legacy `1646`)', 'NAS logs session Start/Stop/Interim-Update; server acknowledges'],
            ],
          },
          keyTakeaways: [
            'IETF RADIUS uses UDP port `1812` for authentication/authorization and UDP port `1813` for accounting (legacy `1645`/`1646`).',
            '`Access-Accept` (`Code 2`) bundles authentication success and session authorization attributes into one packet.',
            'The 16-byte `Authenticator` acts as a random nonce in `Access-Request` and an MD5 integrity digest in replies and accounting.',
          ],
        },
        {
          id: 'device-access-aaa-s4-l2',
          heading: 'RADIUS Password Hiding, Attribute TLVs & Cisco VSA 26',
          summary:
            'Trace how RFC 2865 hides only User-Password while leaving other AVPs in cleartext, and inspect Cisco Vendor-Specific Attribute 26.',
          content: [
            'Every RADIUS attribute after Byte `19` follows a Type-Length-Value structure (`1`-byte `Type`, `1`-byte `Length`, variable `Value`). Unlike TACACS+ full-body obfuscation, RADIUS transmits the packet header and nearly all attributes—including `User-Name` (`Type 1`), `NAS-IP-Address` (`Type 4`), `Service-Type` (`Type 6`), and accounting records—in cleartext.',
            'RFC 2865 protects only Attribute `2` (`User-Password`) inside `Access-Request`. The NAS pads the password with zeroes to a 16-byte multiple and XORs the first 16-byte block with `MD5(SharedSecret + RequestAuthenticator)`, chaining each prior ciphertext block for passwords longer than `16` bytes; full packet privacy requires IPsec or RadSec (TLS over TCP `2083`).',
            'To convey Cisco-specific session authorization attributes without altering IETF base codes, RADIUS uses Attribute `26` (`Vendor-Specific` VSA). Cisco sets the 4-byte `Vendor-Id` to `9` (`0x00000009`) and embeds `cisco-avpair` (`Vendor-Type 1`) strings such as `shell:priv-lvl=15` inside `Access-Accept`, authorizing privilege level at login without supporting per-command checks.',
          ],
          headerDiagrams: [
            {
              id: 'device-access-aaa-radius-vsa26',
              title: 'RADIUS Vendor-Specific Attribute (Attribute 26 — Cisco VSA)',
              subtitle: 'IETF Attribute 26 TLV wrapping Cisco Enterprise ID 9 and nested cisco-avpair sub-attributes (RFC 2865 Section 5.26)',
              encapsulationStack: [
                'Ethernet II (EtherType 0x0800 / 0x86DD)',
                'IPv4 (Protocol 17) / IPv6 (Next Header 17)',
                'UDP (Port 1812 / 1813)',
                'RADIUS 20-Byte Header',
                'RADIUS Attribute 26 (Vendor-Specific VSA)',
              ],
              totalOverheadBytes: '8 bytes attribute framing (2B outer Type/Len + 4B Vendor-Id + 2B Cisco Vendor-Type/Len) + Vendor-Value',
              fields: [
                {
                  name: 'Type',
                  bits: '8 bits',
                  offset: 'Byte 0',
                  valueExample: '26',
                  description: 'Standard IETF RADIUS attribute type 26 (Vendor-Specific), signaling that a 4-byte Vendor-Id and vendor sub-TLVs follow.',
                  colorTone: 'zinc',
                },
                {
                  name: 'Length',
                  bits: '8 bits',
                  offset: 'Byte 1',
                  valueExample: '25',
                  description: 'Total byte length of this Attribute 26 block including Type, Length, Vendor-Id, and nested sub-attributes (minimum 7 octets).',
                  colorTone: 'zinc',
                },
                {
                  name: 'Vendor-Id',
                  bits: '32 bits',
                  offset: 'Bytes 2–5',
                  valueExample: '0x00000009 (Cisco = 9)',
                  description: 'IANA SMI Private Enterprise Number in network byte order with high-order byte 0x00; Cisco Systems is assigned 9.',
                  colorTone: 'blue',
                },
                {
                  name: 'Vendor-Type',
                  bits: '8 bits',
                  offset: 'Byte 6',
                  valueExample: '1 (cisco-avpair)',
                  description: 'Cisco-specific sub-attribute identifier under Enterprise ID 9; value 1 carries generic text cisco-avpair strings.',
                  colorTone: 'cyan',
                },
                {
                  name: 'Vendor-Length',
                  bits: '8 bits',
                  offset: 'Byte 7',
                  valueExample: '19',
                  description: 'Byte length of this vendor sub-attribute including Vendor-Type, Vendor-Length, and Vendor-Value.',
                  colorTone: 'amber',
                },
                {
                  name: 'Vendor-Value',
                  bits: 'Variable',
                  offset: 'Bytes 8+',
                  valueExample: 'shell:priv-lvl=15',
                  description: 'Text string or attribute value parsed by IOS-XE (for example shell:priv-lvl=15 or shell:cli-view-name=NOC_READONLY) to assign session privileges or a parser view at login.',
                  colorTone: 'emerald',
                },
              ],
            },
          ],
          callout: {
            type: 'rfc-note',
            title: 'Cisco VSA 26 Grants Shell Privilege Only, Not Per-Command Control',
            body: 'Returning `cisco-avpair="shell:priv-lvl=15"` in Attribute `26` grants EXEC privilege at session start. Because standard RADIUS lacks a post-login per-command request loop, CLI command filtering requires TACACS+.',
          },
          keyTakeaways: [
            'RADIUS hides only `User-Password` (`Type 2`) via MD5 XOR with the `Request Authenticator`; `User-Name` and AVPs travel in cleartext.',
            'Cisco VSA `26` uses `Vendor-Id 9` and `Vendor-Type 1` (`cisco-avpair`) to push parameters such as `shell:priv-lvl=15` inside `Access-Accept`.',
            'Use IPsec or RadSec (`TCP 2083`) whenever RADIUS carries sensitive attributes across untrusted links.',
          ],
        },
        {
          id: 'device-access-aaa-s4-l3',
          heading: 'Comparing TACACS+ and RADIUS for Enterprise Design',
          summary:
            'Select between TACACS+ for device CLI administration and RADIUS for network edge access across transport, encryption, and AAA modularity.',
          content: [
            'Selecting between TACACS+ and RADIUS depends on whether the router is authenticating interactive CLI administrators or admitting network endpoints. Cisco IOS-XE frequently runs both protocols simultaneously against Cisco ISE using separate server groups (Part 5).',
            'TACACS+ is preferred for router and switch administration because TCP port `49` encrypts (obfuscates) the entire packet body and separates Authentication, Authorization, and Accounting. That modularity lets administrators authorize every individual EXEC and `configure terminal` CLI command while auditing every action.',
            'RADIUS excels at network access admission (`802.1X`, MAC Authentication Bypass, wireless, and remote-access VPN) where stateless UDP scalability, EAP methods, and dynamic Change of Authorization (`CoA`) are required. Because standard RADIUS returns session attributes once in `Access-Accept` rather than checking individual router CLI commands, it suits network admission rather than CLI command control.',
          ],
          comparisonTable: {
            headers: ['Attribute', 'TACACS+ (RFC 8907)', 'RADIUS (RFC 2865 / 2866)'],
            rows: [
              ['Transport & Ports', 'TCP port `49` (stateful, reliable)', 'UDP ports `1812` / `1813` (legacy `1645` / `1646`)'],
              ['Packet Encryption', 'Entire payload body after 12-byte header', '`User-Password` attribute only; other AVPs cleartext'],
              ['AAA Modularity', 'Independent AuthN, AuthZ, and Acct exchanges', 'Combined AuthN + AuthZ (`Access-Accept`); separate Acct'],
              ['Command Authorization', 'Native per-command EXEC and config authorization', 'Not supported natively (shell privilege via VSA `26` only)'],
              ['Primary Use Case', 'Router/switch CLI device administration', '`802.1X`, MAB, wireless, and VPN network access'],
              ['Standardization', 'RFC 8907 (Cisco-originated)', 'Open IETF standard (`RFC 2865` / `RFC 2866`)'],
            ],
          },
          keyTakeaways: [
            'Use TACACS+ (`TCP 49`) for IOS-XE CLI device administration needing full-body encryption and per-command authorization.',
            'Use RADIUS (`UDP 1812/1813`) for `802.1X`, MAB, wireless, and VPN user access.',
            'Both protocols can coexist on the same IOS-XE router under distinct `aaa group server` definitions.',
          ],
        },
      ],
      keyTakeaways: [
        'RADIUS runs over UDP `1812`/`1813` (`1645`/`1646` legacy) with a 20-byte header (`Code`, `Identifier`, `Length`, `Authenticator`) plus TLV AVPs.',
        'RADIUS bundles AuthN and AuthZ inside `Access-Accept` (`Code 2`) and encrypts only `User-Password` (`Type 2`).',
        'Cisco VSA Attribute `26` (`Vendor-Id 9`) pushes `cisco-avpair` shell levels (`shell:priv-lvl=15`), whereas TACACS+ handles per-command CLI control.',
        'Deploy TACACS+ for device administration and RADIUS for network edge access.',
      ],
    },
    {
      id: 'device-access-aaa-s5',
      heading: 'Server Groups, VRF-Aware AAA & VTY Access Control',
      summary:
        'Deploy modern tacacs and radius server blocks inside server groups, pin source interfaces and management VRFs, and protect VTY lines with access-class vrf-also.',
      content: [
        'Centralized AAA fails whenever outbound TACACS+ or RADIUS probes exit the wrong interface or routing table, or when VTY access lists reject out-of-band management VRFs. This part configures modern named server groups, deterministic source-interface binding, VRF-aware AAA routing, and VTY ingress ACLs.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s5-l1',
          heading: 'Modern Server Definitions & AAA Server Groups',
          summary:
            'Configure non-deprecated tacacs/radius server stanzas, group them under aaa group server, and tune timeout and deadtime.',
          content: [
            'Legacy IOS syntax placed AAA targets and keys on flat global lines (`tacacs-server host` and `radius-server host`), which mixed server definitions into global configuration and lacked structured per-server submodes. Modern Cisco IOS-XE replaces those deprecated commands with named `tacacs server <NAME>` and `radius server <NAME>` submodes grouped inside `aaa group server`.',
            'Under `tacacs server <NAME>`, configure `address ipv4 <ip>` (or `ipv6`), the shared `key`, optional per-server `timeout` (IOS-XE defaults to `5` seconds), and optional `single-connection` (Part 3). Under `radius server <NAME>`, configure `address ipv4 <ip> auth-port 1812 acct-port 1813` and `key`.',
            'Bind one or more named servers using `server name <NAME>` inside `aaa group server tacacs+ <GROUP>` or `aaa group server radius <GROUP>`. Configuring `deadtime <minutes>` marks an unresponsive server dead for that interval so subsequent logins and CLI commands skip straight to the backup server instead of stalling `5` seconds per request.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Set deadtime on Multi-Server AAA Groups',
            body: 'Without `deadtime <minutes>` under `aaa group server`, IOS-XE retries an unreachable primary server for `5` seconds on every single login and every typed CLI command before failing over to the secondary server.',
          },
          keyTakeaways: [
            'Use named `tacacs server <NAME>` and `radius server <NAME>` blocks rather than deprecated `tacacs-server host` commands.',
            '`aaa group server` aggregates servers for ordered failover, VRF isolation, and shared source-interface binding.',
            'Configure `deadtime <minutes>` inside the server group to eliminate repeated timeout delays during primary outages.',
          ],
        },
        {
          id: 'device-access-aaa-s5-l2',
          heading: 'Source-Interface Binding & VRF-Aware AAA',
          summary:
            'Pin deterministic loopback or management source IPs and route AAA traffic through out-of-band VRFs using ip vrf forwarding.',
          content: [
            'Policy servers such as Cisco ISE identify each Network Access Device (NAD) by source IP address and match it against a configured shared secret. On multi-homed routers, letting IOS-XE source AAA packets from whichever egress interface reaches the server breaks ISE matching whenever routing reconverges.',
            'In the Global Routing Table, configuring `ip tacacs source-interface Loopback0` (or `ip radius source-interface Loopback0`) globally pins a stable loopback IP on all outbound AAA packets. Placing the source-interface command inside `aaa group server` overrides the global setting for that specific group.',
            'When management connectivity lives inside an out-of-band VRF (such as `vrf definition Mgmt-intf`), IOS-XE still attempts to reach AAA servers via the Global Routing Table unless the server group binds the VRF. You must configure both `ip vrf forwarding <VRF_NAME>` and `ip tacacs source-interface <INTF>` (or `ip radius source-interface <INTF>`) inside the `aaa group server` block.',
          ],
          comparisonTable: {
            headers: ['AAA Routing Context', 'Source-Interface Binding', 'VRF Group Binding'],
            rows: [
              ['Global Table TACACS+', '`ip tacacs source-interface Loopback0` (global or group)', 'None (uses Global Routing Table)'],
              ['Global Table RADIUS', '`ip radius source-interface Loopback0` (global or group)', 'None (uses Global Routing Table)'],
              ['Management VRF TACACS+', '`ip tacacs source-interface <mgmt-intf>` inside `aaa group server`', '`ip vrf forwarding <VRF_NAME>` inside `aaa group server`'],
              ['Management VRF RADIUS', '`ip radius source-interface <mgmt-intf>` inside `aaa group server`', '`ip vrf forwarding <VRF_NAME>` inside `aaa group server`'],
            ],
          },
          keyTakeaways: [
            '`ip tacacs source-interface Loopback0` enforces a deterministic source IP for global-table TACACS+ exchanges.',
            'Omitting `ip vrf forwarding <VRF>` inside `aaa group server` sends AAA probes into the Global Routing Table, causing VRF timeouts.',
            'Always pair `ip vrf forwarding <VRF>` with `ip tacacs source-interface` or `ip radius source-interface` inside the server group.',
          ],
        },
        {
          id: 'device-access-aaa-s5-l3',
          heading: 'VTY Hardening & VRF-Aware access-class (vrf-also)',
          summary:
            'Restrict inbound VTY SSH connections to management subnets with access-class, unblock VRF management via vrf-also, and avoid broad ACL exposure.',
          content: [
            'Even when strong AAA rules enforce credentials, open VTY lines invite brute-force SSH attempts from any reachable subnet. Applying `access-class <ACL> in` (`ipv6 access-class <ACL> in` for IPv6) under `line vty 0 15` alongside `transport input ssh` restricts administrative logins strictly to approved jump hosts or management subnets.',
            'By default, VTY `access-class <ACL> in` evaluates and accepts connections arriving only over Global Routing Table interfaces. If management traffic arrives on an interface placed inside a management VRF (such as `Mgmt-intf`), IOS-XE immediately drops every SSH connection until you append `vrf-also`: `access-class MGMT_ACL in vrf-also`.',
            'Note an important security trade-off: `vrf-also` admits matching source IPs across any VRF configured on the router, not solely the management VRF. If `MGMT_ACL` broadly permits `10.0.0.0/8` while tenant VRFs reuse `10.x.x.x` ranges, hosts inside tenant VRFs can reach the VTY SSH process unless `MGMT_ACL` restricts to specific bastion prefixes or per-VRF ingress interface ACLs block SSH.',
          ],
          callout: {
            type: 'exam-trap',
            title: 'Two-Part Fix for Out-of-Band VRF Management Failures',
            body: 'Moving management into a VRF breaks both SSH and AAA unless you add `vrf-also` to the VTY `access-class` and configure `ip vrf forwarding` plus `source-interface` inside `aaa group server`. Keep `vrf-also` ACLs tight so overlapping tenant VRFs cannot match.',
          },
          keyTakeaways: [
            'Use `access-class <ACL> in` under `line vty 0 15` to restrict SSH access to authorized management subnets.',
            'Appending `vrf-also` (`access-class <ACL> in vrf-also`) is mandatory when SSH arrives via non-global VRF interfaces.',
            'Restrict `vrf-also` ACLs to dedicated bastion prefixes rather than broad `10.0.0.0/8` ranges to protect against overlapping tenant VRFs.',
          ],
        },
      ],
      equipmentDiagram: {
        id: 'device-access-aaa-mgmt-flow',
        title: 'Centralized Management Plane AAA & VRF Access Architecture',
        caption: 'Admin SSH enters through the management VRF and passes VTY access-class vrf-also; the router sources TCP/49 TACACS+ (or UDP 1812/1813 RADIUS) via ip vrf forwarding and source-interface toward Cisco ISE.',
        nodes: [
          { id: 'admin', label: 'Admin PC', role: 'SSHv2 Client (10.255.10.50)', x: 12, y: 50, tone: 'zinc' },
          { id: 'sw', label: 'Mgmt Switch', role: 'L2 MGMT VLAN', x: 35, y: 50, tone: 'cyan' },
          { id: 'r1', label: 'IOS-XE Router (NAS)', role: 'VTY vrf-also + AAA Group + Views', x: 62, y: 50, tone: 'blue' },
          { id: 'ise', label: 'Cisco ISE (AAA)', role: 'TCP/49 TACACS+ | UDP/1812 RADIUS', x: 88, y: 50, tone: 'emerald' },
        ],
        links: [
          { fromId: 'admin', toId: 'sw', label: 'SSHv2 (TCP/22)', protocol: 'SSH', bidirectional: true },
          { fromId: 'sw', toId: 'r1', label: 'vrf MGMT -> access-class vrf-also', protocol: 'SSHv2', bidirectional: true },
          { fromId: 'r1', toId: 'ise', label: 'ip vrf forwarding + source-int (ERROR -> local)', protocol: 'TACACS+ / RADIUS', bidirectional: true },
        ],
      },
      keyTakeaways: [
        'Use modern `tacacs server` / `radius server` blocks inside `aaa group server` with `deadtime` for clean failover.',
        'Bind `ip tacacs source-interface` (or `ip radius source-interface`) and `ip vrf forwarding <VRF>` inside `aaa group server` for VRF-isolated management.',
        'Apply `access-class <ACL> in vrf-also` on `line vty 0 15` whenever SSH enters via a VRF interface.',
        'Keep `vrf-also` ACL source permits narrow because `vrf-also` opens VTY matching across all VRFs on the router.',
      ],
    },
    {
      id: 'device-access-aaa-s6',
      heading: 'Troubleshooting & Failure Modes',
      summary:
        'Diagnose TACACS+/RADIUS authentication rejections versus network timeouts, command authorization lockouts, parser view errors, and VRF-isolated VTY drops.',
      content: [
        'AAA and device-access failures usually manifest as an unexpected login rejection, a hung prompt followed by fallback, a denied privilege-15 command after login, or an immediate SSH refusal. This part outlines a structured diagnostic workflow and catalogs the primary failure modes tied back to Parts 1–5.',
      ],
      lessons: [
        {
          id: 'device-access-aaa-s6-l1',
          heading: 'Isolating Authentication Rejections (Fail) vs. Unreachability (Error)',
          summary:
            'Use test aaa, show aaa servers, and show tacacs counters to separate routing/VRF timeouts from credential or shared-secret rejections.',
          content: [
            'When remote logins fail or fall back unexpectedly, the first step is separating transport unreachability (`ERROR`) from explicit server or shared-secret rejection (`FAIL`). Executing `test aaa group <GROUP> <USER> <PW> new-code` from an active session probes the named server group directly without altering live VTY lines or consulting `local` fallback.',
            'Comparing counters in `show aaa servers`, `show tacacs`, and `show radius statistics` isolates the failure boundary immediately. Incrementing `Socket Timeouts` or `Failed Connects` indicates a routing, VRF, firewall, or source-interface issue (`ERROR`), whereas incrementing `Total Packets Recv` with an authentication rejection shows the server replied with `FAIL` due to bad credentials or a mismatched shared key.',
          ],
          sequence: [
            {
              label: 'Inspect AAA Server Counters',
              detail: 'Run `show aaa servers` and `show tacacs` (or `show radius statistics`) to inspect `Socket Opens`, `Socket Timeouts`, `Failed Connects`, and `Total Packets Recv` (Parts 3–5).',
            },
            {
              label: 'Probe With test aaa new-code',
              detail: 'Execute `test aaa group <GROUP> <USER> <PW> new-code` to validate reachability, shared secret, and server reply without triggering `local` fallback (Part 2 and Part 5).',
            },
            {
              label: 'Verify VRF & Source Binding',
              detail: 'Confirm `ip vrf forwarding <VRF>` and `ip tacacs source-interface` inside `aaa group server`, and verify L3 path reachability with `ping vrf <VRF> <server>` (Part 5).',
            },
            {
              label: 'Capture Conditional AAA Debugs',
              detail: 'Enable `debug aaa authentication` and `debug tacacs` (or `debug radius`) during a single test login to trace exact `ERROR` vs. `FAIL` state transitions (Part 2).',
            },
          ],
          comparisonTable: {
            headers: ['Observed Symptom / Counter', 'AAA Outcome', 'Probable Root Cause', 'Reference'],
            rows: [
              ['`Socket Timeouts` / `Failed Connects` rising; falls back to `local`', '`ERROR`', 'Missing `ip vrf forwarding`, wrong source interface, firewall blocking TCP `49`/UDP `1812`, or server offline', 'Part 2 & Part 5'],
              ['`Total Packets Recv` rising; rejects immediately without `local` fallback', '`FAIL`', 'Invalid username/password or shared `key` mismatch returning `FAIL` / `Access-Reject`', 'Part 2, Part 3 & Part 4'],
              ['5-second pause per login or command during primary outage', '`ERROR` retry delay', '`deadtime` omitted from `aaa group server`, forcing sequential primary timeouts', 'Part 5'],
              ['Intermittent TACACS+ stalls across stateful firewall', 'Stale TCP `49` socket', 'Firewall aged out idle `single-connection` TCP session without sending TCP RST', 'Part 3'],
            ],
          },
          keyTakeaways: [
            '`test aaa group <grp> <user> <pw> new-code` validates server reachability and shared keys without falling back to `local`.',
            '`Socket Timeouts` point to VRF, source-interface, or firewall blocks (`ERROR`), whereas clean server denials produce `FAIL`.',
            'Inspect `show aaa servers` and `show tacacs` before modifying authentication method lists.',
          ],
        },
        {
          id: 'device-access-aaa-s6-l2',
          heading: 'Troubleshooting Authorization, Parser Views & VTY Access',
          summary:
            'Diagnose missing VTY method-list bindings, config-commands gaps, Role-Based CLI view errors, and VRF access-class SSH drops.',
          content: [
            'When authentication succeeds yet operators receive `Command authorization failed` or cannot establish an SSH socket at all, inspect `show run | section line|aaa|parser`. Most post-login and pre-login access failures trace back to missing line bindings, omitted authorization fallback keywords, or missing `vrf-also`.',
            'If privilege-15 commands fail while TACACS+ is reachable, confirm the named list is actually applied under `line vty` (`authorization commands 15 <LIST>`), and verify `aaa authorization config-commands` is enabled when sub-commands inside `configure terminal` bypass checks. If commands fail only during a TACACS+ outage after `local` login, verify `if-authenticated` or `local` appears in both EXEC and command authorization lists.',
            'When SSH drops immediately (`Connection refused`) before any login prompt, check `transport input ssh` and whether `access-class <ACL> in` requires `vrf-also` for management VRF ingress. For Role-Based CLI errors, verify `enable view` entered the `root` view first, ensure `superview` blocks avoid direct `commands` lines, and confirm `cli-view-name` is pushed alongside or instead of bare `priv-lvl=15`.',
          ],
          callout: {
            type: 'best-practice',
            title: 'Separate Pre-Auth VTY Refusals From Post-Auth AAA Failures',
            body: 'Immediate `Connection refused` prior to an SSH prompt indicates a VTY `access-class` (missing `vrf-also`), `transport input`, or Control Plane Policing (CoPP) block; reaching the prompt and getting rejected points to AAA authentication, shared keys, or command authorization bindings.',
          },
          keyTakeaways: [
            'Confirm named `authorization commands 15 <LIST>` bindings under `line vty` and `aaa authorization config-commands` for config sub-modes.',
            'Append `if-authenticated` or `local` to EXEC and command authorization lists so `local` fallback sessions stay usable.',
            'Check `vrf-also` on VTY `access-class` whenever pings succeed inside a management VRF yet SSH connections fail.',
          ],
        },
      ],
      edgeCases: [
        {
          title: 'Server Fail or Shared-Secret Mismatch Never Falls Back to local',
          triggerCondition: 'Reachable TACACS+/RADIUS server returns `FAIL` (`Access-Reject`) for invalid credentials or a mismatched shared key.',
          behavior:
            'Because the server responded cleanly rather than timing out, IOS-XE halts method-list evaluation immediately and denies login without checking `local` (see Part 2).',
          remediation:
            'Run `test aaa group <grp> <user> <pw> new-code` and verify shared `key` entries under `tacacs server` or `radius server` and Cisco ISE.',
          relatedProtocol: 'AAA (Part 2)',
        },
        {
          title: 'TACACS+ Outage Locks Out Privilege-15 Commands Without if-authenticated',
          triggerCondition: 'Operator logs in via `local` authentication fallback during a server outage while `aaa authorization commands 15` omits `if-authenticated` and `local`.',
          behavior:
            'Login succeeds into EXEC mode, then every privilege-15 command fails with `Command authorization failed` because authorization still requires the unreachable server group (see Part 2).',
          remediation:
            'Append `if-authenticated` (or `local if-authenticated`) to both `aaa authorization exec` and `aaa authorization commands 15` lists.',
          relatedProtocol: 'TACACS+ (Part 2)',
        },
        {
          title: 'Unbound Named Method Lists or Missing aaa authorization config-commands',
          triggerCondition: 'Named list `CMD_15` is defined globally without `authorization commands 15 CMD_15` under `line vty`, or `aaa authorization config-commands` is omitted.',
          behavior:
            'Unbound named lists remain completely inactive (or lines fall back to `default`), and sub-commands inside `configure terminal` execute without TACACS+ verification (see Part 2 and Part 3).',
          remediation:
            'Bind named lists explicitly under `line con 0` / `line vty 0 15`, and add global `aaa authorization config-commands` plus `aaa accounting commands 15 ... start-stop`.',
          relatedProtocol: 'AAA (Part 2 & Part 3)',
        },
        {
          title: 'Out-of-Band Management VRF AAA Timeouts',
          triggerCondition: 'TACACS+ or RADIUS server resides in `vrf MGMT`, while `aaa group server` lacks `ip vrf forwarding MGMT` or `source-interface`.',
          behavior:
            'IOS-XE dispatches AAA packets through the Global Routing Table with an unexpected egress IP, causing `ERROR` timeouts or ISE NAS-IP rejections (see Part 5).',
          remediation:
            'Configure both `ip vrf forwarding <VRF>` and `ip tacacs source-interface <INTF>` (or `ip radius source-interface`) inside `aaa group server`.',
          relatedProtocol: 'VRF (Part 5)',
        },
        {
          title: 'VTY access-class Missing vrf-also (or Broad Permit Exposing Overlapping VRFs)',
          triggerCondition: 'Management SSH enters via a VRF interface while `line vty` uses `access-class <ACL> in` without `vrf-also`, or uses `vrf-also` with `permit 10.0.0.0 0.255.255.255`.',
          behavior:
            'Without `vrf-also`, VTY lines reject every non-global VRF SSH session (`Connection refused`); with an overly broad RFC 1918 ACL and `vrf-also`, overlapping tenant VRFs can reach SSH (see Part 5).',
          remediation:
            'Append `vrf-also` (`access-class <ACL> in vrf-also`) and narrow the ACL strictly to authorized management jump-host subnets.',
          relatedProtocol: 'VRF / VTY (Part 5)',
        },
        {
          title: 'Parser View Rejected Outside root View or Inside superview',
          triggerCondition: 'Engineer runs `parser view` directly from privilege `15` without `enable view`, adds `commands` inside a `superview`, or receives `priv-lvl=15` without `cli-view-name`.',
          behavior:
            'IOS-XE rejects `parser view` outside `root` view and rejects direct `commands` lines in a `superview`; bare `priv-lvl=15` overrides Role-Based CLI limits (see Part 1 and Part 3).',
          remediation:
            'Authenticate via `enable view` with `enable secret`, place `commands` only in standard views referenced by `view <name>` inside a `superview`, and return `cli-view-name=<VIEW>` from TACACS+.',
          relatedProtocol: 'Role-Based CLI (Part 1 & Part 3)',
        },
        {
          title: 'TACACS+ single-connection Stale Sockets & Missing deadtime Delays',
          triggerCondition: 'A firewall expires idle TCP port `49` state while `single-connection` is active, or `deadtime` is omitted on a multi-server group.',
          behavior:
            'Stale `single-connection` sockets stall AAA transactions until TCP reset/timeout, and missing `deadtime` forces every request to wait `5` seconds per dead server (see Part 3 and Part 5).',
          remediation:
            'Configure `deadtime 15` under `aaa group server tacacs+` and disable `single-connection` if stateful firewalls drop idle TCP `49` sessions.',
          relatedProtocol: 'TACACS+ (Part 3 & Part 5)',
        },
      ],
      keyTakeaways: [
        'Use `test aaa group <grp> <user> <pw> new-code`, `show aaa servers`, and `show tacacs` to separate `ERROR` timeouts from `FAIL` credential or secret rejections.',
        'Check named VTY line bindings, `aaa authorization config-commands`, and `if-authenticated` fallback whenever authorized commands fail.',
        'Out-of-band VRF management requires both `ip vrf forwarding` + `source-interface` inside `aaa group server` and `vrf-also` on VTY `access-class`.',
        'Use `enable view` before configuring parser views, keep `commands` out of `superview` blocks, and configure `deadtime` on server groups.',
      ],
    },
  ],
  cliCommands: [
    {
      id: 'aaa-tacacs-config',
      title: 'Modern TACACS+ Server Group & AAA Method Lists',
      mode: 'Global Config',
      syntax:
        'aaa new-model\ntacacs server <NAME>\n address ipv4 <IP>\n key <SECRET>\naaa group server tacacs+ <GROUP>\n server name <NAME>\n ip tacacs source-interface <INTF>',
      purpose:
        'Configures resilient TACACS+ authentication, exec authorization, command authorization, and accounting with local fallback.',
      exampleConfig: `username netops algorithm-type scrypt secret C1sc0NetOps!
enable algorithm-type scrypt secret R00tEn4ble!

aaa new-model
tacacs server ISE-PSN1
 address ipv4 10.255.10.11
 key 6 Jf9sK2mP8xQ4
 timeout 3
 single-connection
tacacs server ISE-PSN2
 address ipv4 10.255.10.12
 key 6 Jf9sK2mP8xQ4
 timeout 3

aaa group server tacacs+ ISE_TACACS
 server name ISE-PSN1
 server name ISE-PSN2
 ip vrf forwarding MGMT
 ip tacacs source-interface GigabitEthernet0/0
 deadtime 15

aaa authentication login VTY_AUTH group ISE_TACACS local
aaa authentication login CON_AUTH local
aaa authorization exec VTY_EXEC group ISE_TACACS local if-authenticated
aaa authorization commands 15 VTY_CMD15 group ISE_TACACS if-authenticated
aaa accounting exec default start-stop group ISE_TACACS
aaa accounting commands 15 default start-stop group ISE_TACACS

line con 0
 login authentication CON_AUTH
line vty 0 15
 access-class MGMT_VTY_IN in vrf-also
 login authentication VTY_AUTH
 authorization exec VTY_EXEC
 authorization commands 15 VTY_CMD15
 transport input ssh`,
      sampleOutput: `R1# show tacacs
Tacacs+ Server - private: ISE-PSN1
Socket opens:             14
Socket closes:            13
Socket aborts:             0
Socket errors:             0
Socket Timeouts:           0
Failed Connects:           0
Total Packets Sent:       42
Total Packets Recv:       42`,
      annotations: [
        { token: 'single-connection', explanation: 'Reuses a single TCP port 49 socket for multiple AAA exchanges instead of opening/closing per packet.' },
        { token: 'ip vrf forwarding MGMT', explanation: 'Routes TACACS+ probes through the MGMT VRF routing table rather than the global table.' },
        { token: 'deadtime 15', explanation: 'Skips an unresponsive TACACS+ server for 15 minutes before retrying it.' },
        { token: 'if-authenticated', explanation: 'Permits authorization when the user passed authentication locally during TACACS+ outage.' },
        { token: 'vrf-also', explanation: 'Allows VTY `access-class` to match incoming connections arriving over non-global VRF interfaces.' },
      ],
    },
    {
      id: 'parser-view-config',
      title: 'Role-Based CLI Parser View & Superview',
      mode: 'Global Config',
      syntax:
        'parser view <VIEW_NAME>\n secret <PASSWORD>\n commands <MODE> {include | include-exclusive | exclude} <CMD>',
      purpose:
        'Restricts NOC/Tier-1 operators to read-only BGP and interface diagnostics without granting global privilege 15.',
      exampleConfig: `parser view BGP_READONLY
 secret C1sc0View1!
 commands exec include show ip bgp
 commands exec include show bgp
 commands exec include show ip route
 commands exec include ping
 commands exec exclude all show running-config

parser view IFACE_READONLY
 secret C1sc0View2!
 commands exec include show interfaces
 commands exec include show ip interface brief

parser view NOC_SUPERVIEW superview
 secret N0cSuper!
 view BGP_READONLY
 view IFACE_READONLY`,
      sampleOutput: `R1# enable view NOC_SUPERVIEW
Password:
R1# show parser view
Current view is 'NOC_SUPERVIEW'`,
      annotations: [
        { token: 'parser view BGP_READONLY', explanation: 'Creates a custom CLI parser view scoped to specific EXEC commands.' },
        { token: 'commands exec include', explanation: 'Whitelists matching EXEC-mode commands and all their sub-keywords.' },
        { token: 'superview', explanation: 'Aggregates multiple existing parser views into a combined role without duplicating commands.' },
      ],
    },
    {
      id: 'test-aaa-verify',
      title: 'Live AAA Server Verification (`test aaa`)',
      mode: 'Privileged EXEC',
      syntax: 'test aaa group <GROUP_NAME> <USERNAME> <PASSWORD> {legacy | new-code}',
      purpose:
        'Tests reachability, shared secret validity, and authentication response directly against a TACACS+ or RADIUS group without logging out.',
      exampleConfig: `R1# test aaa group ISE_TACACS netops C1sc0Test! new-code`,
      sampleOutput: `User successfully authenticated

USER ATTRIBUTES

username             0   "netops"
reply-message        0   "Login succeeded via ISE-PSN1"`,
      annotations: [
        { token: 'group ISE_TACACS', explanation: 'Targets the named AAA server group rather than bypassing to `local`.' },
        { token: 'new-code', explanation: 'Uses the modern IOS-XE AAA test engine (preferred over deprecated `legacy`).' },
      ],
    },
  ],
  interactions: [
    {
      targetTopicId: 'device-management',
      targetTitle: 'Device Management: SSH, SNMPv3 & Syslog',
      relationship: 'secures',
      explanation:
        'SSHv2 provides encrypted transport on VTY lines, while AAA method lists authenticate the SSH session user and authorize every CLI command executed inside the SSH tunnel.',
      examScenario:
        'SSH connections succeed up to the password prompt and then disconnect, or TACACS+ packets leave from the wrong interface; requires verifying `ip ssh`, VTY `login authentication`, and `ip tacacs source-interface`.',
    },
    {
      targetTopicId: 'vrf-lite',
      targetTitle: 'VRF-Lite Architecture & Routing Isolation',
      relationship: 'depends-on',
      explanation:
        'Out-of-band management networks commonly isolate Loopback/Mgmt interfaces inside a dedicated MGMT VRF, requiring both `ip vrf forwarding` inside the AAA server group and `vrf-also` on the VTY `access-class`.',
      examScenario:
        'An operator moves GigabitEthernet0/0 into `vrf MGMT`, breaking both TACACS+ reachability and inbound SSH access until VRF-aware AAA and `vrf-also` are configured.',
    },
    {
      targetTopicId: 'router-security-copp-urpf',
      targetTitle: 'Router Security: uRPF, CoPP & ACLs',
      relationship: 'interacts-with',
      explanation:
        'CoPP classifies SSH and TACACS+ traffic destined for the router control plane; an overly aggressive CoPP rate-limit or missing TACACS+ permit in the management class can starve AAA logins.',
      examScenario:
        'TACACS+ authentication times out intermittently during a traffic flood because TCP 49 return packets hit the CoPP `class-default` drop policer.',
    },
  ],
  labGuide: {
    title: 'Hardening IOS-XE Device Access with TACACS+, Fallback & Parser Views',
    estimatedMinutes: 35,
    difficulty: 'Exam-Critical',
    topologyPresetId: 'enarsi-sec-services',
    objectives: [
      'Configure modern `tacacs server` entries inside an `aaa group server tacacs+` bound to a VRF management interface.',
      'Apply named AAA authentication, exec authorization, and command authorization method lists with safe local fallback.',
      'Restrict VTY SSH ingress using an extended ACL with `vrf-also` and validate a read-only Role-Based CLI view.',
    ],
    devices: [
      { name: 'R1', role: 'Edge Router (AAA Client)', platform: 'Cisco C8000v / IOS-XE 17.x', interfaces: ['Gi0/0 (MGMT VRF)', 'Gi1', 'Lo0'] },
      { name: 'ISE-1', role: 'TACACS+ / RADIUS Server', platform: 'AAA Appliance', interfaces: ['eth0 (10.255.10.11/24)'] },
      { name: 'ADMIN-PC', role: 'Management Workstation', platform: 'Linux / SSH Client', interfaces: ['eth0 (10.255.10.50/24)'] },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Define Local Fallback & TACACS+ Server Group',
        instruction:
          'Create an scrypt local fallback user `netops`, enable `aaa new-model`, define `ISE-PSN1` under `tacacs server`, and bind it to `aaa group server tacacs+ ISE_TACACS` using `vrf MGMT` and `Gi0/0`.',
        cliHint: 'tacacs server ISE-PSN1 -> address ipv4 10.255.10.11 -> key ...',
        verificationCommand: 'show aaa servers',
        expectedResult: 'TACACS+ server ISE-PSN1 (10.255.10.11:49) displays UP/active counters under group ISE_TACACS.',
      },
      {
        stepNumber: 2,
        title: 'Apply Named Method Lists & VTY ACL',
        instruction:
          'Configure `VTY_AUTH` (group ISE_TACACS local), `VTY_EXEC` (group ISE_TACACS local if-authenticated), and attach `access-class MGMT_VTY_IN in vrf-also` to `line vty 0 15` with `transport input ssh`.',
        cliHint: 'line vty 0 15 -> access-class MGMT_VTY_IN in vrf-also',
        verificationCommand: 'show run | section line vty|aaa',
        expectedResult: 'VTY lines reference `VTY_AUTH`, `VTY_EXEC`, `transport input ssh`, and `vrf-also`.',
      },
      {
        stepNumber: 3,
        title: 'Test AAA Reachability & Fallback',
        instruction:
          'Execute `test aaa group ISE_TACACS` from R1, then simulate a TACACS+ outage (shut down ISE-1 or block TCP 49) and verify `netops` can still SSH in via `local` fallback.',
        cliHint: 'test aaa group ISE_TACACS netops <pw> new-code',
        verificationCommand: 'show tacacs',
        expectedResult: 'First test returns `User successfully authenticated`; during outage, `Socket Timeouts` increments and local SSH login succeeds.',
      },
      {
        stepNumber: 4,
        title: 'Validate Role-Based CLI View',
        instruction:
          'Enter `enable view root`, verify `NOC_SUPERVIEW`, and switch to `enable view NOC_SUPERVIEW` to confirm `show ip bgp` works while `configure terminal` is rejected.',
        verificationCommand: 'show parser view',
        expectedResult: 'Output confirms `Current view is \'NOC_SUPERVIEW\'` and disallowed commands return `% Invalid input`.',
      },
    ],
    troubleshootingChallenges: [
      {
        symptom: 'All SSH sessions to R1 Gi0/0 (10.255.10.1) are immediately refused with Connection Refused, even though `ADMIN-PC` can ping Gi0/0 inside `vrf MGMT`.',
        rootCause: 'The VTY `access-class MGMT_VTY_IN in` lacks the `vrf-also` keyword, causing IOS-XE to reject all VTY connections arriving via non-global VRFs.',
        fix: 'Configure `access-class MGMT_VTY_IN in vrf-also` under `line vty 0 15`.',
      },
      {
        symptom: 'During a TACACS+ server outage, `netops` authenticates with the local password, receives an EXEC prompt, but every command returns `Command authorization failed`.',
        rootCause: 'The `aaa authorization commands 15` list specifies `group ISE_TACACS` without `local` or `if-authenticated` fallback.',
        fix: 'Append `if-authenticated` (or `local if-authenticated`) to the command authorization method list: `aaa authorization commands 15 VTY_CMD15 group ISE_TACACS if-authenticated`.',
      },
    ],
  },
};
