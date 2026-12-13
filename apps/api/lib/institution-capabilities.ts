/** Fail-closed route matrix. Global catalog writes and raw TXT downloads are excluded. */
export const institutionCapabilities = {
  addExam:'Sınav ekleme', readTxt:'TXT okutma', fmt:'FMT işlemleri', evaluate:'Sınav değerlendirme',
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
 if(path==='/api/institution')return [];
 if(path==='/api/institution/students'&&method==='GET')return ['students','viewResults'];
 if(path==='/api/institution/exams')return method==='GET'?['viewResults']:method==='POST'?['addExam']:null;
 if(path==='/api/tools/authorize'&&method==='GET')return ['tools'];
 if(path==='/api/schools'&&method==='GET')return [];
 if(/^\/api\/schools\/[^/]+\/logo$/.test(path)&&method==='GET')return [];
 const p=path.replace(/^\/api\/optical/,'');if(p===path)return null;
 if(method==='GET'){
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
 const keys:Partial<Record<string,InstitutionCapability[]>>={welcome:[],account:[],calendar:[],exam:['readTxt','fmt','evaluate'],results:['viewResults'],'pdf-tools':['tools']};
 return institutionAllowed(overrides,keys[section]??null);
}
