import { useEffect, useRef, useState } from 'react';
import { DemoError, generate, splitProfileName, type GenerateResult } from './api';
import type { EngineState } from './App';
import { MOODS, planEmotion } from './emotion';
import { detectLang, engineLanguage, routeEngine } from './lang';
import { VoicePicker } from './VoicePicker';
import { joinTakes } from './wav';
import { learn } from './eta';
import { load, save } from './store';
import { useLocale, useT } from './i18n';

interface Line { id: string; voiceId: string; text: string; mood: string; }

/** Reaction tag standing in for a mood on engines without the 8-axis mixer. */
export const MOOD_TAG: Record<string, string | undefined> = {
  giddy: '[laughter]', furious: '[dissatisfaction-hnn]', heartbroken: '[sigh]', scared: '[question-ah]',
  disgust: '[dissatisfaction-hnn]', gloomy: '[sigh]', shocked: '[surprise-wa]', serene: undefined,
};

export function moodText(text: string, mood: string, tags: string[]): string {
  const tag = MOOD_TAG[mood];
  if (!tag || !tags.includes(tag) || text.includes(tag)) return text;
  return `${tag} ${text}`;
}

const uid = () => Math.random().toString(36).slice(2, 9);

export function SceneBoard({ state, onDemoGenerate }: { state: EngineState; onDemoGenerate: () => void }) {
  const t = useT();
  const locale = useLocale();
  const first = state.pins[0]?.id ?? state.profiles[0]?.id ?? '';
  const second = state.pins[1]?.id ?? state.profiles[1]?.id ?? first;
  const [lines, setLines] = useState<Line[]>(() => load('scene', [
    { id: uid(), voiceId: first, text: '어? 너 여기서 뭐 해?', mood: 'shocked' },
    { id: uid(), voiceId: second, text: '쉿, 조용히 해. 지금 녹음 중이란 말이야.', mood: 'scared' },
    { id: uid(), voiceId: first, text: '하하, 알았어 알았어. 기다릴게.', mood: 'giddy' },
  ]));
  const [takes, setTakes] = useState<Record<string, GenerateResult>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gap, setGap] = useState(350);
  const [playing, setPlaying] = useState(false);
  const stop = useRef(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => { save('scene', lines); }, [lines]);
  useEffect(() => {
    if (!state.profiles.length) return;
    setLines((ls) => ls.map((l, i) => (state.profiles.some((p) => p.id === l.voiceId) ? l : { ...l, voiceId: i % 2 ? second : first })));
  }, [state.profiles, first, second]);

  const backends = state.engines?.tts.backends ?? [];
  const activeId = state.engines?.tts.active ?? '';
  const update = (id: string, patch: Partial<Line>) => {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setTakes((tk) => { const n = { ...tk }; delete n[id]; return n; });
  };

  const renderLine = async (l: Line) => {
    const voice = state.profiles.find((p) => p.id === l.voiceId);
    if (!voice || !l.text.trim()) return;
    const lang = detectLang(l.text);
    const route = routeEngine(lang, backends, activeId);
    const mood = MOODS.find((m) => m.id === l.mood);
    const plan = planEmotion({ graded: route.graded, vector: mood?.vector ?? Array(8).fill(0), intensity: 1, phrase: '', alpha: 0.6 });
    const text = route.graded ? l.text.trim() : moodText(l.text.trim(), l.mood, route.engine?.expression_caps.tags ?? []);
    const res = await generate({
      text, profileId: voice.id, language: engineLanguage(lang, voice.language, route.graded), speed: 1, effectPreset: 'broadcast',
      engine: route.engine && route.engine.id !== activeId ? route.engine.id : undefined, ...plan,
    });
    if (route.engine) learn(route.engine.id, res.seconds, res.genSeconds);
    setTakes((tk) => ({ ...tk, [l.id]: res }));
    return res;
  };

  const renderAll = async () => {
    setError(null);
    const missing = lines.findIndex((l) => !state.profiles.some((p) => p.id === l.voiceId));
    if (missing >= 0) { setError(`${t('scene.line')} ${missing + 1}: ${t('studio.voice')} ?`); return; }
    try {
      for (const l of lines) {
        if (takes[l.id]) continue;
        setBusy(l.id);
        await renderLine(l);
      }
    } catch (e) {
      if (e instanceof DemoError) onDemoGenerate();
      else setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const playScene = async () => {
    stop.current = false;
    setPlaying(true);
    for (const l of lines) {
      const tk = takes[l.id];
      if (!tk || stop.current) continue;
      await new Promise<void>((resolve) => {
        const a = new Audio(tk.url);
        audio.current = a;
        a.onended = () => setTimeout(resolve, gap);
        a.onerror = () => resolve();
        void a.play().catch(() => resolve());
      });
    }
    setPlaying(false);
  };

  const exportScene = async () => {
    const urls = lines.map((l) => takes[l.id]?.url).filter(Boolean) as string[];
    if (!urls.length) return;
    const blob = await joinTakes(urls, gap);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `voice-magazine-scene-${new Date().toISOString().slice(0, 16).replace(/-/g, '').replace('T', '-').replace(':', '')}.wav`;
    a.click();
  };

  const ready = lines.filter((l) => takes[l.id]).length;

  return (
    <article>
      <header className="vm-page-head">
        <p className="vm-kicker">{t('scene.kicker')}</p>
        <h1>{t('scene.title')}</h1>
        <p className="vm-lede">{t('scene.lede')}</p>
      </header>

      <ol className="vm-scene">
        {lines.map((l, i) => {
          const voice = state.profiles.find((p) => p.id === l.voiceId);
          const tk = takes[l.id];
          return (
            <li key={l.id} className={`vm-line ${busy === l.id ? 'is-busy' : ''}`}>
              <span className="vm-line-no">{String(i + 1).padStart(2, '0')}</span>
              <div className="vm-line-main">
                <div className="vm-line-meta">
                  <VoicePicker compact profiles={state.profiles} pins={state.pins} value={l.voiceId} onChange={(id) => update(l.id, { voiceId: id })} />
                  <select className="vm-input" value={l.mood} onChange={(e) => update(l.id, { mood: e.target.value })} aria-label={t('scene.mood')}>
                    <option value="">{t('scene.none')}</option>
                    {MOODS.map((m) => <option key={m.id} value={m.id}>{locale === 'ko' ? m.ko : m.en}</option>)}
                  </select>
                </div>
                <textarea className="vm-input" rows={2} value={l.text} onChange={(e) => update(l.id, { text: e.target.value })} aria-label={t('scene.line')} />
                <div className="vm-line-foot">
                  <small className="vm-muted">{voice ? splitProfileName(voice.name).title : '—'} · {detectLang(l.text)}</small>
                  {tk && <audio controls src={tk.url} preload="metadata" />}
                  <button className="vm-btn is-small" onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} aria-label={t('scene.remove')}>✕</button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="vm-scene-actions">
        <button className="vm-btn" onClick={() => setLines((ls) => [...ls, { id: uid(), voiceId: ls.at(-1)?.voiceId ?? first, text: '', mood: '' }])}>+ {t('scene.add')}</button>
        <button className="vm-btn is-primary" onClick={renderAll} disabled={!!busy || !state.engines || !state.profiles.length}>{busy ? `${t('studio.busy')} ${lines.findIndex((l) => l.id === busy) + 1}/${lines.length}` : t('scene.renderAll')}</button>
        <button className="vm-btn" onClick={() => (playing ? (stop.current = true, audio.current?.pause(), setPlaying(false)) : void playScene())} disabled={!ready}>{playing ? '■' : '▶'} {t('scene.play')}</button>
        <button className="vm-btn" onClick={exportScene} disabled={!ready}>{t('scene.export')}</button>
        <label className="vm-slider vm-gap-slider"><span>{t('scene.gap')} <b>{gap}ms</b></span><input type="range" min={0} max={1500} step={50} value={gap} onChange={(e) => setGap(Number(e.target.value))} /></label>
        <small className="vm-muted">{ready}/{lines.length}</small>
      </div>
      {error && <p className="vm-error">{error}</p>}
    </article>
  );
}
