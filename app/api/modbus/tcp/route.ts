import 'server-only';
import net from 'node:net';
import { z } from 'zod';

export const runtime = 'nodejs';

const Body = z.object({
  host: z.string().min(1).max(255),
  port: z.number().int().min(1).max(65535).default(502),
  timeoutMs: z.number().int().min(100).max(10000).default(1500),
  txBytes: z.array(z.number().int().min(0).max(255)).min(8).max(260),
});

function isAllowedIndustrialHost(host: string): boolean {
  const h = host.trim().toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
  // RFC 1918 private LAN ranges only (do not expose public internet Modbus proxies)
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  const m172 = h.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return process.env.ALLOW_PUBLIC_MODBUS_TCP === 'true';
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) {
    return Response.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: 'Invalid Modbus TCP request payload.' }, { status: 400 });
  }

  const { host, port, timeoutMs, txBytes } = parsed.data;
  if (!isAllowedIndustrialHost(host)) {
    return Response.json(
      { error: 'For OT security, Modbus TCP bridge only connects to localhost or RFC 1918 private LAN addresses (10.x, 172.16-31.x, 192.168.x).' },
      { status: 403 },
    );
  }

  try {
    const rxBytes = await new Promise<number[]>((resolve, reject) => {
      const socket = new net.Socket();
      const chunks: Buffer[] = [];
      let settled = false;

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        if (err) reject(err);
        else resolve(Array.from(Buffer.concat(chunks)));
      };

      socket.setTimeout(timeoutMs);
      socket.on('timeout', () => finish(new Error(`Modbus TCP timeout after ${timeoutMs} ms`)));
      socket.on('error', (err) => finish(err));

      socket.on('data', (chunk) => {
        chunks.push(chunk);
        const total = Buffer.concat(chunks);
        if (total.length >= 6) {
          const mbapLen = total.readUInt16BE(4);
          if (total.length >= 6 + mbapLen) finish();
        }
      });

      socket.connect(port, host, () => {
        socket.write(Buffer.from(txBytes));
      });
    });

    return Response.json({ rxBytes });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Modbus TCP connection failed.' },
      { status: 502 },
    );
  }
}
