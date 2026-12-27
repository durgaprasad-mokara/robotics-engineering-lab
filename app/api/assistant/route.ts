import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { AGENT_TOOLS } from '@/engine/agent';

export const runtime = 'nodejs';

const ContentBlock = z.union([
  z.object({ type: z.literal('text'), text: z.string().max(20000) }),
  z.object({ type: z.literal('tool_use'), id: z.string().max(200), name: z.string().max(100), input: z.record(z.string(), z.unknown()) }),
  z.object({ type: z.literal('tool_result'), tool_use_id: z.string().max(200), content: z.string().max(40000), is_error: z.boolean().optional() }),
]);

const Body = z.object({
  system: z.string().max(6000),
  context: z.string().max(40000),
  agent: z.boolean().optional(),
  lang: z.enum(['en', 'te', 'hi']).optional(),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.union([z.string().min(1).max(20000), z.array(ContentBlock).min(1).max(30)]),
  })).min(1).max(32),
});

const hits = new Map<string, number[]>();
const no = (error: string, status: number) => Response.json({ error }, { status });

export function GET() { return Response.json({ ready: !!process.env.ANTHROPIC_API_KEY }); }

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return no('The assistant is not configured. Add ANTHROPIC_API_KEY to .env.local.', 503);
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return no('This request came from another site.', 403);
  // Per-process limit: enough for local use. Use a shared store (and sign-in) before going public.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local', now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 30) return no('Too many requests in one minute. Wait a little and try again.', 429);
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) hits.clear();

  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return no('The question was too long or incomplete.', 400);
  const { system, context, messages, agent, lang } = p.data;
  const langLabel = lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिन्दी)' : 'English';
  const langGuard = lang ? `\n\nCRITICAL LANGUAGE REQUIREMENT: Respond ENTIRELY in ${langLabel}. Do not mix languages.` : '';

  try {
    const client = new Anthropic();
    const s = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6',
      max_tokens: 4000,
      stream: true,
      system: `${system}${langGuard}\n\n<bench_data>\n${context}\n</bench_data>`,
      messages: messages as Anthropic.MessageParam[],
      ...(agent ? { tools: AGENT_TOOLS as Anthropic.Tool[] } : {}),
    }, { signal: req.signal });

    const enc = new TextEncoder();
    if (!agent) {
      return new Response(new ReadableStream({
        async start(c) {
          try {
            for await (const e of s) if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') c.enqueue(enc.encode(e.delta.text));
            c.close();
          } catch (err) { c.error(err); }
        },
        cancel() { s.controller.abort(); },
      }), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    }

    return new Response(new ReadableStream({
      async start(c) {
        const emit = (ev: unknown) => c.enqueue(enc.encode(JSON.stringify(ev) + '\n'));
        let activeTool: { id: string; name: string; json: string } | null = null;
        let stopReason = 'end_turn';
        try {
          for await (const e of s) {
            if (e.type === 'content_block_start' && e.content_block.type === 'tool_use') {
              activeTool = { id: e.content_block.id, name: e.content_block.name, json: '' };
            } else if (e.type === 'content_block_delta') {
              if (e.delta.type === 'text_delta') emit({ type: 'text', text: e.delta.text });
              else if (e.delta.type === 'input_json_delta' && activeTool) activeTool.json += e.delta.partial_json;
            } else if (e.type === 'content_block_stop' && activeTool) {
              let parsed: Record<string, unknown> = {};
              try { parsed = activeTool.json ? JSON.parse(activeTool.json) : {}; } catch { parsed = {}; }
              emit({ type: 'tool_use', id: activeTool.id, name: activeTool.name, input: parsed });
              activeTool = null;
            } else if (e.type === 'message_delta' && e.delta.stop_reason) {
              stopReason = e.delta.stop_reason;
            }
          }
          emit({ type: 'done', stop_reason: stopReason });
          c.close();
        } catch (err) {
          emit({ type: 'error', error: err instanceof Error ? err.message : 'Stream failed' });
          c.close();
        }
      },
      cancel() { s.controller.abort(); },
    }), { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('assistant', e instanceof Error ? e.message : e);
    return no(e instanceof Anthropic.APIError && e.status === 401 ? 'The API key was rejected. Check ANTHROPIC_API_KEY.' : 'Claude could not answer just now. Try again.', 502);
  }
}
