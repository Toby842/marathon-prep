// Zählt die Einträge einer Woche gegen ihre Ziele (Läufe, Cardio, Gym).

const EASY_ROLES = ['easy', 'easy2', 'easy3'];

export function weekEntries(entries, n) {
  return entries.filter(e => e.week === n).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function weekStatus(week, entries) {
  const mine = weekEntries(entries, week.n);
  const runs = mine.filter(e => e.sport === 'run');
  const slots = Object.fromEntries(week.runs.map(r => [r.role, runs.find(e => e.role === r.role) || null]));
  const done = Object.values(slots).filter(Boolean).length;
  const cardio = mine.filter(e => e.sport === 'bike' || e.sport === 'swim').length;
  const gym = mine.filter(e => e.sport === 'gym').length;
  return {
    slots,
    runs: { done, target: week.target.runs },
    cardio: { done: cardio, target: week.target.cardio },
    gym: { done: gym, target: week.target.gym },
    extras: runs.filter(e => !(e.role in slots) || slots[e.role] !== e).length,
    runKm: Math.round(runs.reduce((s, e) => s + (e.km || 0), 0) * 10) / 10,
    complete: done >= week.target.runs && cardio >= week.target.cardio && gym >= week.target.gym,
  };
}

// Erste lockere Rolle der Woche, die noch frei ist. ignoreId: der gerade bearbeitete Eintrag.
export function freeEasyRole(week, entries, ignoreId) {
  const taken = new Set(entries.filter(e => e.week === week.n && e.sport === 'run' && e.id !== ignoreId).map(e => e.role));
  return week.runs.map(r => r.role).find(role => EASY_ROLES.includes(role) && !taken.has(role)) || null;
}

export const longEnough = (run, km) => !km || km >= 0.75 * run.km;
