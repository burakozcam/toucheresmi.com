import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createModel,advance,freshJourney,tick,stations,route,walkable,move,action,nearestNpc,distance,toggleVehicle} from '../apps/web/app/campus-model';
import {articleProgress,readingMinutes,wordCount,trSearch} from '../apps/web/lib/reading';
import {decodeSample,localRecords} from '../apps/web/lib/fmt-local-preview';
import {releaseBlogPosts,missingReleasePosts,blogWords} from '../apps/api/src/release-blog';
import terms from '../apps/web/lib/exam-glossary.json';

test('v166 journey requires the right station; marking stops away; report request fires once',()=>{
 let j=freshJourney();j=advance(j,stations[3],.05);assert.equal(j.stage,0);j=advance(j,stations[0],.05);assert.equal(j.stage,1);for(let i=0;i<100;i++)j=advance(j,stations[2],.05);assert.equal(j.marks,0);for(let i=0;i<20;i++)j=advance(j,stations[1],.05);assert(j.marks>0&&j.marks<10);const before={...j};for(let i=0;i<100;i++)j=advance(j,stations[3],.05);assert.deepEqual(j,before);for(let i=0;i<40;i++)j=advance(j,stations[1],.05);assert.equal(j.stage,2);
 const m=createModel();m.journey=j;m.point={...stations[3]};tick(m,new Set(),.05);assert.equal(m.reportRequested,false);m.point={...stations[2]};tick(m,new Set(),.05);assert.equal(m.journey.stage,3);m.point={...stations[3]};tick(m,new Set(),.05);assert.equal(m.reportRequested,true);m.reportRequested=false;for(let i=0;i<100;i++)tick(m,new Set(),.05);assert.equal(m.reportRequested,false);
});
test('v166 wide campus routes every station without walls, and high speed cannot tunnel',()=>{
 let p={x:0,z:4.5};for(const s of stations){const path=route(p,s,.85);assert(path.length>0);for(let i=0;i<800&&path.length;i++){const next=move(p,path[0],.6,.85);assert(walkable(next,.85));p=next;if(distance(p,path[0])<.1)path.shift()}assert(distance(p,s)<.2)}
 for(const p of [{x:-4.5,z:0},{x:34.5,z:0}]){const next=move(p,{x:p.x*100,z:0},50);assert(walkable(next));}
});
test('v166 vehicle input has exclusive modes, safe exit, limited nitro and one airborne jump',()=>{
 const m=createModel();assert.equal(action(m,'l'),false);assert.equal(toggleVehicle(m),false);m.point={...m.vehicle.point};assert.equal(toggleVehicle(m),true);const parked={...m.vehicle.point};action(m,'l');assert.equal(m.vehicle.lights,true);action(m,'q');action(m,'e');assert.equal(m.vehicle.signal,1);action(m,' ');tick(m,new Set(),.05);const vy=m.vehicle.vy;action(m,' ');assert.equal(m.vehicle.vy,vy);for(let i=0;i<300;i++)tick(m,new Set(['d','shift']),.05);assert(m.vehicle.nitro>=0&&m.vehicle.nitro<=100);assert(walkable(m.vehicle.point,.85));assert.notDeepEqual(m.vehicle.point,parked);assert.equal(action(m,'t'),false);for(let i=0;i<50;i++)tick(m,new Set(),.05);assert.equal(m.vehicle.height,0);assert(toggleVehicle(m));assert(walkable(m.point));assert.notDeepEqual(m.point,m.vehicle.point);m.point={...m.vehicle.point};toggleVehicle(m);action(m,' ');tick(m,new Set(),.05);assert(m.vehicle.height>0);assert(toggleVehicle(m));for(let i=0;i<50;i++)tick(m,new Set(),.05);assert.equal(m.vehicle.height,0);
});
test('v166 NPCs independently finish all four stations, socialize and then roam safely',()=>{
 const m=createModel();let social=false;for(let i=0;i<7000;i++){tick(m,new Set(),.05);social||=m.social>0;for(const n of m.npcs)assert(walkable(n.point));}assert(m.npcs.every(n=>n.journey.stage===4));assert(social);const positions=m.npcs.map(n=>({...n.point}));for(let i=0;i<300;i++)tick(m,new Set(),.05);assert(m.npcs.some((n,i)=>distance(n.point,positions[i])>1));assert.equal(m.reportRequested,false);
});
test('v166 nearest dialogue is walking-only and animal avoidance has bounded hysteresis',()=>{
 const m=createModel();m.point={...m.npcs[2].point};const n=nearestNpc(m);assert(n);action(m,'t');assert.equal(m.conversation,n.id);const time=m.time;tick(m,new Set(['d']),.05);assert.equal(m.time,time+.05);assert.deepEqual(m.point,n.point);m.conversation=null;m.driving=true;assert.equal(nearestNpc(m),null);m.driving=false;m.point={x:6,z:4};const original=distance(m.animals[0].point,m.point);for(let i=0;i<40;i++)tick(m,new Set(),.05);assert(distance(m.animals[0].point,m.point)>original);assert(walkable(m.animals[0].point,.4));assert(m.animals[0].cooldown>0);const before={...m.point};tick(m,new Set(['d']),500);assert(distance(before,m.point)<=.176);
});
test('v166 actual content controls minutes, HTML tags are not words; progress excludes footer',()=>{
 assert.equal(wordCount('<p>Bir iki üç</p>'),3);assert.equal(readingMinutes(''),1);assert.equal(readingMinutes('kelime '.repeat(201)),2);assert.equal(articleProgress(0,2000,800),0);assert.equal(articleProgress(-600,2000,800),50);assert.equal(articleProgress(-1200,2000,800),100);assert.equal(articleProgress(-4000,2000,800),100);assert.equal(articleProgress(100,400,800),100);assert.equal(articleProgress(900,400,800),0);assert.equal(articleProgress(-200,1000,600),50);
});
test('v166 ten full unique articles, 42 Turkish terms and non-overwriting release ids',()=>{
 assert.equal(releaseBlogPosts.length,10);assert.equal(new Set(releaseBlogPosts.map(p=>p.id)).size,10);for(const p of releaseBlogPosts){assert(blogWords(p.content)>=900,p.id+': '+blogWords(p.content));assert(blogWords(p.content)<=1500);assert(p.content.includes('## '));assert(p.content.includes('](/sinav-sozlugu#'));assert.equal(blogWords(p.content),wordCount(p.content));}assert.equal(missingReleasePosts(releaseBlogPosts.map(p=>p.id)).length,0);assert.equal(missingReleasePosts([releaseBlogPosts[0].id]).length,9);assert.equal(terms.length,42);for(const t of terms)assert(wordCount(t.description)>=60,t.term);assert.equal(trSearch('İPTAL'),'iptal');assert.equal(trSearch('IŞIK'),'ışık');assert.equal(new Set(terms.map(t=>t.id)).size,42);
});
test('v166 local TXT respects cp1254 bytes, leading zeroes, CRLF, trailing spaces and identity masking',()=>{
 const bytes=Uint8Array.from([48,48,49,50,53,32,208,252,32,65,66,32,32,13,10]);const decoded=decodeSample(bytes.buffer,'auto');assert.equal(decoded.encoding,'windows-1254');assert.equal(decoded.text,'00125 Ğü AB  \r\n');assert.throws(()=>decodeSample(bytes.buffer,'utf-8'));const layout={lineLength:13,fields:{id:{start:1,length:5},identity:{start:7,length:2},booklet:{start:10,length:1}},lessons:[{name:'Türkçe',start:11,length:3}]};const rows=localRecords(decoded.text,layout);assert.equal(rows[0].fields.id,'00125');assert.equal(rows[0].fields.identity,'••');assert.equal(rows[0].lessons[0].answers,'B  ');assert.equal(rows[0].length,13);assert.equal(localRecords(decoded.text.repeat(10000),layout).length,5);
});
