import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {inspectAuthoringSource,authoredMetadata,fmtScope} from "../apps/api/src/fmt-authoring";
import {decodeOptical,layout7108,opticalLayoutSchema} from "../apps/api/src/optical-core";
import {layoutOzdebirSingle} from "../apps/api/src/ozdebir-layout";

for(const [kind,format,txt,reference] of [
  ["fmt","apps/api/assets/templates/7108.fmt","tests/fixtures/7108-anonymous.txt",layout7108],
  ["bldm","tests/fixtures/ozdebir/single-original-2022.bldm","tests/fixtures/ozdebir/single-anonymous.txt",layoutOzdebirSingle],
] as const){
 test(`v151 ${kind} kaynak sırasını ve eşleşen TXT karakterlerini korur`,()=>{
   const bytes=fs.readFileSync(format),source={kind,bytes:bytes.toString("base64")};
   const {layout,candidates}=inspectAuthoringSource(source);
   if(kind==="bldm"){
     assert.deepEqual(candidates.grade.map(c=>[c.start,c.values]),[[1,"9"],[26,"8"]]);
     assert.deepEqual(candidates.booklet.map(c=>[c.start,c.values]),[[28,"A B"],[29,"E K"]]);
     assert.equal(layout.fields.grade,undefined);assert.equal(layout.fields.booklet,undefined);
     layout.fields.grade={start:26,length:1};layout.fields.booklet={start:28,length:1};
     const input={name:"Test",grade:8,layout,source,choices:{},confirmed:true as const};
     assert.throws(()=>authoredMetadata(input),/seçin/);
     assert.equal(authoredMetadata({...input,choices:{grade:1,booklet:0}}).bookletValues,"A B");
     assert.deepEqual(layout.lessons.map(l=>l.name),["TURKCE","MATEMATIK","FEN","SOSYAL","INGILIZCE","DIN KULT"]);
   }
   opticalLayoutSchema.parse(layout);
   const rows=decodeOptical(fs.readFileSync(txt)).trimEnd().split(/\r?\n/);
   const extract=(text:string,r:{start:number;length:number})=>text.slice(r.start-1,r.start-1+r.length);
   assert.equal(extract(rows[0],layout.fields.id),"00001");
   for(const row of rows){
     assert.equal(extract(row,layout.fields.id),extract(row,reference.fields.id));
     assert.deepEqual(layout.lessons.map(l=>extract(row,l)),reference.lessons.map(l=>extract(row,l)));
   }
 });
}
test("v151 FMT bayi kapsamı açıkça atanan sahibi ve ortak şablonları içerir",()=>{
 const user={role:"DEALER" as const,id:"user",dealerId:"dealer",schoolId:null};
 assert.deepEqual(fmtScope(user),{ownerSchoolId:null,OR:[{ownerDealerId:null},{ownerDealerId:"dealer"}]});
 assert.throws(()=>fmtScope({...user,dealerId:null}),/Bayi/);
});
