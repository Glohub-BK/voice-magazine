import { ASSET } from './api';
import { EMO_VECTOR_AXES, MOODS } from './emotion';
import { useLocale, useT } from './i18n';

const EN_AXIS: Record<string, string> = { happy: 'Joy', angry: 'Anger', sad: 'Sadness', afraid: 'Fear', disgusted: 'Disgust', melancholic: 'Melancholy', surprised: 'Surprise', calm: 'Calm' };

export function EmotionMixer({ vector, setVector, intensity, setIntensity, locked, lockReason }: {
  vector: number[]; setVector: (v: number[]) => void; intensity: number; setIntensity: (n: number) => void; locked: boolean; lockReason?: string;
}) {
  const t = useT();
  const locale = useLocale();
  const active = MOODS.find((m) => m.vector.every((x, i) => Math.abs(x - vector[i]) < 0.001));
  return (
    <div className={`vm-mixer ${locked ? 'is-locked' : ''}`}>
      <div className="vm-mixer-head">
        <div>
          <strong>{t('studio.mixer')}</strong> <small>{t('studio.mixer.sub')}</small>
        </div>
        <button className="vm-btn is-small" onClick={() => setVector(Array(8).fill(0))} disabled={locked}>{t('studio.reset')}</button>
      </div>
      {locked && lockReason && <p className="vm-lock">{lockReason}</p>}
      <div className="vm-moods" role="group" aria-label={t('studio.moods')}>
        {MOODS.map((m) => (
          <button key={m.id} className={active?.id === m.id ? 'is-on' : ''} disabled={locked} onClick={() => setVector(m.vector)}>
            {locale === 'ko' ? m.ko : m.en}
          </button>
        ))}
      </div>
      <div className="vm-faces">
        {EMO_VECTOR_AXES.map((a, i) => (
          <label key={a.id} className="vm-face" style={{ ['--lvl' as string]: String(vector[i]) }}>
            <img src={ASSET(`brand/emotions/${a.id}.png`)} alt="" width={64} height={64} />
            <span>{locale === 'ko' ? a.ko : EN_AXIS[a.id]} <b>{Math.round(vector[i] * 100)}</b></span>
            <input type="range" min={0} max={1} step={0.05} value={vector[i]} disabled={locked}
              aria-label={locale === 'ko' ? a.ko : EN_AXIS[a.id]}
              onChange={(e) => setVector(vector.map((x, j) => (j === i ? Number(e.target.value) : x)))} />
          </label>
        ))}
      </div>
      <label className="vm-slider vm-intensity">
        <span>{t('studio.intensity')} <b>{Math.round(intensity * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.05} value={intensity} disabled={locked} onChange={(e) => setIntensity(Number(e.target.value))} />
      </label>
    </div>
  );
}
