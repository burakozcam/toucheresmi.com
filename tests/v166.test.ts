import assert from 'node:assert/strict';
import {test} from 'node:test';
import {articleProgress,readingMinutes,wordCount,trSearch} from '../apps/web/lib/reading';
import {decodeSample,localRecords} from '../apps/web/lib/fmt-local-preview';
import {releaseBlogPosts,missingReleasePosts,blogWords} from '../apps/api/src/release-blog';
import terms from '../apps/web/lib/exam-glossary.json';

// Campus-specific regressions migrated to campus-world.test.ts for the shared 100×100 world.
test('v166 actual content controls minutes, HTML tags are not words; progress excludes footer',()=>{
 assert.equal(wordCount('<p>Bir iki üç</p>'),3);assert.equal(readingMinutes(''),1);assert.equal(readingMinutes('kelime '.repeat(201)),2);assert.equal(articleProgress(0,2000,800),0);assert.equal(articleProgress(-600,2000,800),50);assert.equal(articleProgress(-1200,2000,800),100);assert.equal(articleProgress(-4000,2000,800),100);assert.equal(articleProgress(100,400,800),100);assert.equal(articleProgress(900,400,800),0);assert.equal(articleProgress(-200,1000,600),50);
});
test('v166 original long articles and the study guide remain unique with non-overwriting release ids',()=>{
 assert.equal(releaseBlogPosts.length,11);assert.equal(new Set(releaseBlogPosts.map(p=>p.id)).size,11);for(const p of releaseBlogPosts){assert(blogWords(p.content)>=(p.id==='sonucuna-gore-calisma-plani'?300:900),p.id+': '+blogWords(p.content));assert(blogWords(p.content)<=1500);assert(p.content.includes('## '));assert(p.content.includes('](/sinav-sozlugu#'));assert.equal(blogWords(p.content),wordCount(p.content));}assert.equal(missingReleasePosts(releaseBlogPosts.map(p=>p.id)).length,0);assert.equal(missingReleasePosts([releaseBlogPosts[0].id]).length,releaseBlogPosts.length-1);assert.equal(terms.length,42);for(const t of terms)assert(wordCount(t.description)>=60,t.term);assert.equal(trSearch('İPTAL'),'iptal');assert.equal(trSearch('IŞIK'),'ışık');assert.equal(new Set(terms.map(t=>t.id)).size,42);
});
test('v166 local TXT respects cp1254 bytes, leading zeroes, CRLF, trailing spaces and identity masking',()=>{
 const bytes=Uint8Array.from([48,48,49,50,53,32,208,252,32,65,66,32,32,13,10]);const decoded=decodeSample(bytes.buffer,'auto');assert.equal(decoded.encoding,'windows-1254');assert.equal(decoded.text,'00125 Ğü AB  \r\n');assert.throws(()=>decodeSample(bytes.buffer,'utf-8'));const layout={lineLength:13,fields:{id:{start:1,length:5},identity:{start:7,length:2},booklet:{start:10,length:1}},lessons:[{name:'Türkçe',start:11,length:3}]};const rows=localRecords(decoded.text,layout);assert.equal(rows[0].fields.id,'00125');assert.equal(rows[0].fields.identity,'••');assert.equal(rows[0].lessons[0].answers,'B  ');assert.equal(rows[0].length,13);assert.equal(localRecords(decoded.text.repeat(10000),layout).length,5);
});
