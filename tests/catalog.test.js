import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPORTS, LENGTHS, LENGTH_LABEL, FOCUS, catalogItem } from '../catalog.js';

test('Jede Sportart/Länge liefert ein vollständiges Workout', () => {
  for (const sport of ['run', 'bike', 'swim', 'gym']) {
    assert.ok(SPORTS[sport].label && SPORTS[sport].icon);
    for (const length of LENGTHS) {
      const x = catalogItem(sport, length, 'chest');
      assert.equal(x.sport, sport);
      assert.equal(x.length, length);
      assert.ok(x.min > 0 && x.title && x.d, `${sport} ${length}`);
    }
  }
  assert.deepEqual(LENGTH_LABEL, { short: 'Kurz', medium: 'Mittel', long: 'Lang' });
});

test('Dauern laut Spec', () => {
  const mins = s => LENGTHS.map(l => catalogItem(s, l, 'legs').min);
  assert.deepEqual(mins('bike'), [45, 75, 120]);
  assert.deepEqual(mins('swim'), [30, 45, 60]);
  assert.deepEqual(mins('run'), [30, 50, 75]);
  assert.deepEqual(mins('gym'), [35, 50, 70]);
});

test('Gym: 3/4/6 Übungen je Fokus, jede mit Sätzen und Wiederholungen', () => {
  assert.deepEqual(FOCUS, { legs: 'Beine', chest: 'Brust', back: 'Rücken' });
  for (const focus of Object.keys(FOCUS)) {
    assert.deepEqual(LENGTHS.map(l => catalogItem('gym', l, focus).exercises.length), [3, 4, 6]);
    for (const l of LENGTHS) {
      const x = catalogItem('gym', l, focus);
      assert.equal(x.focus, focus);
      for (const e of x.exercises) assert.ok(e.ex && e.sets > 0 && e.reps, `${focus} ${e.ex}`);
    }
  }
});

test('Beine-Workouts warnen vor dem langen Lauf', () => {
  for (const l of LENGTHS) assert.match(catalogItem('gym', l, 'legs').d, /Nicht am Tag vor dem langen Lauf/);
  assert.doesNotMatch(catalogItem('gym', 'short', 'chest').d, /langen Lauf/);
});

test('Unbekanntes wirft', () => {
  assert.throws(() => catalogItem('ski', 'short'));
  assert.throws(() => catalogItem('gym', 'short', 'arme'));
  assert.throws(() => catalogItem('bike', 'xl'));
});
