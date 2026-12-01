# Training Salzburg 2027

Offline-Trainings-App (PWA) für zwei Ziele: Salzburg-Marathon am 23.05.2027 unter 3:30 und +5 kg Muskelmasse.
31 Wochen ab Mo 19.10.2026. Ab Woche 7 hat jede Woche ein Ziel aus Läufen (fester Mindestanteil inkl. langem Lauf),
Rad/Schwimmen und Gym. Die App schlägt täglich ein kurzes, mittleres und langes Workout vor.

**App:** https://toby842.github.io/marathon-prep/

## Aufs iPhone holen

1. Den Link oben in **Safari** öffnen (nicht Chrome).
2. Teilen-Symbol → **„Zum Home-Bildschirm“** → Hinzufügen.
3. App einmal vom Home-Bildschirm öffnen. Ab dann läuft sie komplett offline.

Updates kommen automatisch, wenn die App mit Internet geöffnet wird (beim übernächsten Start sichtbar).
Deine Einträge bleiben dabei erhalten. Sie liegen nur auf dem Handy. Ab und zu unter
*Einstellungen → Backup exportieren* sichern.

## Aufbau

| Datei | Zweck |
|---|---|
| `plan.js` | Lauf-Bausteine und Wochen-Ziele (Läufe/Cardio/Gym) + Wochen-/Datumslogik |
| `catalog.js` | Rad-, Schwimm-, Gym- (je Fokus) und freie Lauf-Workouts, je kurz/mittel/lang |
| `tally.js` | Zählt Einträge einer Woche gegen ihre Ziele |
| `suggest.js` | Tagesvorschläge inkl. Erholungsregeln |
| `paces.js` | Pace-Zonen aus HM-Referenzzeit und Marathon-Zielzeit |
| `store.js` / `migrate.js` | Speichern in `localStorage`, Backup, Übernahme der Daten der alten Version, Gewichtsfortschritt |
| `app.js` | Oberfläche: Heute, Plan, Statistik, Einstellungen |
| `sw.js` | Service Worker für Offline-Betrieb |

Den Plan ändern: Läufe/Ziele in `plan.js`, Rad/Schwimmen/Gym in `catalog.js` bearbeiten. Wenn Dateien hinzukommen, in `sw.js` die Liste `FILES` ergänzen.

## Entwicklung

```sh
npm test      # Unit-Tests (Node, keine Abhängigkeiten)
npm start     # lokal unter http://localhost:8000
```
