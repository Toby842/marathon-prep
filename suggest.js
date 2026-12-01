// Tagesvorschläge (kurz / mittel / lang) aus den offenen Zählern der Woche.

import { RACE, DAY, isoToUtc, utcToIso } from './plan.js';
import { weekStatus } from './tally.js';
import { catalogItem } from './catalog.js';

const RACE_ISO = utcToIso(RACE);
const PRE_RACE_ISO = utcToIso(RACE - DAY);
const FOCUS_ORDER = ['legs', 'chest', 'back'];
const EXTRA_ORDER = { short: ['swim', 'bike', 'run'], medium: ['run', 'swim', 'bike'], long: ['bike', 'swim', 'run'] };

const latest = list => list.reduce((m, e) => (e.date > m ? e.date : m), '');

// Am längsten nicht trainierter Fokus; nie trainiert zuerst (Reihenfolge Beine, Brust, Rücken).
export function nextGymFocus(entries, avoidLegs) {
  const gym = entries.filter(e => e.sport === 'gym');
  const options = FOCUS_ORDER.filter(f => !(avoidLegs && f === 'legs'));
  const last = f => latest(gym.filter(e => e.focus === f));
  return options.reduce((best, f) => (last(f) < last(best) ? f : best));
}

function wasHard(entries, iso) {
  return entries.some(e => e.date === iso && (
    (e.sport === 'run' && (e.role === 'long' || e.role === 'quality')) || (e.sport === 'gym' && e.focus === 'legs')));
}

export function suggest(week, entries, today) {
  const status = weekStatus(week, entries);
  const yesterday = utcToIso(isoToUtc(today) - DAY);
  const hard = wasHard(entries, yesterday);
  const preRace = today === PRE_RACE_ISO;
  const open = role => week.runs.find(r => r.role === role && !status.slots[role]);

  const out = { short: null, medium: null, long: null };
  const raceWeek = week.runs.some(r => r.t === 'race');
  const longRun = open('long');
  if (longRun?.t === 'race' && today === RACE_ISO) return { ...out, long: { kind: 'run', run: longRun } };
  if (longRun && !hard && (longRun.t !== 'race' || today === RACE_ISO)) out.long = { kind: 'run', run: longRun };
  const quality = open('quality');
  if (quality && !hard && !preRace) out.medium = { kind: 'run', run: quality };
  const easy = week.runs.find(r => r.role.startsWith('easy') && !status.slots[r.role]);
  if (easy) out.short = { kind: 'run', run: easy };

  // Warteschlange aus offenen Zählern: erst Gym, dann Cardio (je höchstens einmal pro Tag).
  const queue = [];
  if (!preRace && status.gym.done < status.gym.target) queue.push(len => catalogItem('gym', len, nextGymFocus(entries, hard || week.noLegs)));
  if (status.cardio.done < status.cardio.target) {
    const lastCardio = entries.filter(e => e.sport === 'bike' || e.sport === 'swim').sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const sport = lastCardio?.sport === 'bike' ? 'swim' : 'bike';
    queue.push(len => catalogItem(sport, len));
  }

  const used = new Set(Object.values(out).some(Boolean) ? ['run'] : []);
  for (const len of ['short', 'medium', 'long']) {
    if (out[len]) continue;
    if (queue.length) {
      const item = queue.shift()(len);
      used.add(item.sport);
      out[len] = { kind: 'cat', item };
      continue;
    }
    if (raceWeek) continue; // Rennwoche: keine Extras, die Tage vor dem Rennen bleiben locker
    const sport = EXTRA_ORDER[len].find(s => !used.has(s)) || EXTRA_ORDER[len][0];
    used.add(sport);
    out[len] = { kind: 'cat', item: catalogItem(sport, len), extra: true };
  }
  return out;
}

// Mehr offene Läufe als verbleibende Tage (inkl. heute)? Nie in der Rennwoche.
export function restWarning(week, entries, today) {
  if (week.runs.some(r => r.t === 'race')) return false;
  const status = weekStatus(week, entries);
  const openRuns = status.runs.target - status.runs.done;
  const daysLeft = Math.min(7, Math.max(0, Math.round((week.end - isoToUtc(today)) / DAY) + 1));
  return openRuns > daysLeft;
}
