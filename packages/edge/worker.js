/**
 * Ghost Continuum edge worker - defensive tripwire layer in front of your site.
 * Set SITE_SEED and UPSTREAM in wrangler.toml [vars].
 * UPSTREAM must be the origin hostname (e.g. *.pages.dev), NOT the Worker route hostname.
 */

const TRIPWIRE = '/.__dm/tripwire';
const SENTINEL = '/.__dm/sentinel.js';
const STATUS = '/.__dm/status';
const SCORE_ROTATE = 8;
const SCORE_DECAY = 1;

const UPSTREAM_HEADERS = ['accept', 'accept-language', 'accept-encoding', 'user-agent', 'if-none-match', 'if-modified-since'];

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function dailySeed(siteSeed, date = new Date()) {
  return `${siteSeed}:${date.toISOString().slice(0, 10)}`;
}

function derivePaths(seed, count = 8, generation = 0) {
  const paths = new Set();
  let i = 0;
  while (paths.size < count) {
    const h = fnv1a(`${seed}:gen${generation}:${i}`);
    paths.add(`/.__dm/${h.slice(0, 10)}/gate`);
    paths.add(`/.__dm/${h.slice(2, 12)}`);
    i++;
  }
  return [...paths].slice(0, count);
}

function buildId(siteSeed, generation = 0) {
  return fnv1a(`${dailySeed(siteSeed)}:g${generation}`).slice(0, 16);
}

function eventScore(type) {
  if (type === 'honeypot-hit' || type === 'honeypot-click') return 5;
  if (type === 'script-tamper') return 6;
  if (type === 'sentinel-alive') return 0;
  return 1;
}

function clientScript(paths, id) {
  return `(function(){"use strict";var B=${JSON.stringify(id)},E=${JSON.stringify(TRIPWIRE)},P=${JSON.stringify(paths)};
function r(t,d){try{var b=JSON.stringify({t:t,d:d,b:B,ts:Date.now()});navigator.sendBeacon?navigator.sendBeacon(E,b):fetch(E,{method:"POST",body:b,keepalive:!0,headers:{"Content-Type":"application/json"}})}catch(x){}}
function h(){if(!document.body)return;P.forEach(function(p){var a=document.createElement("a");a.href=p;a.setAttribute("aria-hidden","true");a.tabIndex=-1;a.style.cssText="position:absolute;left:-9999px;opacity:0;pointer-events:none";a.textContent="settings";a.addEventListener("click",function(e){e.preventDefault();r("honeypot-click",p)});document.body.appendChild(a)})}
function w(){document.querySelectorAll("script[data-dm-protected]").forEach(function(el){new MutationObserver(function(){r("script-tamper",el.src||"inline")}).observe(el,{attributes:true,attributeFilter:["src","integrity"]})})}
function f(){r("sentinel-alive",{path:location.pathname,ref:document.referrer||""})}
function boot(){window.__dmAlive=1;h();w();f()}
setTimeout(function(){if(!window.__dmAlive){r("sentinel-fallback","script-blocked")}},3000);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();})();`;
}

async function loadObserver(kv, siteSeed, generation) {
  const key = `dm:observer:${siteSeed}`;
  const raw = kv ? await kv.get(key) : null;
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      /* fall through */
    }
  }
  return {
    generation,
    paths: derivePaths(dailySeed(siteSeed), 8, generation),
    buildId: buildId(siteSeed, generation),
    rotatedAt: Date.now(),
    totalHits: 0,
  };
}

async function saveObserver(kv, siteSeed, state) {
  if (!kv) return;
  await kv.put(`dm:observer:${siteSeed}`, JSON.stringify(state), { expirationTtl: 172800 });
}

async function tripwireAllowed(kv, ip) {
  if (!kv || !ip) return true;
  const key = `dm:rate:${ip}`;
  const raw = await kv.get(key);
  const count = raw ? parseInt(raw, 10) : 0;
  if (count >= 60) return false;
  await kv.put(key, String(count + 1), { expirationTtl: 60 });
  return true;
}

async function recordEvent(kv, ip, type, detail) {
  if (!kv || !ip) return { score: 0 };

  const scoreKey = `dm:score:${ip}`;
  const raw = await kv.get(scoreKey);
  let record = { score: 0, hits: [] };
  if (raw) {
    try {
      record = JSON.parse(raw);
    } catch {
      record = { score: 0, hits: [] };
    }
  }

  record.score = Math.max(0, record.score - SCORE_DECAY) + eventScore(type);
  record.hits.push({ type, detail, ts: Date.now() });
  record.hits = record.hits.slice(-30);
  await kv.put(scoreKey, JSON.stringify(record), { expirationTtl: 86400 });

  return { score: record.score };
}

