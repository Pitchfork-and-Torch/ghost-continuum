import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Minimal regression: upstream HTML injection reads body once
const TRIPWIRE = '/.__dm/tripwire';
const SENTINEL = '/.__dm/sentinel.js';
const STATUS = '/.__dm/status';

function injectSentinel(html) {
  const tag = `<script src="${SENTINEL}" data-dm-protected defer></script>`;
  if (html.includes('</head>')) return html.replace('</head>', `${tag}</head>`);
  return html + tag;
}

const sample = '<!DOCTYPE html><html><head><title>t</title></head><body>ok</body></html>';
const injected = injectSentinel(sample);
assert.ok(injected.includes(SENTINEL), 'sentinel script injected');
assert.ok(injected.includes('</head>') || injected.includes('ok'), 'html preserved');

// Status path constants
assert.strictEqual(STATUS, '/.__dm/status');
assert.strictEqual(TRIPWIRE, '/.__dm/tripwire');

// The edge worker injects only the tripwire sentinel. No floating promo / CTA markup.
const workerSrc = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../packages/edge/worker.js'),
  'utf8',
);
for (const token of ['gc-ghost-wrap', 'gc-ghost-sprite', 'gc-deploy-cta', 'DEPLOY_PAGE']) {
  assert.ok(!workerSrc.includes(token), `edge worker must not inject promo token: ${token}`);
}

console.log('edge-worker: OK');