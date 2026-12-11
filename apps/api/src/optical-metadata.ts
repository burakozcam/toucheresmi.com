import {opticalQuestionsSchema} from './optical-core';
import {Prisma} from '@prisma/client';
export type KeyMetadata={id:string;questionCount:number;lessonCount:number;lessonCounts:Record<string,number>;booklets:string[];evaluationReady?:boolean};
/** Aggregate in PostgreSQL: questions/outcome/source payloads never cross the wire. */
export async function keyMetadata(db:Pick<Prisma.TransactionClient,'$queryRaw'>,ids:string[],validate=false){
 const unique=[...new Set(ids.filter(Boolean))];if(!unique.length)return new Map<string,KeyMetadata>();
 // Keep the shared Zod readiness rules. Strip only text whose content the schema
 // does not inspect; preserve types, array lengths and over-limit text for validation.
 const validation=validate?Prisma.sql`,(SELECT jsonb_agg(CASE WHEN jsonb_typeof(v)='object' THEN
 (v-'source'-'outcomeName'-'outcomeCode')
 || CASE WHEN v ? 'outcomeName' THEN jsonb_build_object('outcomeName',CASE WHEN jsonb_typeof(v->'outcomeName')='string' AND octet_length(v->>'outcomeName')<=1000 THEN '""'::jsonb ELSE v->'outcomeName' END) ELSE '{}'::jsonb END
 || CASE WHEN v ? 'outcomeCode' THEN jsonb_build_object('outcomeCode',CASE WHEN jsonb_typeof(v->'outcomeCode')='string' AND octet_length(v->>'outcomeCode')<=80 THEN '""'::jsonb ELSE v->'outcomeCode' END) ELSE '{}'::jsonb END
 || CASE WHEN v ? 'source' THEN jsonb_build_object('source',CASE WHEN jsonb_typeof(v->'source')='object' THEN ((v->'source')-'values'-'columns')
 || CASE WHEN (v->'source') ? 'values' THEN jsonb_build_object('values',CASE WHEN jsonb_typeof(v->'source'->'values')='array' THEN (SELECT COALESCE(jsonb_agg(CASE WHEN jsonb_typeof(x)='string' THEN '""'::jsonb ELSE x END),'[]'::jsonb) FROM jsonb_array_elements(v->'source'->'values') x) ELSE v->'source'->'values' END) ELSE '{}'::jsonb END
 || CASE WHEN (v->'source') ? 'columns' THEN jsonb_build_object('columns',CASE WHEN jsonb_typeof(v->'source'->'columns')='array' THEN (SELECT COALESCE(jsonb_agg(CASE WHEN jsonb_typeof(x)='string' THEN '""'::jsonb ELSE x END),'[]'::jsonb) FROM jsonb_array_elements(v->'source'->'columns') x) ELSE v->'source'->'columns' END) ELSE '{}'::jsonb END
 ELSE v->'source' END) ELSE '{}'::jsonb END
 ELSE v END) FROM jsonb_array_elements(a.qs) v) AS validation`:Prisma.empty;
 const rows=await db.$queryRaw<Array<KeyMetadata&{validation?:unknown}>>(Prisma.sql`SELECT k.id,jsonb_array_length(a.qs)::int AS "questionCount",
 (SELECT COUNT(DISTINCT btrim(v->>'lesson'))::int FROM jsonb_array_elements(a.qs) v WHERE jsonb_typeof(v->'lesson')='string' AND btrim(v->>'lesson')<>'') AS "lessonCount",
 COALESCE((SELECT jsonb_object_agg(lesson,n) FROM (SELECT btrim(v->>'lesson') lesson,COUNT(*)::int n FROM jsonb_array_elements(a.qs) v WHERE jsonb_typeof(v->'lesson')='string' GROUP BY btrim(v->>'lesson')) counts),'{}'::jsonb) AS "lessonCounts",
 COALESCE((SELECT jsonb_agg(book ORDER BY book) FROM (SELECT DISTINCT jsonb_object_keys(CASE WHEN jsonb_typeof(v->'positions')='object' THEN v->'positions' ELSE '{}'::jsonb END) book FROM jsonb_array_elements(a.qs) v) books),'[]'::jsonb) AS booklets${validation}
 FROM "OpticalKey" k CROSS JOIN LATERAL (SELECT CASE WHEN jsonb_typeof(k.questions)='array' THEN k.questions ELSE '[]'::jsonb END qs) a WHERE k.id IN (${Prisma.join(unique)})`);
 return new Map(rows.map(({validation:payload,...row})=>[row.id,{...row,...(validate?{evaluationReady:opticalQuestionsSchema.safeParse(payload).success}:{})}]));
}
/** Only presence, never inline cover image bytes, is needed by listing cards. */
export async function coverPresence(db:Pick<Prisma.TransactionClient,'$queryRaw'>,ids:string[]){
 if(!ids.length)return new Set<string>();const rows=await db.$queryRaw<Array<{id:string}>>(Prisma.sql`SELECT id FROM "PublishedAnswerKey" WHERE id IN (${Prisma.join(ids)}) AND "coverImage" IS NOT NULL AND "coverImage"<>''`);return new Set(rows.map(r=>r.id));
}

export const publicKeySummary=(value:KeyMetadata|undefined)=>value?{questionCount:value.questionCount,lessonCount:value.lessonCount,booklets:value.booklets}:undefined;
