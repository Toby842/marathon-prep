# Hybrid-Trainings-App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Marathon-PWA wird zur Hybrid-App: Wochen-Zähler (Läufe/Cardio/Gym), tägliche Vorschläge kurz/mittel/lang, Gym mit Fokus, Gewichtskurve, schwarzes Design.

**Architecture:** Reine Logik-Module ohne DOM (`plan.js`, `catalog.js`, `tally.js`, `suggest.js`, `migrate.js`, `store.js`), per `node --test` getestet. `app.js` rendert per Template-Strings wie bisher.

**Tech Stack:** Vanilla JS ES-Module, keine Abhängigkeiten, Node 26 Test-Runner, Service Worker.

**Spec:** [docs/superpowers/specs/2026-12-01-hybrid-training-app-design.md](../specs/2026-12-01-hybrid-training-app-design.md)

## Global Constraints

- Kein Build-Schritt, keine Laufzeit-Abhängigkeiten; jede neue Datei in `sw.js` `FILES`, Cache-Name `marathon-prep-v2`.
- UI-Texte Deutsch. Plan 19.10.2026–23.05.2027, 31 Wochen.
- Speicherschlüssel `marathon-prep-v2`; `marathon-prep-v1` wird nur gelesen, nie geschrieben/gelöscht.
- Nur dunkles Design, Akzent `#2f7bff`, Karten-Radius 16–22 px mit Schatten.
- Datumswerte in Einträgen als lokales ISO `YYYY-MM-DD`.

## Review Focus

1. v1-Daten mit Einträgen aus Woche 7+ (alte IDs `w7-1`, `w7-2` = lockere Läufe, die es nicht mehr gibt) → werden zu `easy`/`extra`, nichts geht verloren. (Test in Task 5)
2. Backup-Import einer v1-Datei → wird migriert statt abgelehnt. (Test in Task 5)
3. Bearbeiten eines bestehenden Lauf-Eintrags darf seinen eigenen Baustein nicht als „belegt“ werten. (Test in Task 3: `freeEasyRole` mit `ignoreId`)
4. Vorschläge am Tag vor dem Rennen / am Renntag / außerhalb des Plans (vor W1, nach W31). (Tests in Task 4)
5. Gewichts-Eingabe mit Komma (`72,5`) und Gewicht ohne Startgewicht in den Einstellungen. (Tests in Task 5 + Parser in Task 6)

---

### Task 1: Plan auf Bausteine + Zähler umbauen

**Files:** Modify `plan.js`, `tests/plan.test.js`

**Interfaces:**
- Produces: `weeks() -> Week[]` mit `Week = { n, phase, note, start, end, runs: Run[], target: { runs, cardio, gym }, km }`, `Run = { id: 'w{n}-{role}', role, t, km, d }`. Rollen: `long`, `quality`, `easy`, `easy2`, `easy3`. `TYPES`, `PHASES`, `START`, `RACE`, `weekIndexFor`, `daysUntilRace`, `localDay` (neu exportiert), `isoToUtc(iso) -> number`, `utcToIso(t) -> string`.

- [ ] Tests anpassen: W1–6 je 4 Läufe (Rollen easy/easy2/easy3/long in Reihenfolge des alten Plans); W7–14 2 Läufe, cardio 1, gym 2; W15–28 3 Läufe, cardio 1, gym 2; W29 cardio 1 gym 1; W30 cardio 0 gym 1; W31 cardio 0 gym 0, Läufe `quality, easy, long(race)`; W20 Rollen `{long(test), easy, easy2}` ohne quality; Entlastungswochen 8 und 12 = `long` + `easy`; Lauf-km-Spitze 48–55; ≤ +25 % und langer Lauf ≤ +4 km wie bisher; IDs eindeutig; Rollen je Woche eindeutig.
- [ ] Tests laufen lassen → FAIL.
- [ ] `plan.js` umbauen. Wochen 1–6 unverändert übernehmen. Wochen 7–31: altes Qualitäts-Workout = `quality`, langer Lauf = `long`, ab W15 zusätzlich der alte `ES`/`E`-Lauf als `easy`. W7 Notiz: „Neu: 2 Läufe, 1× Rad oder Schwimmen, 2× Gym pro Woche.“, W15 Notiz: „Ab jetzt 3 Läufe pro Woche.“
- [ ] `npm test` → PASS, commit.

### Task 2: Katalog (Rad, Schwimmen, Freier Lauf, Gym)

**Files:** Create `catalog.js`, `tests/catalog.test.js`

