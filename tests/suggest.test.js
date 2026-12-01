import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeks } from '../plan.js';
import { suggest, nextGymFocus, restWarning } from '../suggest.js';

const plan = weeks();
const w7 = plan[6];  // Mo 30.11. – So 06.12.2026
const w31 = plan[30]; // Mo 17.05. – So 23.05.2027
const e = (id, week, date, sport, extra = {}) => ({ id, week, date, sport, sec: 3000, ...extra });
const what = s => (s.kind === 'run' ? `run:${s.run.role}` : `${s.item.sport}${s.item.focus ? ':' + s.item.focus : ''}`);

test('Frische Woche 7: lang = langer Lauf, mittel = Qualität, kurz = Gym Beine', () => {
  const s = suggest(w7, [], '2026-12-02');
  assert.equal(what(s.long), 'run:long');
  assert.equal(what(s.medium), 'run:quality');
  assert.equal(what(s.short), 'gym:legs');
  assert.equal(s.short.item.length, 'short');
});

test('Nach langem Lauf gestern: kein langer Lauf/Qualität, Gym nicht Beine, keine doppelten Sportarten', () => {
  const es = [e('a', 7, '2026-12-01', 'run', { role: 'long', km: 11 })];
  const s = suggest(w7, es, '2026-12-02');
  const all = [s.short, s.medium, s.long];
  assert.ok(all.every(x => x.kind !== 'run'), all.map(what).join());
  assert.equal(what(s.short), 'gym:chest');
  assert.equal(what(s.medium), 'bike');
  assert.equal(new Set(all.map(x => x.item.sport)).size, 3);
});

test('Gym Beine gestern zählt als hart', () => {
  const es = [e('a', 7, '2026-12-01', 'gym', { focus: 'legs' })];
  const s = suggest(w7, es, '2026-12-02');
  assert.notEqual(what(s.long), 'run:long');
  assert.notEqual(what(s.medium), 'run:quality');
});

test('Cardio wechselt die Sportart nach der letzten Einheit', () => {
  const es = [
    e('a', 7, '2026-11-30', 'run', { role: 'long', km: 11 }),
    e('b', 7, '2026-11-30', 'run', { role: 'quality', km: 7 }),
    e('c', 6, '2026-11-25', 'bike'),
  ];
  const s = suggest(w7, es, '2026-12-03');
  assert.equal(what(s.short), 'gym:legs');
  assert.equal(what(s.medium), 'swim');
});

test('Alles erfüllt: Extras (kurz Schwimmen, mittel freier Lauf, lang Rad)', () => {
  const es = [
    e('a', 7, '2026-11-30', 'run', { role: 'long', km: 11 }),
    e('b', 7, '2026-11-30', 'run', { role: 'quality', km: 7 }),
    e('c', 7, '2026-11-30', 'bike'),
    e('d', 7, '2026-11-30', 'gym', { focus: 'legs' }),
    e('f', 7, '2026-11-30', 'gym', { focus: 'back' }),
  ];
  const s = suggest(w7, es, '2026-12-03');
  assert.deepEqual([what(s.short), what(s.medium), what(s.long)], ['swim', 'run', 'bike']);
  assert.equal(s.long.item.length, 'long');
});

test('Rennwoche: Marathon nur am Renntag', () => {
  assert.notEqual(suggest(w31, [], '2027-05-20').long?.run?.t, 'race');
  assert.equal(suggest(w31, [], '2027-05-23').long.run.t, 'race');
  assert.notEqual(suggest(w31, [], '2027-06-01').long?.run?.t, 'race');
});

test('Tag vor dem Rennen: keine Qualität, kein Gym', () => {
  const s = suggest(w31, [], '2027-05-22');
  for (const x of [s.short, s.medium, s.long].filter(Boolean)) {
    assert.notEqual(what(x), 'run:quality');
    assert.ok(x.kind === 'run' || x.item.sport !== 'gym');
  }
});

test('nextGymFocus', () => {
  assert.equal(nextGymFocus([], false), 'legs');
  assert.equal(nextGymFocus([], true), 'chest');
  const es = [e('a', 7, '2026-12-01', 'gym', { focus: 'legs' }), e('b', 7, '2026-11-28', 'gym', { focus: 'chest' })];
  assert.equal(nextGymFocus(es, false), 'back');
  const es2 = [...es, e('c', 7, '2026-11-30', 'gym', { focus: 'back' })];
  assert.equal(nextGymFocus(es2, false), 'chest');
});

test('restWarning: mehr offene Läufe als Resttage', () => {
  assert.equal(restWarning(w7, [], '2026-12-06'), true);
  assert.equal(restWarning(w7, [], '2026-12-02'), false);
  assert.equal(restWarning(w31, [], '2027-05-23'), false);
});

test('Rennwoche: keine harten Extras, Renntag nur das Rennen', () => {
  const mon = suggest(w31, [], '2027-05-20');
  assert.equal(mon.long, null);
  assert.equal(what(mon.medium), 'run:quality');
  assert.equal(what(mon.short), 'run:easy');
  const pre = suggest(w31, [], '2027-05-22');
  assert.equal(pre.medium, null);
  assert.equal(pre.long, null);
  const race = suggest(w31, [], '2027-05-23');
  assert.equal(race.short, null);
  assert.equal(race.medium, null);
  assert.equal(race.long.run.t, 'race');
});

test('Testwoche und Taper: Gym-Vorschlag nie Beine', () => {
  for (const n of [20, 29, 30]) {
    const runsDone = plan[n - 1].runs.map((r, i) => e(`r${i}`, n, '2027-01-01', 'run', { role: r.role }));
    const s = suggest(plan[n - 1], runsDone, '2027-03-10');
    const gym = [s.short, s.medium, s.long].find(x => x?.item?.sport === 'gym');
    assert.ok(gym, `Woche ${n}`);
    assert.notEqual(gym.item.focus, 'legs', `Woche ${n}`);
  }
});
