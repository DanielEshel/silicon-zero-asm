# Certopology GNS3 Console Bridge

A zero-dependency Node.js (`>= 18`) WebSocket-to-Telnet bridge that lets the Certopology web UI connect directly to local GNS3 router Telnet consoles (`5000+`) for live CLI interaction and automated `show running-config` ingestion.

## Why This Bridge Exists

Browsers cannot open raw TCP/Telnet sockets directly (`net.Socket`). GNS3 exposes router consoles over plain TCP Telnet (for example, `127.0.0.1:5000`). This lightweight local sidecar translates between:

1. **Browser WebSocket (`RFC 6455`)** on `ws://127.0.0.1:3099`
2. **GNS3 Router Telnet TCP** on `<console_host>:<console_port>`

It implements the RFC 6455 handshake, frame encoder/decoder, and Telnet `IAC` option negotiation using only Node.js built-ins (`node:http`, `node:net`, `node:crypto`, `node:url`) — **no `npm install` required**.

---

## Quick Start

From the repository root:

```bash
node bridge/gns3-console-bridge.mjs
```

Expected output:

```text
[Certopology GNS3 Console Bridge] listening on ws://127.0.0.1:3099
[Certopology GNS3 Console Bridge] HTTP endpoints: GET /health, GET /running-config?host=127.0.0.1&port=5000
```

### Configuration (Optional Environment Variables)

| Variable | Default | Description |
| --- | --- | --- |
| `BRIDGE_HOST` | `127.0.0.1` | Interface the bridge binds to (`127.0.0.1` keeps it local-only) |
| `BRIDGE_PORT` | `3099` | Port for WebSocket and HTTP requests |

Example on a custom port:

```bash
BRIDGE_PORT=3100 node bridge/gns3-console-bridge.mjs
```

---

## Architecture & Endpoints

```text
Certopology UI (Browser)
   ├── Next.js /api/gns3/*  ──HTTP──▶ GNS3 Server (:3080)  [Projects, Nodes, Links]
   ├── ws://localhost:3099  ──WS───▶ gns3-console-bridge.mjs ──TCP/Telnet──▶ Router (:5000)
   └── GET /running-config  ──HTTP─▶ gns3-console-bridge.mjs ──TCP/Telnet──▶ show running-config
```

### 1. Interactive Terminal WebSocket

Connect to:

```text
ws://localhost:3099?host=127.0.0.1&port=5000
```

- Strips Telnet `IAC` (`0xFF`) control sequences and negotiates `Suppress-Go-Ahead` / `Echo` automatically so Cisco IOS/IOS-XE prompts do not stall.
- Forwards keystrokes and CLI output bidirectionally in real time.

### 2. Fetch `show running-config` (HTTP or WebSocket)

**HTTP:**

```bash
curl "http://127.0.0.1:3099/running-config?host=127.0.0.1&port=5000"
```

Returns JSON:

```json
{
  "ok": true,
  "host": "127.0.0.1",
  "port": 5000,
  "runningConfig": "hostname R1\n..."
}
```

**WebSocket one-shot mode:**

```text
ws://localhost:3099?host=127.0.0.1&port=5000&action=running-config
```

Or send `{"type":"fetch_running_config"}` over an active interactive console WebSocket session. The bridge automatically sends `terminal length 0` and `show running-config`, waits for the prompt, cleans the output, and returns the config so Certopology's `parseIosRunningConfig()` can parse interfaces, VRFs, OSPF/EIGRP/BGP/MPLS state, and warnings.

### 3. Health Check

```bash
curl http://127.0.0.1:3099/health
```

---

## Security Notes

- **Localhost binding by default:** `BRIDGE_HOST` defaults to `127.0.0.1` so the bridge is not exposed on external network interfaces.
- **SSRF / Host Allowlist:** Target `host` parameters are strictly validated to permit only `localhost`, `127.0.0.1`, `::1`, and private RFC1918 IPv4 ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`). Public IPs and external domains are rejected with `403`/`400`.
- **Plaintext Telnet caveat:** GNS3 console ports use unencrypted Telnet by default; run this bridge only on your local workstation or a trusted lab subnet.
