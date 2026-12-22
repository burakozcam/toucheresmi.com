import {z} from 'zod';
export function examDateBounds(input:unknown){
 const v=z.object({dateFrom:z.string().date().optional(),dateTo:z.string().date().optional()}).parse(input);
 if(v.dateFrom&&v.dateTo&&v.dateFrom>v.dateTo)throw new z.ZodError([{code:'custom',path:['dateTo'],message:'Başlangıç tarihi bitişten sonra olamaz.'}]);
 return {from:v.dateFrom?new Date(v.dateFrom+'T00:00:00Z'):undefined,to:v.dateTo?new Date(+new Date(v.dateTo+'T00:00:00Z')+86400_000):undefined};
}
