import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ASSET, isDemo, profileSource, setDemo, splitProfileName, type Engines, type Health, type Profile } from './api';
import { EmotionStudio, EngineDown } from './EmotionStudio';
import { SceneBoard } from './SceneBoard';
import { HiddenMenu } from './HiddenMenu';
import { VoiceShelf } from './VoiceShelf';
import { Archive } from './Archive';
import { load, loadPins, save, type Pin } from './store';
import { HIDDEN_TOTAL_FOUND } from './hidden';
import { initialLocale, LocaleProvider, useT, type Locale, type TKey } from './i18n';

export type Page = 'cover' | 'studio' | 'scene' | 'shelf' | 'hidden' | 'archive';

const PAGES: { id: Page; no: string; key: TKey; short: TKey }[] = [
  { id: 'cover', no: '00', key: 'nav.cover', short: 'nav.cover' },
  { id: 'studio', no: '01', key: 'nav.studio', short: 'nav.studio.short' },
  { id: 'scene', no: '02', key: 'nav.scene', short: 'nav.scene.short' },
  { id: 'shelf', no: '03', key: 'nav.shelf', short: 'nav.shelf.short' },
  { id: 'hidden', no: '04', key: 'nav.hidden', short: 'nav.hidden.short' },
  { id: 'archive', no: '05', key: 'nav.archive', short: 'nav.archive.short' },
];

export interface EngineState { health: Health | null; engines: Engines | null; profiles: Profile[]; pins: Pin[]; error: string | null; loading: boolean; demo: boolean; }

export default function App() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  useEffect(() => { save('locale', locale); document.documentElement.lang = locale; }, [locale]);
  return (
    <LocaleProvider locale={locale}>
      <Magazine locale={locale} setLocale={setLocale} />
    </LocaleProvider>
  );
}

