const KEY='ednamoda-settings';
export function loadPrefs(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){console.error(e);return{}}}
export function savePrefs(obj){try{localStorage.setItem(KEY,JSON.stringify(obj));return true}catch(e){console.error(e);return false}}
export function uid(){return crypto.randomUUID?.()||`g-${Date.now()}-${Math.random().toString(16).slice(2)}`}
export function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
