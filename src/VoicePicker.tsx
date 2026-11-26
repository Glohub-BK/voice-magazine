import { useMemo, useState } from 'react';
import { profileSource, splitProfileName, type Profile } from './api';
import type { Pin } from './store';
import { useT } from './i18n';

export function VoicePicker({ profiles, pins, value, onChange, compact }: {
  profiles: Profile[]; pins: Pin[]; value: string; onChange: (id: string) => void; compact?: boolean;
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? profiles.filter((p) => `${p.name} ${p.id}`.toLowerCase().includes(q)) : profiles).slice(0, 500);
  }, [query, profiles]);
  const pinned = pins.filter((p) => profiles.some((x) => x.id === p.id));

  if (compact) {
    return (
      <select className="vm-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={t('studio.voice')}>
        {pinned.length > 0 && <optgroup label="★">{pinned.map((p) => <option key={`pin-${p.id}`} value={p.id}>{p.role}</option>)}</optgroup>}
        <optgroup label={t('studio.voice')}>{profiles.map((p) => <option key={p.id} value={p.id}>{splitProfileName(p.name).title}</option>)}</optgroup>
      </select>
    );
  }

  const current = profiles.find((p) => p.id === value);
  return (
    <div className="vm-voice-picker">
      {pinned.length > 0 && (
        <div className="vm-chips">
          {pinned.map((p) => <button key={p.id} className={value === p.id ? 'is-on' : ''} onClick={() => onChange(p.id)} title={p.note}>{p.role.split(' · ')[0]}</button>)}
        </div>
      )}
      <input className="vm-input" placeholder={`${t('studio.search')} (${profiles.length})`} value={query} onChange={(e) => setQuery(e.target.value)} />
      <select className="vm-input" value={value} onChange={(e) => onChange(e.target.value)} size={6} aria-label={t('studio.voice')}>
        {list.map((p) => <option key={p.id} value={p.id}>{p.name} · {profileSource(p)}</option>)}
      </select>
      {current && <p className="vm-note"><b>{splitProfileName(current.name).title}</b> · {current.language}</p>}
    </div>
  );
}
