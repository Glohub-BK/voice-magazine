// Thin client for the VoiceStudio-compatible engine, reached through /vs (see server/engine-proxy.mjs).
// Demo mode serves sample data so every screen can be explored without an engine (e.g. GitHub Pages).
import type { EmotionMode } from './emotion';

export const BASE = '/vs';
const ENV = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
export const ASSET = (p: string) => `${ENV.BASE_URL ?? '/'}${p.replace(/^\//, '')}`;

let demo = ENV.VITE_DEMO === '1';
export const isDemo = () => demo;
export const setDemo = (on: boolean) => { demo = on; };

export interface Health { status: string; device: string; engine: string; version: string; }
export interface Backend {
  id: string; display_name: string; available: boolean; supports_cloning: boolean;
  supports_emotion: boolean; instruct_vocabulary?: string;
  expression_caps: { emotion: EmotionMode; tags: string[] };
}
export interface Engines { tts: { active: string; active_model?: string; backends: Backend[] }; }
export interface Profile { id: string; name: string; ref_text: string; language: string; kind: string; personality?: string; is_demo?: number; instruct?: string; }
export interface HistoryItem { id: string; text: string; profile_id: string | null; duration_seconds: number; generation_time: number; seed: number | null; created_at: number; instruct?: string; }
export interface DirectorResult { tokens: Record<string, string[]>; instruct_prompt: string; translate_hint: string; rate_bias: number; method: string; }

export class EngineError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export class DemoError extends EngineError {
  constructor() { super(0, 'demo'); }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (demo) return demoCall<T>(path, init);
  const res = await fetch(BASE + path, init);
  if (!res.ok) throw new EngineError(res.status, await readError(res));
  return (await res.json()) as T;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    const d = body.detail ?? body.message ?? body.error;
    if (d && typeof d === 'object' && 'message' in d) return String(d.message);
    return typeof d === 'string' ? d : JSON.stringify(d);
  } catch {
    return `HTTP ${res.status}`;
  }
}

export const api = {
  health: () => call<Health>('/health'),
  engines: () => call<Engines>('/engines'),
  profiles: async () => {
    const d = await call<Profile[] | { profiles: Profile[] }>('/profiles');
    return Array.isArray(d) ? d : d.profiles;
  },
  history: () => call<HistoryItem[]>('/history'),
  effects: () => call<{ presets: { id: string; label: string; icon: string; description: string }[] }>('/engines/effects/presets'),
  director: (text: string) => call<DirectorResult>('/tools/direction', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }),
  }),
  getJson: (path: string) => call<unknown>(path),
  postJson: (path: string, body: unknown) => call<unknown>(path, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }),
  profileAudioUrl: (id: string) => `${BASE}/profiles/${encodeURIComponent(id)}/audio`,
  historyAudioUrl: (id: string) => `${BASE}/audio/${encodeURIComponent(id)}.mp3`,
};

export interface GenerateRequest {
  text: string; profileId: string; language: string; speed: number; effectPreset: string;
  engine?: string; emotion?: string; emoText?: string; emoAlpha?: number; emoVector?: string | null; seed?: number | null;
}

export interface GenerateResult { url: string; audioId: string; seconds: number; genSeconds: number; seed: string; routing?: string; engine?: string; }

export function generateForm(r: GenerateRequest): [string, string][] {
  const f: [string, string][] = [
    ['text', r.text], ['profile_id', r.profileId], ['language', r.language], ['speed', String(r.speed)], ['effect_preset', r.effectPreset],
  ];
  if (r.engine) f.push(['engine', r.engine]);
  if (r.emotion) f.push(['emotion', r.emotion]);
  if (r.emoText) f.push(['emo_text', r.emoText]);
  if (r.emoAlpha != null) f.push(['emo_alpha', String(r.emoAlpha)]);
  if (r.emoVector) f.push(['emo_vector', r.emoVector]);
  if (r.seed != null) f.push(['seed', String(r.seed)]);
  return f;
}

/** Equivalent request against the engine directly — handy for scripts and bots. */
export function curlFor(r: GenerateRequest): string {
  const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
  return ['curl -X POST http://127.0.0.1:3900/generate -o take.wav', ...generateForm(r).map(([k, v]) => `  -F ${q(`${k}=${v}`)}`)].join(' \\\n');
}

