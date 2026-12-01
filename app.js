import { weeks, weekIndexFor, daysUntilRace, TYPES, PHASES, ROLE_LABEL, utcToIso, isoToUtc } from './plan.js';
import { paceZones, fmtPace, fmtDuration, parseDuration } from './paces.js';
import { load, save, toJson, fromJson, newId, weightProgress } from './store.js';
import { SPORTS, LENGTHS, LENGTH_LABEL, FOCUS, catalogItem } from './catalog.js';
import { weekStatus, weekEntries, freeEasyRole, longEnough } from './tally.js';
import { suggest, restWarning } from './suggest.js';

const plan = weeks();
let state = load();
let tab = 'today';
let detailWeek = null;   // Plan-Tab: geöffnete Woche oder null für die Liste
let chartPick = null;
let focusPick = null;    // Gym-Fokus, den der Nutzer auf „Heute“ umgeschaltet hat

const view = document.getElementById('view');
const sheet = document.getElementById('sheet');

// ---------- Hilfen ----------

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('de-AT');
const dm = t => { const d = new Date(t); return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.`; };
const dmIso = iso => dm(isoToUtc(iso));
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtKg = kg => (kg != null ? String(kg).replace('.', ',') : '');
const parseNum = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const zoneText = t => { const [a, b] = paceZones(state.settings.hm, state.settings.goal)[t]; return `${fmtPace(a)}–${fmtPace(b)} /km`; };
const currentWeek = () => weekIndexFor(Date.now());
const runOf = (n, role) => plan[n - 1].runs.find(r => r.role === role);

function persist() {
  try { save(state); } catch { alert('Speichern fehlgeschlagen. Ist der Speicher voll?'); }
}

// Standard-Datum für einen neuen Eintrag in Woche n: heute, sonst Rand der Woche.
function defaultDate(n) {
  const w = plan[n - 1];
  const t = isoToUtc(todayIso());
  return utcToIso(Math.min(Math.max(t, w.start), w.end));
}

// Was ein Eintrag / Vorschlag beschreibt: Titel, Text, Plan-Angabe.
function describe({ week, sport, role, length, focus }) {
  if (sport === 'run' && role && role !== 'extra') {
    const r = runOf(week, role);
    return { title: TYPES[r.t].label, d: r.d, plan: `${num(r.km)} km · ${zoneText(r.t)}`, run: r };
  }
  const item = catalogItem(sport, length || 'medium', focus || 'legs');
  return { title: sport === 'run' ? 'Freier Lauf' : item.title, d: item.d, plan: `${item.min} min`, item };
}

function entryLine(e) {
  const parts = [];
  if (e.km) parts.push(`${num(e.km, 2)} km`);
  if (e.m) parts.push(`${num(e.m, 0)} m`);
  if (e.sec) parts.push(fmtDuration(e.sec));
  if (e.sport === 'run' && e.km && e.sec) parts.push(`${fmtPace(e.sec / e.km)} /km`);
  if (e.sets?.length) parts.push(`${e.sets.length} Übungen`);
  if (e.feel) parts.push(`Gefühl ${e.feel}/5`);
  return parts.join(' · ');
}

function entryTitle(e) {
  if (e.sport === 'run') return e.role === 'extra' ? 'Extra-Lauf' : TYPES[runOf(e.week, e.role).t].label;
  if (e.sport === 'gym') return `Gym ${FOCUS[e.focus] || ''}`;
  return SPORTS[e.sport].label;
}

function counters(status) {
  const c = (label, { done, target }) => {
    const dots = Array.from({ length: Math.max(target, done) }, (_, i) => `<i class="${i < done ? 'on' : ''} ${i >= target ? 'over' : ''}"></i>`).join('');
    return `<div class="counter ${target && done >= target ? 'full' : ''}"><span>${label}</span><b>${done}<small>/${target}</small></b><div class="pips">${dots || '<em>–</em>'}</div></div>`;
  };
  return `<div class="counters card">${c('Läufe', status.runs)}${c('Rad / Schwimmen', status.cardio)}${c('Gym', status.gym)}</div>`;
}

function entryList(list) {
  if (!list.length) return '<p class="empty">Noch nichts eingetragen.</p>';
  return `<div class="card list">${list.map(e => `
    <button class="entry" data-edit="${esc(e.id)}">
      <span class="ico">${SPORTS[e.sport].icon}</span>
      <span class="et"><b>${esc(entryTitle(e))}</b><small>${esc(entryLine(e)) || 'Erledigt'}</small></span>
      <span class="ed">${dmIso(e.date)}</span>
    </button>`).join('')}</div>`;
}

// ---------- Heute ----------

function sugCard(len, s, n) {
  const isRun = s.kind === 'run';
  const sport = isRun ? 'run' : s.item.sport;
  const focus = !isRun && sport === 'gym' ? (focusPick || s.item.focus) : null;
  const pick = isRun ? { week: n, sport: 'run', role: s.run.role } : { week: n, sport, length: s.item.length, focus };
  const info = describe(pick);
  const chips = focus ? `<div class="chips">${Object.entries(FOCUS).map(([k, l]) =>
    `<button class="chip ${k === focus ? 'on' : ''}" data-focus="${k}">${l}</button>`).join('')}</div>` : '';
  return `
    <div class="sug card press" data-pick='${esc(JSON.stringify(pick))}' role="button" tabindex="0">
      <div class="row"><span class="len">${LENGTH_LABEL[len]}</span><span class="tag">${s.extra ? 'Extra' : isRun ? ROLE_LABEL[s.run.role] : SPORTS[sport].label}</span></div>
      <div class="sug-main"><span class="big-ico">${SPORTS[sport].icon}</span><div><h3>${esc(info.title)}</h3><div class="meta">${esc(info.plan)}</div></div></div>
      <p>${esc(info.d)}</p>
      ${chips}
    </div>`;
}

function renderToday() {
  const n = currentWeek();
  const w = plan[n - 1];
  const today = todayIso();
  const status = weekStatus(w, state.entries);
  const sug = suggest(w, state.entries, today);
  const days = daysUntilRace(Date.now());
  const countdown = days > 0 ? `Noch ${days} Tage bis Salzburg` : days === 0 ? 'Heute ist Renntag!' : 'Rennen vorbei – Glückwunsch!';
  const hasWeight = state.weights.some(x => isoToUtc(x.date) >= w.start && isoToUtc(x.date) <= w.end);
  return `
    <header class="top">
      <div class="eyebrow">${countdown}</div>
      <h1>Heute</h1>
      <div class="sub">Woche ${n} von ${plan.length} · ${w.phase} · ${dm(w.start)}–${dm(w.end)}</div>
    </header>
    ${counters(status)}
    ${status.complete ? '<p class="note good">Wochenziel erreicht. Alles weitere ist Bonus.</p>' : ''}
    ${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}
    ${restWarning(w, state.entries, today) ? '<p class="note warn">Mehr offene Läufe als Tage übrig – mach den langen Lauf zur Priorität.</p>' : ''}
    ${hasWeight ? '' : '<button class="note action press" data-act="weight">⚖️ Gewicht für diese Woche eintragen</button>'}
    <h2>Vorschläge für heute</h2>
    <section class="sugs">${LENGTHS.filter(len => sug[len]).map(len => sugCard(len, sug[len], n)).join('')}</section>
    <button class="ghost press" data-choose="${n}">Anderes Workout wählen</button>
    <h2>Diese Woche</h2>
    ${entryList(weekEntries(state.entries, n))}`;
}

// ---------- Plan ----------

function renderPlanList() {
  const cur = currentWeek();
  return `
    <header class="top"><h1>Plan</h1><div class="sub">31 Wochen · Läufe · Rad/Schwimmen · Gym</div></header>
    ${PHASES.map(p => `
      <h2>${p}</h2>
      <div class="card list">
        ${plan.filter(w => w.phase === p).map(w => {
          const s = weekStatus(w, state.entries);
          const cell = ({ done, target }) => target ? `<span class="${done >= target ? 'ok' : ''}">${done}/${target}</span>` : '<span class="na">–</span>';
          return `
            <button class="week-row ${w.n === cur ? 'current' : ''} ${s.complete ? 'complete' : ''}" data-week="${w.n}">
              <span class="wn">W${w.n}</span>
              <span class="wd">${dm(w.start)}${w.note.startsWith('Entlastung') ? ' · leicht' : ''}<small>${s.runKm ? `${num(s.runKm)}/` : ''}${num(w.km)} km</small></span>
              <span class="wc">${cell(s.runs)}${cell(s.cardio)}${cell(s.gym)}</span>
            </button>`;
        }).join('')}
      </div>`).join('')}
    <p class="legend-line">Spalten: Läufe · Rad/Schwimmen · Gym</p>`;
}

function renderWeekDetail(n) {
  const w = plan[n - 1];
  const status = weekStatus(w, state.entries);
  return `
    <header class="top">
      <button class="back" data-act="list">‹ Plan</button>
      <div class="weeknav">
        <button class="icon press" data-act="prev" ${n === 1 ? 'disabled' : ''} aria-label="Vorige Woche">‹</button>
        <div><h1>Woche ${n}</h1><div class="sub">${w.phase} · ${dm(w.start)}–${dm(w.end)}${n === currentWeek() ? ' · aktuell' : ''}</div></div>
        <button class="icon press" data-act="next" ${n === plan.length ? 'disabled' : ''} aria-label="Nächste Woche">›</button>
      </div>
    </header>
    ${counters(status)}
    ${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}
    <h2>Läufe · ${num(status.runKm)} von ${num(w.km)} km</h2>
    <div class="blocks">
      ${w.runs.map(r => {
        const e = status.slots[r.role];
        return `
          <button class="card block press t-${r.t} ${e ? 'done' : ''}" ${e ? `data-edit="${esc(e.id)}"` : `data-pick='${esc(JSON.stringify({ week: n, sport: 'run', role: r.role }))}'`}>
            <div class="row"><span class="tag">${TYPES[r.t].label}</span><span class="km">${num(r.km)} km</span></div>
            <p>${esc(r.d)}</p>
            <div class="meta">Ziel-Pace ${zoneText(r.t)}</div>
            ${e ? `<div class="result">✓ ${esc(entryLine(e)) || 'Erledigt'}</div>` : ''}
          </button>`;
      }).join('')}
    </div>
    <button class="ghost press" data-choose="${n}">Workout eintragen</button>
    <h2>Einträge</h2>
    ${entryList(weekEntries(state.entries, n))}`;
}

// ---------- Statistik ----------

function weightChart(prog) {
  const ws = [...state.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!prog) return '<p class="empty">Trag dein Gewicht einmal pro Woche ein, dann erscheint hier die Kurve.</p>';
  const W = 340, H = 170, P = { l: 34, r: 12, t: 14, b: 22 };
  const goal = prog.start + prog.target;
  const kgs = ws.map(x => x.kg);
  const lo = Math.floor(Math.min(...kgs, prog.start) - 0.5), hi = Math.ceil(Math.max(...kgs, goal) + 0.5);
  const t0 = isoToUtc(ws[0].date), t1 = Math.max(isoToUtc(ws.at(-1).date), t0 + 7 * 86400000);
  const x = d => P.l + ((isoToUtc(d) - t0) / (t1 - t0)) * (W - P.l - P.r);
  const y = kg => P.t + (1 - (kg - lo) / (hi - lo)) * (H - P.t - P.b);
  const path = ws.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const last = ws.at(-1);
  return `
    <svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewichtsverlauf von ${num(ws[0].kg)} auf ${num(last.kg)} kg">
      ${ticks.map(t => `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}"/><text class="ax" x="${P.l - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <line class="ref" x1="${P.l}" x2="${W - P.r}" y1="${y(prog.start)}" y2="${y(prog.start)}"/>
      <text class="ref-l" x="${W - P.r}" y="${y(prog.start) - 5}" text-anchor="end">Start ${num(prog.start)}</text>
      <line class="ref goal" x1="${P.l}" x2="${W - P.r}" y1="${y(goal)}" y2="${y(goal)}"/>
      <text class="ref-l" x="${W - P.r}" y="${y(goal) - 5}" text-anchor="end">Ziel ${num(goal)}</text>
      <path class="line" d="${path}"/>
      ${ws.map(p => `<circle class="pt" cx="${x(p.date)}" cy="${y(p.kg)}" r="4"><title>${dmIso(p.date)}: ${num(p.kg)} kg</title></circle>`).join('')}
      <text class="ax" x="${P.l}" y="${H - 4}">${dmIso(ws[0].date)}</text>
      <text class="ax" x="${W - P.r}" y="${H - 4}" text-anchor="end">${dmIso(last.date)}</text>
    </svg>`;
}

function renderStats() {
  const cur = currentWeek();
  const runs = state.entries.filter(e => e.sport === 'run');
  const count = s => state.entries.filter(e => e.sport === s).length;
  const totalKm = runs.reduce((s, e) => s + (e.km || 0), 0);
  const longest = runs.reduce((m, e) => Math.max(m, e.km || 0), 0);
  const cutoff = isoToUtc(todayIso()) - 28 * 86400000;
  const easy = runs.filter(e => e.km && e.sec && ['long', 'easy', 'easy2', 'easy3', 'extra'].includes(e.role) && isoToUtc(e.date) >= cutoff);
  const easyPace = easy.length ? easy.reduce((s, e) => s + e.sec, 0) / easy.reduce((s, e) => s + e.km, 0) : null;
  let streak = 0;
  for (let n = weekStatus(plan[cur - 1], state.entries).complete ? cur : cur - 1; n >= 1 && weekStatus(plan[n - 1], state.entries).complete; n--) streak++;
  const prog = weightProgress(state.weights, state.settings);

  const stats = plan.map(w => ({ w, s: weekStatus(w, state.entries) }));
  const max = Math.max(...stats.map(({ w, s }) => Math.max(w.km, s.runKm)));
  const bars = stats.map(({ w, s }) => `
    <button class="bar ${chartPick === w.n ? 'sel' : ''} ${w.n === cur ? 'cur' : ''}" data-bar="${w.n}" aria-label="Woche ${w.n}: Soll ${num(w.km)} km, Ist ${num(s.runKm)} km">
      <span class="soll" style="height:${(w.km / max) * 100}%"></span>
      <span class="ist" style="height:${(s.runKm / max) * 100}%"></span>
    </button>`).join('');
  const pick = stats[(chartPick || cur) - 1];

  return `
    <header class="top"><h1>Statistik</h1><div class="sub">Stand ${dmIso(todayIso())}</div></header>
    <h2>Gewicht</h2>
    <div class="card pad">
      <div class="row hero">
        <div><b class="num">${prog ? `${prog.gain >= 0 ? '+' : ''}${num(prog.gain)}` : '–'}<small> kg</small></b><span class="meta">von +${num(state.settings.gainTarget)} kg Ziel${prog ? ` · aktuell ${num(prog.current)} kg` : ''}</span></div>
        <button class="pill press" data-act="weight">+ Eintragen</button>
      </div>
      ${prog ? `<div class="progress"><div style="width:${Math.min(Math.max(prog.pct, 0), 100)}%"></div></div>` : ''}
      ${weightChart(prog)}
      <p class="hint">Zunehmen bei viel Ausdauer braucht bewusst mehr Essen: an Trainingstagen eine Extra-Mahlzeit mit Eiweiß und Kohlenhydraten.</p>
    </div>
    <h2>Überblick</h2>
    <section class="tiles">
      <div class="card tile"><b>${num(totalKm)}</b><span>km gelaufen</span></div>
      <div class="card tile"><b>${streak}</b><span>Wochenziele in Folge</span></div>
      <div class="card tile"><b>${num(longest)}</b><span>längster Lauf (km)</span></div>
      <div class="card tile"><b>${easyPace ? fmtPace(easyPace) : '–'}</b><span>Ø Pace locker (28 Tage)</span></div>
      <div class="card tile"><b>${count('gym')}</b><span>Gym-Einheiten</span></div>
      <div class="card tile"><b>${count('bike') + count('swim')}</b><span>Rad + Schwimmen</span></div>
    </section>
    <h2>Lauf-km pro Woche</h2>
    <div class="card pad">
      <div class="legend"><span><i class="ist"></i>Gelaufen</span><span><i class="soll"></i>Geplant</span></div>
      <div class="chart">${bars}</div>
      <div class="axis"><span>W1</span><span>W10</span><span>W20</span><span>W31</span></div>
      <div class="pick"><b>Woche ${pick.w.n}</b> · ${pick.w.phase} · ${num(pick.s.runKm)} von ${num(pick.w.km)} km · Läufe ${pick.s.runs.done}/${pick.s.runs.target} · Rad/Schw. ${pick.s.cardio.done}/${pick.s.cardio.target} · Gym ${pick.s.gym.done}/${pick.s.gym.target}</div>
    </div>`;
}

// ---------- Einstellungen ----------

function renderSettings() {
  const z = paceZones(state.settings.hm, state.settings.goal);
  const rows = [['easy', 'Locker'], ['long', 'Langer Lauf'], ['mp', 'Marathon-Tempo'], ['tempo', 'Schwelle / Fahrtspiel zügig'], ['interval', 'Intervalle']];
  const sw = state.settings.startWeight;
  return `
    <header class="top"><h1>Einstellungen</h1></header>
    <form class="card pad form" id="settings-form">
      <label>Referenz-Halbmarathonzeit
        <input name="hm" value="${fmtDuration(state.settings.hm)}" autocomplete="off" placeholder="1:45:00">
        <small>Daraus werden deine Trainings-Paces berechnet. Nach dem Test-Halbmarathon in Woche 20 aktualisieren.</small>
      </label>
      <label>Marathon-Zielzeit
        <input name="goal" value="${fmtDuration(state.settings.goal)}" autocomplete="off" placeholder="3:29:30">
        <small>Bestimmt das Marathon-Tempo. 3:29:30 entspricht etwa 4:58 /km.</small>
      </label>
      <div class="two">
        <label>Startgewicht (kg)
          <input name="startWeight" inputmode="decimal" value="${sw != null ? String(sw).replace('.', ',') : ''}" placeholder="erster Eintrag">
        </label>
        <label>Zunahme-Ziel (kg)
          <input name="gainTarget" inputmode="decimal" value="${String(state.settings.gainTarget).replace('.', ',')}">
        </label>
      </div>
      <button class="primary press" type="submit">Speichern</button>
    </form>
    <h2>Deine Pace-Zonen</h2>
    <div class="card pad zones">
      ${rows.map(([k, l]) => `<div><span>${l}</span><b>${fmtPace(z[k][0])}–${fmtPace(z[k][1])}</b></div>`).join('')}
    </div>
    <h2>Backup</h2>
    <div class="card pad form">
      <p class="hint">Deine Daten liegen nur auf diesem Gerät. Exportiere ab und zu ein Backup (z. B. in die Dateien-App oder iCloud Drive).</p>
      <button class="secondary press" data-act="export">Backup exportieren</button>
      <label class="secondary press file">Backup importieren<input type="file" accept="application/json,.json" id="import"></label>
      <button class="danger" data-act="reset">Alle Einträge löschen</button>
    </div>`;
}

function render() {
  const pages = { today: renderToday, plan: () => (detailWeek ? renderWeekDetail(detailWeek) : renderPlanList()), stats: renderStats, settings: renderSettings };
  view.innerHTML = pages[tab]();
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

// ---------- Workout wählen ----------

function openChooser(n) {
  const w = plan[n - 1];
  const status = weekStatus(w, state.entries);
  const openRuns = w.runs.filter(r => !status.slots[r.role]);
  const pickBtn = (pick, label, sub = '') => `<button class="opt press" data-pick='${esc(JSON.stringify(pick))}'><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const lenRow = (sport, focus) => LENGTHS.map(l => {
    const it = catalogItem(sport, l, focus || 'legs');
    return pickBtn({ week: n, sport, length: l, ...(focus ? { focus } : {}) }, LENGTH_LABEL[l], `${it.min} min`);
  }).join('');
  sheet.innerHTML = `
    <div class="sheet-head"><h3>Workout wählen · Woche ${n}</h3><button class="icon press" data-act="close" aria-label="Schließen">✕</button></div>
    ${openRuns.length ? `<h4>🏃 Läufe dieser Woche</h4><div class="opts">${openRuns.map(r => pickBtn({ week: n, sport: 'run', role: r.role }, TYPES[r.t].label, `${num(r.km)} km`)).join('')}</div>` : ''}
    <h4>🚴 Rad</h4><div class="opts">${lenRow('bike')}</div>
    <h4>🏊 Schwimmen</h4><div class="opts">${lenRow('swim')}</div>
    ${Object.entries(FOCUS).map(([k, l]) => `<h4>🏋️ Gym ${l}</h4><div class="opts">${lenRow('gym', k)}</div>`).join('')}
    <h4>🏃 Freier Lauf (Extra)</h4><div class="opts">${lenRow('run')}</div>`;
  if (!sheet.open) sheet.showModal();
}

// ---------- Eintragen ----------

function lastSet(ex) {
  const sets = state.entries.filter(e => e.sport === 'gym' && e.sets).sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const e of sets) { const s = e.sets.find(x => x.ex === ex); if (s) return s; }
  return null;
}

function openLog(pick, entry = null) {
  const e = entry || {};
  const p = entry ? { week: e.week, sport: e.sport, role: e.role, length: e.ref?.split(':')[1], focus: e.focus } : pick;
  const info = describe(p);
  const isRun = p.sport === 'run';
  const exercises = p.sport === 'gym'
    ? (info.item.exercises.map(x => ({ ...x, done: e.sets?.find(s => s.ex === x.ex) }))
      .concat((e.sets || []).filter(s => !info.item.exercises.some(x => x.ex === s.ex)).map(s => ({ ex: s.ex, done: s }))))
    : [];
  const min = e.sec ? Math.floor(e.sec / 60) : '';
  const sec = e.sec ? e.sec % 60 : '';
  const kmVal = e.km != null ? String(e.km).replace('.', ',') : (info.run ? String(info.run.km).replace('.', ',') : '');
  sheet.innerHTML = `
    <form method="dialog" id="log-form" data-id="${esc(e.id || '')}">
      <div class="sheet-head"><h3>${SPORTS[p.sport].icon} ${esc(info.title)}</h3><button type="button" class="icon press" data-act="close" aria-label="Schließen">✕</button></div>
      <div class="meta">Woche ${p.week} · Plan: ${esc(info.plan)}</div>
      <p class="hint">${esc(info.d)}</p>
      <div class="fields">
        <label>Datum<input type="date" name="date" value="${esc(e.date || defaultDate(p.week))}"></label>
        ${isRun ? `<label>Distanz (km)<input name="km" inputmode="decimal" value="${esc(kmVal)}"></label>` : ''}
        ${p.sport === 'bike' ? `<label>Distanz (km, optional)<input name="km" inputmode="decimal" value="${esc(kmVal)}"></label>` : ''}
        ${p.sport === 'swim' ? `<label>Strecke (m, optional)<input name="m" inputmode="numeric" value="${e.m ?? ''}"></label>` : ''}
        <div class="two">
          <label>Dauer Min<input name="min" inputmode="numeric" value="${min}" placeholder="${info.item?.min ?? 'z. B. 45'}"></label>
          ${isRun ? `<label>Sek<input name="sec" inputmode="numeric" value="${sec}" placeholder="0"></label>` : '<span></span>'}
        </div>
        ${isRun ? '<div class="pace-live" id="pace-live"></div>' : ''}
        ${exercises.length ? `<div class="sets"><div class="sets-head"><span>Übung</span><span>kg</span><span>Wdh.</span></div>
          ${exercises.map((x, i) => {
            const prev = lastSet(x.ex);
            return `<div class="set">
              <span><b>${esc(x.ex)}</b><small>${x.sets ? `${x.sets}× ${esc(x.reps)}` : ''}${prev && entry ? ` · zuletzt ${prev.kg != null ? `${num(prev.kg)} kg × ` : ''}${prev.reps ?? '–'}` : ''}</small></span>
              <input name="kg${i}" inputmode="decimal" value="${esc(fmtKg((entry ? x.done : prev)?.kg))}" placeholder="kg" aria-label="${esc(x.ex)} kg">
              <input name="reps${i}" inputmode="numeric" value="${(entry ? x.done : prev)?.reps ?? ''}" placeholder="Wdh" aria-label="${esc(x.ex)} Wiederholungen">
            </div>`;
          }).join('')}</div>` : ''}
        <fieldset class="feel"><legend>Gefühl (1 = sehr leicht, 5 = sehr hart)</legend>
          ${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="feel" value="${n}" ${e.feel === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}
        </fieldset>
        <label>Notiz<textarea name="note" rows="2" placeholder="Wetter, Beine, Puls …">${esc(e.note)}</textarea></label>
      </div>
      <div class="actions">
        ${entry ? '<button type="button" class="danger" data-act="delete">Eintrag löschen</button>' : ''}
        <button type="button" class="secondary press" data-act="close">Abbrechen</button>
        <button type="submit" class="primary press">Speichern</button>
      </div>
    </form>`;
  const form = sheet.querySelector('form');
  const pace = sheet.querySelector('#pace-live');
  if (pace) {
    const update = () => {
      const d = parseNum(form.km.value);
      const s = (parseInt(form.min.value, 10) || 0) * 60 + (parseInt(form.sec.value, 10) || 0);
      pace.textContent = d > 0 && s > 0 ? `Pace ${fmtPace(s / d)} /km${info.run ? ` · Ziel ${zoneText(info.run.t)}` : ''}` : '';
    };
    form.addEventListener('input', update);
    update();
  }
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = new FormData(form);
    const out = { id: e.id || newId(), week: p.week, date: f.get('date') || defaultDate(p.week), sport: p.sport };
    if (isRun) out.role = p.role || 'extra';
    if (!(isRun && out.role !== 'extra')) out.ref = `${p.sport}:${p.length || 'medium'}`;
    if (p.sport === 'gym') out.focus = p.focus;
    const s = (parseInt(f.get('min'), 10) || 0) * 60 + (parseInt(f.get('sec'), 10) || 0);
    if (s > 0) out.sec = s;
    const d = parseNum(f.get('km'));
    if (d > 0) out.km = Math.round(d * 100) / 100;
    const m = parseNum(f.get('m'));
    if (m > 0) out.m = Math.round(m);
    if (exercises.length) {
      out.sets = exercises.map((x, i) => ({ ex: x.ex, kg: parseNum(f.get(`kg${i}`)), reps: parseInt(f.get(`reps${i}`), 10) || null }))
        .filter(x => x.kg != null || x.reps != null);
    }
    if (f.get('feel')) out.feel = Number(f.get('feel'));
    const note = String(f.get('note') || '').trim();
    if (note) out.note = note;

    if (isRun && out.role === 'long' && info.run && !longEnough(info.run, out.km)
      && confirm(`Weniger als 75 % der geplanten ${num(info.run.km)} km. Als lockeren Lauf werten? (Der lange Lauf bleibt dann offen.)`)) {
      out.role = freeEasyRole(plan[p.week - 1], state.entries, out.id) || 'extra';
      if (out.role === 'extra') out.ref = 'run:medium';
    }
    state.entries = state.entries.filter(x => x.id !== out.id).concat(out);
    focusPick = null;
    persist();
    sheet.close();
    render();
  });
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

function openWeight() {
  const list = [...state.weights].sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = list[0]?.kg;
  sheet.innerHTML = `
    <form method="dialog" id="weight-form">
      <div class="sheet-head"><h3>⚖️ Gewicht</h3><button type="button" class="icon press" data-act="close" aria-label="Schließen">✕</button></div>
      <p class="hint">Einmal pro Woche, am besten morgens nüchtern.</p>
      <div class="two">
        <label>Datum<input type="date" name="date" value="${todayIso()}"></label>
        <label>Gewicht (kg)<input name="kg" inputmode="decimal" placeholder="${last != null ? String(last).replace('.', ',') : 'z. B. 72,5'}" required></label>
      </div>
      <div class="actions"><button type="submit" class="primary press">Speichern</button></div>
      ${list.length ? `<h4>Bisher</h4><div class="card list">${list.map(x => `
        <div class="entry"><span class="et"><b>${num(x.kg)} kg</b><small>${dmIso(x.date)}</small></span>
        <button type="button" class="danger small" data-delweight="${esc(x.date)}">Löschen</button></div>`).join('')}</div>` : ''}
    </form>`;
  sheet.querySelector('form').addEventListener('submit', ev => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const kg = parseNum(f.get('kg'));
    if (!kg || kg < 30 || kg > 250) return alert('Bitte ein Gewicht in kg eingeben, z. B. 72,5');
    const date = f.get('date') || todayIso();
    state.weights = state.weights.filter(x => x.date !== date).concat({ date, kg: Math.round(kg * 10) / 10 });
    persist();
    sheet.close();
    render();
  });
  if (!sheet.open) sheet.showModal();
}

// ---------- Ereignisse ----------

document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  if (b.dataset.tab === 'plan' && tab === 'plan') detailWeek = null;
  tab = b.dataset.tab;
  render();
  window.scrollTo(0, 0);
});

view.addEventListener('click', e => {
  const chip = e.target.closest('[data-focus]');
  if (chip) { e.stopPropagation(); focusPick = chip.dataset.focus; render(); return; }
  const el = e.target.closest('[data-act],[data-pick],[data-edit],[data-week],[data-bar],[data-choose]');
  if (!el) return;
  if (el.dataset.pick) return openLog(JSON.parse(el.dataset.pick));
  if (el.dataset.edit) return openLog(null, state.entries.find(x => x.id === el.dataset.edit));
  if (el.dataset.choose) return openChooser(Number(el.dataset.choose));
  if (el.dataset.week) { detailWeek = Number(el.dataset.week); render(); window.scrollTo(0, 0); return; }
  if (el.dataset.bar) { chartPick = Number(el.dataset.bar); render(); return; }
  const act = el.dataset.act;
  if (act === 'weight') return openWeight();
  if (act === 'export') return exportBackup();
  if (act === 'list') detailWeek = null;
  if (act === 'prev' && detailWeek > 1) detailWeek--;
  if (act === 'next' && detailWeek < plan.length) detailWeek++;
  if (act === 'reset') {
    if (!confirm('Wirklich alle Trainingseinträge und Gewichte löschen? Das kann nicht rückgängig gemacht werden.')) return;
    state.entries = [];
    state.weights = [];
    persist();
  }
  render();
});

view.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-pick]')) { e.preventDefault(); e.target.click(); }
});

view.addEventListener('submit', e => {
  if (e.target.id !== 'settings-form') return;
  e.preventDefault();
  const f = e.target;
  const hm = parseDuration(f.hm.value);
  const goal = parseDuration(f.goal.value);
  if (!hm || hm < 3600 || hm > 3 * 3600) return alert('Bitte Halbmarathonzeit als h:mm:ss eingeben, z. B. 1:45:00');
  if (!goal || goal < 2 * 3600 || goal > 6 * 3600) return alert('Bitte Marathon-Zielzeit als h:mm:ss eingeben, z. B. 3:29:30');
  const startWeight = f.startWeight.value.trim() ? parseNum(f.startWeight.value) : null;
  if (f.startWeight.value.trim() && !(startWeight >= 30 && startWeight <= 250)) return alert('Bitte Startgewicht in kg eingeben, z. B. 72,5');
  const gainTarget = parseNum(f.gainTarget.value);
  if (!(gainTarget > 0 && gainTarget <= 30)) return alert('Bitte Zunahme-Ziel in kg eingeben, z. B. 5');
  state.settings = { ...state.settings, hm, goal, startWeight, gainTarget };
  persist();
  render();
});

view.addEventListener('change', async e => {
  if (e.target.id !== 'import' || !e.target.files[0]) return;
  try {
    const imported = fromJson(await e.target.files[0].text());
    if (!confirm(`Backup mit ${imported.entries.length} Einträgen und ${imported.weights.length} Gewichten laden? Aktuelle Daten werden ersetzt.`)) return;
    state = imported;
    persist();
    render();
  } catch {
    alert('Diese Datei ist kein gültiges Backup.');
  }
});

sheet.addEventListener('click', e => {
  if (e.target === sheet) {
    // Nur Tipps auf den Hintergrund schließen, nicht Tipps in den Rand des Dialogs.
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
    return;
  }
  const pick = e.target.closest('[data-pick]');
  if (pick) return openLog(JSON.parse(pick.dataset.pick));
  const del = e.target.closest('[data-delweight]');
  if (del) {
    state.weights = state.weights.filter(x => x.date !== del.dataset.delweight);
    persist();
    render();
    return openWeight();
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'close') sheet.close();
  if (act === 'delete') {
    const id = sheet.querySelector('form')?.dataset.id;
    if (!id || !confirm('Eintrag löschen?')) return;
    state.entries = state.entries.filter(x => x.id !== id);
    persist();
    sheet.close();
    render();
  }
});

async function exportBackup() {
  const name = `training-backup-${todayIso()}.json`;
  const file = new File([toJson(state)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Training Backup' }); } catch { /* abgebrochen */ }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

render();