function Magazine({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const t = useT();
  const [page, setPage] = useState<Page>(() => {
    const h = location.hash.replace('#', '') as Page;
    return PAGES.some((p) => p.id === h) ? h : 'cover';
  });
  const [state, setState] = useState<EngineState>({ health: null, engines: null, profiles: [], pins: [], error: null, loading: true, demo: isDemo() });
  const [voiceId, setVoiceId] = useState<string>(() => load('voice', ''));
  const [demoNotice, setDemoNotice] = useState(false);

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const enginesP = api.engines();
      const [health, profiles, pins] = await Promise.all([api.health(), api.profiles(), loadPins()]);
      setState((s) => ({ ...s, health, profiles, pins, error: null, loading: false, demo: isDemo() }));
      enginesP.then((engines) => setState((s) => ({ ...s, engines }))).catch((e) => setState((s) => ({ ...s, error: e instanceof Error ? e.message : String(e) })));
      setVoiceId((v) => (profiles.some((p) => p.id === v) ? v : pins.find((p) => profiles.some((x) => x.id === p.id))?.id ?? profiles[0]?.id ?? ''));
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : String(e) }));
    }
  }, []);

  const enterDemo = () => { setDemo(true); void refresh(); };

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { history.replaceState(null, '', page === 'cover' ? location.pathname : `#${page}`); window.scrollTo({ top: 0 }); }, [page]);
  useEffect(() => { if (voiceId) save('voice', voiceId); }, [voiceId]);

  const useVoice = (id: string) => { setVoiceId(id); setPage('studio'); };
  const needsEngine = page !== 'cover' && page !== 'hidden';

  return (
    <div className="vm">
      <nav className="vm-rail" aria-label="Contents">
        <button className="vm-rail-logo" onClick={() => setPage('cover')} aria-label={t('nav.cover')}>
          <img src={ASSET('brand/app-icon-512.png')} alt="" />
        </button>
        {PAGES.slice(1).map((p) => (
          <button key={p.id} className={page === p.id ? 'is-on' : ''} onClick={() => setPage(p.id)} aria-current={page === p.id ? 'page' : undefined}>
            <span className="vm-rail-no">{p.no}</span>
            <span className="vm-rail-ko">{t(p.key)}</span>
          </button>
        ))}
      </nav>

      <div className="vm-shell">
        <header className="vm-masthead">
          <button className="vm-wordmark" onClick={() => setPage('cover')}>
            <small>ITBAENG9 · VOL.01 · 2026.11</small>
            <strong>Voice Magazine</strong>
          </button>
          <div className="vm-mast-right">
            <div className="vm-lang" role="group" aria-label="Language">
              <button className={locale === 'ko' ? 'is-on' : ''} onClick={() => setLocale('ko')}>한</button>
              <button className={locale === 'en' ? 'is-on' : ''} onClick={() => setLocale('en')}>EN</button>
            </div>
            <EngineLed state={state} onRetry={refresh} />
          </div>
        </header>

        {(state.demo || demoNotice) && (
          <div className="vm-demo-bar" role="status">
            {t('demo.banner')} <a href="https://github.com/Glohub-BK/voice-magazine#quick-start" target="_blank" rel="noreferrer">{t('demo.install')} →</a>
          </div>
        )}

        <main className="vm-main">
          {page === 'cover' && <Cover state={state} go={setPage} useVoice={useVoice} onDemo={enterDemo} />}
          {needsEngine && state.error && !state.demo
            ? <EngineDown error={state.error} onDemo={enterDemo} />
            : <>
              {page === 'studio' && <EmotionStudio state={state} voiceId={voiceId} setVoiceId={setVoiceId} onDemoGenerate={() => setDemoNotice(true)} />}
              {page === 'scene' && <SceneBoard state={state} onDemoGenerate={() => setDemoNotice(true)} />}
              {page === 'shelf' && <VoiceShelf state={state} voiceId={voiceId} useVoice={useVoice} />}
              {page === 'archive' && <Archive profiles={state.profiles} />}
            </>}
          {page === 'hidden' && <HiddenMenu />}
        </main>

        <footer className="vm-colophon">
          <p>{t('colophon.1')} <a href="https://github.com/Glohub-BK/voice-magazine" target="_blank" rel="noreferrer">Source (AGPL-3.0)</a> · <a href="https://github.com/debpalash/VoiceStudio" target="_blank" rel="noreferrer">VoiceStudio</a></p>
          <p>{t('colophon.2')}</p>
        </footer>
      </div>

      <nav className="vm-tabbar" aria-label="Contents">
        {PAGES.filter((p) => p.id !== 'archive').map((p) => (
          <button key={p.id} className={page === p.id ? 'is-on' : ''} onClick={() => setPage(p.id)}>
            <span>{p.no}</span>{t(p.short)}
          </button>
        ))}
      </nav>
    </div>
  );
}

function EngineLed({ state, onRetry }: { state: EngineState; onRetry: () => void }) {
  const t = useT();
  if (state.demo) return <div className="vm-led is-demo"><i />{t('led.demo')}</div>;
  if (state.loading && !state.health) return <div className="vm-led is-wait"><i />{t('led.checking')}</div>;
  if (state.error || !state.health) return <button className="vm-led is-off" onClick={onRetry} title={state.error ?? ''}><i />{t('led.off')}</button>;
  return <div className="vm-led is-on" title={state.health.device}><i />{state.engines?.tts.active ?? state.health.engine} · v{state.health.version}</div>;
}

