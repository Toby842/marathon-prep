# Hybrid-Trainings-App: Design

Stand 01.12.2026. Grundlage: [goal_definition.md](../../../goal_definition.md) (Abschnitt „UPDATE“) und das
Gespräch vom 01.12.2026. Ersetzt das Plan- und Oberflächenmodell aus
[2026-10-18-marathon-pwa-design.md](2026-10-18-marathon-pwa-design.md); Plattform, Offline-Betrieb und
Pace-Logik von dort gelten weiter.

## Warum

Die bestehende App gibt 4 feste Läufe pro Woche vor. Das ist zu viel Laufen und zu wenig Abwechslung. Dazu
kommt ein zweites Ziel: **+5 kg Körpergewicht** (Muskelaufbau), das mit dem Marathon teilweise konkurriert.
Tobias will auf beides hintrainieren, täglich selbst wählen, was er macht, und pro Woche ein klares Ziel für
Ausdauer und Kraft erfüllen.

## Ziele

1. **Salzburg-Marathon 23.05.2027 unter 3:30** bleibt das Hauptziel für Ausdauer.
2. **+5 kg** bis zum Ende des Plans, über Krafttraining und Gewichtsverlauf.
3. **Täglich wählen:** Die App schlägt jeden Tag ein kurzes, ein mittleres und ein langes Workout vor. Sportarten:
   Laufen, Rad, Schwimmen, Gym.
4. **Wochenziel als Einheiten-Zähler** (vom Nutzer gewählt, Variante C): je Woche eine Anzahl Läufe (mit
   Mindest-Laufziel, vom Nutzer bestätigt), Rad/Schwimm-Einheiten und Gym-Einheiten.
5. **Gym mit Fokusbereichen**, die der Nutzer wählt: Beine, Brust, Rücken.
6. **Gewicht wöchentlich eintragen mit Verlaufskurve.**
7. **Alles tracken, alles offline**, wie bisher.
8. **Moderneres Aussehen:** schwarz, Schwarztöne, ein knalliges Blau als Akzent, Karten mit runden Ecken und
   Schatten für einen 3D-Effekt.

## Nicht-Ziele

- Keine Kalorien- oder Ernährungsprotokolle (nur ein kurzer Hinweis, dass Zunehmen Essen braucht).
- Kein adaptiver Generator, der Workouts aus Regeln neu erzeugt (Variante B verworfen, s. Ansätze).
- Keine Anbindung an Uhr, Strava, Apple Health.
- Kein Login, keine Cloud, kein Sync zwischen Geräten.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Das Ausdauerziel lässt sich ohne Laufen erfüllen und der Marathon leidet. Darum gilt ein festes Mindest-Laufziel
  inkl. langem Lauf.
- Bisherige Einträge (Wochen 1–6) gehen beim Update verloren.
- Eintragen wird umständlicher als jetzt.

## Rahmen

- Weiter PWA ohne Build-Schritt (Vanilla JS-Module), GitHub Pages, Installation über Safari
  „Zum Home-Bildschirm“, Service Worker für Offline. Keine Abhängigkeiten zur Laufzeit.
- Daten nur in `localStorage`, Backup-Export/-Import als JSON.
- Plan läuft weiter vom Mo 19.10.2026 bis So 23.05.2027 (31 Wochen). Heute (01.12.2026) ist Woche 7.
- Sprache der Oberfläche: Deutsch.

## Ansätze

| | Ansatz | Abwägung |
|---|---|---|
| **A (gewählt)** | **Feste Lauf-Bausteine pro Woche + Katalog** für Rad, Schwimmen, Gym (je kurz/mittel/lang, Gym je Fokus). Die Tagesvorschläge wählt die App aus dem, was in der Woche noch offen ist. | Vorhersehbar, testbar, der Marathon-Aufbau (langer Lauf bis 32 km) bleibt verlässlich. Passt sich nicht automatisch an, wenn eine Woche ausfällt. |
| B | Regelbasierter Generator, der Workouts aus Phase, letzter Belastung und Gefühl erzeugt. | Adaptiv, aber deutlich mehr Logik, schwer vorhersehbar, Schlüsselläufe können verrutschen. Verworfen. |
| – | Native iOS-App | Schon im ersten Design verworfen (ohne App Store alle 7 Tage neu signieren). |

Nutzer hat A gewählt.

## Wochenziel (Zähler)

Jede Woche hat drei Zähler. Läufe haben feste Bausteine (Rolle + Inhalt), Cardio und Gym nur eine Anzahl.

