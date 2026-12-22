export const pdfToolIds=['edit','scan','merge','cutter','split','pdf-image','image-pdf','image-image','excel-pdf','pdf-excel','split-text','text-edit','image-crop','image-resize','image-blur','audio-cutter','optical-txt'] as const;
export const capabilityGroups=[
 {name:'YKS / Lise',color:'purple',items:[['menu:yks-exam','TYT değerlendir'],['menu:yks-results','TYT sonuçları'],['menu:yks-reevaluate','TYT tekrar değerlendir'],['menu:yks-edit','TYT verilerini düzenle'],['menu:yks-delete','TYT veri silme'],['menu:yks-fmt','YKS FMT merkezi']]},
 {name:'Sınavlar',color:'purple',items:[['menu:exam','Sınav değerlendir'],['menu:reevaluate','Tekrar değerlendir'],['menu:fmt-upload','FMT yönetimi'],['menu:txt-converter','FMT dönüştürücü']]},
 {name:'Öğrenci Sonuçları',color:'blue',items:[['menu:results','Görüntüle'],['menu:result-editor','Düzenle'],['results.publish','Yayımla'],['results.download','İndir'],['menu:data-delete','Veri silme'],['menu:students','Öğrenci / veli hesapları'],['menu:student-codes','Öğrenci erişim kodları']]},
 {name:'Kurumlar',color:'teal',items:[['menu:school-add','Kurumları görüntüle'],['schools.edit','Kurumları düzenle']]},
 {name:'PDF Araçları',color:'orange',items:[['menu:pdf-tools','PDF araçları menüsü'],...pdfToolIds.map((id,i)=>[`pdf:${id}`,['PDF Düzenleyici','Belge Tarama','PDF Birleştir','PDF Soru Kesici','PDF Böl','PDF’den Görsel','Görselden PDF','Görsel Formatı','Excel → PDF','PDF → Excel','Metne Göre Böl','PDF Metnini Düzenle','Resim Kırpıcı','Resim Boyutlandırıcı','Resim Bulanıklaştırıcı','Müzik Kesici',"PDF’den Optik TXT Oluşturucu"][i]])]},
 {name:'Diğer menüler',color:'blue',items:[['menu:e-students','E-Sınav öğrencileri'],['menu:e-exams','E-Sınavlar'],['menu:e-files','E-Sınav dosyaları'],['menu:publishers','Yayınevleri'],['menu:answer-keys','Cevap anahtarları'],['menu:calendar','Takvim'],['menu:rebuilder','Sınav listesi'],['menu:announcements','Duyurular']]},
] as const;
export const capabilityKeys=capabilityGroups.flatMap(g=>g.items.map(i=>i[0]));
export function capabilityAllowed(overrides:unknown,key:string){
 if(!overrides||typeof overrides!=='object')return true;
 const values=overrides as Record<string,unknown>;
 // Crop/resize previously shared image-image. Preserve old explicit denials until individually changed.
 if(['pdf:image-crop','pdf:image-resize'].includes(key)&&!Object.prototype.hasOwnProperty.call(values,key))return values['pdf:image-image']!==false;
 return values[key]!==false;
}
/** Applied in requireAuth on every protected request, after current account/session checks. */
export function requestCapabilities(method:string,path:string):string[]{
 const p=path.split('?')[0],read=method==='GET';
 if(p==='/api/privacy/students/export')return ['menu:students','results.download'];if(p.startsWith('/api/privacy/student'))return ['menu:students'];if(p==='/api/privacy/audit')return ['menu:results'];
 if(p==='/api/yks/institution-report')return ['menu:yks-results','menu:results','results.download'];
 if(p.startsWith('/api/yks/')){if(/\/student-(?:grants|portals)(?:\/|$)/.test(p))return ['menu:yks-results','menu:results','menu:student-codes',...(!read?['results.publish']:[])];if(p.includes('/score-profiles')&&method!=='GET')return ['menu:yks-scoring'];if(p.includes('/rows/export')||/^\/api\/yks\/results\/[^/]+\/report$/.test(p))return ['menu:yks-results','menu:results','results.download'];const area=p.includes('/formats')?'fmt':p.includes('/deletion')?'delete':(p.includes('re-evaluate')||p.includes('re-score'))?'reevaluate':p.includes('/results')||p.includes('/students')?'results':'exam';return area==='fmt'?['menu:fmt-upload','menu:yks-fmt']:area==='delete'?['menu:data-delete','menu:yks-delete']:area==='reevaluate'?['menu:reevaluate','menu:yks-reevaluate']:area==='results'?['menu:results','menu:yks-results']:['menu:exam','menu:yks-exam'];}
 if(p.startsWith('/api/document-catalog'))return ['menu:answer-keys'];
 if(/^\/api\/optical\/(result|exam-analysis|deletion)/.test(p))return [p.includes('re-evaluate')?'menu:reevaluate':p.includes('/edit')?'menu:result-editor':/delete|restore|deletion/.test(p)?'menu:data-delete':'menu:results',...(p.includes('/export')?['results.download']:[]),...(p.includes('/publication')?['results.publish']:[])];
 if(/^\/api\/optical\/(preview|evaluate|suggest-exams|infer-fmt|evaluation-)/.test(p))return ['menu:exam'];
 if(/^\/api\/optical\/convert/.test(p))return ['menu:txt-converter'];
 if(/^\/api\/optical\/(templates|fmt-|exam-templates)/.test(p))return ['menu:fmt-upload'];
 if(/^\/api\/schools/.test(p))return ['menu:school-add',...(!read?['schools.edit']:[])];
 if(/^\/api\/(reader-accounts|reader-access)/.test(p))return ['menu:students'];
 if(/^\/api\/(student-portal-admin|student-portals|student-codes)/.test(p))return ['menu:student-codes'];
 if(/^\/api\/(e-exam-admin|student-files-admin|digital)/.test(p))return [p.includes('file')||p.includes('document')?'menu:e-files':p.includes('student')||p.includes('group')?'menu:e-students':'menu:e-exams'];
 if(/^\/api\/exam-analytics/.test(p))return ['menu:results',...(p.includes('export')?['results.download']:[])];
 if(/^\/api\/optical\/(txt|archive)/.test(p))return ['menu:exam'];
 if(/^\/api\/announcements/.test(p))return ['menu:announcements'];
 return [];
}
