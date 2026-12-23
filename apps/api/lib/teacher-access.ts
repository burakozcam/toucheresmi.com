/** Teachers receive no manager routes. Every teaching read also checks current
 * database assignments and its separate students/results/report permission. */
export function teacherRequestAllowed(method:string,path:string){return method==='GET'&&path==='/api/account'||method==='PATCH'&&path==='/api/account/password'||method==='POST'&&['/api/security/logout','/api/institution-staff/accept'].includes(path)||method==='GET'&&path.startsWith('/api/teaching/');}