| Phase | Wochen | Läufe | Rad/Schwimmen | Gym |
|---|---|---|---|---|
| Wiedereinstieg | 1–6 | (vergangen, s. Migration) | – | – |
| Grundlage | 7–14 | 2: langer Lauf + Qualität (Entlastungswoche: langer + locker) | 1 | 2 |
| Aufbau | 15–22 | 3: lang, Qualität, locker (Woche 20: Test-HM statt lang) | 1 | 2 |
| Spezifisch | 23–28 | 3: lang, Qualität, locker | 1 | 2 |
| Taper | 29–31 | 3 (W31: MP kurz, locker, Rennen) | W29: 1 · W30–31: 0 | W29–30: 1 · W31: 0 |

Die Zahlen sind Vorschlag des Designers, die Mindest-Laufzahl hat der Nutzer bestätigt. 3 Läufe ab Woche 15,
weil 2 Läufe für die 32-km-Läufe zu wenig Grundlage geben.

**Lauf-Bausteine:** Der lange Lauf behält die Progression des bisherigen Plans (W7 11 km … W27/W28 32 km,
Entlastungswochen 4, 8, 12, 16, 24, Test-HM W20, Taper). Qualitätseinheiten (Fahrtspiel, Schwelle, Intervalle,
Marathon-Tempo) und deren Beschreibungen werden aus dem bisherigen Plan übernommen. Je Woche fällt ein lockerer
Lauf weg; dafür kommen Cardio und Gym dazu. Die Umfangsregeln aus den bisherigen Tests (Steigerung ≤ 25 %,
langer Lauf ≤ +4 km pro Woche) gelten weiter für die Lauf-km. Wochen 1–6 bleiben im Plan wie bisher
(4 Läufe), damit die alten Einträge ihren Platz behalten.

**Was zählt** (Entscheidungen des Designers nach Builder-Check):
- Jeder Eintrag speichert seine **Woche** explizit. Standard ist die Woche, aus der heraus er eingetragen wird
  (auf „Heute“ = aktuelle Woche, in der Wochenansicht = diese Woche). Das Datum ist nur Information. Wird es
  später geändert, wandert der Eintrag nicht in eine andere Woche. So lassen sich auch verspätet nachgetragene
  Workouts korrekt zuordnen.
- Lauf-Einträge speichern ihre **Rolle** (`long`, `quality`, `easy` oder `extra`). Der Nutzer wählt die Rolle,
  indem er einen Baustein antippt, entweder in den Vorschlägen oder unter „Anderes Workout wählen“. Baustein =
  (Woche, Rolle).
- Ein langer Lauf zählt als erfüllt ab **75 % der geplanten km**. Darunter fragt die App beim Speichern:
  „Als lockeren Lauf werten?“. Bei Ja wird er zu `easy`, wenn der lockere Baustein offen ist, sonst zu `extra`.
  Das schützt das Anti-Ziel.
- Der Katalog enthält zusätzlich **„Freier Lauf“** (kurz 30 min, mittel 50 min, lang 75 min, locker). Er zählt
  als `extra` und taucht in den Extra-Vorschlägen auf, wenn alle Bausteine erledigt sind.
- Rad und Schwimmen füllen denselben Cardio-Zähler. Mehr als das Soll ist erlaubt und wird als Übererfüllung
  angezeigt.

**Sonderwochen** (Entscheidung des Designers):
- **Woche 20 (Test-HM):** 3 Läufe: Test-HM (Rolle `long`, als „Lang“ vorgeschlagen), 2× locker (einer mit
  Steigerungen). Keine Qualität. Cardio 1, Gym 1 (Oberkörper empfohlen).
- **Woche 31 (Rennwoche):** 3 Läufe: kurze MP-Einheit (`quality`), locker (`easy`), Marathon (`long`). Der
  Marathon wird nur am 23.05.2027 vorgeschlagen. Die Tage davor sind locker. Am Tag vor dem Rennen gibt es keine
  Qualität und kein Gym. Der Hinweis auf zu wenige Resttage ignoriert die Rennwoche.

## Katalog

Jede Sportart außer Laufen hat je kurz/mittel/lang ein Workout mit Dauer und Beschreibung. Läufe bekommen ihre
Länge aus dem Baustein: langer Lauf = lang, Qualität = mittel, locker = kurz.

- **Rad** (drinnen oder draußen): kurz 45 min locker mit Steigerungen · mittel 75 min Grundlage mit 3× 8 min
  zügig · lang 2 h ruhige Grundlage.
