export function wordCount(content:string){return (content.replace(/<[^>]*>/g,' ').replace(/&(?:[a-z]+|#\d+);/gi,' ').replace(/https?:\/\/\S+/g,' ').match(/[\p{L}\p{N}]+(?:[’'−.,][\p{L}\p{N}]+)*/gu)??[]).length}
export const readingMinutes=(content:string)=>Math.max(1,Math.ceil(wordCount(content)/200));
export function articleProgress(top:number,height:number,viewport:number){const distance=height-viewport;if(distance<=0)return top<=viewport?100:0;return Math.round(Math.max(0,Math.min(100,-top/distance*100)))}
export function headingId(index:number){return `bolum-${index+1}`}
export function trSearch(s:string){return s.toLocaleLowerCase('tr-TR').normalize('NFC')}
