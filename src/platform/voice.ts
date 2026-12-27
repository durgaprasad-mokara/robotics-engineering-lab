import { inArtifact, use } from './claude';

/** Speech in and out. Claude handles text only, so recognition and synthesis are separate services. */
const Rec = (): any => (typeof window === 'undefined' ? null : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null);
export const canListen = () => !!Rec();

export function listen(lang: string, on: { partial(t: string): void; final(t: string): void; end(err?: string): void }): () => void {
  const R = Rec();
  const r = new R();
  let text = '', err: string | undefined;
  r.lang = lang; r.interimResults = true; r.continuous = false;
  r.onresult = (e: any) => { let p = ''; text = ''; for (const x of e.results) (x.isFinal ? (text += x[0].transcript) : (p += x[0].transcript)); on.partial(text + p); };
  r.onerror = (e: any) => { err = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked here. Type your question instead.' : e.error === 'no-speech' ? 'No speech was heard. Try again.' : e.error === 'aborted' ? undefined : `Speech recognition failed (${e.error}). Type your question instead.`; };
  r.onend = () => { if (text.trim()) on.final(text.trim()); on.end(err); };
  r.start();
  return () => r.stop();
}

export type Speech = 'idle' | 'speaking' | 'paused';
const plain = (md: string) => md.replace(/```[\s\S]*?```/g, ' ').replace(/[*_#`>|]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\n{2,}/g, '\n').trim();

export class Speaker {
  private tts: any = null;
  private gen = 0;
  constructor(private on: (s: Speech, note?: string) => void) { if (inArtifact()) void use('tts').then((t) => { this.tts = t; }); }
  private get syn() { return typeof speechSynthesis === 'undefined' ? null : speechSynthesis; }
  private voiceFor(l: string) { return this.syn?.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(l.slice(0, 2))) ?? null; }

  async speak(md: string, lang: string, rate = 1) {
    this.stop();
    const id = ++this.gen, lines = plain(md).split('\n').filter(Boolean);
    if (!lines.length) return;
    const voice = this.voiceFor(lang);
    this.on('speaking');
    try {
      if (voice || !this.tts) {
        if (!this.syn) throw new Error('none');
        if (!voice && !lang.startsWith('en') && this.syn.getVoices().length) { this.on('idle', `This device has no ${lang.startsWith('te') ? 'Telugu' : 'Hindi'} voice installed, so the answer is shown as text only.`); return; }
        for (const l of lines) for (const part of l.match(/.{1,180}(?:[.!?।]\s|\s|$)/g) ?? [l]) {
          if (id !== this.gen) return;
          await new Promise<void>((ok, no) => { const u = new SpeechSynthesisUtterance(part); u.lang = lang; u.rate = rate; if (voice) u.voice = voice; u.onend = () => ok(); u.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? ok() : no(e)); this.syn!.speak(u); });
        }
      } else await this.tts.speak(lines.map((text: string) => ({ text: text.slice(0, 1900) })));
      if (id === this.gen) this.on('idle');
    } catch { if (id === this.gen) this.on('idle', 'Speech could not be played here. The answer is shown as text.'); }
  }
  pause() { this.syn?.pause(); this.tts?.pause?.(); this.on('paused'); }
  resume() { this.syn?.resume(); this.tts?.resume?.(); this.on('speaking'); }
  /** Barge-in: silence speech at once and forget what was queued. */
  stop() { this.gen++; this.syn?.cancel(); try { this.tts?.stop?.(); } catch { /* nothing was playing */ } this.on('idle'); }
}
