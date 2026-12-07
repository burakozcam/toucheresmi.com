import {prisma} from './db';
import type {AuthenticatedRequest} from './auth';
import {SecurityError} from './security-errors';
// Critical access only: no daily usage, inbox, catalog or dashboard counters.
export async function panelDealerAccess(user:NonNullable<AuthenticatedRequest['user']>){
 if(user.role!=='DEALER'||!user.dealerId)throw new SecurityError(403,'Bayi hesabı gerekir.');
 const dealer=await prisma.dealer.findUnique({where:{id:user.dealerId},select:{active:true,capabilityOverrides:true,canCreateSchool:true,canEditSchool:true,canEvaluate:true,canDeleteResult:true,canEditResult:true,canReevaluate:true,canExport:true,regions:true,restrictedRegions:true,dailyStudentLimit:true}});
 if(!dealer?.active)throw new SecurityError(401,'Bayi hesabı artık etkin değil.');
 return dealer;
}
