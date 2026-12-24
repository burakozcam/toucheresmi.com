/** Fail-closed route matrix. Global catalog writes and raw TXT downloads are excluded. */
export const institutionCapabilities = {
  manageStaff:'Öğretmen ve davet yönetimi', addExam:'Sınav ekleme', readTxt:'TXT okutma', fmt:'FMT işlemleri', evaluate:'Sınav değerlendirme',
  saveResults:'Sonuç kaydetme', viewResults:'Sonuç görüntüleme', report:'Karne oluşturma',
  pdf:'PDF indirme', excel:'Excel indirme', tools:'PDF araçları', students:'Öğrenci listesi',
} as const;
export type InstitutionCapability=keyof typeof institutionCapabilities;
export function institutionAllowed(overrides:unknown,keys:InstitutionCapability[]|null){
 if(keys===null)return false;
 return keys.every(key=>!overrides||typeof overrides!=='object'||(overrides as any)[key]!==false);
}
export function institutionRequest(method:string,path:string,query:Record<string,unknown>={}):InstitutionCapability[]|null{
 if(['/api/account','/api/account/password','/api/security/logout'].includes(path))return [];
 if(path==='/api/account/google'||path==='/api/auth/google/start'&&method==='POST')return [];
 if(path==='/api/institution')return [];
 if(path==='/api/workspace-search'&&method==='POST')return ['students','viewResults'];
 if(path.startsWith('/api/exam-analytics'))return method==='GET'?(path.endsWith('/pdf')?['viewResults','pdf']:['viewResults']):path.endsWith('/comparison')&&method==='POST'?['viewResults']:path.endsWith('/reviews')&&method==='POST'?['viewResults','saveResults']:null;
 if(path==='/api/institution-staff'||path.startsWith('/api/institution-staff/'))return ['manageStaff'];
 if(path==='/api/institution/students'&&method==='GET')return ['students','viewResults'];
 if(path==='/api/institution/exams')return method==='GET'?['viewResults']:method==='POST'?['addExam']:null;
 if(path==='/api/tools/authorize'&&method==='GET')return ['tools'];
 if(path==='/api/schools'&&method==='GET')return [];
 if(/^\/api\/schools\/[^/]+\/logo$/.test(path)&&method==='GET')return [];
 if(path.startsWith('/api/privacy/')){if(path==='/api/privacy/audit'&&method==='GET')return ['viewResults'];if(path==='/api/privacy/student-portals'&&method==='GET')return ['students','viewResults'];if(/^\/api\/privacy\/student-portals\/[^/]+\/revoke$/.test(path)&&method==='POST')return ['students','saveResults'];if(path==='/api/privacy/students/export'&&method==='GET')return ['students','viewResults','excel'];if(path==='/api/privacy/students'&&method==='GET')return ['students','viewResults'];if(path.startsWith('/api/privacy/requests')||path.startsWith('/api/privacy/retention'))return [];return null;}
 if(path.startsWith('/api/report-workspace/')&&method==='GET')return ['viewResults'];
 if(path.startsWith('/api/access-center/'))return method==='GET'?['students','viewResults']:['students','viewResults','saveResults'];
 if(path.startsWith('/api/student-portal-admin/')){
  if(method==='GET'&&(/^\/api\/student-portal-admin\/students\/[^/]+\/code$/.test(path)||['/api/student-portal-admin/schools','/api/student-portal-admin/settings','/api/student-portal-admin/students'].includes(path)))return ['students','viewResults'];
  if(path==='/api/student-portal-admin/code-documents'&&method==='POST')return ['students','viewResults'];
  if(method==='POST'&&(path==='/api/student-portal-admin/codes'||/^\/api\/student-portal-admin\/students\/[^/]+\/(?:rotate|enable)$/.test(path)))return ['students','viewResults','saveResults'];
  return null;
 }
 if(path.startsWith('/api/roster-center/'))return method==='GET'?['students','viewResults']:['students','viewResults','saveResults'];
 if(path.startsWith('/api/result-links/'))return method==='GET'?['students','viewResults']:method==='POST'?['students','viewResults','saveResults']:null;
 if(path.startsWith('/api/yks/')){
  const route=path.slice('/api/yks'.length);
  if(route==='/institution-report'&&method==='POST')return ['viewResults'];
  if(/^\/results\/[^/]+\/(?:student-grants|student-portals)(?:\/[^/]+\/revoke)?$/.test(route)&&['GET','POST'].includes(method))return ['students','viewResults','saveResults'];
  if(method==='GET'){
   if(route==='/score-profiles')return ['evaluate'];
   if(/^\/results\/[^/]+\/report$/.test(route))return ['viewResults','report','pdf'];
   if(route==='/results/rows')return ['viewResults'];
   if(route==='/results/rows/export')return ['viewResults','excel'];
   if(['/exams'].includes(route))return ['evaluate'];
   if(route.startsWith('/formats'))return ['fmt'];
   if(route==='/students')return ['students','viewResults'];
   if(/^\/results\/[^/]+\/source$/.test(route))return null;
   if(route==='/results'||/^\/results\/[^/]+$/.test(route))return ['viewResults'];
  }
  if(method==='POST'&&['/formats','/formats/import','/formats/preview'].includes(route)||method==='PUT'&&/^\/formats\/[^/]+$/.test(route))return ['fmt'];
  if(method==='POST'&&['/preview','/suggestions'].includes(route))return ['readTxt','fmt','evaluate'];
  if(method==='POST'&&route==='/evaluate')return ['readTxt','fmt','evaluate','saveResults'];
  return null;
 }
 const p=path.replace(/^\/api\/optical/,'');if(p===path)return null;
 if(method==='GET'){
  if(/^\/result-exams\/[^/]+\/workspace$/.test(p))return ['viewResults'];
  if(['/publishers','/evaluation-exams','/keys','/evaluation-catalog','/evaluation-catalog/index'].includes(p)||p.startsWith('/evaluation-catalog/'))return ['evaluate'];
  if(['/evaluation-templates','/templates','/fmt-library'].includes(p)||/^\/fmt-inspect\/[^/]+$/.test(p)||/^\/templates\/[^/]+\/(layout|download)$/.test(p))return ['fmt'];
  if(['/result-catalog','/result-exams','/report-templates','/results'].includes(p)||/^\/(result-exams|results)\/[^/]+$/.test(p))return ['viewResults'];
  if(/^\/result-exams\/[^/]+\/export$/.test(p))return ['viewResults',...(query.format==='xlsx'?['excel' as const]:['pdf' as const]),...(query.kind===undefined||query.kind==='cards'?['report' as const]:[])];
  if(p==='/score-profiles')return ['addExam'];
  if(p==='/txt-files')return ['readTxt'];
 }
 if(method==='POST'){
  if(p==='/txt-files')return ['readTxt'];
  if(['/fmt-authoring','/fmt-authoring/inspect'].includes(p))return ['fmt'];
  if(['/infer-fmt','/suggest-exams','/templates/preview'].includes(p))return ['readTxt','fmt'];
  if(p==='/preview')return ['readTxt','fmt','evaluate'];
  if(p==='/evaluate')return ['readTxt','fmt','evaluate','saveResults'];
 }
 if(method==='PATCH'&&/^\/templates\/[^/]+$/.test(p))return ['fmt'];
 if(method==='DELETE'&&/^\/txt-files\/[^/]+$/.test(p))return ['readTxt'];
 return null;
}
export function institutionSectionAllowed(section:string,overrides:unknown){
 const keys:Partial<Record<string,InstitutionCapability[]>>={'privacy-center':[],'support-mine':[],'support-create':[],welcome:[],account:[],calendar:[],exam:['readTxt','fmt','evaluate'],results:['viewResults'],'pdf-tools':['tools'],'yks-exam':['readTxt','fmt','evaluate'],'yks-results':['viewResults'],'yks-fmt':['fmt']};
 return institutionAllowed(overrides,keys[section]??null);
}
