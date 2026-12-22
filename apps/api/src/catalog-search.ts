import {examDateBounds} from '../lib/exam-date-filter';
import {Prisma,type PrismaClient} from '@prisma/client';
import {normalizeCatalog,catalogTerms,generic} from './catalog-terms';
export {normalizeCatalog,catalogTerms} from './catalog-terms';
// Extension-free SQL normalization matches the client-independent token rules. All values are bound parameters.
// Translate each Turkish letter before lower(), avoiding database locale dependence.
const normalized=(column:Prisma.Sql)=>Prisma.sql`trim(regexp_replace(lower(translate(${column},'IİıÇĞÖŞÜçğöşü','iiiCGOSUcgosu')), '[^a-z0-9]+', ' ', 'g'))`;
export async function searchCatalog(db:PrismaClient,input:{search:string;publisherId?:string;grade?:number;fileType?:string;educationLevel?:'MIDDLE'|'HIGH';examType?:string;dateFrom?:string;dateTo?:string;page:number;limit:number}){
 const inferred=/\b(1[0-2]|[1-9]) sinif\b/.exec(normalizeCatalog(input.search));
 if(inferred&&input.grade===undefined)input={...input,grade:Number(inferred[1])};
 const terms=catalogTerms(input.search),publisher=normalized(Prisma.sql`p.name`),exam=normalized(Prisma.sql`a."examName"`);
 const corpus=Prisma.sql`(' ' || ${publisher} || ' ' || ${exam} || ' ' || a.grade::text || ' ' || array_to_string(a."gradeLevels",' ') || ' ' || coalesce(lower(a."examType"),'') || ' ' || CASE WHEN 13=ANY(a."gradeLevels") THEN 'mezun' ELSE '' END || ' ')`;
 const conditions:Prisma.Sql[]=[Prisma.sql`a.published = true AND a."publishedAt" <= now() AND p.active = true`];
 const dates=examDateBounds(input);if(dates.from)conditions.push(Prisma.sql`a."examDate">=${dates.from}`);if(dates.to)conditions.push(Prisma.sql`a."examDate"<${dates.to}`);
 if(input.educationLevel)conditions.push(Prisma.sql`a."educationLevel"=${input.educationLevel}`);
 if(input.examType)conditions.push(Prisma.sql`a."educationLevel"='HIGH' AND a."examType"=${input.examType}`);
 if(input.publisherId)conditions.push(Prisma.sql`a."publisherId"=${input.publisherId}`);
 if(input.grade!==undefined)conditions.push(Prisma.sql`(a.grade=${input.grade} OR ${input.grade}=ANY(a."gradeLevels"))`);
 if(input.fileType)conditions.push(Prisma.sql`EXISTS(SELECT 1 FROM "AnswerKeyFile" f WHERE f."answerKeyId"=a.id AND f.category::text=${input.fileType})`);
 if(!terms.length)conditions.push(Prisma.sql`false`);
 for(const token of terms)conditions.push(Prisma.sql`strpos(${corpus},${' '+token+' '})>0`);
 const from=Prisma.sql`FROM "PublishedAnswerKey" a JOIN "Publisher" p ON p.id=a."publisherId" WHERE ${Prisma.join(conditions,' AND ')}`;
 const phrase=normalizeCatalog(input.search.slice(0,200)).split(' ').filter(t=>t&&!generic.has(t)).join(' '),score=Prisma.sql`CASE WHEN ${exam}=${phrase} THEN 3 WHEN ${publisher}=${phrase} THEN 2 WHEN strpos(${publisher},${phrase})=1 THEN 1 ELSE 0 END`;
 const [rows,count]=await Promise.all([db.$queryRaw<{id:string}[]>(Prisma.sql`SELECT a.id ${from} ORDER BY ${score} DESC,a."publishedAt" DESC,a.id DESC LIMIT ${input.limit} OFFSET ${(input.page-1)*input.limit}`),db.$queryRaw<{total:bigint}[]>(Prisma.sql`SELECT count(*) AS total ${from}`)]);
 return {ids:rows.map(r=>r.id),total:Number(count[0]?.total??0)};
}

/** Small public projection; no documents, student data, metadata or count scan. */
export async function suggestCatalog(db:PrismaClient,search:string){
 const terms=catalogTerms(search);
 if(!terms.length||terms.join('').length<2)return [];
 const publisher=normalized(Prisma.sql`p.name`),exam=normalized(Prisma.sql`a."examName"`);
 const corpus=Prisma.sql`(' ' || ${publisher} || ' ' || ${exam} || ' ' || a.grade::text || ' ' || array_to_string(a."gradeLevels",' ') || ' ' || coalesce(lower(a."examType"),'') || ' ' || CASE WHEN 13=ANY(a."gradeLevels") THEN 'mezun' ELSE '' END || ' ')`;
 const inferred=/\b(1[0-2]|[1-9]) sinif\b/.exec(normalizeCatalog(search));
 const conditions:Prisma.Sql[]=[Prisma.sql`a.published=true AND a."publishedAt" <= now() AND p.active=true`];
 if(inferred)conditions.push(Prisma.sql`(a.grade=${Number(inferred[1])} OR ${Number(inferred[1])}=ANY(a."gradeLevels"))`);
 terms.forEach((token,index)=>conditions.push(index===terms.length-1?Prisma.sql`strpos(${corpus},${' '+token})>0`:Prisma.sql`strpos(${corpus},${' '+token+' '})>0`));
 return db.$queryRaw<{id:string;examName:string;grade:number;publisherId:string;publisherName:string;logoVersion:Date|null}[]>(Prisma.sql`SELECT a.id,a."examName",a.grade,a."educationLevel",a."examType",a."gradeLevels",p.id AS "publisherId",p.name AS "publisherName",l."updatedAt" AS "logoVersion" FROM "PublishedAnswerKey" a JOIN "Publisher" p ON p.id=a."publisherId" LEFT JOIN "PublisherLogo" l ON l."publisherId"=p.id WHERE ${Prisma.join(conditions,' AND ')} ORDER BY a."publishedAt" DESC,a.id DESC LIMIT 8`);
}
