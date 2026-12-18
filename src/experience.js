export const themes = ['light','sepia','gray','dark'];
export function getTheme() {
 try { const value=localStorage.getItem('theme');return themes.includes(value)?value:'light'; } catch { return 'light'; }
}
export const normalize = value => String(value||'').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/\s+/g,' ').trim().toLowerCase();
export function matches(entry,query) {
 const value=normalize(query);
 if(!value)return true;
 const reference=value.match(/^(?:(sermons?|letters?|sayings?)\s+)?(\d+)$/);
 if(reference)return entry.number===Number(reference[2])&&(!reference[1]||entry.type.toLowerCase().startsWith(reference[1].replace(/s$/,'')));
 return normalize(`${entry.title} ${entry.text} ${entry.topic} ${entry.type} ${entry.type.slice(0,-1)} ${entry.number}`).includes(value);
}
export const minutes = entry => Math.max(1,Math.ceil(entry.text.split(/\s+/).length/220));
