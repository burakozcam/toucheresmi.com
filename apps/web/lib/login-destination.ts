/** The authenticated server role chooses the existing workspace; client form choice grants nothing. */
export function loginDestination(role:string){return role==='TEACHER'?'/ogretmen':role==='MEMBER'?'/araclar':role==='STUDENT'||role==='PARENT'?'/sonuclarim':['SUPER_ADMIN','DEALER','SCHOOL_ADMIN','TEMPORARY'].includes(role)?'/panel':'/login';}
