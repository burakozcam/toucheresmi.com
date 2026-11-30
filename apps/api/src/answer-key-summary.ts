import type {Prisma} from '@prisma/client';
export function questionSummary(value:Prisma.JsonValue|undefined){
 const questions=Array.isArray(value)?value:[],lessons=new Set<string>(),books=new Set<string>();
 for(const question of questions){
  if(!question||typeof question!=='object'||Array.isArray(question))continue;
  if(typeof question.lesson==='string'&&question.lesson.trim())lessons.add(question.lesson.trim());
  if(question.positions&&typeof question.positions==='object')Object.keys(question.positions).forEach(book=>books.add(book));
 }
 return {questionCount:questions.length,lessonCount:lessons.size,booklets:[...books].sort()};
}
