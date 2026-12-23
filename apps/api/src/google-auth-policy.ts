import type {Role} from '@prisma/client';
import {googleConfiguration} from './google-oidc';
/** Optional login for explicitly linked existing accounts. Registration stays in the existing flow. */
const policy=(enabled:boolean)=>Object.freeze({registration:false,link:enabled,signIn:enabled});
export const googleAuthPolicy=Object.freeze({
 get enabled(){return !!googleConfiguration();},
 roles:Object.freeze({SUPER_ADMIN:policy(true),DEALER:policy(true),SCHOOL_ADMIN:policy(true),TEACHER:policy(false),MEMBER:policy(true),STUDENT:policy(true),PARENT:policy(true),TEMPORARY:policy(false)} satisfies Record<Role,ReturnType<typeof policy>>),
});
export type GoogleAuthIntent='registration'|'link'|'signIn';
export function googleAuthAllowed(intent:GoogleAuthIntent,account?:{role:Role;active:boolean}){
 if(!googleAuthPolicy.enabled||intent==='registration'||!account?.active)return false;
 return Boolean(googleAuthPolicy.roles[account.role]?.[intent]);
}
