// Workout-Katalog für Rad, Schwimmen, freie Läufe und Gym, je kurz / mittel / lang.

export const SPORTS = {
  run:  { label: 'Laufen', icon: '🏃' },
  bike: { label: 'Rad', icon: '🚴' },
  swim: { label: 'Schwimmen', icon: '🏊' },
  gym:  { label: 'Gym', icon: '🏋️' },
};

export const LENGTHS = ['short', 'medium', 'long'];
export const LENGTH_LABEL = { short: 'Kurz', medium: 'Mittel', long: 'Lang' };
export const FOCUS = { legs: 'Beine', chest: 'Brust', back: 'Rücken' };

const CARDIO = {
  bike: {
    short:  { min: 45, title: 'Rad locker', d: '45 min locker treten (drinnen oder draußen), am Ende 5× 30 s hohe Trittfrequenz.' },
    medium: { min: 75, title: 'Rad Grundlage', d: '75 min gleichmäßig, darin 3× 8 min zügig (gut fordernd, noch kontrolliert), 4 min locker dazwischen.' },
    long:   { min: 120, title: 'Rad lang', d: '2 h ruhige Grundlage. Unterwegs essen und trinken, Puls niedrig halten.' },
  },
  swim: {
    short:  { min: 30, title: 'Schwimmen Technik', d: '~1.000 m: 200 m einschwimmen, 8× 50 m Technik (Wasserlage, Atmung), Rest locker.' },
    medium: { min: 45, title: 'Schwimmen Intervalle', d: '~1.800 m: 300 m einschwimmen, 8× 100 m zügig mit 20 s Pause, 300 m locker.' },
    long:   { min: 60, title: 'Schwimmen Ausdauer', d: '~2.500 m: 400 m einschwimmen, 3× 500 m gleichmäßig mit 1 min Pause, Rest locker.' },
  },
  run: {
    short:  { min: 30, title: 'Freier Lauf', d: '30 min ganz locker. Zählt als Extra-Lauf.' },
    medium: { min: 50, title: 'Freier Lauf', d: '50 min locker. Zählt als Extra-Lauf.' },
    long:   { min: 75, title: 'Freier Lauf', d: '75 min ruhig. Zählt als Extra-Lauf.' },
  },
};

const ex = (name, sets, reps) => ({ ex: name, sets, reps });

// Reihenfolge = Priorität: kurz nimmt die ersten 3, mittel 4, lang 5 + Core.
const GYM = {
  legs: [ex('Kniebeuge', 4, '6–8'), ex('Rumänisches Kreuzheben', 3, '8–10'), ex('Beinpresse', 3, '10–12'),
    ex('Ausfallschritte', 3, '10 je Bein'), ex('Beinbeuger', 3, '10–12'), ex('Wadenheben', 3, '12–15')],
  chest: [ex('Bankdrücken', 4, '6–8'), ex('Schrägbank Kurzhantel', 3, '8–10'), ex('Schulterdrücken', 3, '8–10'),
    ex('Dips', 3, '8–12'), ex('Kabel-Fliegende', 3, '12–15'), ex('Trizeps am Kabel', 3, '10–12')],
  back: [ex('Klimmzüge / Latzug', 4, '6–10'), ex('Langhantelrudern', 3, '8–10'), ex('Kabelrudern', 3, '10–12'),
    ex('Face Pulls', 3, '12–15'), ex('Hyperextensions', 3, '12'), ex('Bizepscurls', 3, '10–12')],
};
const CORE = ex('Core: Plank + Seitstütz', 3, '45 s');
const GYM_LEN = { short: { min: 35, n: 3 }, medium: { min: 50, n: 4 }, long: { min: 70, n: 5 } };

export function catalogItem(sport, length, focus) {
  if (!LENGTHS.includes(length)) throw new Error(`Unbekannte Länge: ${length}`);
  if (sport === 'gym') {
    if (!GYM[focus]) throw new Error(`Unbekannter Fokus: ${focus}`);
    const { min, n } = GYM_LEN[length];
    const exercises = GYM[focus].slice(0, n);
    if (length === 'long') exercises.push(CORE);
    let d = 'Muskelaufbau: 2 Aufwärmsätze, dann Arbeitssätze knapp vor Muskelversagen. Gewicht steigern, sobald alle Wiederholungen sauber gehen.';
    if (focus === 'legs') d += ' Nicht am Tag vor dem langen Lauf.';
    return { sport, length, focus, min, title: `Gym ${FOCUS[focus]}`, d, exercises };
  }
  const item = CARDIO[sport]?.[length];
  if (!item) throw new Error(`Unbekannte Sportart: ${sport}`);
  return { sport, length, ...item };
}
