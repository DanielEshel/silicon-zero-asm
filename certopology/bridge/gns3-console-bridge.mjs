#!/usr/bin/env node
/**
 * Certopology Local GNS3 Telnet-to-WebSocket Console Bridge
 * Zero-dependency Node.js (>=18) RFC 6455 WebSocket + HTTP bridge.
 *
 * Usage:
 *   node bridge/gns3-console-bridge.mjs
 *
 * Environment variables:
 *   BRIDGE_HOST  Bind address (default: 127.0.0.1)
 *   BRIDGE_PORT  Listen port  (default: 3099)
 */

import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import { URL } from 'node:url';

const BRIDGE_HOST = process.env.BRIDGE_HOST || '127.0.0.1';
const BRIDGE_PORT = Number(process.env.BRIDGE_PORT || 3099);
const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const TELNET_IAC = 255;
const TELNET_DONT = 254;
const TELNET_DO = 253;
const TELNET_WONT = 252;
const TELNET_WILL = 251;
const TELNET_SB = 250;
const TELNET_SE = 240;

const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

/**
 * Restrict target console hosts to localhost and RFC1918 private networks.
 */
function isAllowedTargetHost(rawHost) {
  const host = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || host.includes('@') || host.includes('/') || host.includes('\\')) {
    return false;
  }
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    return true;
  }
  const m = host.match(IPV4_REGEX);
  if (!m) return false;
  const octets = m.slice(1).map(Number);
  if (octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) return false;
  const [a, b] = octets;
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a === 127
  );
}

function parseTargetParams(urlObj) {
  const host = (urlObj.searchParams.get('host') || '127.0.0.1').trim();
  const rawPort = urlObj.searchParams.get('port') || '5000';
  const port = Number(rawPort);
  const action = urlObj.searchParams.get('action') || 'console';

  if (!isAllowedTargetHost(host)) {
    return { ok: false, error: `Disallowed target host: ${host}` };
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: `Invalid target port: ${rawPort}` };
  }
  return { ok: true, host, port, action };
}

/**
 * Encodes a single RFC 6455 WebSocket frame (unmasked, server -> client).
 */
function encodeWsFrame(opcode, payload) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
  const len = data.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len <= 0xffff) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, data]);
}

/**
 * Stateful RFC 6455 frame parser supporting fragmented messages and TCP chunking.
 */
function createWsFrameDecoder(onMessage, onControl) {
  let buffer = Buffer.alloc(0);
  let fragOpcode = null;
  let fragChunks = [];

  return (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length >= 2) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < offset + 2) return;
        payloadLen = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (payloadLen === 127) {
        if (buffer.length < offset + 8) return;
        const bigLen = buffer.readBigUInt64BE(offset);
        if (bigLen > BigInt(16 * 1024 * 1024)) {
          throw new Error('WebSocket frame exceeds 16 MiB limit');
        }
        payloadLen = Number(bigLen);
        offset += 8;
      }

      const maskLen = masked ? 4 : 0;
      if (buffer.length < offset + maskLen + payloadLen) return;

      let maskKey = null;
      if (masked) {
        maskKey = buffer.subarray(offset, offset + 4);
        offset += 4;
      }

      const payload = Buffer.from(buffer.subarray(offset, offset + payloadLen));
      buffer = buffer.subarray(offset + payloadLen);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i += 1) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      // Control frames (0x8 close, 0x9 ping, 0xA pong)
      if (opcode >= 0x8) {
        onControl(opcode, payload);
        continue;
      }

      if (opcode !== 0x0) {
        fragOpcode = opcode;
        fragChunks = [payload];
      } else {
        fragChunks.push(payload);
      }

      if (fin) {
        const full = Buffer.concat(fragChunks);
        const resolvedOpcode = fragOpcode ?? 0x1;
        fragOpcode = null;
        fragChunks = [];
        onMessage(resolvedOpcode, full);
      }
    }
  };
}

/**
 * Stateful Telnet IAC parser: negotiates basic options cleanly and strips IAC bytes.
 */
function createTelnetStripper(tcpSocket) {
  let state = 'DATA';
  let iacCmd = 0;

  return (chunk) => {
    const out = [];

    for (let i = 0; i < chunk.length; i += 1) {
      const byte = chunk[i];

      if (state === 'DATA') {
        if (byte === TELNET_IAC) {
          state = 'IAC';
        } else {
          out.push(byte);
        }
      } else if (state === 'IAC') {
        if (byte === TELNET_IAC) {
          out.push(TELNET_IAC);
          state = 'DATA';
        } else if (
          byte === TELNET_WILL ||
          byte === TELNET_WONT ||
          byte === TELNET_DO ||
          byte === TELNET_DONT
        ) {
          iacCmd = byte;
          state = 'OPT';
        } else if (byte === TELNET_SB) {
          state = 'SB';
        } else {
          state = 'DATA';
        }
      } else if (state === 'OPT') {
        // Respond conservatively to Telnet option negotiation so IOS console proceeds
        if (iacCmd === TELNET_DO) {
          // Agree to Suppress-Go-Ahead (3); refuse others
          const reply = byte === 3 ? TELNET_WILL : TELNET_WONT;
          tcpSocket.write(Buffer.from([TELNET_IAC, reply, byte]));
        } else if (iacCmd === TELNET_WILL) {
          // Accept Echo (1) and Suppress-Go-Ahead (3) from server
          const reply = byte === 1 || byte === 3 ? TELNET_DO : TELNET_DONT;
          tcpSocket.write(Buffer.from([TELNET_IAC, reply, byte]));
        }
        state = 'DATA';
      } else if (state === 'SB') {
        if (byte === TELNET_IAC) {
          state = 'SB_IAC';
        }
      } else if (state === 'SB_IAC') {
        if (byte === TELNET_SE) {
          state = 'DATA';
        } else if (byte !== TELNET_IAC) {
          state = 'SB';
        }
      }
    }

    return Buffer.from(out);
  };
}

