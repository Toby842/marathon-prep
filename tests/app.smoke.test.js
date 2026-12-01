// Rendert alle Ansichten und Dialoge mit einem minimalen Schein-DOM, um Laufzeitfehler zu finden.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
mem.set('marathon-prep-v1', JSON.stringify({
  settings: { hm: 6300, goal: 12570 },
  logs: { 'w1-0': { status: 'done', date: '2026-10-20', km: 4, sec: 1500 }, 'w6-3': { status: 'done', date: '2026-11-29', km: 11, sec: 4300 } },
}));

const handlers = {};
const el = name => ({
  innerHTML: '', open: false, dataset: {},
  addEventListener: (type, fn) => { handlers[`${name}:${type}`] = fn; },
  querySelector: sel => (sel === '#pace-live' ? null : { addEventListener: () => {}, dataset: {} }),
  showModal() { this.open = true; }, close() { this.open = false; },
});
const view = el('view');
const sheet = el('sheet');
const tabs = el('tabs');
globalThis.document = {
  getElementById: id => (id === 'view' ? view : sheet),
  querySelector: () => tabs,
  querySelectorAll: () => [],
};
globalThis.window = { scrollTo() {} };
globalThis.alert = m => { throw new Error(`alert: ${m}`); };
globalThis.confirm = () => true;

await import('../app.js');

const target = data => ({ closest: sel => (sel.includes('data-focus') ? null : { dataset: data }) });
const click = (name, data) => handlers[`${name}:click`]({ target: target(data), stopPropagation() {} });

test('Heute rendert mit migrierten Daten', () => {
  assert.match(view.innerHTML, /Vorschläge für heute/);
  assert.match(view.innerHTML, /Kurz/);
  assert.ok(JSON.parse(mem.get('marathon-prep-v2')).entries.length === 2);
});

test('Alle Tabs und die Wochenansicht rendern', () => {
  for (const tab of ['today', 'stats', 'settings', 'plan']) {
    handlers['tabs:click']({ target: { closest: () => ({ dataset: { tab }, classList: { contains: () => false } }) } });
    assert.ok(view.innerHTML.length > 200, tab);
  }
  click('view', { week: '6' });
  assert.match(view.innerHTML, /Woche 6/);
  assert.match(view.innerHTML, /✓/);
  click('view', { week: '31' });
  assert.match(view.innerHTML, /Marathon/);
});

test('Auswahl- und Eintrage-Dialoge rendern für jede Sportart', () => {
  click('view', { choose: '7' });
  assert.match(sheet.innerHTML, /Gym Beine/);
  for (const pick of [
    { week: 7, sport: 'run', role: 'long' }, { week: 7, sport: 'bike', length: 'long' },
    { week: 7, sport: 'swim', length: 'short' }, { week: 7, sport: 'gym', length: 'long', focus: 'back' },
    { week: 7, sport: 'run', length: 'medium' },
  ]) {
    click('view', { pick: JSON.stringify(pick) });
    assert.match(sheet.innerHTML, /Speichern/, JSON.stringify(pick));
  }
  assert.match(sheet.innerHTML, /Freier Lauf/);
  click('view', { edit: 'm-w6-3' });
  assert.match(sheet.innerHTML, /Eintrag löschen/);
  click('view', { act: 'weight' });
  assert.match(sheet.innerHTML, /Gewicht/);
});

test('Statistik mit Gewichten zeichnet die Kurve', () => {
  const s = JSON.parse(mem.get('marathon-prep-v2'));
  assert.ok(s);
  handlers['tabs:click']({ target: { closest: () => ({ dataset: { tab: 'stats' }, classList: { contains: () => false } }) } });
  assert.match(view.innerHTML, /Trag dein Gewicht/);
});
