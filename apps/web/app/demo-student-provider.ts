import {summarizeStudentNote} from '../../api/lib/note-summary';
import fixture from '../lib/student-demo.json';
import type {StudentDataProvider} from './student-workspace';
import type {Insights} from '../../api/src/student-insights';
export const demoFixture=fixture;
/** No token, account, cookie, fetch or database. Rules consume only the explicit fictional provider. */
export const demoStudentProvider:StudentDataProvider={async request(kind,body,signal){
 if(signal?.aborted)throw new DOMException('İptal edildi.','AbortError');
 if(kind==='welcome')return {examCount:6,message:'Merhaba, Ezgi!',highlights:[],latest:null,announcements:[]};
 if(kind==='insights')return fixture.insights;
 if(/^notumu özetle:/i.test(body.message))return {text:summarizeStudentNote(body.message.slice(body.message.indexOf(':')+1)),context:{intent:'notes'},scope:'Yalnız bu mesajda paylaştığın kurgusal not.'};
 const {assistantReply}=await import('../../api/src/student-assistant');
 const reply=assistantReply(body.message,fixture.insights as unknown as Insights,body.context);
 return {...reply,scope:'Kurgusal demo verileri · Gerçek öğrenci verisi içermez.'};
}};
