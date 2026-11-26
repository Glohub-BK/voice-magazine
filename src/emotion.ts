// Emotion vocabulary recovered from VoiceStudio 0.5.8 (REA analysis 2026-11-26):
//   backend/services/expression.py  — engine emotion modes + OmniVoice inline tags
//   backend/services/director.py    — /tools/direction taxonomy
//   backend/api/routers/generation.py — emo_vector order, emo_alpha bounds

export type EmotionMode = 'graded' | 'direction' | 'none';

export interface ReactionTag { tag: string; label: string; hint: string; }

/** OmniVoice natively tokenized reaction tags, same order as the engine. */
export const OMNIVOICE_TAGS: ReactionTag[] = [
  { tag: '[laughter]', label: '웃음', hint: '문장 앞뒤 가벼운 웃음' },
  { tag: '[sigh]', label: '한숨', hint: '고백·피곤함·안도' },
  { tag: '[confirmation-en]', label: '응, 맞아', hint: '맞장구 · 수긍' },
  { tag: '[question-en]', label: '응?', hint: '되묻는 소리' },
  { tag: '[question-ah]', label: '아?', hint: '끝을 올리는 질문' },
  { tag: '[question-oh]', label: '오?', hint: '흥미로운 질문' },
  { tag: '[question-ei]', label: '에이?', hint: '의심 섞인 질문' },
  { tag: '[question-yi]', label: '이?', hint: '짧은 의문' },
  { tag: '[surprise-ah]', label: '아!', hint: '깨달음' },
  { tag: '[surprise-oh]', label: '오!', hint: '감탄' },
  { tag: '[surprise-wa]', label: '와!', hint: '크게 놀람' },
  { tag: '[surprise-yo]', label: '요!', hint: '짧은 놀람' },
  { tag: '[dissatisfaction-hnn]', label: '흥', hint: '불만 · 투덜' },
];

export const COSYVOICE_TAGS: ReactionTag[] = [
  { tag: '[breath]', label: '숨', hint: '들숨 · 쉼' },
  { tag: '[laughter]', label: '웃음', hint: '가벼운 웃음' },
];

export type Axis = 'energy' | 'emotion' | 'pace' | 'intimacy' | 'formality';

/** Director taxonomy (English tokens are what the engine understands). */
export const DIRECTION_AXES: { axis: Axis; title: string; options: { id: string; ko: string }[] }[] = [
  { axis: 'emotion', title: '감정', options: [
    { id: 'happy', ko: '기쁨' }, { id: 'sad', ko: '슬픔' }, { id: 'angry', ko: '분노' }, { id: 'surprised', ko: '놀람' },
    { id: 'fearful', ko: '두려움' }, { id: 'warm', ko: '따뜻함' }, { id: 'cold', ko: '차가움' }, { id: 'hopeful', ko: '희망' },
    { id: 'resigned', ko: '체념' }, { id: 'neutral', ko: '중립' },
  ] },
  { axis: 'energy', title: '에너지', options: [
    { id: 'calm', ko: '차분' }, { id: 'relaxed', ko: '느긋' }, { id: 'steady', ko: '안정' },
    { id: 'energetic', ko: '활기' }, { id: 'urgent', ko: '다급' }, { id: 'frantic', ko: '격앙' },
  ] },
  { axis: 'pace', title: '속도', options: [
    { id: 'slow', ko: '느리게' }, { id: 'measured', ko: '또박또박' }, { id: 'conversational', ko: '대화체' },
    { id: 'quick', ko: '빠르게' }, { id: 'rushed', ko: '몰아치듯' },
  ] },
  { axis: 'intimacy', title: '거리감', options: [
    { id: 'whispered', ko: '속삭임' }, { id: 'intimate', ko: '가까이' }, { id: 'conversational', ko: '대화' },
    { id: 'projected', ko: '또렷이' }, { id: 'announcing', ko: '방송' },
  ] },
  { axis: 'formality', title: '격식', options: [
    { id: 'casual', ko: '편하게' }, { id: 'neutral', ko: '보통' }, { id: 'formal', ko: '격식' }, { id: 'clinical', ko: '건조하게' },
  ] },
];