- **Schwimmen:** kurz ~1.000 m Technik · mittel ~1.800 m mit Intervallen · lang ~2.500 m Ausdauer.
- **Gym** je Fokus **Beine, Brust, Rücken**, Ausrichtung Muskelaufbau (8–12 Wdh., 3–4 Sätze, progressiv):
  - kurz ~35 min: 3 Übungen · mittel ~50 min: 4 Übungen · lang ~70 min: 5–6 Übungen + Core.
  - Beine: Kniebeuge, Rumänisches Kreuzheben, Beinpresse, Ausfallschritte, Wadenheben, Beinbeuger.
  - Brust: Bankdrücken, Schrägbank-Kurzhantel, Dips, Kabel-Fliegende, Schulterdrücken, Trizeps.
  - Rücken: Klimmzüge/Latzug, Langhantelrudern, Kabelrudern, Face Pulls, Hyperextensions, Bizeps.
  - Annahme: normales Fitnessstudio mit Langhantel, Kabelzug, Maschinen.

## Tagesvorschläge

Auf „Heute“ zeigt die App drei Karten: **Kurz, Mittel, Lang**. Sie füllt sie aus den offenen Zählern der
aktuellen Woche, nach Priorität:

1. Offener langer Lauf → „Lang“. Offene Qualität → „Mittel“. Offener lockerer Lauf → „Kurz“.
2. Noch freie Plätze: offene Gym-Einheit (Fokus = der am längsten nicht trainierte, umschaltbar per Chip
   Beine/Brust/Rücken), dann offene Cardio-Einheit (Rad oder Schwimmen, abwechselnd nach letzter Wahl).
3. Sind alle Zähler erfüllt, kommen Extra-Vorschläge aus dem Katalog (locker/regenerativ bevorzugt).

Regeln für Erholung:
- Wurde gestern ein langer Lauf, eine Qualität oder Gym Beine gemacht, schlägt die App heute keinen langen Lauf
  und keine Qualität vor, sondern ersatzweise Gym (Oberkörper), Cardio oder locker.
- Gym Beine trägt den Hinweis „nicht am Tag vor dem langen Lauf“.
- Rest-Hinweis: Wenn bis Sonntag weniger Tage übrig sind als offene Läufe, zeigt die Woche einen Hinweis.

Unter den drei Karten gibt es „Anderes Workout wählen“: alle Bausteine der Woche und der ganze Katalog, nach
Sportart gruppiert. So kann man jederzeit etwas außerhalb der Vorschläge eintragen.

## Eintragen

Antippen eines Workouts öffnet das Eintrage-Blatt (wie bisher als Bottom-Sheet):

- Alle Sportarten: Datum, Dauer (min), Gefühl 1–5, Notiz.
- Laufen: + Distanz, Pace live gegen Zielzone (bestehende Pace-Zonen).
- Rad: + Distanz (optional). Schwimmen: + Meter (optional).
- Gym: Fokus, Übungsliste aus dem Workout; je Übung Gewicht (kg) und Wiederholungen, vorbelegt mit den Werten
  vom letzten Mal für diese Übung. Übungen dürfen leer bleiben.
- Einträge lassen sich bearbeiten und löschen. „Übersprungen“ gibt es nicht mehr: offen ist offen.

## Gewicht

- Einmal pro Woche eintragen (Datum + kg). Auf „Heute“ erscheint ein kleiner Hinweis, wenn für die aktuelle
  Woche noch kein Gewicht da ist.
- Einstellungen: Startgewicht (Standard: erster Eintrag), Zielzunahme (Standard +5 kg).
- Statistik: Verlaufskurve (SVG) mit Start- und Ziellinie, aktueller Stand „+x,x kg von +5 kg“.
- Kurzer Hinweis in der Statistik: Zunehmen bei viel Ausdauer braucht bewusst mehr Essen.

## Ansichten (Tab-Leiste)

1. **Heute:** Countdown, Woche + Phase, drei Zähler (Läufe, Cardio, Gym) als Ringe oder Punkte, Wochennotiz,
   die drei Vorschläge, „Anderes Workout wählen“, Liste der Einträge dieser Woche, Gewichts-Hinweis.
2. **Plan:** alle Wochen nach Phase; je Woche Zähler-Status und Lauf-km Soll/Ist; antippen zeigt die Woche
   (Bausteine + Einträge), auch vergangene/zukünftige.