function upstreamHeaders(request) {
  const headers = new Headers();
  for (const name of UPSTREAM_HEADERS) {
    const v = request.headers.get(name);
    if (v) headers.set(name, v);
  }
  return headers;
}

function injectSentinel(html) {
  const headTag = `<script src="${SENTINEL}" data-dm-protected defer></script>`;
  if (html.includes('</head>')) return html.replace('</head>', `${headTag}</head>`);
  return html + headTag;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const kv = env.DM_KV;
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const siteSeed = env.SITE_SEED || 'example.com';
    const upstreamHost = env.UPSTREAM || 'example.pages.dev';

    let state = await loadObserver(kv, siteSeed, 0);

    if (url.pathname === STATUS) {
      return new Response(
        JSON.stringify({
          ok: true,
          passive: true,
          buildId: state.buildId,
          generation: state.generation,
          siteSeed,
          totalHits: state.totalHits || 0,
        }),
        { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } },
      );
    }

    if (url.pathname === SENTINEL) {
      return new Response(clientScript(state.paths, state.buildId), {
        headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' },
      });
    }

    const trapPaths = new Set([
      ...state.paths,
      ...derivePaths(dailySeed(siteSeed), 8, state.generation || 0),
    ]);
    if (trapPaths.has(url.pathname)) {
      return new Response('trap', { status: 404, headers: { 'X-DM-Trap': '1', 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === TRIPWIRE && request.method === 'POST') {
      if (!(await tripwireAllowed(kv, ip))) {
        return new Response('rate limited', { status: 429 });
      }
      let body = {};
      try {
        body = await request.json();
      } catch {
        /* empty */
      }
      const type = body.t || 'tripwire';
      const { score } = await recordEvent(kv, ip, type, body.d);
      console.log(JSON.stringify({ kind: `dm-${type}`, ip, score, ts: Date.now() }));
      state.totalHits = (state.totalHits || 0) + 1;
      if (score >= SCORE_ROTATE) {
        state.generation = (state.generation || 0) + 1;
        state.paths = derivePaths(dailySeed(siteSeed), 8, state.generation);
        state.buildId = buildId(siteSeed, state.generation);
        state.rotatedAt = Date.now();
      }
      await saveObserver(kv, siteSeed, state);
      return new Response(JSON.stringify({ ok: true, score }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const upstreamUrl = `https://${upstreamHost}${url.pathname}${url.search}`;
    const method = request.method === 'GET' || request.method === 'HEAD' ? request.method : request.method;
    const upstream = await fetch(upstreamUrl, {
      method,
      headers: upstreamHeaders(request),
      body: method === 'GET' || method === 'HEAD' ? undefined : request.body,
      redirect: 'follow',
    });

    const ct = upstream.headers.get('content-type') || '';
    if (ct.includes('text/html') && request.method === 'GET') {
      const html = await upstream.text();
      const injected = injectSentinel(html);
      // Preserve origin security/cache headers (Pages _headers). Do not strip CSP/HSTS.
      const headers = passThroughResponseHeaders(upstream.headers);
      headers.set('Content-Type', ct.includes('charset') ? ct : 'text/html; charset=utf-8');
      // Ensure baseline security if origin omitted them
      if (!headers.has('X-Content-Type-Options')) headers.set('X-Content-Type-Options', 'nosniff');
      if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      if (!headers.has('X-Frame-Options')) headers.set('X-Frame-Options', 'SAMEORIGIN');
      // Never advertise open CORS on HTML pages
      headers.delete('Access-Control-Allow-Origin');
      return new Response(injected, { status: upstream.status, headers });
    }

    // Non-HTML: stream through, still drop accidental open CORS on assets if present
    const out = new Response(upstream.body, upstream);
    out.headers.delete('Access-Control-Allow-Origin');
    return out;
  },
};

/** Headers safe to copy from Pages/origin through the edge proxy. */
function passThroughResponseHeaders(src) {
  const headers = new Headers();
  const allow = [
    'cache-control',
    'cdn-cache-control',
    'content-security-policy',
    'content-security-policy-report-only',
    'content-type',
    'etag',
    'last-modified',
    'permissions-policy',
    'referrer-policy',
    'strict-transport-security',
    'vary',
    'x-content-type-options',
    'x-frame-options',
    'x-robots-tag',
    'content-language',
    'link',
  ];
  for (const name of allow) {
    const v = src.get(name);
    if (v) headers.set(name, v);
  }
  return headers;
}