// Prüft, dass der Service Worker beim Installieren frische Dateien lädt (nicht aus dem HTTP-Cache).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Installation lädt alle Dateien mit cache: reload', async () => {
  const listeners = {};
  let added = null;
  const self = { addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting: async () => {} };
  const caches = { open: async () => ({ addAll: async list => { added = list; } }) };
  class Request { constructor(url, init = {}) { this.url = url; this.cache = init.cache; } }
  const code = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  new Function('self', 'caches', 'Request', 'location', code)(self, caches, Request, { origin: 'x' });
  let done;
  listeners.install({ waitUntil: p => { done = p; } });
  await done;
  assert.ok(added.length >= 14);
  for (const r of added) assert.equal(r.cache, 'reload', String(r.url ?? r));
  assert.ok(added.some(r => r.url === 'suggest.js'));
});
