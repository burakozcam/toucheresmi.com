/** Presentation only. Identity comparisons keep their existing full-name normalization. */
export function givenName(name:string|null|undefined){
 const first=name?.trim().split(/\s+/u)[0];if(!first)return undefined;
 return first.toLocaleLowerCase('tr-TR').replace(/(^|[-’'])\p{L}/gu,part=>part.toLocaleUpperCase('tr-TR'));
}