function Cover({ state, go, useVoice, onDemo }: { state: EngineState; go: (p: Page) => void; useVoice: (id: string) => void; onDemo: () => void }) {
  const t = useT();
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of state.profiles) c[profileSource(p)] = (c[profileSource(p)] ?? 0) + 1;
    return c;
  }, [state.profiles]);
  const backends = state.engines?.tts.backends ?? [];
  const active = backends.find((b) => b.id === state.engines?.tts.active);
  const graded = backends.some((b) => b.available && b.expression_caps.emotion === 'graded');
  const byId = new Map(state.profiles.map((p) => [p.id, p]));
  const pins = state.pins.filter((p) => byId.has(p.id));

  return (
    <article className="vm-cover">
      <section className="vm-cover-hero">
        <div className="vm-cover-copy">
          <p className="vm-kicker">{t('cover.kicker')}</p>
          <h1>{t('cover.title1')}<br />{t('cover.title2')}</h1>
          <p className="vm-lede">{t('cover.lede')}</p>
          <div className="vm-cta">
            <button className="vm-btn is-primary" onClick={() => go('studio')}>{t('cover.cta.studio')}</button>
            <button className="vm-btn" onClick={() => go('scene')}>{t('cover.cta.scene')}</button>
            {state.error && !state.demo && <button className="vm-btn" onClick={onDemo}>{t('cover.cta.demo')}</button>}
          </div>
        </div>
        <figure className="vm-cover-art">
          <img src={ASSET('brand/cover-hero.jpg')} alt="ITbaeng9 mascot at a studio microphone" width={1200} height={800} />
        </figure>
      </section>

      <section className="vm-stats" aria-label="Numbers">
        <Stat loading={state.loading && !state.health} n={state.profiles.length} label={t('stat.voices')} sub={Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'} />
        <Stat loading={state.loading && !state.health} n={graded ? 8 : active?.expression_caps.tags.length ?? 0} label={graded ? '8-axis' : t('stat.tags')} sub={graded ? 'IndexTTS2 + 13 tags' : active?.id ?? '—'} />
        <Stat loading={state.loading && !state.health} n={backends.filter((b) => b.available).length} label={t('stat.engines')} sub={`/ ${backends.length}`} />
        <Stat n={HIDDEN_TOTAL_FOUND} label={t('stat.hidden')} sub="REA · OpenAPI diff" />
      </section>

      <section className="vm-section">
        <header className="vm-section-head"><p className="vm-kicker">PINNED</p><h2>{t('cover.pins')}</h2></header>
        {pins.length === 0 ? <p className="vm-note">{t('cover.pins.empty')}</p> : (
          <div className="vm-featured">
            {pins.map((d) => {
              const p = byId.get(d.id)!;
              return (
                <button key={d.id} className="vm-feature-card" onClick={() => useVoice(p.id)}>
                  <span className="vm-badge">{profileSource(p)}</span>
                  <strong>{d.role}</strong>
                  <small>{splitProfileName(p.name).title}</small>
                  {d.note && <em>{d.note}</em>}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="vm-section vm-compare">
        <header className="vm-section-head"><p className="vm-kicker">WHY</p><h2>{t('cover.vs')}</h2></header>
        <table>
          <thead><tr><th /><th>VoiceStudio</th><th>Voice Magazine</th></tr></thead>
          <tbody>
            <tr><th>Role</th><td>Engine + full production desktop app</td><td>Emotion-first front-end on top of it</td></tr>
            <tr><th>Emotion</th><td>Per-engine controls in different screens</td><td>One mixer · auto-routes each line to the most expressive engine</td></tr>
            <tr><th>Role-play</th><td>Stories editor</td><td>Character board: voice + mood per line, one-click scene WAV</td></tr>
            <tr><th>Hidden APIs</th><td>70 routes with no UI</td><td>Exposed: subtitles, stems, OpenAI-compatible API, watermark check</td></tr>
            <tr><th>Runs</th><td>Desktop</td><td>Any browser on the same machine · phone-friendly layout · demo without engine</td></tr>
          </tbody>
        </table>
      </section>

      <section className="vm-section vm-steps">
        <header className="vm-section-head"><p className="vm-kicker">QUICK START</p><h2>{t('cover.how')}</h2></header>
        <ol>
          <li><b>1</b>{t('cover.step1')}</li>
          <li><b>2</b>{t('cover.step2')}</li>
          <li><b>3</b>{t('cover.step3')}</li>
        </ol>
      </section>
    </article>
  );
}

function Stat({ n, label, sub, loading }: { n: number; label: string; sub: string; loading?: boolean }) {
  return (
    <div className="vm-stat">
      <strong>{loading ? '…' : n.toLocaleString()}</strong>
      <span>{label}</span>
      <small>{sub}</small>
    </div>
  );
}
