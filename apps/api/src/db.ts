import { PrismaClient } from "@prisma/client";
import {env} from "./config";
const globalDatabase=globalThis as unknown as {optikPrisma?:PrismaClient};
export const prisma=globalDatabase.optikPrisma??new PrismaClient({datasourceUrl:env.DATABASE_URL,...(process.env.NODE_ENV==='test'&&process.env.KS_TEST_QUERY_METRICS==='true'?{log:[{emit:'event' as const,level:'query' as const}]}:{})});
if(process.env.NODE_ENV!=="production")globalDatabase.optikPrisma=prisma;

// Synthetic-test counters only: no SQL, parameters, identities or secrets are stored.
export const queryMetrics={count:0,durationMs:0};
if(process.env.NODE_ENV==='test'&&process.env.KS_TEST_QUERY_METRICS==='true')(prisma as any).$on('query',(event:{duration:number})=>{queryMetrics.count++;queryMetrics.durationMs+=event.duration;});
