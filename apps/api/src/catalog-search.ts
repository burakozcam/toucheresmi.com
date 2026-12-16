import {Prisma,type PrismaClient} from '@prisma/client';
export function normalizeCatalog(text:string){return text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
const generic=new Set(['yayinlari','yayincilik','yayin','yayinlar','sinif','sinifi','sinav','sinavi']);
export function catalogTerms(text:string){const tokens=normalizeCatalog(text.slice(0,200)).split(' ').filter(t=>t&&!generic.has(t));return [...new Set(tokens.filter(t=>!(t==='ankara'&&tokens.includes('fenomen'))))].slice(0,25)}
// Extension-free SQL normalization matches the client-independent token rules. All values are bound parameters.
// Translate each Turkish letter before lower(), avoiding database locale dependence.
const normalized=(column:Prisma.Sql)=>Prisma.sql`trim(regexp_replace(lower(translate(${column},'IİıÇĞÖŞÜçğöşü','iiiCGOSUcgosu')), '[^a-z0-9]+', ' ', 'g'))`;
export async function searchCatalog(db:PrismaClient,input:{search:string;publisherId?:string;grade?:number;fileType?:string;page:number;limit:number}){
 const inferred=/\b(1[0-2]|[1-9]) sinif\b/.exec(normalizeCatalog(input.search));
 if(inferred&&input.grade===undefined)input={...input,grade:Number(inferred[1])};
 const terms=catalogTerms(input.search),publisher=normalized(Prisma.sql`p.name`),exam=normalized(Prisma.sql`a."examName"`);
 const corpus=Prisma.sql`(' ' || ${publisher} || ' ' || ${exam} || ' ' || a.grade::text || ' ')`;
 const conditions:Prisma.Sql[]=[Prisma.sql`a.published = true`];
 if(input.publisherId)conditions.push(Prisma.sql`a."publisherId"=${input.publisherId}`);
 if(input.grade!==undefined)conditions.push(Prisma.sql`a.grade=${input.grade}`);
 if(input.fileType)conditions.push(Prisma.sql`EXISTS(SELECT 1 FROM "AnswerKeyFile" f WHERE f."answerKeyId"=a.id AND f.category::text=${input.fileType})`);
 if(!terms.length)conditions.push(Prisma.sql`false`);
 for(const token of terms)conditions.push(Prisma.sql`strpos(${corpus},${' '+token+' '})>0`);
 const from=Prisma.sql`FROM "PublishedAnswerKey" a JOIN "Publisher" p ON p.id=a."publisherId" WHERE ${Prisma.join(conditions,' AND ')}`;
 const phrase=normalizeCatalog(input.search.slice(0,200)).split(' ').filter(t=>t&&!generic.has(t)).join(' '),score=Prisma.sql`CASE WHEN ${exam}=${phrase} THEN 3 WHEN ${publisher}=${phrase} THEN 2 WHEN strpos(${publisher},${phrase})=1 THEN 1 ELSE 0 END`;
 const [rows,count]=await Promise.all([db.$queryRaw<{id:string}[]>(Prisma.sql`SELECT a.id ${from} ORDER BY ${score} DESC,a."publishedAt" DESC,a.id DESC LIMIT ${input.limit} OFFSET ${(input.page-1)*input.limit}`),db.$queryRaw<{total:bigint}[]>(Prisma.sql`SELECT count(*) AS total ${from}`)]);
 return {ids:rows.map(r=>r.id),total:Number(count[0]?.total??0)};
}
