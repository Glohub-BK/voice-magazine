import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insertTag, directionPhrase, speedFor, emoVectorJson, tagsIn, applyRecipeText, RECIPES, OMNIVOICE_TAGS } from '../src/emotion.ts';
import { splitProfileName, profileSource } from '../src/api.ts';
// @ts-expect-error plain ESM module
import { checkCaller, isAllowedRoute } from '../server/engine-proxy.mjs';

test('insertTag pads with spaces at the caret', () => {
  assert.deepEqual(insertTag('안녕하세요반가워요', 5, 5, '[laughter]'), { text: '안녕하세요 [laughter] 반가워요', caret: 17 });
  assert.equal(insertTag('', 0, 0, '[sigh]').text, '[sigh]');
  assert.equal(insertTag('끝 ', 2, 2, '[sigh]').text, '끝 [sigh]');
});

test('OmniVoice tag set matches engine (13, ordered)', () => {
  assert.equal(OMNIVOICE_TAGS.length, 13);
  assert.equal(OMNIVOICE_TAGS[0].tag, '[laughter]');
  assert.equal(OMNIVOICE_TAGS.at(-1)!.tag, '[dissatisfaction-hnn]');
});

test('direction phrase and speed', () => {
  assert.equal(directionPhrase({ emotion: 'warm', intimacy: 'whispered', pace: 'slow' }), 'warm, whispered, slow pace');
  assert.equal(directionPhrase({ emotion: 'neutral', intimacy: 'conversational', pace: 'conversational' }), '');
  assert.equal(speedFor({ pace: 'slow' }), 0.88);
  assert.equal(speedFor({ pace: 'rushed' }, 1.4), 1.5);
});

test('emotion vector validation mirrors backend bounds', () => {
  assert.equal(emoVectorJson(Array(8).fill(0)), null);
  assert.equal(emoVectorJson([1.4, 0, 0, 0, 0, 0, 0, -1]), '[1,0,0,0,0,0,0,0]');
  assert.equal(emoVectorJson([0.5]), null);
});

test('tags and recipes', () => {
  assert.deepEqual(tagsIn('[sigh] 음 [surprise-wa]'), ['[sigh]', '[surprise-wa]']);
  const ask = RECIPES.find((r) => r.id === 'ask')!;
  assert.equal(applyRecipeText('정말요', ask), '정말요 [question-ah]');
  assert.equal(applyRecipeText('정말요 [question-ah]', ask), '정말요 [question-ah]');
});

test('profile naming and provenance', () => {
  assert.deepEqual(splitProfileName('[뉴스·다큐] Night Anchor'), { section: '뉴스·다큐', title: 'Night Anchor' });
  const base = { id: 'x', ref_text: '', language: 'Korean', kind: 'clone' };
  assert.equal(profileSource({ ...base, name: '[뉴스·다큐] Narrator', personality: '출처: StudioX v3.1 | ID-1' }), 'StudioX');
  assert.equal(profileSource({ ...base, name: 'Narrator', personality: 'Source: MyMic | take 3' }), 'MyMic');
  assert.equal(profileSource({ ...base, name: '[오디오북·장문] Reader', personality: '' }), 'Local');
  assert.equal(profileSource({ ...base, name: 'Demo Voice', is_demo: 1 }), 'Demo · QA');
});

test('relay refuses foreign hosts and origins', () => {
  assert.equal(checkCaller({ host: '127.0.0.1:5181' }), null);
  assert.equal(checkCaller({ host: '127.0.0.1:5181', origin: 'http://127.0.0.1:5181', 'sec-fetch-site': 'same-origin' }), null);
  assert.equal(checkCaller({ host: 'evil.example:5181' }), 'host-not-loopback');
  assert.equal(checkCaller({ host: '127.0.0.1:5181', origin: 'https://evil.example' }), 'cross-origin');
  assert.equal(checkCaller({ host: 'localhost:5181', 'sec-fetch-site': 'cross-site' }), 'cross-site');
});

test('relay allowlist blocks destructive routes', () => {
  assert.ok(isAllowedRoute('POST', '/generate'));
  assert.ok(isAllowedRoute('GET', '/profiles/abc12345/audio'));
  assert.ok(isAllowedRoute('GET', '/dub/srt/abc123'));
  assert.ok(!isAllowedRoute('DELETE', '/history'));
  assert.ok(!isAllowedRoute('PUT', '/profiles/abc12345'));
  assert.ok(!isAllowedRoute('POST', '/profiles'));
  assert.ok(!isAllowedRoute('GET', '/profiles/../system/logs/stream'));
  assert.ok(!isAllowedRoute('POST', '/api/cloud-sync/start'));
});