/**
 * Connects to a GNS3 Telnet console, disables paging, runs `show running-config`,
 * and returns the extracted IOS-XE configuration text.
 */
function fetchRunningConfigFromConsole(host, port, timeoutMs = 9000) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    const stripTelnet = createTelnetStripper(socket);
    let captured = '';
    let phase = 'WAKE';
    let settled = false;
    let idleTimer = null;

    const finish = (err, text) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      clearTimeout(idleTimer);
      socket.destroy();
      if (err) reject(err);
      else resolve(text);
    };

    const hardTimer = setTimeout(() => {
      if (captured.includes('hostname ') || captured.includes('interface ')) {
        finish(null, cleanRunningConfigOutput(captured));
      } else {
        finish(new Error(`Timed out reading running-config from ${host}:${port}`));
      }
    }, timeoutMs);

    const scheduleIdleCheck = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (phase === 'COLLECT' && /\n[^\r\n]{1,48}[>#]\s*$/.test(captured)) {
          finish(null, cleanRunningConfigOutput(captured));
        }
      }, 450);
    };

    socket.on('connect', () => {
      socket.write('\r\n');
      setTimeout(() => {
        if (!settled && phase === 'WAKE') {
          phase = 'NO_PAGING';
          socket.write('terminal length 0\r\n');
          setTimeout(() => {
            if (!settled) {
              phase = 'COLLECT';
              captured = '';
              socket.write('show running-config\r\n');
            }
          }, 300);
        }
      }, 350);
    });

    socket.on('data', (chunk) => {
      const clean = stripTelnet(chunk).toString('utf8');
      if (!clean) return;

      if (phase === 'COLLECT') {
        captured += clean;
        // Handle unexpected --More-- prompt just in case
        if (captured.endsWith('--More-- ') || captured.endsWith('--More--')) {
          socket.write(' ');
        }
        // Check for end-of-config followed by EXEC prompt
        if (/\nend\r?\n[^\r\n]{1,48}[>#]\s*$/.test(captured)) {
          finish(null, cleanRunningConfigOutput(captured));
          return;
        }
        scheduleIdleCheck();
      }
    });

    socket.on('error', (err) => finish(err));
    socket.on('close', () => {
      if (!settled) {
        if (captured.trim()) {
          finish(null, cleanRunningConfigOutput(captured));
        } else {
          finish(new Error(`Console socket closed by ${host}:${port}`));
        }
      }
    });
  });
}

