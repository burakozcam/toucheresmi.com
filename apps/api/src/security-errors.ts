import {Prisma} from '@prisma/client';
export class SecurityError extends Error {
  constructor(public status: number, message: string, public code = "ACCESS_DENIED") { super(message); }
}

/** Prisma connection errors and raw PostgreSQL connection/resource shutdown states.
 * Class 53 includes a suspended Neon compute (53000); never inspect/log SQL text. */
export function databaseUnavailable(error:unknown){
 if(error instanceof Prisma.PrismaClientInitializationError)return true;
 const value=error as {code?:unknown;errorCode?:unknown;meta?:{code?:unknown}}|null;
 if(['P1001','P1002','P1008','P1017','P2024','P2037'].includes(String(value?.code??value?.errorCode)))return true;
 const state=String(value?.code==='P2010'?value.meta?.code:value?.code??'');
 return /^(?:08[A-Z0-9]{3}|53[A-Z0-9]{3}|57P0[123])$/.test(state);
}