export async function generate(r: GenerateRequest, signal?: AbortSignal): Promise<GenerateResult> {
  if (demo) throw new DemoError();
  const f = new FormData();
  for (const [k, v] of generateForm(r)) f.set(k, v);
  const res = await fetch(`${BASE}/generate`, { method: 'POST', body: f, signal });
  if (!res.ok) throw new EngineError(res.status, await readError(res));
  const blob = await res.blob();
  return {
    url: URL.createObjectURL(blob),
    audioId: res.headers.get('x-audio-id') ?? '',
    seconds: Number(res.headers.get('x-audio-duration') ?? 0),
    genSeconds: Number(res.headers.get('x-gen-time') ?? 0),
    seed: res.headers.get('x-seed') ?? '',
    routing: res.headers.get('x-omnivoice-routing') ?? undefined,
    engine: r.engine,
  };
}

/** "[뉴스·다큐] Night Anchor" → { section: "뉴스·다큐", title: "Night Anchor" } */
export function splitProfileName(name: string): { section: string; title: string } {
  const m = /^\[([^\]]+)\]\s*(.*)$/.exec(name);
  return m ? { section: m[1], title: m[2] || name } : { section: '기타', title: name };
}

/**
 * Where a voice came from, read from a "출처: X | …" / "Source: X | …" line in the profile
 * notes (free text the user writes). Falls back to Demo / Local.
 */
export function profileSource(p: Profile): string {
  if (p.is_demo || /^Demo\b|\bQA\b/i.test(p.name)) return 'Demo · QA';
  const m = /(?:출처|Source)\s*:\s*([^|\n]+)/i.exec(p.personality ?? '');
  if (m) return m[1].trim().split(/\s+/)[0];
  return 'Local';
}

// ── Demo data (no real voices, no audio) ──────────────────────────────────────
const OMNI_TAGS = ['[laughter]', '[sigh]', '[confirmation-en]', '[question-en]', '[question-ah]', '[question-oh]', '[question-ei]', '[question-yi]', '[surprise-ah]', '[surprise-oh]', '[surprise-wa]', '[surprise-yo]', '[dissatisfaction-hnn]'];
const DEMO_ENGINES: Engines = { tts: { active: 'omnivoice', backends: [
  { id: 'omnivoice', display_name: 'OmniVoice', available: true, supports_cloning: true, supports_emotion: false, expression_caps: { emotion: 'none', tags: OMNI_TAGS } },
  { id: 'indextts2', display_name: 'IndexTTS 2.5', available: true, supports_cloning: true, supports_emotion: true, expression_caps: { emotion: 'graded', tags: [] } },
  { id: 'cosyvoice', display_name: 'CosyVoice 3', available: false, supports_cloning: true, supports_emotion: false, expression_caps: { emotion: 'direction', tags: ['[breath]', '[laughter]'] } },
] } };
const line = '오늘 아침에는 맑은 햇살이 창문을 비추고 있습니다. 잠시 숨을 고르고, 편안한 마음으로 함께 시작해 보겠습니다.';
const DEMO_PROFILES: Profile[] = [
  ['demo-n1', '[뉴스·다큐] Demo Anchor'], ['demo-n2', '[오디오북·장문] Demo Storyteller'], ['demo-c1', '[캐릭터·드라마] Demo Hero'],
  ['demo-c2', '[캐릭터·드라마] Demo Rival'], ['demo-s1', '[쇼츠·브이로그] Demo Vlogger'], ['demo-r1', '[감성·라디오] Demo Night DJ'],
  ['demo-e1', '[교육·IT] Demo Teacher'], ['demo-m1', '[수면·명상·차분함] Demo Calm'],
].map(([id, name]) => ({ id, name, ref_text: line, language: 'Korean', kind: 'clone', personality: '', is_demo: 1 }));

function demoCall<T>(path: string, init?: RequestInit): Promise<T> {
  const p = path.split('?')[0];
  const ok = (v: unknown) => Promise.resolve(v as T);
  if (p === '/health') return ok({ status: 'ok', device: 'demo', engine: 'omnivoice', version: 'demo' });
  if (p === '/engines') return ok(DEMO_ENGINES);
  if (p === '/profiles') return ok(DEMO_PROFILES);
  if (p === '/history') return ok([]);
  if (p === '/engines/effects/presets') return ok({ presets: [
    { id: 'broadcast', label: 'Broadcast', icon: '📻', description: '' }, { id: 'cinematic', label: 'Cinematic', icon: '🎬', description: '' },
    { id: 'podcast', label: 'Podcast', icon: '🎙️', description: '' }, { id: 'warm', label: 'Warm', icon: '🔥', description: '' }, { id: 'raw', label: 'Raw', icon: '🔇', description: '' },
  ] });
  if (p === '/tools/direction') {
    const text = JSON.parse(String(init?.body ?? '{}')).text ?? '';
    return ok({ tokens: { phrase: [text] }, instruct_prompt: text, translate_hint: '', rate_bias: 1, method: 'demo' });
  }
  return Promise.reject(new DemoError());
}
