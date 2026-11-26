// Voice Magazine → local VoiceStudio-compatible engine relay.
//
// The engine (default http://127.0.0.1:3900) rejects browser origins it does not
// know (CORS + browser_guard). Instead of widening that list, this relay accepts
// only same-origin requests to its own loopback host, strips browser identity
// headers, and forwards an explicit allowlist of routes. Destructive routes
// (DELETE / PUT, history clearing, profile edits) are never forwarded.

import http from 'node:http';

export const PROXY_PREFIX = '/vs';
export const ENGINE_URL = process.env.VOICE_ENGINE_URL || 'http://127.0.0.1:3900';

/** [method, path regex] pairs the magazine is allowed to reach. */
export const ROUTE_ALLOWLIST = [
  ['GET', /^\/health$/],
  ['GET', /^\/engines$/],
  ['GET', /^\/engines\/effects\/presets$/],
  ['GET', /^\/profiles$/],
  ['GET', /^\/profiles\/[A-Za-z0-9_-]{1,64}\/audio$/],
  ['GET', /^\/history$/],
  ['GET', /^\/audio\/[A-Za-z0-9_-]{1,64}\.(mp3|ogg|opus)$/],
  ['POST', /^\/generate$/],
  ['POST', /^\/tools\/direction$/],
  ['POST', /^\/tools\/rate-fit$/],
  ['GET', /^\/tools\/effects$/],
  ['GET', /^\/v1\/models$/],
  ['GET', /^\/v1\/audio\/voices$/],
  ['GET', /^\/v1\/audio\/capabilities$/],
  ['GET', /^\/\.well-known\/voicestudio-speech$/],
  ['GET', /^\/system\/errors\/recent$/],
  ['GET', /^\/system\/quarantine-status$/],
  ['GET', /^\/system\/asr-backends$/],
  ['GET', /^\/community\/sources$/],
  ['GET', /^\/gallery\/categories$/],
  ['GET', /^\/marketplace\/browse$/],
  ['POST', /^\/marketplace\/export\/[A-Za-z0-9_-]{1,64}$/],
  ['GET', /^\/dub\/history$/],
  ['GET', /^\/dub\/(srt|vtt|ass|tracks|segments-text|export-stems|export-segments|download-mp3)\/[A-Za-z0-9_-]{1,64}$/],
  ['POST', /^\/watermark\/detect$/],
  ['POST', /^\/personas\/inspect$/],
];

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);
const STRIP_REQUEST_HEADERS = ['origin', 'referer', 'cookie', 'host', 'connection', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest'];

export function isAllowedRoute(method, path) {
  return ROUTE_ALLOWLIST.some(([m, re]) => m === method && re.test(path));
}

/**
 * Same-origin + loopback check. Blocks DNS-rebinding (foreign Host) and
 * cross-site pages (foreign Origin / Sec-Fetch-Site) from driving the engine.
 */
export function checkCaller(headers) {
  const host = String(headers.host || '');
  const hostname = host.replace(/:\d+$/, '');
  if (!LOOPBACK_HOSTS.has(hostname)) return 'host-not-loopback';
  const origin = headers.origin;
  if (origin && origin !== `http://${host}`) return 'cross-origin';
  const site = headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return 'cross-site';
  return null;
}

/** Connect-style middleware usable from Vite dev server and the static server. */
export function engineProxy({ engineUrl = ENGINE_URL } = {}) {
  const target = new URL(engineUrl);
  return function voiceMagazineEngineProxy(req, res, next) {
    const url = req.url || '';
    if (!url.startsWith(PROXY_PREFIX + '/')) return next();
    const upstreamPath = url.slice(PROXY_PREFIX.length);
    const pathname = upstreamPath.split('?')[0];
    const method = (req.method || 'GET').toUpperCase();

    const refusal = checkCaller(req.headers);
    if (refusal) return deny(res, 403, refusal);
    if (!isAllowedRoute(method, pathname)) return deny(res, 404, 'route-not-in-magazine');

    const headers = { ...req.headers };
    for (const h of STRIP_REQUEST_HEADERS) delete headers[h];
    headers.host = target.host;

    const upstream = http.request(
      { hostname: target.hostname, port: target.port, path: upstreamPath, method, headers },
      (up) => {
        const out = { ...up.headers };
        delete out['access-control-allow-origin'];
        delete out['access-control-allow-credentials'];
        delete out['set-cookie'];
        res.writeHead(up.statusCode || 502, out);
        up.pipe(res);
      },
    );
    upstream.setTimeout(20 * 60 * 1000, () => upstream.destroy(new Error('engine timeout')));
    upstream.on('error', (err) => {
      if (!res.headersSent) deny(res, 502, 'engine-unreachable', err.message);
      else res.destroy();
    });
    req.pipe(upstream);
  };
}

function deny(res, status, code, message) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: code, message: message || code }));
}
