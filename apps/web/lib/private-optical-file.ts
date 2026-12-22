import {redactOpticalBytes,type PrivacyLayout} from '../../api/lib/optical-privacy';
import {API_URL} from './api';
const minimizedFiles=new WeakSet<File>();
export async function minimizedOpticalFile(file:File,layouts:PrivacyLayout[],encoding='auto'){
 const result=redactOpticalBytes(new Uint8Array(await file.arrayBuffer()),layouts,encoding);
 const output=new File([result.bytes as BlobPart],file.name,{type:file.type||'application/octet-stream',lastModified:file.lastModified});minimizedFiles.add(output);return output;
}
export async function minimizeOpticalForm(form:FormData,token:string){
 const output=new FormData(),template=String(form.get('templateId')??form.get('sourceId')??'')||undefined;
 for(const [key,value]of form.entries()){
  if(value instanceof File&&/\.(?:txt|dat)$/i.test(value.name)&&!minimizedFiles.has(value)){
   const declared=form.get('layout');let file:File;
   if(typeof declared==='string'){let layout:PrivacyLayout;try{layout=JSON.parse(declared);}catch{throw Error('FMT yerleşimi okunamadı; dosya gönderilmedi.');}file=await minimizedOpticalFile(value,[layout],String(form.get('encoding')??'auto'));}
   else file=await minimizedLegacyFile(value,token,template);
   output.append(key,file);
  }else output.append(key,value);
 }
 return output;
}
export async function minimizedLegacyFile(file:File,token:string,templateId?:string){
 const response=await fetch(API_URL+'/api/optical/evaluation-templates',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('FMT listesi doğrulanamadı; dosya gönderilmedi.');
 const rows=await response.json();if(!Array.isArray(rows))throw Error('FMT yanıtı geçersiz; dosya gönderilmedi.');
 return minimizedOpticalFile(file,rows.filter(t=>!templateId||t.id===templateId).flatMap(t=>Array.isArray(t.privacyLayouts)?t.privacyLayouts:[t.layout]));
}
