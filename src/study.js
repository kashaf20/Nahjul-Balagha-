export function readStored(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
}
export function saveStored(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
export const contentId = entry => entry.type + entry.number;
export const annotationKey = 'nahjul-annotations-v1';
export const colors = {gold:'#f2d477',sage:'#b6d3aa',rose:'#efc2b7',blue:'#bcd5e7'};
export function makeId() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
