export function normalizeCatalog(text:string){return text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
export const generic=new Set(['yayinlari','yayincilik','yayin','yayinlar','sinif','sinifi','sinav','sinavi']);
export function catalogTerms(text:string){const tokens=normalizeCatalog(text.slice(0,200)).split(' ').filter(t=>t&&!generic.has(t));return [...new Set(tokens.filter(t=>!(t==='ankara'&&tokens.includes('fenomen'))))].slice(0,25)}
