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
  querySelector: sel => (sel === '#pace-live' ? null : form),
  showModal() { this.open = true; }, close() { this.open = false; },
  getBoundingClientRect: () => ({ left: 0, right: 390, top: 300, bottom: 844 }),
});
// Formular-Stub: fängt den Submit-Handler, FormData liest aus form.data.
const form = { data: {}, dataset: {}, addEventListener: (type, fn) => { handlers[`form:${type}`] = fn; } };
globalThis.FormData = class { constructor(f) { this.f = f; } get(k) { return this.f.data[k] ?? null; } };
const submit = data => { form.data = data; handlers['form:submit']({ preventDefault() {}, target: form }); };
const saved = () => JSON.parse(mem.get('marathon-prep-v2'));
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

test('Dialog schließt nur bei Tipp außerhalb, nicht im eigenen Rand', () => {
  click('view', { act: 'weight' });
  handlers['sheet:click']({ target: sheet, clientX: 8, clientY: 600, closest: () => null });
  assert.equal(sheet.open, true);
  handlers['sheet:click']({ target: sheet, clientX: 200, clientY: 100, closest: () => null });
  assert.equal(sheet.open, false);
});

test('Langer Lauf unter 75 % wird nach Rückfrage zum Extra-Lauf (W7 hat keinen lockeren Baustein)', () => {
  click('view', { pick: JSON.stringify({ week: 7, sport: 'run', role: 'long' }) });
  submit({ date: '2026-12-01', km: '6,5', min: '40', sec: '0', note: '' });
  const e = saved().entries.find(x => x.date === '2026-12-01' && x.sport === 'run');
  assert.equal(e.role, 'extra');
  assert.equal(e.km, 6.5);
  assert.equal(e.sec, 2400);
  assert.equal(e.week, 7);
});

test('Gym speichern, beim nächsten Mal Gewichte vorausgefüllt', () => {
  click('view', { pick: JSON.stringify({ week: 7, sport: 'gym', length: 'short', focus: 'legs' }) });
  submit({ date: '2026-12-02', min: '35', kg0: '62,5', reps0: '8', kg1: '', reps1: '', kg2: '80', reps2: '12', feel: '3', note: 'gut' });
  const g = saved().entries.find(x => x.sport === 'gym');
  assert.deepEqual(g.sets, [{ ex: 'Kniebeuge', kg: 62.5, reps: 8 }, { ex: 'Beinpresse', kg: 80, reps: 12 }]);
  assert.equal(g.focus, 'legs');
  assert.equal(g.ref, 'gym:short');
  assert.equal(g.feel, 3);
  click('view', { pick: JSON.stringify({ week: 8, sport: 'gym', length: 'medium', focus: 'legs' }) });
  assert.match(sheet.innerHTML, /name="kg0"[^>]*value="62,5"/);
  assert.match(sheet.innerHTML, /name="reps0"[^>]*value="8"/);
});

test('Gewicht mit Komma speichern', () => {
  click('view', { act: 'weight' });
  submit({ date: '2026-12-01', kg: '72,5' });
  assert.deepEqual(saved().weights, [{ date: '2026-12-01', kg: 72.5 }]);
});

test('Einstellungen speichern, leeres Startgewicht = null', () => {
  const f = { id: 'settings-form', hm: { value: '1:43:00' }, goal: { value: '3:29:30' }, startWeight: { value: '' }, gainTarget: { value: '5' } };
  handlers['view:submit']({ target: f, preventDefault() {} });
  assert.deepEqual(saved().settings, { hm: 6180, goal: 12570, startWeight: null, gainTarget: 5 });
});
