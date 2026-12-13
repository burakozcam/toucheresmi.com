import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {canonicalSection,canOpenSection} from '../apps/web/lib/panel-navigation';
import {readToolIds,writeToolIds} from '../apps/web/lib/tool-preferences';
import {emptyPlan,readPlan,saveEvent,activities} from '../apps/web/lib/study-plan';
test('v176 old institution links reach the central screen while administrative aliases keep their role boundary',()=>{
 assert.equal(canonicalSection('institution-accounts'),'school-add');assert.equal(canOpenSection('institution-accounts','SUPER_ADMIN'),true);
 for(const role of ['DEALER','SCHOOL_ADMIN','MEMBER','STUDENT','PARENT','TEMPORARY'])assert.equal(canOpenSection('institution-accounts',role),false);
 assert.equal(canOpenSection('school-add','DEALER'),true);assert.equal(canOpenSection('school-add','SCHOOL_ADMIN'),false);
});
test('v176 browser catalog storage rejects unknown IDs, duplicates, private objects and oversized history',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let raw=JSON.stringify(['merge','merge',{filename:'private.pdf'},'unknown',...Array.from({length:40},(_,i)=>'t'+i)]);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw,setItem:(_k:string,value:string)=>raw=value}});
 try{const ids=['merge',...Array.from({length:40},(_,i)=>'t'+i)];const read=readToolIds('catalog',ids);assert.equal(read.length,20);assert.equal(read[0],'merge');assert(!read.includes('unknown'));writeToolIds('catalog',ids);assert.equal(JSON.parse(raw).length,20);}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete (globalThis as any).localStorage;}
});
test('v176 tools remain usable when browser storage is blocked or corrupt',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}});
 try{assert.deepEqual(readToolIds('catalog',['merge']),[]);assert.doesNotThrow(()=>writeToolIds('catalog',['merge']));}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete (globalThis as any).localStorage;}
});
test('v176 completed local plan events keep their timing, subject and schema across reloads',()=>{
 const plan=emptyPlan(),event={id:'v176-local-task',name:'Matematik',icon:'book',color:'#245aca',day:0,start:600,duration:60,completed:true};
 const next=saveEvent(plan,event),again=readPlan(JSON.stringify(next));assert.equal(again.schema,1);assert.deepEqual(again.events,[event]);assert.deepEqual(plan.events,[]);
 assert.throws(()=>readPlan(JSON.stringify({...next,events:[{...event,completed:'yes'}]})));
});
test('v176 original SVG compositions are small local assets without scripts or remote image references',()=>{
 const dir=path.resolve('apps/web/public/illustrations/v176'),files=fs.readdirSync(dir).filter(f=>f.endsWith('.svg'));assert.equal(files.length,22);
 for(const file of files){const value=fs.readFileSync(path.join(dir,file),'utf8');assert(value.startsWith('<svg'));assert(!/<script|<foreignObject|(?:href|src)=["']https?:/i.test(value),file);assert(Buffer.byteLength(value)<6500,file);}
});
