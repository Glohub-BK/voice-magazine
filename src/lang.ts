// Script-language detection and emotion-engine routing.
import type { Backend } from './api';

export type ScriptLang = 'ko' | 'ja' | 'zh' | 'en' | 'es' | 'ar' | 'other';

/** IndexTTS 2.5 rejects other languages (engine 422, observed 2026-11-27). */
export const GRADED_LANGS: ScriptLang[] = ['zh', 'en', 'ja', 'es', 'ar'];

const LANG_CODE: Record<ScriptLang, string> = { ko: 'ko', ja: 'ja', zh: 'zh', en: 'en', es: 'es', ar: 'ar', other: 'Auto' };
const LANG_NAME: Record<ScriptLang, string> = { ko: 'Korean', ja: 'Japanese', zh: 'Chinese', en: 'English', es: 'Spanish', ar: 'Arabic', other: 'Auto' };

export const LANG_LABEL: Record<ScriptLang, string> = {
  ko: '한국어', ja: '日本語', zh: '中文', en: 'English', es: 'Español', ar: 'العربية', other: '기타',
};

/** Dominant script of a text, ignoring [reaction-tags]. */
export function detectLang(text: string): ScriptLang {
  const t = text.replace(/\[[a-z-]+\]/g, '');
  const count = (re: RegExp) => (t.match(re) || []).length;
  const hangul = count(/[가-힣ㄱ-ㆎ]/g);
  const kana = count(/[぀-ヿ]/g);
  const han = count(/[一-鿿]/g);
  const arabic = count(/[؀-ۿ]/g);
  const latin = count(/[A-Za-z]/g);
  const spanish = count(/[ñáéíóúü¿¡]/gi);
  const max = Math.max(hangul, kana, han, arabic, latin);
  if (max === 0) return 'other';
  if (hangul === max) return 'ko';
  if (kana > 0 && kana + han >= max) return 'ja';
  if (han === max) return 'zh';
  if (arabic === max) return 'ar';
  return spanish > 0 ? 'es' : 'en';
}

/**
 * Language value the engine expects: IndexTTS takes ISO codes, OmniVoice-style engines take names.
 * A Korean line keeps the voice profile's own language label.
 */
export function engineLanguage(lang: ScriptLang, profileLanguage: string, graded = false): string {
  if (graded) return LANG_CODE[lang];
  if (lang === 'ko') return profileLanguage || 'Korean';
  return LANG_NAME[lang];
}

export interface Route { engine: Backend | undefined; reason: string; graded: boolean; }

/**
 * Pick the most expressive available engine for this script:
 *  graded (8-axis) when the language is supported → else the active engine (reaction tags).
 */
export function routeEngine(lang: ScriptLang, backends: Backend[], activeId: string, manual?: string): Route {
  const usable = backends.filter((b) => b.available && b.supports_cloning);
  if (manual) {
    const m = usable.find((b) => b.id === manual);
    if (m) return { engine: m, reason: 'manual', graded: m.expression_caps.emotion === 'graded' && GRADED_LANGS.includes(lang) };
  }
  const graded = usable.find((b) => b.expression_caps.emotion === 'graded');
  if (graded && GRADED_LANGS.includes(lang)) return { engine: graded, reason: 'graded-lang', graded: true };
  const active = usable.find((b) => b.id === activeId) ?? usable[0];
  return { engine: active, reason: graded ? 'lang-not-graded' : 'no-graded-engine', graded: false };
}
