import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = {
  getItem: k => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
};
const { load, save, toJson, fromJson, newId, weightProgress } = await import('../store.js');

const EMPTY = { settings: { hm: 6300, goal: 12570, startWeight: null, gainTarget: 5 }, entries: [], weights: [] };

beforeEach(() => mem.clear());

test('Leerer Speicher liefert Standardwerte', () => {
  assert.deepEqual(load(), EMPTY);
});

test('Speichern und Laden', () => {
  const s = load();
  s.entries.push({ id: 'x', week: 7, date: '2026-12-01', sport: 'gym', focus: 'legs', sec: 2400, sets: [{ ex: 'Kniebeuge', kg: 60, reps: 8 }] });
  s.weights.push({ date: '2026-12-01', kg: 72.5 });
  s.settings.hm = 6000;
  save(s);
  assert.deepEqual(load(), s);
});

test('Kaputter Speicher fällt auf Standardwerte zurück', () => {
  mem.set('marathon-prep-v2', '{kaputt');
  assert.deepEqual(load(), EMPTY);
});

test('v1 im Speicher wird migriert, als v2 gespeichert, v1 bleibt unverändert', () => {
  const v1 = JSON.stringify({ settings: { hm: 6100, goal: 12500 }, logs: { 'w1-0': { status: 'done', date: '2026-10-20', km: 4, sec: 1500, feel: 2 } } });
  mem.set('marathon-prep-v1', v1);
  const s = load();
  assert.equal(s.settings.hm, 6100);
  assert.equal(s.entries.length, 1);
  assert.ok(mem.has('marathon-prep-v2'));
  assert.equal(mem.get('marathon-prep-v1'), v1);
});

test('Export/Import Rundreise', () => {
  const s = { ...EMPTY, entries: [{ id: 'a', week: 8, date: '2026-12-08', sport: 'swim', sec: 1800, m: 1000 }] };
  assert.deepEqual(fromJson(toJson(s)), s);
  assert.equal(JSON.parse(toJson(s)).version, 2);
});

test('Import einer v1-Datei wird migriert', () => {
  const s = fromJson(JSON.stringify({ app: 'marathon-prep', version: 1, settings: { hm: 6300, goal: 12570 }, logs: { 'w2-3': { status: 'done', date: '2026-11-01', km: 6 } } }));
  assert.equal(s.entries.length, 1);
  assert.equal(s.entries[0].role, 'long');
});

test('Import lehnt Unsinn ab', () => {
  assert.throws(() => fromJson('42'));
  assert.throws(() => fromJson('{"logs": "x"}'));
  assert.throws(() => fromJson('{"entries": "x"}'));
  assert.throws(() => fromJson('nicht json'));
});

test('newId ist eindeutig', () => {
  assert.notEqual(newId(), newId());
});

test('weightProgress', () => {
  const settings = { ...EMPTY.settings };
  assert.equal(weightProgress([], settings), null);
  const ws = [{ date: '2026-12-08', kg: 72.5 }, { date: '2026-12-01', kg: 70 }];
  assert.deepEqual(weightProgress(ws, settings), { start: 70, current: 72.5, gain: 2.5, target: 5, pct: 50 });
  assert.equal(weightProgress(ws, { ...settings, startWeight: 71 }).gain, 1.5);
});