**Interfaces:**
- Produces: `SPORTS = { run, bike, swim, gym }` je `{ label, icon }`; `LENGTHS = ['short','medium','long']`, `LENGTH_LABEL = { short: 'Kurz', medium: 'Mittel', long: 'Lang' }`; `FOCUS = { legs: 'Beine', chest: 'Brust', back: 'Rücken' }`; `catalogItem(sport, length, focus?) -> { sport, length, focus?, min, title, d, exercises?: { ex, sets, reps }[] }`.
- Werte: Rad 45/75/120 min, Schwimmen 30/45/60 min (~1000/1800/2500 m), Freier Lauf 30/50/75 min, Gym 35/50/70 min mit 3/4/6 Übungen (lang = 5 + Core). Beine-Items enthalten in `d` „Nicht am Tag vor dem langen Lauf.“

- [ ] Test: jede Kombination liefert `min > 0`, Titel, Text; Gym-Übungszahlen 3/4/6; jede Gym-Übung hat `sets` und `reps`; Beine-Hinweis vorhanden; unbekannte Sportart wirft.
- [ ] FAIL → implementieren → PASS, commit.

### Task 3: Zählung pro Woche

**Files:** Create `tally.js`, `tests/tally.test.js`

**Interfaces:**
- Consumes: `Week` aus Task 1. `Entry = { id, week, date, sport, role?, ref?, focus?, sec?, km?, m?, sets?, feel?, note? }`.
- Produces:
  - `weekEntries(entries, n) -> Entry[]` (sortiert nach Datum)
  - `weekStatus(week, entries) -> { slots: { [role]: Entry|null }, runs: { done, target }, cardio: { done, target }, gym: { done, target }, extras, runKm, complete }`
  - `freeEasyRole(week, entries, ignoreId?) -> role|null` (erste freie aus easy/easy2/easy3)
  - `longEnough(run, km) -> boolean` (`!km || km >= 0.75 * run.km`)

- [ ] Tests: Einträge anderer Wochen zählen nicht; Rad + Schwimmen füllen `cardio`; `extra`-Läufe erhöhen `extras` und `runKm`, nicht `runs.done`; Übererfüllung (3 Gym bei Soll 2) → `done 3`; `complete` nur, wenn alle drei Zähler erfüllt; `freeEasyRole` mit `ignoreId` gibt die eigene Rolle frei; `longEnough({km:20}, 14)` false, `15` true, `undefined` true.
- [ ] FAIL → implementieren → PASS, commit.

### Task 4: Tagesvorschläge

**Files:** Create `suggest.js`, `tests/suggest.test.js`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `suggest(week, entries, today: 'YYYY-MM-DD') -> { short: Sug, medium: Sug, long: Sug }`, `Sug = { kind: 'run', run } | { kind: 'cat', item }` (item aus `catalogItem`)
  - `nextGymFocus(entries, avoidLegs: boolean) -> 'legs'|'chest'|'back'` (am längsten nicht trainiert, nie trainiert zuerst in Reihenfolge legs, chest, back)
  - `restWarning(week, entries, today) -> boolean` (offene Läufe > verbleibende Tage inkl. heute; nie in der Rennwoche)

Algorithmus (Spec „Tagesvorschläge“):
1. `hard` = gestern (Datum) ein Lauf mit Rolle `long`/`quality` oder Gym `legs`. `raceDay` = heute ist 2027-05-23, `preRace` = heute ist 2027-05-22.
2. `long` ← offener `long`-Baustein, außer `hard`; Rennen (`t==='race'`) nur wenn `raceDay`. `medium` ← offene `quality`, außer `hard` oder `preRace`. `short` ← erster offener easy-Baustein.
3. Leere Plätze in Reihenfolge short, medium, long füllen aus Warteschlange: offene Gym-Einheiten (nicht bei `preRace`; Fokus `nextGymFocus(entries, hard)`), dann offene Cardio-Einheiten (Sportart: Gegenteil der letzten Cardio-Einheit, Standard `bike`). Länge = Platz.
4. Rest mit Extras: short → `swim`, medium → `run` (Freier Lauf), long → `bike`.

- [ ] Tests: frische W7 an einem Mittwoch → long = langer Lauf, medium = Qualität, short = Gym (Fokus legs); nach gestrigem langen Lauf → kein long/quality-Lauf, Gym-Fokus nicht legs; letzte Cardio Rad → Vorschlag Schwimmen; alles erfüllt → Extras; W31 am 2027-05-20 → long ist kein Rennen; am 2027-05-23 → long = Rennen; am 2027-05-22 → keine Qualität, kein Gym; `restWarning` W7 mit 2 offenen Läufen am Sonntag → true, am Mittwoch → false.
- [ ] FAIL → implementieren → PASS, commit.

### Task 5: Speicher v2, Migration, Gewicht

**Files:** Create `migrate.js`; Modify `store.js`, `tests/store.test.js`; Create `tests/migrate.test.js`