export type Direction = Partial<Record<Axis, string>>;

const PACE_SPEED: Record<string, number> = { slow: 0.88, measured: 0.95, conversational: 1, quick: 1.08, rushed: 1.16 };

/** Engine-readable delivery phrase, e.g. "warm, intimate, slow pace". */
export function directionPhrase(d: Direction): string {
  const parts: string[] = [];
  if (d.emotion && d.emotion !== 'neutral') parts.push(d.emotion);
  if (d.energy) parts.push(d.energy);
  if (d.intimacy && d.intimacy !== 'conversational') parts.push(d.intimacy);
  if (d.formality && d.formality !== 'neutral') parts.push(d.formality);
  if (d.pace && d.pace !== 'conversational') parts.push(`${d.pace} pace`);
  return parts.join(', ');
}

export function directionKo(d: Direction): string {
  return DIRECTION_AXES.flatMap(({ axis, options }) => {
    const hit = options.find((o) => o.id === d[axis]);
    return hit ? [hit.ko] : [];
  }).join(' · ');
}

export function speedFor(d: Direction, base = 1): number {
  const s = base * (d.pace ? PACE_SPEED[d.pace] ?? 1 : 1);
  return Math.round(Math.min(1.5, Math.max(0.5, s)) * 100) / 100;
}

/** IndexTTS2 emo_vector order: [happy, angry, sad, afraid, disgusted, melancholic, surprised, calm]. */
export const EMO_VECTOR_AXES = [
  { id: 'happy', ko: '기쁨' }, { id: 'angry', ko: '분노' }, { id: 'sad', ko: '슬픔' }, { id: 'afraid', ko: '두려움' },
  { id: 'disgusted', ko: '혐오' }, { id: 'melancholic', ko: '우울' }, { id: 'surprised', ko: '놀람' }, { id: 'calm', ko: '평온' },
] as const;

export function clamp01(n: number): number {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, Math.round(n * 100) / 100)) : 0;
}

export function emoVectorJson(v: number[]): string | null {
  if (v.length !== 8) return null;
  const c = v.map(clamp01);
  return c.some((x) => x > 0) ? JSON.stringify(c) : null;
}

/** Insert a reaction tag at the caret, padding with single spaces. */
export function insertTag(text: string, start: number, end: number, tag: string): { text: string; caret: number } {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const lead = before && !/\s$/.test(before) ? ' ' : '';
  const trail = after && !/^\s/.test(after) ? ' ' : '';
  const piece = `${lead}${tag}${trail}`;
  return { text: before + piece + after, caret: before.length + piece.length };
}

/** Tags present in a script, so the UI can warn when the engine ignores them. */
export function tagsIn(text: string): string[] {
  return [...text.matchAll(/\[[a-z]+(?:-[a-z]+)?\]/g)].map((m) => m[0]);
}

export interface Recipe { id: string; title: string; en: string; kicker: string; tagAt: 'start' | 'end' | null; tag?: string; direction: Direction; }

