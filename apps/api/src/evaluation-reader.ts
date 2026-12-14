import type {OpticalLayout} from './optical-core';
import {readerFamily,recordLayout,reliableRecord} from './optical-readers';
/** The caller chooses one FMT. Suggestions never change the selected reader. */
export function evaluationReader(text:string,selected:OpticalLayout,_templates:Array<{name:string;layout:unknown}>,missingBooklet?:string){
 const family=readerFamily(selected);
 const matched=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(l=>l.trim()).filter(line=>{
  const record=recordLayout(selected,line,family??null),layout=record?.layout??selected;
  return (!family||!!record)&&line.length===layout.lineLength&&reliableRecord(line,layout,missingBooklet??'A');
 }).length;
 return {matched,layout:selected,warning:null as string|null};
}