function cleanRunningConfigOutput(raw) {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/ --More--\s*\x08+/g, '');
  const lines = normalized.split('\n');

  // Drop echoed command & "Building configuration..." header before first '!' or 'version'/'hostname'
  let startIdx = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const t = lines[i].trim();
    if (t === '!' || /^version\s+/i.test(t) || /^hostname\s+/i.test(t)) {
      startIdx = i;
      break;
    }
  }

  // Drop trailing router prompt line
  let endIdx = lines.length;
  for (let i = lines.length - 1; i >= startIdx; i -= 1) {
    const t = lines[i].trim();
    if (!t) continue;
    if (/^[a-zA-Z0-9._-]{1,48}[>#]$/.test(t)) {
      endIdx = i;
      break;
    }
    if (t === 'end') {
      endIdx = i + 1;
      break;
    }
  }

  return lines.slice(startIdx, endIdx).join('\n').trim();
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${BRIDGE_HOST}:${BRIDGE_PORT}`);

  if (reqUrl.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'certopology-gns3-console-bridge',
        host: BRIDGE_HOST,
        port: BRIDGE_PORT,
      })
    );
    return;
  }

  if (reqUrl.pathname === '/running-config') {
    const target = parseTargetParams(reqUrl);
    if (!target.ok) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: target.error }));
      return;
    }

    try {
      const runningConfig = await fetchRunningConfigFromConsole(
        target.host,
        target.port
      );
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          host: target.host,
          port: target.port,
          runningConfig,
        })
      );
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          host: target.host,
          port: target.port,
          error: err instanceof Error ? err.message : 'Failed to fetch config',
        })
      );
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      ok: false,
      error: 'Not found. Connect via WebSocket or GET /health or /running-config.',
    })
  );
});

server.on('upgrade', (req, clientSocket) => {
  const upgradeHeader = req.headers.upgrade;
  const wsKey = req.headers['sec-websocket-key'];

  if (
    typeof upgradeHeader !== 'string' ||
    upgradeHeader.toLowerCase() !== 'websocket' ||
    typeof wsKey !== 'string'
  ) {
    clientSocket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
    clientSocket.destroy();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${BRIDGE_HOST}:${BRIDGE_PORT}`);
  const target = parseTargetParams(reqUrl);
  if (!target.ok) {
    clientSocket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
    clientSocket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(wsKey + WS_MAGIC_GUID)
    .digest('base64');

  clientSocket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${acceptKey}`,
      '\r\n',
    ].join('\r\n')
  );

  // Mode 1: One-shot running-config pull over WebSocket
  if (target.action === 'running-config') {
    fetchRunningConfigFromConsole(target.host, target.port)
      .then((runningConfig) => {
        clientSocket.write(
          encodeWsFrame(
            0x1,
            JSON.stringify({
              type: 'running-config',
              ok: true,
              host: target.host,
              port: target.port,
              runningConfig,
            })
          )
        );
        clientSocket.write(encodeWsFrame(0x8, Buffer.alloc(0)));
        clientSocket.end();
      })
      .catch((err) => {
        clientSocket.write(
          encodeWsFrame(
            0x1,
            JSON.stringify({
              type: 'running-config',
              ok: false,
              error: err instanceof Error ? err.message : 'Failed to fetch config',
            })
          )
        );
        clientSocket.write(encodeWsFrame(0x8, Buffer.alloc(0)));
        clientSocket.end();
      });
    return;
  }

  // Mode 2: Interactive bidirectional Telnet-to-WebSocket console bridge
  const tcpSocket = net.createConnection({
    host: target.host,
    port: target.port,
  });
  const stripTelnet = createTelnetStripper(tcpSocket);

  const closeBoth = () => {
    if (!tcpSocket.destroyed) tcpSocket.destroy();
    if (!clientSocket.destroyed) clientSocket.destroy();
  };

  tcpSocket.on('connect', () => {
    clientSocket.write(
      encodeWsFrame(
        0x1,
        `\r\n[Certopology Bridge] Connected to ${target.host}:${target.port}\r\n`
      )
    );
  });

  tcpSocket.on('data', (chunk) => {
    const clean = stripTelnet(chunk);
    if (clean.length > 0 && !clientSocket.destroyed) {
      clientSocket.write(encodeWsFrame(0x1, clean));
    }
  });

  tcpSocket.on('error', (err) => {
    if (!clientSocket.destroyed) {
      clientSocket.write(
        encodeWsFrame(0x1, `\r\n[Bridge TCP Error] ${err.message}\r\n`)
      );
      clientSocket.write(encodeWsFrame(0x8, Buffer.alloc(0)));
    }
    closeBoth();
  });

  tcpSocket.on('close', () => {
    if (!clientSocket.destroyed) {
      clientSocket.write(encodeWsFrame(0x8, Buffer.alloc(0)));
    }
    closeBoth();
  });

  const decodeWs = createWsFrameDecoder(
    (opcode, payload) => {
      if (opcode === 0x1 || opcode === 0x2) {
        const text = payload.toString('utf8');
        // Optional JSON control message to fetch running-config mid-session
        if (text.startsWith('{"type":"fetch_running_config"')) {
          fetchRunningConfigFromConsole(target.host, target.port)
            .then((runningConfig) => {
              if (!clientSocket.destroyed) {
                clientSocket.write(
                  encodeWsFrame(
                    0x1,
                    JSON.stringify({
                      type: 'running-config',
                      ok: true,
                      runningConfig,
                    })
                  )
                );
              }
            })
            .catch((err) => {
              if (!clientSocket.destroyed) {
                clientSocket.write(
                  encodeWsFrame(
                    0x1,
                    JSON.stringify({
                      type: 'running-config',
                      ok: false,
                      error: err instanceof Error ? err.message : 'Fetch failed',
                    })
                  )
                );
              }
            });
          return;
        }
        if (!tcpSocket.destroyed) {
          tcpSocket.write(payload);
        }
      }
    },
    (ctrlOpcode, payload) => {
      if (ctrlOpcode === 0x8) {
        if (!clientSocket.destroyed) {
          clientSocket.write(encodeWsFrame(0x8, payload.subarray(0, 2)));
        }
        closeBoth();
      } else if (ctrlOpcode === 0x9) {
        if (!clientSocket.destroyed) {
          clientSocket.write(encodeWsFrame(0xa, payload));
        }
      }
    }
  );

  clientSocket.on('data', (chunk) => {
    try {
      decodeWs(chunk);
    } catch {
      closeBoth();
    }
  });

  clientSocket.on('error', closeBoth);
  clientSocket.on('close', closeBoth);
});

server.listen(BRIDGE_PORT, BRIDGE_HOST, () => {
  console.log(
    `[Certopology GNS3 Console Bridge] listening on ws://${BRIDGE_HOST}:${BRIDGE_PORT}`
  );
  console.log(
    `[Certopology GNS3 Console Bridge] HTTP endpoints: GET /health, GET /running-config?host=127.0.0.1&port=5000`
  );
});