**Interfaces:**
- Produces:
  - `migrateV1(v1Data, plan) -> State` mit `State = { settings: { hm, goal, startWeight: null|number, gainTarget: 5 }, entries: Entry[], weights: { date, kg }[] }`
  - Rollenregel: alte ID `w{n}-{j}`, Woche = n. n ≤ 6: Rolle = `plan[n-1].runs[j].role`. n ≥ 7: j=0 → `quality` (W20: easy), j=1/2 → easy, j=3 → `long`; `easy` → `freeEasyRole`; Rolle fehlt/belegt → `extra`. Nur `status === 'done'`.
  - `store.js`: `load() -> State` (v2; sonst v1 migrieren und sofort als v2 speichern; kaputt → Standard), `save(state)`, `toJson(state)` (`version: 2`), `fromJson(text) -> State` (v1 mit `logs` → migrieren), `newId() -> string`.
  - `weightProgress(weights, settings) -> null | { start, current, gain, target, pct }` (in `store.js` neben den Settings-Defaults; `start = settings.startWeight ?? ältestes Gewicht`).

- [ ] Tests: Leer → Standard-State; Rundreise speichern/laden; v1 im Speicher → migriert, v1-Schlüssel unverändert; `w6-3` mit Datum in Woche 7 → `week 6`, Rolle `long`; `w7-1` + `w7-2` → einer `extra` (W7 hat kein easy) — beide erhalten; `skipped` fällt weg; Import v1-JSON → migriert; Import Unsinn wirft; `weightProgress` ohne Gewichte → null, mit 70 → 72,5 → `gain 2.5`, `pct 50`; `startWeight` aus Settings hat Vorrang.
- [ ] FAIL → implementieren → PASS, commit.

### Task 6: Oberfläche, Design, Offline

**Files:** Modify `app.js` (neu schreiben), `style.css` (neu schreiben), `index.html`, `manifest.webmanifest`, `sw.js`, `README.md`

**Interfaces:** Consumes alles oben. Tabs `today`, `plan`, `stats`, `settings`.

- **Heute:** Countdown, „Woche n · Phase“, drei Zähler (Läufe, Cardio, Gym) als Punkte, Wochennotiz, `restWarning`-Hinweis, Gewichts-Hinweis falls Woche ohne Gewicht, drei Vorschlagskarten (Kurz/Mittel/Lang; Gym-Karte mit Fokus-Chips zum Umschalten), Button „Anderes Workout wählen“, Liste der Einträge der Woche (antippen = bearbeiten).
- **Wochenansicht** (aus Plan antippen, blätterbar): Zähler, Bausteine (offen/erledigt), Einträge, „Workout eintragen“ → Auswahl mit Woche = diese Woche.
- **Auswahl-Sheet:** offene Lauf-Bausteine der Woche, dann Katalog nach Sportart × Länge, Gym mit Fokuswahl.
- **Eintrage-Sheet:** Datum, Dauer (min), Gefühl, Notiz; Lauf + km + Pace live; Rad + km; Schwimmen + m; Gym Übungen mit kg/Wdh, vorbelegt vom letzten Eintrag derselben Übung. Speichern eines `long`-Laufs mit `!longEnough` → `confirm('Weniger als 75 % … Als lockeren Lauf werten?')` → `freeEasyRole` oder `extra`; Abbrechen speichert trotzdem als `long`. Löschen.
- **Gewicht-Sheet:** Datum + kg (Komma erlaubt), Liste zum Löschen.
- **Statistik:** Gewichtskurve (Inline-SVG, Start- und Ziellinie, „+x,x kg von +5 kg“, Essens-Hinweis), Lauf-km Soll/Ist pro Woche, Einheiten je Sportart, längster Lauf, Ø Pace locker (28 Tage).
- **Einstellungen:** HM, Zielzeit, Zonen, Startgewicht (leer = erster Eintrag), Zielzunahme, Backup, Löschen.
- **Design:** `--bg #000`, Karten `#141416`/`#1c1c1f`, Akzent `#2f7bff`, Radius 20 px, Schatten `0 10px 30px rgb(0 0 0/.6)` + `inset 0 1px 0 rgb(255 255 255/.06)`, `:active` scale .98, schwebende Tab-Leiste mit Blur. `theme-color`/Manifest `#000000`.
- [ ] Umsetzen.
- [ ] `npm test` → PASS.
- [ ] Manuell im Headless-Chrome (390×844): Start mit v1-Daten im localStorage → Migration sichtbar; Lauf, Rad, Schwimmen, Gym mit Gewichten eintragen; Gewicht eintragen → Kurve; Neuladen; Wochenansicht; Einstellungen speichern; Screenshots prüfen.
- [ ] README aktualisieren, commit.
