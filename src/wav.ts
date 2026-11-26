// Join several takes into one WAV in the browser (scene export). No uploads.

export async function joinTakes(urls: string[], gapMs = 350): Promise<Blob> {
  const ctx = new OfflineAudioContext(1, 1, 24000);
  const buffers: AudioBuffer[] = [];
  for (const u of urls) {
    const data = await (await fetch(u)).arrayBuffer();
    buffers.push(await ctx.decodeAudioData(data));
  }
  const rate = buffers[0]?.sampleRate ?? 24000;
  const gap = Math.round((gapMs / 1000) * rate);
  const total = buffers.reduce((n, b) => n + resampledLength(b, rate), 0) + gap * Math.max(0, buffers.length - 1);
  const out = new Float32Array(total);
  let pos = 0;
  buffers.forEach((b, i) => {
    const mono = toMono(b, rate);
    out.set(mono, pos);
    pos += mono.length + (i < buffers.length - 1 ? gap : 0);
  });
  return encodeWav(out, rate);
}

function resampledLength(b: AudioBuffer, rate: number) {
  return Math.round(b.length * (rate / b.sampleRate));
}

function toMono(b: AudioBuffer, rate: number): Float32Array {
  const len = resampledLength(b, rate);
  const out = new Float32Array(len);
  const ratio = b.sampleRate / rate;
  for (let c = 0; c < b.numberOfChannels; c++) {
    const ch = b.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] += ch[Math.min(ch.length - 1, Math.floor(i * ratio))] / b.numberOfChannels;
  }
  return out;
}

export function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}
