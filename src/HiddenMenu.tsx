import { useState } from 'react';
import { BASE, api } from './api';
import { HIDDEN_SECTIONS, type HiddenFeature } from './hidden';
import { useT } from './i18n';

export function HiddenMenu() {
  const t = useT();
  return (
    <article>
      <header className="vm-page-head">
        <p className="vm-kicker">{t('hidden.kicker')}</p>
        <h1>{t('hidden.title')}</h1>
        <p className="vm-lede">{t('hidden.lede')}</p>
      </header>
      {HIDDEN_SECTIONS.map((s) => (
        <section key={s.id} className="vm-section vm-spread">
          <header className="vm-spread-head">
            <p className="vm-kicker">{s.kicker}</p>
            <h2>{s.title}</h2>
            <p>{s.lede}</p>
          </header>
          <div className="vm-hidden-grid">{s.items.map((f) => <HiddenCard key={f.id} f={f} />)}</div>
        </section>
      ))}
    </article>
  );
}

function HiddenCard({ f }: { f: HiddenFeature }) {
  const t = useT();
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [seconds, setSeconds] = useState('3');
  const [file, setFile] = useState<File | null>(null);

  const show = async (p: Promise<unknown>) => {
    setBusy(true);
    try { setOut(JSON.stringify(await p, null, 2).slice(0, 6000)); }
    catch (e) { setOut(`오류: ${e instanceof Error ? e.message : e}`); }
    finally { setBusy(false); }
  };

  const submitFile = async () => {
    if (!file || !f.fileField) return;
    const fd = new FormData();
    fd.set(f.fileField, file);
    await show(fetch(BASE + f.path, { method: 'POST', body: fd }).then(async (r) => {
      const body = await r.json().catch(() => ({ status: r.status }));
      if (!r.ok) throw new Error(typeof body.detail === 'string' ? body.detail : `HTTP ${r.status}`);
      return body;
    }));
  };

  const jobId = input.trim().replace(/[^A-Za-z0-9_-]/g, '');

  return (
    <div className="vm-card vm-hidden">
      <code className="vm-path">{f.path}</code>
      <h3>{f.title}</h3>
      <p>{f.desc}</p>

      {f.kind === 'get' && <button className="vm-btn" disabled={busy} onClick={() => show(api.getJson(f.path))}>{t('hidden.open')}</button>}

      {f.kind === 'direction' && (
        <div className="vm-row">
          <input className="vm-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="urgent and surprised" />
          <button className="vm-btn" disabled={busy || !input.trim()} onClick={() => show(api.director(input))}>분석</button>
        </div>
      )}

      {f.kind === 'ratefit' && (
        <div className="vm-row">
          <input className="vm-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="맞출 대사" />
          <input className="vm-input is-narrow" inputMode="decimal" value={seconds} onChange={(e) => setSeconds(e.target.value)} aria-label="초" />
          <button className="vm-btn" disabled={busy || !input.trim()} onClick={() => show(api.postJson(f.path, { text: input, slot_seconds: Number(seconds) || 3, target_lang: 'Korean' }))}>계산</button>
        </div>
      )}

      {f.kind === 'job' && (
        <>
          <input className="vm-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="더빙 작업 ID" />
          <div className="vm-chips">
            {f.variants!.map((v) => v.download
              ? <a key={v.label} className={`vm-chip ${jobId ? '' : 'is-disabled'}`} href={jobId ? `${BASE}${v.path}/${jobId}` : undefined} download>{v.label}</a>
              : <button key={v.label} disabled={!jobId || busy} onClick={() => show(api.getJson(`${v.path}/${jobId}`))}>{v.label}</button>)}
          </div>
        </>
      )}

      {f.kind === 'form' && (
        <div className="vm-row">
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button className="vm-btn" disabled={busy || !file} onClick={submitFile}>검사</button>
        </div>
      )}

      {out && <pre className="vm-out">{out}</pre>}
    </div>
  );
}
