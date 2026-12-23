import {readResultSnapshot} from './result-snapshot-validation';
import {withoutUnnecessaryIdentifiers} from './data-minimization';
import {Prisma} from '@prisma/client';
/** Transfer large JSON as a single text parameter instead of a native object tree.
 * Caller must supply its existing transaction; metadata and snapshot commit together.
 */
export async function writeResultSnapshot(tx:Prisma.TransactionClient,id:string,json:string){
 json=JSON.stringify(withoutUnnecessaryIdentifiers(JSON.parse(json)));
 const changed=await tx.$executeRaw`UPDATE "OpticalResult" SET "snapshot" = ${json}::jsonb WHERE "id" = ${id}`;
 if(changed!==1)throw new Error('Sonuç kaydı değişti. Önizlemeyi yenileyin.');
}
/** IDs must come from a scoped ORM query. Text transport avoids native JSON expansion. */
export async function withResultSnapshots<T extends {id:string}>(db:Pick<Prisma.TransactionClient,'$queryRaw'>,rows:T[]):Promise<Array<T&{snapshot:any}>>{
 const missing=rows.filter(row=>!('snapshot' in row));if(!missing.length)return rows.map(row=>({...row,snapshot:readResultSnapshot((row as any).snapshot)}));
 const snapshots=await db.$queryRaw<Array<{id:string;json:string}>>(Prisma.sql`SELECT "id", "snapshot"::text AS "json" FROM "OpticalResult" WHERE "id" IN (${Prisma.join(missing.map(row=>row.id))})`);
 const byId=new Map(snapshots.map(row=>[row.id,readResultSnapshot(row.json)]));
 return rows.map(row=>{if('snapshot' in row)return {...row,snapshot:readResultSnapshot((row as any).snapshot)};if(!byId.has(row.id))throw new Error('Sonuç kaydı değişti. Önizlemeyi yenileyin.');return {...row,snapshot:byId.get(row.id)};});
}

/** Small listing projection. IDs have already passed the ORM institution scope. */
export async function resultListMetadata(db:Pick<Prisma.TransactionClient,'$queryRaw'>,ids:string[],includeName=false){
 if(!ids.length)return new Map<string,any>();
 const rows=await db.$queryRaw<any[]>(Prisma.sql`WITH docs AS (SELECT id,CASE WHEN jsonb_typeof(snapshot)='string' AND pg_input_is_valid(snapshot #>> '{}','jsonb') THEN (snapshot #>> '{}')::jsonb ELSE snapshot END doc FROM "OpticalResult" WHERE id IN (${Prisma.join(ids)})), normalized AS (SELECT id,CASE WHEN jsonb_typeof(doc)='string' AND pg_input_is_valid(doc #>> '{}','jsonb') THEN (doc #>> '{}')::jsonb ELSE doc END doc FROM docs)
 SELECT id${includeName?Prisma.sql`,doc->>'keyName' AS "keyName"`:Prisma.empty},doc->>'deletedAt' AS "deletedAt",doc->>'deletedById' AS "deletedById",doc->>'deletedDealerId' AS "deletedDealerId",CASE WHEN jsonb_typeof(doc->'data'->'students')='array' THEN jsonb_array_length(doc->'data'->'students') ELSE 0 END::int AS "studentCount" FROM normalized`);
 return new Map(rows.map(r=>[r.id,r]));
}

/** Resolve all explicitly granted revision chains in one metadata-only query. */
export async function latestGrantedResults(db:Pick<Prisma.TransactionClient,'$queryRaw'>,ids:string[]){
 if(!ids.length)return new Map<string,any>();
 const rows=await db.$queryRaw<any[]>(Prisma.sql`WITH RECURSIVE chain AS (
 SELECT id AS root,id,"seriesId","schoolId","keyId","academicYear","studentPublished","createdAt",0 depth FROM "OpticalResult" WHERE id IN (${Prisma.join([...new Set(ids)])})
 UNION ALL SELECT c.root,r.id,r."seriesId",r."schoolId",r."keyId",r."academicYear",r."studentPublished",r."createdAt",c.depth+1 FROM chain c JOIN "OpticalResult" r ON r."supersedesId"=c.id WHERE c.depth<100)
 SELECT DISTINCT ON(root) * FROM chain ORDER BY root,depth DESC`);
 if(rows.some(r=>r.depth>=100))throw new Error('Sonuç sürüm zinciri kontrol gerektiriyor.');
 return new Map(rows.map(r=>[r.root,r]));
}
