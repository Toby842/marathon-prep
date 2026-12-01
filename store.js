// Speichert Einstellungen, Trainingseinträge und Gewicht lokal auf dem Gerät (localStorage).

import { weeks } from './plan.js';
import { migrateV1, DEFAULT_SETTINGS } from './migrate.js';

const KEY = 'marathon-prep-v2';
const V1_KEY = 'marathon-prep-v1';

function normalize(data) {
  if (!data || typeof data !== 'object'
    || (data.entries && !Array.isArray(data.entries))
    || (data.weights && !Array.isArray(data.weights))) {
    throw new Error('Ungültige Datei');
  }
  return {
    settings: { ...DEFAULT_SETTINGS, ...data.settings },
    entries: [...(data.entries || [])],
    weights: [...(data.weights || [])],
  };
}

// v1-Daten erkennt man an "logs" ohne "entries".
function parse(data) {
  if (data && typeof data === 'object' && 'logs' in data && !('entries' in data)) {
    if (!data.logs || typeof data.logs !== 'object') throw new Error('Ungültige Datei');
    return migrateV1(data, weeks());
  }
  return normalize(data);
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
    const old = localStorage.getItem(V1_KEY);
    if (old) {
      const state = parse(JSON.parse(old));
      save(state);
      return state;
    }
  } catch { /* fällt auf Standard zurück */ }
  return normalize({});
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function toJson(state) {
  return JSON.stringify({ app: 'marathon-prep', version: 2, exported: new Date().toISOString(), ...state }, null, 2);
}

export function fromJson(text) {
  return parse(JSON.parse(text));
}

let counter = 0;
export const newId = () => `e${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function weightProgress(weights, settings) {
  if (!weights.length) return null;
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const start = settings.startWeight ?? sorted[0].kg;
  const current = sorted.at(-1).kg;
  const gain = Math.round((current - start) * 10) / 10;
  const target = settings.gainTarget;
  return { start, current, gain, target, pct: Math.round((gain / target) * 100) };
}
