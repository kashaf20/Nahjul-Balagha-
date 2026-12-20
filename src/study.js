import {isStudyKey,studyKeys} from '../shared/study-schema.js';
let owner=null;
export const getStudyOwner=()=>owner;
const storageKey=(key,uid=owner)=>uid&&isStudyKey(key)?`nahjul-user:${uid}:${key}`:key;
export function readStored(key, fallback) {
  try { const raw=localStorage.getItem(storageKey(key));if(key==='lastRead'&&/^(Sermons|Letters|Sayings)\d+$/.test(raw))return raw;const value = JSON.parse(raw); return value ?? fallback; }
  catch { return fallback; }
}
export function saveStored(key, value) {
  try {const previous=readStored(key,null);localStorage.setItem(storageKey(key), JSON.stringify(value));if(isStudyKey(key))window.dispatchEvent(new CustomEvent('study:changed',{detail:{key,value,previous,owner}}));return true; }
  catch { return false; }
}
export function setStudyOwner(uid){owner=uid||null}
export function restoreStudyValue(key,value){
 if(!isStudyKey(key))return;
 if(value===null)localStorage.removeItem(storageKey(key));else localStorage.setItem(storageKey(key),JSON.stringify(value));
}
export const notifyStudyRestored=keys=>window.dispatchEvent(new CustomEvent('study:restored',{detail:{keys}}));
export const flushStudy=()=>window.dispatchEvent(new Event('study:flush'));
export const requestStudySignIn=(reason='account')=>window.dispatchEvent(new CustomEvent('study:sign-in',{detail:{reason}}));
export function guestStudy(){
 const values={};for(const key of studyKeys){try{const raw=localStorage.getItem(key);if(raw!==null)values[key]=key==='lastRead'&&!raw.startsWith('"')?raw:JSON.parse(raw)}catch{}}
 return values;
}
export const contentId = entry => entry.type + entry.number;
export const annotationKey = 'nahjul-annotations-v1';
export const colors = {gold:'#f2d477',sage:'#b6d3aa',rose:'#efc2b7',blue:'#bcd5e7'};
export function makeId() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
