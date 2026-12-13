import type {Role} from '@prisma/client';
/** Preparation only. No OAuth routes or token acceptance exist in this release.
 * Environment variables and client input cannot enable these methods. */
const closed=()=>Object.freeze({registration:false,link:false,signIn:false});
export const googleAuthPolicy=Object.freeze({
 enabled:false,
 roles:Object.freeze({SUPER_ADMIN:closed(),DEALER:closed(),SCHOOL_ADMIN:closed(),MEMBER:closed(),STUDENT:closed(),PARENT:closed(),TEMPORARY:closed()} satisfies Record<Role,ReturnType<typeof closed>>),
});
export type GoogleAuthIntent='registration'|'link'|'signIn';
export function googleAuthAllowed(intent:GoogleAuthIntent,account?:{role:Role;active:boolean}){
 if(!googleAuthPolicy.enabled)return false;
 if(intent==='registration')return googleAuthPolicy.roles.MEMBER.registration;
 if(!account?.active)return false;
 return Boolean(googleAuthPolicy.roles[account.role]?.[intent]);
}
