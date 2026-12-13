/** Public catalog IDs only: no names, files, account IDs or private activity. */
export function readToolIds(key:string,allowed:readonly string[]){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?[...new Set(value.filter((id:unknown):id is string=>typeof id==='string'&&allowed.includes(id)))].slice(0,20):[]}catch{return []}}
export function writeToolIds(key:string,ids:string[]){try{localStorage.setItem(key,JSON.stringify(ids.slice(0,20)))}catch{/* Catalog remains usable when browser storage is unavailable. */}}
