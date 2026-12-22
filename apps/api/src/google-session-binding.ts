import {SecurityError} from './security-errors';
// Called after the existing password-user lock, consistently with account unlink/link.
export async function lockGoogleUser(db:any,userId:string){await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'google-user:'+userId}))`;}
export async function assertGoogleSessionBinding(db:any,userId:string,identityId:string){await lockGoogleUser(db,userId);if(!await db.googleIdentity.findFirst({where:{id:identityId,userId},select:{id:true}}))throw new SecurityError(401,'Google hesap bağlantısı kaldırıldı. Yeniden giriş yapın.');}
