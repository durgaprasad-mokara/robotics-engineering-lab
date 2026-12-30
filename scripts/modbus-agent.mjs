#!/usr/bin/env node
/**
 * Optional Local Windows Modbus Agent (Fallback for browsers without Web Serial API).
 * Must be started explicitly by the user:
 *   node scripts/modbus-agent.mjs
 *
 * Security:
 * - Binds strictly to 127.0.0.1 (localhost only)
 * - Requires the generated Bearer token shown on startup
 * - Logs all connections and transactions
 */
import crypto from 'node:crypto';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PORT = Number(process.env.MODBUS_AGENT_PORT || 47821);
const TOKEN = process.env.MODBUS_AGENT_TOKEN || crypto.randomBytes(16).toString('hex');

let activeConfig = null;
let serialPortInstance = null;
const logs = [];

function addLog(level, message) {
  const entry = { at: new Date().toISOString(), level, message };
  logs.push(entry);
  if (logs.length > 200) logs.shift();
  console.log(`[${entry.at}] [${level.toUpperCase()}] ${message}`);
}

async function listWindowsPorts() {
  if (process.platform !== 'win32') return [];
  try {
    const { stdout } = await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-Command',
      'Get-CimInstance Win32_SerialPort | Select-Object DeviceID, Description | ConvertTo-Json -Compress',
    ]);
    const trimmed = stdout.trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr.map((p) => ({ path: p.DeviceID, description: p.Description || 'USB Serial Port' }));
  } catch {
    return [];
  }
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${TOKEN}`) {
    sendJson(res, 401, { error: 'Unauthorized. Provide the Bearer token printed by modbus-agent.' });
    return;
  }

  try {
    if (req.method === 'GET' && req.url === '/health') {
      sendJson(res, 200, { ok: true, connected: Boolean(activeConfig), config: activeConfig, logs: logs.slice(-30) });
      return;
    }

    if (req.method === 'GET' && req.url === '/ports') {
      const ports = await listWindowsPorts();
      addLog('info', `Discovered ${ports.length} serial port(s).`);
      sendJson(res, 200, { ports });
      return;
    }

    if (req.method === 'POST' && req.url === '/connect') {
      const body = await readBody(req);
      if (!body.port) {
        sendJson(res, 400, { error: 'Serial port (e.g. COM3) is required.' });
        return;
      }
      // Optional serialport package support when installed locally
      try {
        const { SerialPort } = await import('serialport');
        serialPortInstance = new SerialPort({
          path: body.port,
          baudRate: Number(body.baudRate || 9600),
          dataBits: Number(body.dataBits || 8),
          parity: body.parity || 'even',
          stopBits: Number(body.stopBits || 1),
          autoOpen: false,
        });
        await new Promise((resolve, reject) => serialPortInstance.open((err) => (err ? reject(err) : resolve())));
        activeConfig = body;
        addLog('info', `Opened ${body.port} at ${body.baudRate} baud.`);
        sendJson(res, 200, { ok: true, port: body.port });
      } catch (err) {
        addLog('error', `Connect failed: ${err.message}. Install 'serialport' if using Local Agent on Windows.`);
        sendJson(res, 500, { error: `Could not open ${body.port}: ${err.message}` });
      }
      return;
    }

    if (req.method === 'POST' && req.url === '/disconnect') {
      if (serialPortInstance?.isOpen) {
        await new Promise((resolve) => serialPortInstance.close(() => resolve()));
      }
      serialPortInstance = null;
      activeConfig = null;
      addLog('info', 'Disconnected serial port.');
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === 'POST' && req.url === '/transact') {
      const body = await readBody(req);
      if (!serialPortInstance?.isOpen) {
        sendJson(res, 400, { error: 'No serial port is open.' });
        return;
      }
      const tx = Buffer.from(body.txBytes || []);
      const timeoutMs = Number(body.timeoutMs || 1000);
      const rxBytes = await new Promise((resolve) => {
        const buf = [];
        let timer = null;
        let idleTimer = null;
        const cleanup = () => {
          clearTimeout(timer);
          clearTimeout(idleTimer);
          serialPortInstance.off('data', onData);
        };
        const onData = (chunk) => {
          for (const b of chunk) buf.push(b);
          clearTimeout(idleTimer);
          idleTimer = setTimeout(() => { cleanup(); resolve(buf); }, 35);
        };
        timer = setTimeout(() => { cleanup(); resolve(buf); }, timeoutMs);
        serialPortInstance.on('data', onData);
        serialPortInstance.write(tx);
      });
      addLog('info', `TX(${tx.length}B) -> RX(${rxBytes.length}B)`);
      sendJson(res, 200, { rxBytes });
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    addLog('error', err.message || 'Agent error');
    sendJson(res, 500, { error: err.message || 'Internal agent error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('=======================================================');
  console.log(' Robotics Engineering Lab — Local Windows Modbus Agent ');
  console.log(` URL:   http://127.0.0.1:${PORT}`);
  console.log(` TOKEN: ${TOKEN}`);
  console.log('=======================================================');
});
