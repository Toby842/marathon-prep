import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeks, weekIndexFor, daysUntilRace, START, RACE, TYPES, PHASES, isoToUtc, utcToIso } from '../plan.js';

const DAY = 86400000;
const plan = weeks();
const roles = w => w.runs.map(r => r.role);

test('31 Wochen', () => {
  assert.equal(plan.length, 31);
});

test('Wochen 1–6: 4 Läufe wie im alten Plan, keine Cardio-/Gym-Ziele', () => {
  for (const w of plan.slice(0, 6)) {
    assert.deepEqual(roles(w), ['easy', 'easy2', 'easy3', 'long'], `Woche ${w.n}`);
    assert.deepEqual(w.target, { runs: 4, cardio: 0, gym: 0 });
  }
  assert.deepEqual(plan[0].runs.map(r => r.km), [4, 3, 3, 5]);
});

test('Grundlage W7–14: 2 Läufe, 1 Cardio, 2 Gym', () => {
  for (const w of plan.slice(6, 14)) {
    assert.equal(w.phase, 'Grundlage');
    assert.deepEqual(w.target, { runs: 2, cardio: 1, gym: 2 }, `Woche ${w.n}`);
    const expected = [8, 12].includes(w.n) ? ['easy', 'long'] : ['quality', 'long'];
    assert.deepEqual([...roles(w)].sort(), [...expected].sort(), `Woche ${w.n}`);
  }
});

test('Aufbau + Spezifisch W15–28: 3 Läufe, 1 Cardio, 2 Gym', () => {
  for (const w of plan.slice(14, 28)) {
    assert.deepEqual(w.target, { runs: 3, cardio: 1, gym: w.n === 20 ? 1 : 2 }, `Woche ${w.n}`);
    const expected = w.n === 20 ? ['easy', 'easy2', 'long'] : ['easy', 'long', 'quality'];
    assert.deepEqual([...roles(w)].sort(), expected, `Woche ${w.n}`);
  }
  assert.equal(plan[19].runs.find(r => r.role === 'long').t, 'test');
});

test('Taper: Zähler und Rennwoche', () => {
  assert.deepEqual(plan[28].target, { runs: 3, cardio: 1, gym: 1 });
  assert.deepEqual(plan[29].target, { runs: 3, cardio: 0, gym: 1 });
  assert.deepEqual(plan[30].target, { runs: 3, cardio: 0, gym: 0 });
  assert.deepEqual(roles(plan[30]), ['quality', 'easy', 'long']);
  assert.equal(plan[30].runs[2].t, 'race');
});

test('Wochen laufen Mo–So, letzte Woche endet am Renntag', () => {
  assert.equal(new Date(START).getUTCDay(), 1);
  for (const w of plan) {
    assert.equal(new Date(w.start).getUTCDay(), 1);
    assert.equal(new Date(w.end).getUTCDay(), 0);
  }
  assert.equal(plan.at(-1).end, RACE);
});

test('Marathon genau einmal', () => {
  assert.equal(plan.flatMap(w => w.runs).filter(x => x.t === 'race').length, 1);
});

test('Typen und Phasen bekannt, IDs eindeutig, Rollen je Woche eindeutig', () => {
  const all = plan.flatMap(w => w.runs);
  for (const x of all) {
    assert.ok(TYPES[x.t], x.t);
    assert.ok(x.km > 0 && x.d);
  }
  for (const w of plan) {
    assert.ok(PHASES.includes(w.phase));
    assert.equal(new Set(roles(w)).size, w.runs.length);
    for (const r of w.runs) assert.equal(r.id, `w${w.n}-${r.role}`);
  }
  assert.equal(new Set(all.map(x => x.id)).size, all.length);
});

const prevMax = (values, i) => Math.max(values[i - 1], values[i - 2] ?? 0);

test('Lauf-Umfang: Spitze 48–55 km, nie mehr als +25 % (außer Rennwoche)', () => {
  const km = plan.map(w => w.km);
  assert.equal(km[0], 15);
  const peak = Math.max(...km.slice(0, -1));
  assert.ok(peak >= 48 && peak <= 55, `Spitze ${peak}`);
  for (let i = 1; i < km.length - 1; i++) {
    assert.ok(km[i] <= prevMax(km, i) * 1.25 + 1, `Woche ${i + 1}: ${km[i - 1]} -> ${km[i]}`);
  }
});

test('Langer Lauf steigt nie um mehr als 4 km, Spitze 32 km', () => {
  const long = plan.map(w => w.runs.find(x => x.t === 'long')?.km ?? 0);
  for (let i = 1; i < long.length; i++) {
    if (long[i]) assert.ok(long[i] - prevMax(long, i) <= 4, `Woche ${i + 1}: ${long[i - 1]} -> ${long[i]}`);
  }
  assert.equal(Math.max(...long), 32);
});

test('weekIndexFor: Wochengrenzen und Begrenzung', () => {
  const local = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
  assert.equal(weekIndexFor(local(2026, 10, 1)), 1);
  assert.equal(weekIndexFor(local(2026, 10, 19, 0)), 1);
  assert.equal(weekIndexFor(local(2026, 10, 25, 23)), 1);
  assert.equal(weekIndexFor(local(2026, 10, 26, 0)), 2);
  assert.equal(weekIndexFor(local(2026, 12, 1)), 7);
  assert.equal(weekIndexFor(local(2027, 5, 23)), 31);
  assert.equal(weekIndexFor(local(2027, 8, 1)), 31);
});

test('ISO-Datum <-> UTC', () => {
  assert.equal(isoToUtc('2026-10-19'), START);
  assert.equal(utcToIso(RACE), '2027-05-23');
});

test('daysUntilRace', () => {
  assert.equal(daysUntilRace(new Date(2027, 4, 23, 8).getTime()), 0);
  assert.equal(daysUntilRace(new Date(2027, 4, 22, 23).getTime()), 1);
  assert.equal(daysUntilRace(new Date(2026, 9, 19).getTime()), (RACE - START) / DAY);
});
