import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { AGENT_TOOLS } from '@/engine/agent';

export const runtime = 'nodejs';

const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:7b';

const ContentBlock = z.union([
  z.object({ type: z.literal('text'), text: z.string().max(20000) }),
  z.object({ type: z.literal('tool_use'), id: z.string().max(200), name: z.string().max(100), input: z.record(z.string(), z.unknown()) }),
  z.object({ type: z.literal('tool_result'), tool_use_id: z.string().max(200), content: z.string().max(40000), is_error: z.boolean().optional() }),
]);

const Body = z.object({
  system: z.string().max(6000),
  context: z.string().max(40000),
  ragContext: z.string().max(40000).optional(),
  agent: z.boolean().optional(),
  mode: z.enum(['local', 'cloud']).optional(),
  lang: z.enum(['en', 'te', 'hi']).optional(),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.union([z.string().min(1).max(20000), z.array(ContentBlock).min(1).max(30)]),
  })).min(1).max(32),
});

const hits = new Map<string, number[]>();
const no = (error: string, status: number) => Response.json({ error }, { status });

async function checkOllama(): Promise<boolean> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 1200);
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: ctl.signal });
    clearTimeout(t);
    return r.ok;
  } catch {
    return false;
  }
}

export async function GET() {
  const ollamaReady = await checkOllama();
  const cloudReady = !!process.env.ANTHROPIC_API_KEY;
  return Response.json({
    ready: ollamaReady || cloudReady,
    ollamaReady,
    cloudReady,
    ollamaModel: OLLAMA_MODEL,
    mode: ollamaReady ? 'local' : cloudReady ? 'cloud' : 'offline',
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return no('This request came from another site.', 403);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local', now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 30) return no('Too many requests in one minute. Wait a little and try again.', 429);
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) hits.clear();

  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return no('The question was too long or incomplete.', 400);
  const { system, context, ragContext, messages, agent, lang, mode } = p.data;

  const langLabel = lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिन्दी)' : 'English';
  const langGuard = lang ? `\n\nCRITICAL LANGUAGE REQUIREMENT: Respond ENTIRELY in ${langLabel}. Do not mix languages.` : '';
  const ragBlock = ragContext ? `\n\n<uploaded_document_context>\n${ragContext}\n</uploaded_document_context>` : '';
  const fullSystem = `${system}${langGuard}${ragBlock}\n\n<bench_data>\n${context}\n</bench_data>`;

  const preferLocal = (mode ?? 'local') === 'local';
  const ollamaUp = preferLocal ? await checkOllama() : false;

  // 1. Local AI Mode (Ollama — no external API key required)
  if (ollamaUp || (preferLocal && !process.env.ANTHROPIC_API_KEY)) {
    if (!ollamaUp) {
      return no(`Local AI (Ollama) is not running at ${OLLAMA_URL}. Start it with: ollama serve && ollama pull ${OLLAMA_MODEL}`, 503);
    }
    try {
      const flatMsgs = messages.map((m) => ({
        role: m.role,
        content: typeof m.content === 'string'
          ? m.content
          : m.content.map((b) => (b.type === 'text' ? b.text : b.type === 'tool_result' ? b.content : `[tool:${b.name}]`)).join('\n'),
      }));

      const upstream = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          stream: true,
          messages: [{ role: 'system', content: fullSystem }, ...flatMsgs],
        }),
        signal: req.signal,
      });
      if (!upstream.ok || !upstream.body) return no('Local Ollama model returned an error.', 502);

      const enc = new TextEncoder();
      const dec = new TextDecoder();
      const rd = upstream.body.getReader();

      return new Response(new ReadableStream({
        async start(c) {
          let buf = '';
          const emit = (ev: unknown) => c.enqueue(enc.encode(JSON.stringify(ev) + '\n'));
          try {
            for (;;) {
              const { done, value } = await rd.read();
              if (done) break;
              buf += dec.decode(value, { stream: true });
              for (;;) {
                const idx = buf.indexOf('\n');
                if (idx === -1) break;
                const line = buf.slice(0, idx).trim();
                buf = buf.slice(idx + 1);
                if (!line) continue;
                try {
                  const j = JSON.parse(line) as { message?: { content?: string }; done?: boolean };
                  if (j.message?.content) {
                    if (agent) emit({ type: 'text', text: j.message.content });
                    else c.enqueue(enc.encode(j.message.content));
                  }
                } catch { /* ignore partial json */ }
              }
            }
            if (agent) emit({ type: 'done', stop_reason: 'end_turn' });
            c.close();
          } catch (err) {
            if (agent) emit({ type: 'error', error: err instanceof Error ? err.message : 'Ollama stream failed' });
            c.close();
          }
        },
        cancel() { void rd.cancel(); },
      }), { headers: { 'content-type': agent ? 'application/x-ndjson; charset=utf-8' : 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    } catch (e) {
      console.error('ollama', e instanceof Error ? e.message : e);
      return no('Local Ollama request failed. Check that Ollama is running.', 502);
    }
  }

  // 2. Cloud AI Mode (Anthropic)
  if (!process.env.ANTHROPIC_API_KEY) {
    return no('Neither Local Ollama nor ANTHROPIC_API_KEY is configured.', 503);
  }

  try {
    const client = new Anthropic();
    const s = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6',
      max_tokens: 4000,
      stream: true,
      system: fullSystem,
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
    return no(e instanceof Anthropic.APIError && e.status === 401 ? 'The API key was rejected. Check ANTHROPIC_API_KEY.' : 'Cloud AI could not answer just now. Try again.', 502);
  }
}
