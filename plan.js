// Trainingsplan Salzburg-Marathon 23.05.2027, Ziel sub 3:30.
// Ab Woche 7 Hybrid: Lauf-Bausteine (lang / Qualität / locker) + Zähler für Cardio (Rad, Schwimmen) und Gym.
// Reine Daten + Hilfsfunktionen, kein DOM-Zugriff.

export const START = Date.UTC(2026, 9, 19); // Mo 19.10.2026
export const RACE = Date.UTC(2027, 4, 23);  // So 23.05.2027
export const DAY = 86400000;

export const TYPES = {
  easy:     { label: 'Locker' },
  long:     { label: 'Langer Lauf' },
  fartlek:  { label: 'Fahrtspiel' },
  tempo:    { label: 'Schwelle' },
  interval: { label: 'Intervalle' },
  mp:       { label: 'Marathon-Tempo' },
  test:     { label: 'Test-Halbmarathon' },
  race:     { label: 'Marathon' },
};

export const ROLE_LABEL = { long: 'Langer Lauf', quality: 'Qualität', easy: 'Locker', easy2: 'Locker', easy3: 'Locker', extra: 'Extra-Lauf' };

const E = (km, d = 'Ganz locker, du kannst dich dabei unterhalten.') => ({ t: 'easy', km, d });
const ES = (km, n = 6) => E(km, `Locker, am Ende ${n}× 20 s Steigerungslauf (zügig, aber entspannt), dazwischen gehen.`);
const L = (km, d = 'Langsam und gleichmäßig. Ziel ist die Zeit auf den Beinen, nicht das Tempo.') => ({ t: 'long', km, d });
const F = (km, d) => ({ t: 'fartlek', km, d });
const T = (km, d) => ({ t: 'tempo', km, d });
const I = (km, d) => ({ t: 'interval', km, d });
const M = (km, d) => ({ t: 'mp', km, d });

// Rolle eines Laufs: lang (long/test/race), Qualität (fartlek/tempo/interval/mp), sonst locker (easy, easy2, …).
function withRoles(runs) {
  let easy = 0;
  return runs.map(r => {
    if (['long', 'test', 'race'].includes(r.t)) return { ...r, role: 'long' };
    if (r.t !== 'easy') return { ...r, role: 'quality' };
    easy++;
    return { ...r, role: easy === 1 ? 'easy' : `easy${easy}` };
  });
}

const W = (phase, runs, target, note = '') => ({ phase, runs: withRoles(runs), target: { runs: runs.length, ...target }, note });
const OLD = { cardio: 0, gym: 0 };
const HYB = { cardio: 1, gym: 2 };

export const PHASES = ['Wiedereinstieg', 'Grundlage', 'Aufbau', 'Spezifisch', 'Taper'];

