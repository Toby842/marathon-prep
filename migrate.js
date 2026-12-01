// Übernimmt Daten der alten App (v1: { settings, logs: { 'w6-3': {...} } }) ins neue Format.
// Die Woche kommt aus der alten Workout-ID, nicht aus dem Datum.

import { utcToIso } from './plan.js';
import { freeEasyRole } from './tally.js';

export const DEFAULT_SETTINGS = { hm: 6300, goal: 12570, startWeight: null, gainTarget: 5 }; // HM 1:45:00, Ziel 3:29:30

// Rolle im alten 4-Lauf-Plan ab Woche 7: Position 0 Qualität (W20: locker), 1–2 locker, 3 lang.
function oldRole(n, j) {
  if (j === 3) return 'long';
  if (j === 0 && n !== 20) return 'quality';
  return 'easy';
}

export function migrateV1(data, plan) {
  const entries = [];
  const old = Object.entries(data.logs || {})
    .map(([id, log]) => ({ id, log, m: /^w(\d+)-(\d)$/.exec(id) }))
    .filter(x => x.m && x.log?.status === 'done' && plan[x.m[1] - 1])
    .map(x => ({ ...x, n: Number(x.m[1]), j: Number(x.m[2]) }))
    .sort((a, b) => a.n - b.n || a.j - b.j);

  for (const { id, log, n, j } of old) {
    const week = plan[n - 1];
    const taken = role => entries.some(e => e.week === n && e.role === role);
    let role;
    if (n <= 6) role = week.runs[j]?.role;
    else {
      role = oldRole(n, j);
      if (role === 'easy') role = freeEasyRole(week, entries);
    }
    if (!role || !week.runs.some(r => r.role === role) || taken(role)) role = 'extra';

    const e = { id: `m-${id}`, week: n, date: log.date || utcToIso(week.start), sport: 'run', role };
    if (log.km) e.km = log.km;
    if (log.sec) e.sec = log.sec;
    if (log.feel) e.feel = log.feel;
    if (log.note) e.note = log.note;
    entries.push(e);
  }

  const { hm, goal } = { ...DEFAULT_SETTINGS, ...data.settings };
  return { settings: { ...DEFAULT_SETTINGS, hm, goal }, entries, weights: [] };
}
