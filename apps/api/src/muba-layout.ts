import {lessonIdentity} from "../lib/evaluation-compatibility";
import type {OpticalLayout} from './optical-core';
import muba206 from '../lib/layout-muba-206.json';
import legacy from '../lib/layout-muba-legacy.json';
export const layoutMuba206=muba206 as OpticalLayout;
export function mubaLayout(layout:OpticalLayout):'206'|'legacy'|undefined{
 for(const [kind,expected] of [['206',muba206],['legacy',legacy]] as const){
  if(layout.lineLength===expected.lineLength&&Object.keys(layout.fields).length===Object.keys(expected.fields).length&&Object.entries(expected.fields).every(([key,f])=>{const actual=layout.fields[key as keyof typeof layout.fields];return actual?.start===f.start&&actual?.length===f.length;})&&layout.lessons.length===expected.lessons.length&&expected.lessons.every(l=>layout.lessons.some(v=>v.start===l.start&&v.length===l.length&&lessonIdentity(v.name)===lessonIdentity(l.name))))return kind;
 }
}