/** Ready-made "emotion recipes" — magazine cards combining tags + delivery. */
export const RECIPES: Recipe[] = [
  { id: 'wow', en: 'Gasp of surprise', kicker: 'REACTION', title: '와! 하고 놀라기', tagAt: 'start', tag: '[surprise-wa]', direction: { emotion: 'surprised', energy: 'energetic', pace: 'quick' } },
  { id: 'sigh', en: 'Sighing confession', kicker: 'CONFESSION', title: '한숨 섞인 고백', tagAt: 'start', tag: '[sigh]', direction: { emotion: 'resigned', intimacy: 'intimate', pace: 'slow' } },
  { id: 'laugh', en: 'Laughing hello', kicker: 'OPENING', title: '웃으며 인사', tagAt: 'start', tag: '[laughter]', direction: { emotion: 'happy', energy: 'energetic', formality: 'casual' } },
  { id: 'ask', en: 'Rising question', kicker: 'QUESTION', title: '끝을 올려 묻기', tagAt: 'end', tag: '[question-ah]', direction: { emotion: 'warm', pace: 'conversational' } },
  { id: 'grumble', en: 'Grumble', kicker: 'ATTITUDE', title: '흥, 투덜대기', tagAt: 'start', tag: '[dissatisfaction-hnn]', direction: { emotion: 'cold', energy: 'relaxed', formality: 'casual' } },
  { id: 'news', en: 'News anchor', kicker: 'BROADCAST', title: '뉴스 앵커 톤', tagAt: null, direction: { emotion: 'neutral', energy: 'steady', intimacy: 'announcing', formality: 'formal', pace: 'measured' } },
  { id: 'asmr', en: 'Bedtime whisper', kicker: 'NIGHT', title: '잠들기 전 속삭임', tagAt: null, direction: { emotion: 'warm', energy: 'calm', intimacy: 'whispered', pace: 'slow' } },
];

export function applyRecipeText(text: string, r: Recipe): string {
  if (!r.tag || !r.tagAt) return text;
  const body = text.trim();
  if (body.includes(r.tag)) return text;
  return r.tagAt === 'start' ? `${r.tag} ${body}` : `${body} ${r.tag}`;
}

/** Ready-made 8-axis moods for role-play (IndexTTS2 vector order). */
export interface Mood { id: string; ko: string; en: string; vector: number[]; }
export const MOODS: Mood[] = [
  { id: 'giddy', ko: '설렘', en: 'Giddy', vector: [0.85, 0, 0, 0, 0, 0, 0.35, 0.1] },
  { id: 'furious', ko: '격분', en: 'Furious', vector: [0, 0.9, 0, 0, 0.2, 0, 0, 0] },
  { id: 'heartbroken', ko: '울먹임', en: 'Heartbroken', vector: [0, 0, 0.85, 0, 0, 0.35, 0, 0] },
  { id: 'scared', ko: '겁먹음', en: 'Scared', vector: [0, 0, 0.1, 0.85, 0, 0, 0.2, 0] },
  { id: 'disgust', ko: '질색', en: 'Disgusted', vector: [0, 0.2, 0, 0, 0.85, 0, 0, 0] },
  { id: 'gloomy', ko: '쓸쓸함', en: 'Gloomy', vector: [0, 0, 0.3, 0, 0, 0.8, 0, 0.2] },
  { id: 'shocked', ko: '깜짝', en: 'Shocked', vector: [0.2, 0, 0, 0.2, 0, 0, 0.9, 0] },
  { id: 'serene', ko: '평온', en: 'Serene', vector: [0.15, 0, 0, 0, 0, 0, 0, 0.9] },
];

export function scaleVector(v: number[], intensity: number): number[] {
  const k = clamp01(intensity);
  return v.map((x) => clamp01(x * k));
}

export interface EmotionPlan { emotion?: string; emoText?: string; emoAlpha?: number; emoVector?: string | null; }

/**
 * Map UI state onto the engine contract (generation.py, 0.5.8):
 *  - a vector and a description are mutually exclusive;
 *  - emo_alpha is only accepted together with a text description;
 *  - non-graded engines take the phrase as `emotion` (direction engines append it, others ignore it).
 */
export function planEmotion(o: { graded: boolean; vector: number[]; intensity: number; phrase: string; emoText?: string; alpha: number }): EmotionPlan {
  if (o.graded) {
    const vec = emoVectorJson(scaleVector(o.vector, o.intensity));
    if (vec) return { emoVector: vec };
    const text = (o.emoText || o.phrase).trim();
    if (text) return { emoText: text, emoAlpha: clamp01(o.alpha) };
    return {};
  }
  return o.phrase ? { emotion: o.phrase } : {};
}
