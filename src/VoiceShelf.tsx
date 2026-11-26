import { useMemo, useState } from 'react';
import { api, profileSource, splitProfileName } from './api';
import type { EngineState } from './App';
import { load, save } from './store';
import { useT } from './i18n';


export function VoiceShelf({ state, voiceId, useVoice }: { state: EngineState; voiceId: string; useVoice: (id: string) => void }) {
  const t = useT();
  const [source, setSource] = useState<string>('전체');
  const [section, setSection] = useState<string>('전체');
  const [query, setQuery] = useState('');
  const [favs, setFavs] = useState<string[]>(() => load('favs', state.pins.map((d) => d.id)));
  const [playing, setPlaying] = useState<string | null>(null);
  const [exported, setExported] = useState<Record<string, string>>({});

  const designated = new Map(state.pins.map((d) => [d.id, d.role]));

  const SOURCES = useMemo(() => ['전체', ...new Set(state.profiles.map(profileSource))], [state.profiles]);
  const sections = useMemo(() => {
    const c = new Map<string, number>();
    for (const p of state.profiles) { const s = splitProfileName(p.name).section; c.set(s, (c.get(s) ?? 0) + 1); }
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [state.profiles]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.profiles
      .filter((p) => source === '전체' || profileSource(p) === source)
      .filter((p) => section === '전체' || splitProfileName(p.name).section === section)
      .filter((p) => !q || `${p.name} ${p.ref_text} ${p.id}`.toLowerCase().includes(q))
      .sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)) || a.name.localeCompare(b.name, 'ko'));
  }, [state.profiles, source, section, query, favs]);

  const toggleFav = (id: string) => setFavs((f) => { const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]; save('favs', n); return n; });

  const exportPack = async (id: string) => {
    setExported((e) => ({ ...e, [id]: '…' }));
    try {
      const r = (await api.postJson(`/marketplace/export/${encodeURIComponent(id)}`, {})) as Record<string, unknown>;
      setExported((e) => ({ ...e, [id]: String(r.path ?? r.filename ?? r.file ?? JSON.stringify(r)).slice(0, 160) }));
    } catch (err) {
      setExported((e) => ({ ...e, [id]: `실패: ${err instanceof Error ? err.message : err}` }));
    }
  };

  return (
    <article>
      <header className="vm-page-head">
        <p className="vm-kicker">{t('shelf.kicker')}</p>
        <h1>{t('shelf.title')} <small className="vm-count">{state.profiles.length}</small></h1>
        <p className="vm-lede">{t('shelf.lede')}</p>
      </header>

      <div className="vm-filters">
        <div className="vm-chips">{SOURCES.map((s) => <button key={s} className={source === s ? 'is-on' : ''} onClick={() => setSource(s)}>{s === '전체' ? t('shelf.all') : s}</button>)}</div>
        <div className="vm-chips">
          <button className={section === '전체' ? 'is-on' : ''} onClick={() => setSection('전체')}>{t('shelf.allSections')}</button>
          {sections.map(([s, n]) => <button key={s} className={section === s ? 'is-on' : ''} onClick={() => setSection(s)}>{s} <small>{n}</small></button>)}
        </div>
        <input className="vm-input" placeholder={t('shelf.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <p className="vm-note">{list.length} / {state.profiles.length} · ★ {favs.length}</p>
      </div>

      <div className="vm-shelf">
        {list.map((p) => {
          const { section: sec, title } = splitProfileName(p.name);
          const src = profileSource(p);
          return (
            <article key={p.id} className={`vm-voice ${voiceId === p.id ? 'is-current' : ''}`}>
              <header>
                <span className={`vm-badge is-${src === 'Local' ? 'v4' : src.startsWith('Demo') ? 'qa' : 'tc'}`}>{src}</span>
                <button className={`vm-star ${favs.includes(p.id) ? 'is-on' : ''}`} onClick={() => toggleFav(p.id)} aria-label="★">★</button>
              </header>
              <small className="vm-voice-sec">{sec}</small>
              <h3>{title}</h3>
              {designated.has(p.id) && <p className="vm-voice-role">★ {designated.get(p.id)}</p>}
              <p className="vm-voice-ref">“{p.ref_text.slice(0, 70)}{p.ref_text.length > 70 ? '…' : ''}”</p>
              {playing === p.id
                ? <audio controls autoPlay src={api.profileAudioUrl(p.id)} onEnded={() => setPlaying(null)} />
                : <button className="vm-btn" onClick={() => setPlaying(p.id)}>{t('shelf.listen')}</button>}
              <div className="vm-voice-actions">
                <button className="vm-btn is-primary" onClick={() => useVoice(p.id)}>{t('shelf.use')}</button>
                <button className="vm-btn" onClick={() => exportPack(p.id)}>{t('shelf.pack')}</button>
              </div>
              {exported[p.id] && <p className="vm-note">{exported[p.id]}</p>}
              <code className="vm-id">{p.id}</code>
            </article>
          );
        })}
      </div>
    </article>
  );
}
