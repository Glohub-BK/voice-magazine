import { useEffect, useRef, useState } from 'react';
import { api, curlFor, DemoError, generate, splitProfileName, type GenerateRequest, type GenerateResult } from './api';
import type { EngineState } from './App';
import {
  DIRECTION_AXES, OMNIVOICE_TAGS, COSYVOICE_TAGS, RECIPES, MOODS,
  applyRecipeText, directionKo, directionPhrase, insertTag, planEmotion, speedFor, tagsIn, type Direction,
} from './emotion';
import { EmotionMixer } from './EmotionMixer';
import { VoicePicker } from './VoicePicker';
import { detectLang, engineLanguage, GRADED_LANGS, LANG_LABEL, routeEngine } from './lang';
import { estimate, fmtSec, learn } from './eta';
import { load, save } from './store';
import { useLocale, useT } from './i18n';

const TAG_LABELS = new Map([...OMNIVOICE_TAGS, ...COSYVOICE_TAGS].map((x) => [x.tag, x]));

export function EmotionStudio({ state, voiceId, setVoiceId, onDemoGenerate }: {
  state: EngineState; voiceId: string; setVoiceId: (id: string) => void; onDemoGenerate: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const backends = state.engines?.tts.backends ?? [];
  const activeId = state.engines?.tts.active ?? '';
  const [manual, setManual] = useState<string>('');
  const [text, setText] = useState<string>(() => load('draft', locale === 'ko'
    ? '[laughter] 안녕하세요, 이번 호 보이스 매거진입니다. 오늘은 목소리에 표정을 입히는 방법을 알려 드릴게요.'
    : 'Wait... you actually came back? I thought you were gone for good.'));
  const [dir, setDir] = useState<Direction>(() => load('direction', {}));
  const [vector, setVector] = useState<number[]>(() => load('vector', locale === 'ko' ? Array(8).fill(0) : MOODS[6].vector));
  const [intensity, setIntensity] = useState(1);
  const [alpha] = useState(0.6);
  const [speedBase, setSpeedBase] = useState(1);
  const [effect, setEffect] = useState<string>(() => load('effect', 'broadcast'));
  const [effects, setEffects] = useState<{ id: string; label: string; icon: string }[]>([]);
  const [seed, setSeed] = useState('');
  const [busy, setBusy] = useState<{ started: number; eta: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [takes, setTakes] = useState<(GenerateResult & { label: string; text: string })[]>([]);
  const area = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => { api.effects().then((r) => setEffects(r.presets)).catch(() => setEffects([])); }, []);
  useEffect(() => { save('draft', text); }, [text]);
  useEffect(() => { save('direction', dir); }, [dir]);
  useEffect(() => { save('vector', vector); }, [vector]);
  useEffect(() => { save('effect', effect); }, [effect]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { if (!busy) return; const h = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(h); }, [busy]);

  const voice = state.profiles.find((p) => p.id === voiceId) ?? state.profiles[0];
  const lang = detectLang(text);
  const route = routeEngine(lang, backends, activeId, manual || undefined);
  const engine = route.engine;
  const engineTags = engine?.expression_caps.tags ?? [];
  const hasGradedEngine = backends.some((b) => b.available && b.expression_caps.emotion === 'graded');
  const phrase = directionPhrase(dir);
  const speed = speedFor(dir, speedBase);
  const used = tagsIn(text);
  const ignoredTags = used.filter((x) => !engineTags.includes(x));
  const plan = planEmotion({ graded: route.graded, vector, intensity, phrase, alpha });
  const eta = estimate(text, lang, engine?.id ?? '');

  const request = (): GenerateRequest | null => voice ? {
    text: text.trim(), profileId: voice.id, language: engineLanguage(lang, voice.language, route.graded), speed, effectPreset: effect,
    engine: engine && engine.id !== activeId ? engine.id : undefined, ...plan, seed: seed.trim() ? Number(seed) : null,
  } : null;

  const addTag = (tag: string) => {
    const el = area.current;
    const next = insertTag(text, el?.selectionStart ?? text.length, el?.selectionEnd ?? text.length, tag);
    setText(next.text);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(next.caret, next.caret); });
  };
  const pick = (axis: keyof Direction, id: string) => setDir((d) => ({ ...d, [axis]: d[axis] === id ? undefined : id }));

  const run = async () => {
    const r = request();
    if (!r || !r.text || busy) return;
    setError(null);
    setBusy({ started: Date.now(), eta: eta.gen });
    abort.current = new AbortController();
    try {
      const res = await generate(r, abort.current.signal);
      if (engine) learn(engine.id, res.seconds, res.genSeconds);
      const mood = r.emoVector ? 'vector' : directionKo(dir) || '—';
      setTakes((x) => [{ ...res, label: [splitProfileName(voice!.name).title, engine?.id, mood, `×${speed}`].join(' · '), text: r.text }, ...x].slice(0, 12));
    } catch (e) {
      if (e instanceof DemoError) onDemoGenerate();
      else if (!(e instanceof DOMException && e.name === 'AbortError')) setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const copyCurl = async () => {
    const r = request();
    if (!r) return;
    try { await navigator.clipboard.writeText(curlFor(r)); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };

  const lockReason = !hasGradedEngine ? t('studio.locked.engine') : !route.graded ? t('studio.locked.lang', { langs: GRADED_LANGS.map((l) => LANG_LABEL[l]).join(', ') }) : undefined;
  const elapsed = busy ? (now - busy.started) / 1000 : 0;

  return (
    <article className="vm-studio" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void run(); } }}>
      <header className="vm-page-head">
        <p className="vm-kicker">{t('studio.kicker')}</p>
        <h1>{t('studio.title')}</h1>
        <p className="vm-lede">{t('studio.lede')}</p>
      </header>

      <div className="vm-studio-grid">
        <section className="vm-card">
          <h3>{t('studio.voice')}</h3>
          <VoicePicker profiles={state.profiles} pins={state.pins} value={voice?.id ?? ''} onChange={setVoiceId} />
          <h3 className="vm-gap">{t('studio.route')}</h3>
          <div className="vm-route">
            <span className="vm-badge">{LANG_LABEL[lang]}</span>
            <span>→</span>
            <b>{engine?.id ?? '—'}</b>
            <span className={`vm-badge ${route.graded ? 'is-v4' : ''}`}>{route.graded ? '8-axis' : engine?.expression_caps.emotion === 'direction' ? 'direction' : `${engineTags.length} tags`}</span>
          </div>
          <select className="vm-input" value={manual} onChange={(e) => setManual(e.target.value)} aria-label={t('studio.manual')}>
            <option value="">{t('studio.route')}</option>
            {backends.filter((b) => b.available && b.supports_cloning).map((b) => <option key={b.id} value={b.id}>{t('studio.manual')}: {b.id}</option>)}
          </select>
          {route.graded && <p className="vm-note">{t('studio.slow')}</p>}
        </section>

        <section className="vm-card">
          <h3>{t('studio.script')} <small className="vm-muted">⌘/Ctrl + Enter</small></h3>
          <textarea ref={area} className="vm-input vm-textarea" value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={5000} />
          <div className="vm-tag-head">
            <span>{t('studio.tags')} <small>{engine ? `${engine.id}: ${engineTags.length}` : ''}</small></span>
            <small>{t('studio.tags.hint')}</small>
          </div>
          <div className="vm-tags">
            {(engineTags.length ? engineTags : OMNIVOICE_TAGS.map((x) => x.tag)).map((tag) => {
              const meta = TAG_LABELS.get(tag);
              return (
                <button key={tag} onClick={() => addTag(tag)} disabled={!engineTags.includes(tag)} title={`${tag} — ${meta?.hint ?? ''}`}>
                  <b>{locale === 'ko' ? meta?.label ?? tag : tag.replace(/[[\]]/g, '')}</b>{locale === 'ko' && <code>{tag}</code>}
                </button>
              );
            })}
          </div>
          {ignoredTags.length > 0 && <p className="vm-warn">{engine?.id}: {[...new Set(ignoredTags)].join(' ')} ✕</p>}
        </section>
      </div>

      <section className="vm-section vm-card">
        <EmotionMixer vector={vector} setVector={setVector} intensity={intensity} setIntensity={setIntensity} locked={!route.graded} lockReason={lockReason} />
      </section>

      <section className="vm-section">
        <header className="vm-section-head"><p className="vm-kicker">RECIPES</p><h2>{t('studio.recipes')}</h2></header>
        <div className="vm-recipes">
          {RECIPES.map((r) => (
            <button key={r.id} className="vm-recipe" onClick={() => { setText((x) => applyRecipeText(x, r)); setDir(r.direction); }}>
              <small>{r.kicker}</small>
              <strong>{locale === 'ko' ? r.title : r.en}</strong>
              <em>{r.tag ?? '—'} · {directionKo(r.direction)}</em>
            </button>
          ))}
        </div>
      </section>

      <details className="vm-section vm-card vm-details">
        <summary><span className="vm-kicker">DIRECTION</span> {t('studio.direction')} {phrase && <code>{phrase}</code>}</summary>
        {DIRECTION_AXES.map(({ axis, title, options }) => (
          <div className="vm-axis" key={axis}>
            <span>{title}</span>
            <div className="vm-chips">
              {options.map((o) => <button key={o.id} className={dir[axis] === o.id ? 'is-on' : ''} onClick={() => pick(axis, o.id)}>{locale === 'ko' ? o.ko : o.id}</button>)}
            </div>
          </div>
        ))}
        <button className="vm-btn is-small vm-gap" onClick={() => setDir({})}>{t('studio.reset')}</button>
      </details>

      <section className="vm-section vm-card vm-press">
        <div className="vm-press-controls">
          <label className="vm-slider">
            <span>{t('studio.speed')} <b>×{speedBase.toFixed(2)}</b> → ×{speed}</span>
            <input type="range" min={0.6} max={1.4} step={0.02} value={speedBase} onChange={(e) => setSpeedBase(Number(e.target.value))} />
          </label>
          <label>
            <span>{t('studio.master')}</span>
            <select className="vm-input" value={effect} onChange={(e) => setEffect(e.target.value)}>
              {(effects.length ? effects : [{ id: 'broadcast', label: 'Broadcast', icon: '📻' }]).map((p) => <option key={p.id} value={p.id}>{p.icon} {p.label}</option>)}
            </select>
          </label>
          <label>
            <span>{t('studio.seed')}</span>
            <input className="vm-input" inputMode="numeric" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, '').slice(0, 9))} placeholder={t('studio.random')} />
          </label>
        </div>

        <Coverage graded={route.graded} engineId={engine?.id ?? '-'} mode={engine?.expression_caps.emotion ?? 'none'} tags={used.length - ignoredTags.length} plan={plan} speed={speed} />

        <div className="vm-press-go">
          <button className="vm-btn is-primary is-big" onClick={run} disabled={!!busy || !voice || !text.trim() || !state.engines}>
            {busy ? `${t('studio.busy')} ${fmtSec(elapsed)} / ~${fmtSec(busy.eta)}` : t('studio.go')}
          </button>
          {busy && <button className="vm-btn" onClick={() => abort.current?.abort()}>{t('studio.cancel')}</button>}
          <button className="vm-btn" onClick={copyCurl}>{copied ? t('studio.copied') : t('studio.copyCurl')}</button>
          {!busy && <small className="vm-muted">≈ {fmtSec(eta.audio)} audio · ~{fmtSec(eta.gen)}</small>}
        </div>
        {busy && <div className="vm-progress"><i style={{ width: `${Math.min(96, (elapsed / Math.max(1, busy.eta)) * 100)}%` }} /></div>}
        {error && <p className="vm-error">{error}</p>}
      </section>

      {takes.length > 0 && (
        <section className="vm-section">
          <header className="vm-section-head"><p className="vm-kicker">TAKES</p><h2>{t('studio.takes')}</h2></header>
          <div className="vm-takes">
            {takes.map((x) => (
              <figure key={x.url} className="vm-take">
                <figcaption><b>{x.label}</b><small>{x.seconds.toFixed(1)}s · gen {x.genSeconds.toFixed(1)}s · seed {x.seed || '-'}</small></figcaption>
                <p>{x.text}</p>
                <audio controls src={x.url} preload="metadata" />
                <a className="vm-btn is-small" href={x.url} download={`voice-magazine-${x.audioId || 'take'}.wav`}>{t('studio.save')}</a>
              </figure>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function Coverage({ graded, engineId, mode, tags, plan, speed }: {
  graded: boolean; engineId: string; mode: string; tags: number; plan: ReturnType<typeof planEmotion>; speed: number;
}) {
  const t = useT();
  const rows: [string, boolean, string][] = [
    ['tags', tags > 0, tags > 0 ? `${tags}` : '—'],
    ['direction', mode === 'direction' && !!plan.emotion, mode === 'direction' ? (plan.emotion ?? '—') : '✕'],
    ['8-axis', graded && !!plan.emoVector, graded ? (plan.emoVector ? '✓' : plan.emoText ? `text · α${plan.emoAlpha}` : '—') : '✕'],
    ['speed', true, `×${speed}`],
  ];
  return (
    <div className="vm-coverage" aria-label={t('studio.coverage')}>
      <small>{t('studio.coverage')} · {engineId}</small>
      <ul>{rows.map(([k, ok, v]) => <li key={k} className={ok ? 'is-ok' : ''}><i />{k}<em>{v}</em></li>)}</ul>
    </div>
  );
}

export function EngineDown({ error, onDemo }: { error: string; onDemo?: () => void }) {
  const t = useT();
  return (
    <div className="vm-card vm-down">
      <h2>{t('down.title')}</h2>
      <p>{t('down.body')}</p>
      <p className="vm-note">{error}</p>
      {onDemo && <button className="vm-btn is-primary" onClick={onDemo}>{t('cover.cta.demo')}</button>}
    </div>
  );
}
