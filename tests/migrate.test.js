import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeks } from '../plan.js';
import { migrateV1 } from '../migrate.js';

const plan = weeks();
const v1 = logs => ({ settings: { hm: 6300, goal: 12570 }, logs });
const byId = s => Object.fromEntries(s.entries.map(e => [e.id, e]));

test('Wochen 1–6: Rolle aus Position, Woche aus alter ID statt Datum', () => {
  const s = migrateV1(v1({
    'w1-0': { status: 'done', date: '2026-10-20', km: 4.1, sec: 1500, feel: 2, note: 'gut' },
    'w6-3': { status: 'done', date: '2026-12-01', km: 11, sec: 4200 },
  }), plan);
  const e = byId(s);
  assert.deepEqual(e['m-w1-0'], { id: 'm-w1-0', week: 1, date: '2026-10-20', sport: 'run', role: 'easy', km: 4.1, sec: 1500, feel: 2, note: 'gut' });
  assert.equal(e['m-w6-3'].week, 6);
  assert.equal(e['m-w6-3'].role, 'long');
  assert.deepEqual(s.weights, []);
  assert.deepEqual(s.settings, { hm: 6300, goal: 12570, startWeight: null, gainTarget: 5 });
});

test('Übersprungene Einträge fallen weg', () => {
  assert.equal(migrateV1(v1({ 'w2-1': { status: 'skipped', date: '2026-10-27' } }), plan).entries.length, 0);
});

test('Woche 7+: Qualität und lang passen, lockere Läufe ohne Baustein werden extra', () => {
  const s = migrateV1(v1({
    'w7-0': { status: 'done', date: '2026-11-30', km: 7 },
    'w7-1': { status: 'done', date: '2026-12-01', km: 6 },
    'w7-2': { status: 'done', date: '2026-12-02', km: 5 },
    'w7-3': { status: 'done', date: '2026-12-03', km: 11 },
  }), plan);
  const e = byId(s);
  assert.equal(s.entries.length, 4);
  assert.equal(e['m-w7-0'].role, 'quality');
  assert.equal(e['m-w7-1'].role, 'extra');
  assert.equal(e['m-w7-2'].role, 'extra');
  assert.equal(e['m-w7-3'].role, 'long');
});

test('Woche 8 (Entlastung, kein Qualitäts-Baustein): alte Qualität wird extra, locker füllt easy', () => {
  const e = byId(migrateV1(v1({
    'w8-0': { status: 'done', date: '2026-12-07', km: 6 },
    'w8-1': { status: 'done', date: '2026-12-08', km: 6 },
  }), plan));
  assert.equal(e['m-w8-0'].role, 'extra');
  assert.equal(e['m-w8-1'].role, 'easy');
});

test('Woche 15: zweiter lockerer Lauf wird extra; Woche 20: Position 0 ist locker', () => {
  const e = byId(migrateV1(v1({
    'w15-1': { status: 'done', date: '2027-02-01', km: 6 },
    'w15-2': { status: 'done', date: '2027-02-02', km: 6 },
    'w20-0': { status: 'done', date: '2027-03-08', km: 7 },
  }), plan));
  assert.equal(e['m-w15-1'].role, 'easy');
  assert.equal(e['m-w15-2'].role, 'extra');
  assert.equal(e['m-w20-0'].role, 'easy');
});

test('Unbekannte IDs werden ignoriert', () => {
  assert.equal(migrateV1(v1({ foo: { status: 'done' }, 'w99-0': { status: 'done' } }), plan).entries.length, 0);
});
