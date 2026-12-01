import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeks } from '../plan.js';
import { weekEntries, weekStatus, freeEasyRole, longEnough } from '../tally.js';

const plan = weeks();
const w7 = plan[6];   // quality + long, cardio 1, gym 2
const w15 = plan[14]; // quality, easy, long
const run = (id, week, role, km, date = '2026-12-02') => ({ id, week, date, sport: 'run', role, km, sec: km * 360 });
const other = (id, week, sport, date = '2026-12-02') => ({ id, week, date, sport, sec: 3000 });

test('weekEntries: nur die Woche, nach Datum sortiert', () => {
  const es = [run('b', 7, 'long', 11, '2026-12-05'), run('a', 7, 'quality', 7, '2026-12-01'), run('c', 6, 'long', 11)];
  assert.deepEqual(weekEntries(es, 7).map(e => e.id), ['a', 'b']);
});

test('Leere Woche', () => {
  const s = weekStatus(w7, []);
  assert.deepEqual(s.runs, { done: 0, target: 2 });
  assert.deepEqual(s.cardio, { done: 0, target: 1 });
  assert.deepEqual(s.gym, { done: 0, target: 2 });
  assert.deepEqual(s.slots, { quality: null, long: null });
  assert.equal(s.complete, false);
});

test('Einträge anderer Wochen zählen nicht', () => {
  const s = weekStatus(w7, [run('a', 8, 'long', 8), other('b', 6, 'gym')]);
  assert.equal(s.runs.done, 0);
  assert.equal(s.gym.done, 0);
});

test('Rad und Schwimmen füllen Cardio, Übererfüllung wird gezählt', () => {
  const s = weekStatus(w7, [other('a', 7, 'bike'), other('b', 7, 'swim'), other('c', 7, 'gym'), other('d', 7, 'gym'), other('e', 7, 'gym')]);
  assert.equal(s.cardio.done, 2);
  assert.equal(s.gym.done, 3);
});

test('Extra-Läufe zählen in km, nicht im Lauf-Zähler', () => {
  const s = weekStatus(w7, [run('a', 7, 'long', 11), run('b', 7, 'extra', 5)]);
  assert.equal(s.runs.done, 1);
  assert.equal(s.extras, 1);
  assert.equal(s.runKm, 16);
  assert.equal(s.slots.long.id, 'a');
});

test('complete nur wenn alle drei Zähler erfüllt', () => {
  const base = [run('a', 7, 'long', 11), run('b', 7, 'quality', 7), other('c', 7, 'bike'), other('d', 7, 'gym')];
  assert.equal(weekStatus(w7, base).complete, false);
  assert.equal(weekStatus(w7, [...base, other('e', 7, 'gym')]).complete, true);
});

test('freeEasyRole: erste freie lockere Rolle, eigene Rolle beim Bearbeiten frei', () => {
  assert.equal(freeEasyRole(w7, []), null);
  assert.equal(freeEasyRole(w15, []), 'easy');
  const es = [run('a', 15, 'easy', 6)];
  assert.equal(freeEasyRole(w15, es), null);
  assert.equal(freeEasyRole(w15, es, 'a'), 'easy');
  assert.equal(freeEasyRole(plan[0], [run('x', 1, 'easy', 4)]), 'easy2');
});

test('longEnough: ab 75 % der geplanten km', () => {
  assert.equal(longEnough({ km: 20 }, 14), false);
  assert.equal(longEnough({ km: 20 }, 15), true);
  assert.equal(longEnough({ km: 20 }, undefined), true);
});
