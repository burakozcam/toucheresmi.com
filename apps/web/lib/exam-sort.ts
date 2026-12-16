const collator=new Intl.Collator('tr-TR',{numeric:true,sensitivity:'base'});
export function sortExams<T extends {id:string;examName:string;grade:number;publisher:{name:string};examDate?:string|null;publishedAt:string;updatedAt?:string}>(rows:T[],selection:string):T[]{
 const [requested,direction]=selection.split(':');const key=['examName','publisher','grade','examDate','publishedAt','updatedAt'].includes(requested)?requested:'updatedAt';
 const value=(r:T):string|number|undefined|null=>key==='publisher'?r.publisher.name:key==='grade'?r.grade:r[key as 'examName'|'examDate'|'publishedAt'|'updatedAt'];
 return [...rows].sort((a,b)=>{const x=value(a),y=value(b);if(!x&&x!==0)return !y&&y!==0?collator.compare(a.id,b.id):1;if(!y&&y!==0)return -1;return (typeof x==='number'&&typeof y==='number'?x-y:collator.compare(String(x),String(y)))*(direction==='asc'?1:-1)||collator.compare(a.id,b.id)});
}
