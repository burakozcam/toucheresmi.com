import muba206 from "../lib/layout-muba-206.json";
import mubaLegacy from "../lib/layout-muba-legacy.json";
import {layoutOzdebirSingle,layoutOzdebirVerbal,layoutOzdebirNumeric} from "./ozdebir-layout";
import crypto from "node:crypto";
import { canonicalJson } from "./canonical-json";
import { decodeOptical, layout7108, layout8050, opticalLayoutSchema } from "./optical-core";
import {analyzeFmt} from "./fmt-analyze";
import {fmtLibrary} from "./fmt-library";
import { libraryFmtBytes } from "./fmt-library";

// Executable system definitions are code-owned. A saved row is not a new reader specification.
export function systemEvaluationTemplates() {
  const verified:Record<string,unknown>={"muba-502":mubaLegacy,"muba-502-206":muba206,"7108":layout7108,"8050":layout8050,"ozdebir-ortaokul-tek-oturum":layoutOzdebirSingle,"ozdebir-ortaokul-sozel":layoutOzdebirVerbal,"ozdebir-ortaokul-sayisal":layoutOzdebirNumeric};
  return fmtLibrary.flatMap(entry=>{
    const originalFmt=decodeOptical(libraryFmtBytes(entry.code));
    const analyzed=verified[entry.code]?null:analyzeFmt(originalFmt);
    const parsed=opticalLayoutSchema.safeParse(verified[entry.code]??analyzed?.layout);
    if(!parsed.success||analyzed?.issues.length)return [];
    return [{id:`system-fmt-${entry.code}`,name:entry.name,active:true,layout:parsed.data,originalFmt,
      grade:null,publisherId:null,originalBase64:libraryFmtBytes(entry.code).toString("base64"),validation:{kind:entry.file.endsWith(".bldm")?"bldm":"fmt",testedWithTxt:!entry.requiresVerification}}];
  });
}
export function systemStorageId(template: ReturnType<typeof systemEvaluationTemplates>[number]) {
  const digest=crypto.createHash("sha256").update(canonicalJson(opticalLayoutSchema.parse(template.layout))).digest("hex").slice(0,16);
  return `${template.id}-layout-${digest}`;
}
export const systemEvaluationTemplate=(id:string)=>systemEvaluationTemplates().find(t=>t.id===id||systemStorageId(t)===id);
export function sameExecutableLayout(a:unknown,b:unknown){const x=opticalLayoutSchema.safeParse(a),y=opticalLayoutSchema.safeParse(b);return x.success&&y.success&&canonicalJson(x.data)===canonicalJson(y.data);}
export function evaluationTemplateChoices<T extends {id:string;active:boolean;layout:unknown}>(saved:T[]){
  const system=systemEvaluationTemplates();
  return [...saved.filter(t=>t.active&&!/^system-fmt-/.test(t.id)),...system.filter(t=>!saved.some(s=>(s.id===t.id||s.id===systemStorageId(t))&&!s.active))];
}
