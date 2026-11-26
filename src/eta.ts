// Generation-time estimates learned from this machine's own takes.
import type { ScriptLang } from './lang';
import { load, save } from './store';

/** Measured 2026-11-27 on M-series Mac: OmniVoice MPS 4.4×, IndexTTS2 CPU 41× real time. */
const DEFAULT_RATE: Record<string, number> = { omnivoice: 4.4, indextts2: 41 };
const CHARS_PER_SEC: Record<ScriptLang, number> = { ko: 7, ja: 8, zh: 5, en: 14, es: 14, ar: 12, other: 10 };

export function estimate(text: string, lang: ScriptLang, engine: string): { audio: number; gen: number } {
  const clean = text.replace(/\[[a-z-]+\]/g, '').trim();
  const audio = Math.max(1, clean.length / CHARS_PER_SEC[lang]);
  const rates = load<Record<string, number>>('rates', {});
  const rate = rates[engine] ?? DEFAULT_RATE[engine] ?? 6;
  return { audio, gen: audio * rate };
}

export function learn(engine: string, audioSeconds: number, genSeconds: number) {
  if (!(audioSeconds > 0.5 && genSeconds > 0)) return;
  const rates = load<Record<string, number>>('rates', {});
  const prev = rates[engine] ?? DEFAULT_RATE[engine] ?? genSeconds / audioSeconds;
  rates[engine] = Math.round((prev * 0.5 + (genSeconds / audioSeconds) * 0.5) * 10) / 10;
  save('rates', rates);
}

export function fmtSec(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}
