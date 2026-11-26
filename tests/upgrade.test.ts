import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLang, engineLanguage, routeEngine } from '../src/lang.ts';
import { planEmotion, scaleVector, MOODS } from '../src/emotion.ts';
import { moodText } from '../src/SceneBoard.tsx';
import { curlFor, generateForm } from '../src/api.ts';
import { encodeWav } from '../src/wav.ts';
import type { Backend } from '../src/api.ts';

const be = (id: string, emotion: 'graded' | 'direction' | 'none', available = true, tags: string[] = []): Backend =>
  ({ id, display_name: id, available, supports_cloning: true, supports_emotion: emotion === 'graded', expression_caps: { emotion, tags } });
const BACKENDS = [be('omnivoice', 'none', true, ['[laughter]', '[sigh]', '[surprise-wa]']), be('indextts2', 'graded')];

test('detectLang ignores reaction tags', () => {
  assert.equal(detectLang('[laughter] 안녕하세요'), 'ko');
  assert.equal(detectLang('[sigh] Hello there'), 'en');
  assert.equal(detectLang('こんにちは、元気ですか'), 'ja');
  assert.equal(detectLang('你好，今天怎么样'), 'zh');
  assert.equal(detectLang('¿Dónde está la estación?'), 'es');
});

test('routeEngine: graded for supported languages, active engine for Korean', () => {
  assert.equal(routeEngine('en', BACKENDS, 'omnivoice').engine?.id, 'indextts2');
  assert.equal(routeEngine('en', BACKENDS, 'omnivoice').graded, true);
  const ko = routeEngine('ko', BACKENDS, 'omnivoice');
  assert.equal(ko.engine?.id, 'omnivoice');
  assert.equal(ko.graded, false);
  assert.equal(ko.reason, 'lang-not-graded');
  assert.equal(routeEngine('en', [BACKENDS[0], be('indextts2', 'graded', false)], 'omnivoice').engine?.id, 'omnivoice');
  assert.equal(routeEngine('en', BACKENDS, 'omnivoice', 'omnivoice').graded, false);
});

test('engineLanguage: ISO codes for graded, names otherwise', () => {
  assert.equal(engineLanguage('en', 'Korean', true), 'en');
  assert.equal(engineLanguage('en', 'Korean', false), 'English');
  assert.equal(engineLanguage('ko', 'Korean', false), 'Korean');
});

test('planEmotion follows the engine contract (vector XOR text; alpha only with text)', () => {
  const v = MOODS.find((m) => m.id === 'shocked')!.vector;
  const p1 = planEmotion({ graded: true, vector: v, intensity: 0.5, phrase: 'happy', alpha: 0.6 });
  assert.ok(p1.emoVector && !p1.emoText && p1.emoAlpha === undefined && !p1.emotion);
  assert.deepEqual(JSON.parse(p1.emoVector!), scaleVector(v, 0.5));
  const p2 = planEmotion({ graded: true, vector: Array(8).fill(0), intensity: 1, phrase: 'warm, slow pace', alpha: 0.7 });
  assert.deepEqual(p2, { emoText: 'warm, slow pace', emoAlpha: 0.7 });
  assert.deepEqual(planEmotion({ graded: false, vector: v, intensity: 1, phrase: 'warm', alpha: 0.6 }), { emotion: 'warm' });
  assert.deepEqual(planEmotion({ graded: true, vector: Array(8).fill(0), intensity: 1, phrase: '', alpha: 0.6 }), {});
});

test('moodText maps a mood to a supported reaction tag once', () => {
  const tags = ['[laughter]', '[sigh]', '[surprise-wa]'];
  assert.equal(moodText('어?', 'shocked', tags), '[surprise-wa] 어?');
  assert.equal(moodText('[surprise-wa] 어?', 'shocked', tags), '[surprise-wa] 어?');
  assert.equal(moodText('응', 'furious', tags), '응');
  assert.equal(moodText('응', '', tags), '응');
});

test('generate form and curl are consistent', () => {
  const r = { text: "it's me", profileId: 'p1', language: 'en', speed: 1, effectPreset: 'raw', engine: 'indextts2', emoVector: '[0,0,0,0,0,0,1,0]' };
  const f = Object.fromEntries(generateForm(r));
  assert.equal(f.engine, 'indextts2');
  assert.equal(f.emo_vector, '[0,0,0,0,0,0,1,0]');
  assert.ok(!('emo_alpha' in f));
  assert.match(curlFor(r), /-F 'text=it'\\''s me'/);
});

test('encodeWav writes a valid 16-bit mono header', async () => {
  const blob = encodeWav(new Float32Array([0, 0.5, -0.5, 1]), 24000);
  const v = new DataView(await blob.arrayBuffer());
  assert.equal(v.getUint32(24, true), 24000);
  assert.equal(v.getUint16(34, true), 16);
  assert.equal(v.getUint32(40, true), 8);
});
