import test from "node:test";
import assert from "node:assert/strict";
import {inspectAuthoringSource} from "../apps/api/src/fmt-authoring";

test("Repeated BLDM identity fields keep physical source lines and independent suggested widths",()=>{
  const text=[
    "61=46=03=D=*= =",
    "01=01=01=01=S=D=2=X2=SINIF=",
    "",
    "02=11=03=04=K=Y= =X2=KURUMKODU=",
    "12=21=01=08=K=D=0123456789=X2=KURUMKODU=",
    "01=01=01=01=S=D=8=X2=SINIF=",
    "22=22=02=05=K=Y=ABCD=X2=KITAPCIK=",
    "23=23=02=04=K=Y=K E=X2=KITAPCIK=",
    "24=33=02=05=K=Y=ABCD=X2=MATEMATÝK=",
  ].join("\r\n");
  const source={kind:"bldm" as const,bytes:Buffer.from(text).toString("base64")};
  const {layout,candidates}=inspectAuthoringSource(source);
  assert.deepEqual(candidates.schoolCode.map(c=>[c.sourceLine,c.start,c.length,c.values]),[[4,2,1," "],[5,3,8,"0123456789"]]);
  assert.equal(candidates.schoolCode[0].coordinates,"satır 2–11, sütun 3–4 (Y)");
  assert.deepEqual(candidates.grade.map(c=>c.values),["2","8"]);
  assert.deepEqual(candidates.booklet.map(c=>c.values),["ABCD","K E"]);
  for(const field of ["grade","schoolCode","booklet","branch","surname"] as const)assert.equal(layout.fields[field],undefined);
  assert.deepEqual(layout.lessons,[{name:"MATEMATİK",start:14,length:10}]);
  assert.equal(Buffer.from(source.bytes,"base64").toString(),text);
});
