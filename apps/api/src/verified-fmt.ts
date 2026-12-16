import muba206 from "../lib/layout-muba-206.json";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {layoutOzdebirSingle,layoutOzdebirVerbal,layoutOzdebirNumeric} from "./ozdebir-layout";
/** Exact contents, not filename/publisher guesswork. EOL/BOM normalization only. */
export function verifiedFmtLayout(text:string){
 const normalized=text.replace(/^\uFEFF/,"").split(/\r\n|\r|\n/).map(l=>l.trimEnd()).filter(l=>l.trim()).join("\n");
 const digest=crypto.createHash("sha256").update(normalized).digest("hex");
 const layouts={"7e4d65fa5dd75c60fbc9989d50a1e017cdcbc92a684603690864d0317d3e60bc":layoutOzdebirSingle,"75b321480ff8db922666538433666c287b32902264d119926cffec3379a63c4e":layoutOzdebirSingle,"744a723ca38406f2f62851922808f11dabe94d8f6a652c03def7b62ec618c958":layoutOzdebirVerbal,"6e14414c1a35ef72f2732e9d60fdd59c903cf8a1c9aee1e4de4a71f15abe40da":layoutOzdebirNumeric};
 const exact=layouts[digest as keyof typeof layouts];if(exact)return exact;
 // Require the entire ordered physical specification (coordinates, kind, direction,
 // options with spaces, X2 and header). Only labels and EOL may vary.
 const signature=(value:string)=>value.replace(/^\uFEFF/,"").split(/\r\n|\r|\n/).filter(l=>l.trim()).map((l,i)=>i?l.split("=").slice(0,8).join("="):l).join("\n");
 const candidate=signature(text);
 for(const [file,layout]of [["muba-502.bldm",muba206],["ozdebir-ortaokul-tek-oturum.bldm",layoutOzdebirSingle],["ozdebir-ortaokul-sozel.fmt",layoutOzdebirVerbal],["ozdebir-ortaokul-sayisal.fmt",layoutOzdebirNumeric]]as const){
  const bytes=fs.readFileSync(path.join(__dirname,"../assets/templates",file));
  if(signature(new TextDecoder("windows-1254").decode(bytes))===candidate)return layout;
 }
 return undefined;
}
