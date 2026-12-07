/** Display-only cleanup; source keys, slugs and download URLs remain untouched. */
export function displayExamName(name:string){return name.replace(/\.(pdf|txt|fmt|png|jpe?g|webp)$/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim()||name}