3. **Statistik:** Gewichtskurve, Lauf-km pro Woche (Soll/Ist-Balken wie bisher), Einheiten pro Sportart, Zähler
   erfüllt (Wochen in Folge), längster Lauf, Ø Pace locker.
4. **Einstellungen:** HM-Referenz, Marathon-Zielzeit, Pace-Zonen, Startgewicht/Zielzunahme, Backup, Löschen.

## Aussehen

- Nur dunkel: Hintergrund fast schwarz (`#000`–`#0a0a0a`), Karten in Schwarztönen (`#121212`–`#1c1c1e`),
  Ebenen durch Helligkeit unterscheidbar.
- Ein knalliges Blau als Akzent (z. B. `#2f7bff`), sparsam: aktive Tabs, Zähler-Fortschritt, Primär-Button,
  Highlights.
- Karten mit großem Radius (16–22 px), Schatten nach unten + feiner heller Rand oben (Licht von oben) für den
  3D-Effekt. Gedrückt-Zustand: leicht eingedrückt (Schatten kleiner, `scale(0.98)`).
- Sportarten unterscheidbar über Icon/Label, nicht über viele Farben; Akzent bleibt das Blau.
- Tab-Leiste schwebend, abgerundet, mit Blur.
- `theme-color` und Manifest auf Schwarz.

## Daten und Migration

- Neuer Speicherschlüssel `marathon-prep-v2`: `{ settings, entries[], weights[] }`.
  - `settings`: `hm`, `goal` (wie bisher), `startWeight`, `gainTarget` (5).
  - `entries`: `{ id, week, date, sport: run|bike|swim|gym, role? (bei Läufen), ref? (Katalog-ID: Länge,
    Workout), sec, km?, m?, focus?, sets?: [{ ex, kg, reps }], feel?, note? }`.
  - `weights`: `{ date, kg }`.
- **Migration beim ersten Start:** Liegt `marathon-prep-v1` vor, werden alle Einträge mit Status „erledigt“ als
  Lauf-Einträge übernommen (Datum, km, Dauer, Gefühl, Notiz). **Die Woche kommt aus der alten Workout-ID**
  (`w6-3` → Woche 6), nicht aus dem Datum. So sehen die Wochen 1–6 genauso aus wie vorher. Die Rolle kommt aus dem
  alten Workout-Typ: `long` → `long`, `fartlek`/`tempo`/`interval`/`mp` → `quality`, `easy` → `easy`,
  `test`/`race` → `long`. In den Wochen 1–6 bleiben die 4 alten Bausteine pro Woche erhalten, dort passt alles
  1:1. Hat ein alter Eintrag aus Woche 7+ eine Rolle, die es in der neuen Woche nicht mehr gibt oder die schon
  belegt ist, wird er zu `extra`. „Übersprungen“ fällt weg. Der alte Schlüssel bleibt unangetastet liegen
  (Sicherheitsnetz).
- Für die Wochen 1–6 behalten die Bausteine ihre bisherigen Positionen, mit Rolle `easy`/`long`. Mehrere
  `easy`-Bausteine pro Woche werden einzeln gezählt (Rollen-Slots wie `easy`, `easy2`).
- Backup-Import akzeptiert v1 und v2 (v1 wird migriert).

## Tests

- `npm test` (Node, ohne Abhängigkeiten):
  - Plan: 31 Wochen, Rennen am 23.05.2027, Zähler je Phase wie oben, Lauf-km-Regeln (≤ 25 %, langer Lauf ≤ +4 km).
  - Zählung: Einträge nach Datum der richtigen Woche zugeordnet (inkl. Zeitzonen), Baustein-Zuordnung, Extra-Lauf.
  - Vorschläge: Prioritäten, Erholungsregeln, Gym-Fokus-Rotation, alles erfüllt → Extra-Vorschläge.
  - Migration v1 → v2, Import v1 und v2, Gewichts-Fortschritt.
- Manuell im Headless-Chrome (iPhone-Größe): Eintragen je Sportart, Gym mit Gewichten, Gewicht + Kurve,
  Migration mit echten v1-Daten, Offline-Start.

## Dem Umsetzer überlassen

- Genaue Texte der Katalog-Workouts und der Lauf-Bausteine für Wochen 7–31 im Rahmen oben.
- Konkrete Farbwerte, Schattenwerte, Icons (Unicode oder Inline-SVG).
- Aufteilung in Module (z. B. `catalog.js`, `suggest.js` neben `plan.js`, `store.js`).
- Ob die Zähler als Ringe oder Punkte dargestellt werden.