const WEEKS = [
  // Wiedereinstieg (vor der Umstellung): 4 Läufe
  W('Wiedereinstieg', [E(4), E(3), E(3), L(5)], OLD, 'Sanfter Start. Lieber zu langsam als zu schnell.'),
  W('Wiedereinstieg', [E(5), E(4), E(3), L(6)], OLD),
  W('Wiedereinstieg', [E(5), ES(5), E(4), L(7)], OLD),
  W('Wiedereinstieg', [E(4), ES(4), E(3), L(6)], OLD, 'Entlastungswoche.'),
  W('Wiedereinstieg', [E(5), ES(5), E(5), L(9)], OLD),
  W('Wiedereinstieg', [E(6), ES(5), E(6), L(11)], OLD),

  // Grundlage: 2 Läufe (Qualität + lang), 1× Rad/Schwimmen, 2× Gym
  W('Grundlage', [F(7, '2 km einlaufen, 6× 1 min zügig / 1 min locker, Rest auslaufen.'), L(11)], HYB,
    'Neu: 2 Läufe, 1× Rad oder Schwimmen, 2× Gym pro Woche.'),
  W('Grundlage', [ES(6), L(8)], HYB, 'Entlastungswoche.'),
  W('Grundlage', [F(8, '2 km einlaufen, 8× 1 min zügig / 1 min locker, Rest auslaufen.'), L(12)], HYB),
  W('Grundlage', [T(9, '2 km einlaufen, 3× 1,5 km im Schwellentempo, 2 min Trabpause, Rest auslaufen.'), L(14)], HYB),
  W('Grundlage', [T(10, '2 km einlaufen, 3× 2 km im Schwellentempo, 2 min Trabpause, Rest auslaufen.'), L(15)], HYB),
  W('Grundlage', [ES(6), L(11)], HYB, 'Entlastungswoche.'),
  W('Grundlage', [T(11, '2 km einlaufen, 2× 3 km im Schwellentempo, 3 min Trabpause, Rest auslaufen.'), L(16)], HYB),
  W('Grundlage', [T(10, '2 km einlaufen, 25 min am Stück im Schwellentempo, Rest auslaufen.'), L(18)], HYB),

  // Aufbau: 3 Läufe (Qualität, locker, lang), Test-HM in Woche 20
  W('Aufbau', [I(11, '2 km einlaufen, 6× 800 m im Intervalltempo, 400 m Trabpause, Rest auslaufen.'), ES(6), L(18)], HYB,
    'Ab jetzt 3 Läufe pro Woche.'),
  W('Aufbau', [T(10, '2 km einlaufen, 3× 2 km im Schwellentempo, 2 min Trabpause, Rest auslaufen.'), E(6), L(14)], HYB, 'Entlastungswoche.'),
  W('Aufbau', [I(12, '2 km einlaufen, 5× 1000 m im Intervalltempo, 400 m Trabpause, Rest auslaufen.'), ES(7), L(20)], HYB),
  W('Aufbau', [T(12, '2 km einlaufen, 3× 3 km im Schwellentempo, 3 min Trabpause, Rest auslaufen.'), E(8), L(22)], HYB),
  W('Aufbau', [I(12, '2 km einlaufen, 4× 1600 m im Intervalltempo, 600 m Trabpause, Rest auslaufen.'), ES(7), L(24)], HYB),
  W('Aufbau', [E(7), ES(6, 4),
    { t: 'test', km: 24, d: '2 km einlaufen, 21,1 km so schnell wie gleichmäßig möglich, 1 km auslaufen. Ideal als offizieller Wettkampf. Danach die Zeit in den Einstellungen eintragen.' }],
    { cardio: 1, gym: 1 },
    'Testwoche: Gym nur Oberkörper. Danach die neue Halbmarathon-Zeit in den Einstellungen eintragen, dann passen sich alle Paces an.'),
  W('Aufbau', [T(13, '2 km einlaufen, 2× 5 km im Schwellentempo, 3 min Trabpause, Rest auslaufen.'), ES(7), L(22)], HYB),
  W('Aufbau', [I(12, '2 km einlaufen, 6× 1000 m im Intervalltempo, 400 m Trabpause, Rest auslaufen.'), E(8), L(26)], HYB),

  // Spezifisch: Marathon-Tempo im langen Lauf, 2× 32 km
  W('Spezifisch', [T(13, '2 km einlaufen, 3× 3 km im Schwellentempo, 3 min Trabpause, Rest auslaufen.'), ES(7),
    L(26, '26 km: km 1–14 locker, km 15–22 im Marathon-Tempo, Rest locker.')], HYB),
  W('Spezifisch', [I(11, '2 km einlaufen, 5× 1000 m im Intervalltempo, 400 m Trabpause, Rest auslaufen.'), E(6),
    L(20, '20 km: die letzten 6 km im Marathon-Tempo.')], HYB, 'Entlastungswoche.'),
  W('Spezifisch', [T(13, '2 km einlaufen, 2× 5 km im Schwellentempo, 3 min Trabpause, Rest auslaufen.'), ES(7), L(30)], HYB),
  W('Spezifisch', [M(16, '2 km einlaufen, 12 km im Marathon-Tempo, 2 km auslaufen.'), E(8), L(28)], HYB),
  W('Spezifisch', [I(12, '2 km einlaufen, 4× 1600 m im Intervalltempo, 600 m Trabpause, Rest auslaufen.'), ES(7),
    L(32, '32 km locker. Nimm Gels/Getränke mit wie im Rennen.')], HYB),
  W('Spezifisch', [T(12, '2 km einlaufen, 3× 2,5 km im Schwellentempo, 2 min Trabpause, Rest auslaufen.'), ES(8),
    L(32, '32 km: die letzten 8 km im Marathon-Tempo. Rennverpflegung testen.')], HYB, 'Letzte große Woche.'),

  // Taper
  W('Taper', [M(12, '2 km einlaufen, 8 km im Marathon-Tempo, 2 km auslaufen.'), ES(6), L(20)], { cardio: 1, gym: 1 },
    'Umfang sinkt, Beine werden frisch. Gym nur noch locker, keine schweren Beinübungen.'),
  W('Taper', [I(9, '2 km einlaufen, 4× 1000 m im Intervalltempo, 400 m Trabpause, Rest auslaufen.'), E(6),
    L(13, '13 km: die letzten 4 km im Marathon-Tempo.')], { cardio: 0, gym: 1 }),
  W('Taper', [M(6, '2 km einlaufen, 3× 1 km im Marathon-Tempo, 1 km Trab, Rest auslaufen.'), ES(4, 3),
    { t: 'race', km: 42.2, d: 'Salzburg-Marathon. Die ersten 5 km bewusst ruhig, dann gleichmäßig im Marathon-Tempo. Viel Erfolg!' }],
    { cardio: 0, gym: 0 },
    'Rennwoche: viel schlafen, Kohlenhydrate ab Donnerstag, nichts Neues ausprobieren.'),
];

export function weeks() {
  return WEEKS.map((w, i) => {
    const n = i + 1;
    return {
      n,
      ...w,
      start: START + i * 7 * DAY,
      end: START + (i * 7 + 6) * DAY,
      noLegs: [20, 29, 30, 31].includes(n), // Testwoche + Taper: kein Beintraining vorschlagen
      km: Math.round(w.runs.reduce((s, x) => s + x.km, 0) * 10) / 10,
      runs: w.runs.map(x => ({ ...x, id: `w${n}-${x.role}` })),
    };
  });
}

// Lokales Kalenderdatum als UTC-Mitternacht, damit Zeitzonen nicht stören.
export function localDay(time) {
  const d = new Date(time);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

export const isoToUtc = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const utcToIso = t => new Date(t).toISOString().slice(0, 10);

// Wochennummer (1-basiert) für einen Zeitpunkt, auf den Planzeitraum begrenzt.
export function weekIndexFor(time) {
  const n = Math.floor((localDay(time) - START) / (7 * DAY)) + 1;
  return Math.min(Math.max(n, 1), WEEKS.length);
}

export function daysUntilRace(time) {
  return Math.round((RACE - localDay(time)) / DAY);
}
