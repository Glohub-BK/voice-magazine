import { useEffect, useState } from 'react';
import { api, splitProfileName, type HistoryItem, type Profile } from './api';
import { useT } from './i18n';

export function Archive({ profiles }: { profiles: Profile[] }) {
  const t = useT();
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(30);
  const names = new Map(profiles.map((p) => [p.id, splitProfileName(p.name).title]));

  useEffect(() => {
    api.history().then(setItems).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  return (
    <article>
      <header className="vm-page-head">
        <p className="vm-kicker">{t('archive.kicker')}</p>
        <h1>{t('archive.title')}</h1>
        <p className="vm-lede">{t('archive.lede')}</p>
      </header>
      {error && <p className="vm-error">{error}</p>}
      {!items && !error && <p className="vm-note">…</p>}
      {items && items.length === 0 && <p className="vm-note">{t('archive.empty')}</p>}
      <ol className="vm-archive">
        {items?.slice(0, limit).map((h) => (
          <li key={h.id}>
            <time>{new Date(h.created_at * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
            <div>
              <b>{(h.profile_id && names.get(h.profile_id)) || 'design'}</b>
              <p>{h.text}</p>
              <small>{h.duration_seconds?.toFixed(1)}s · gen {h.generation_time?.toFixed(1)}s{h.seed != null ? ` · seed ${h.seed}` : ''}</small>
            </div>
            {open === h.id
              ? <audio controls autoPlay src={api.historyAudioUrl(h.id)} />
              : <button className="vm-btn" onClick={() => setOpen(h.id)}>{t('archive.listen')}</button>}
          </li>
        ))}
      </ol>
      {items && items.length > limit && <button className="vm-btn" onClick={() => setLimit((l) => l + 30)}>{t('archive.more')} ({items.length - limit})</button>}
    </article>
  );
}
