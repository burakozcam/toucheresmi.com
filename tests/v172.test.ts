import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import AssistantContent from '../apps/web/app/assistant-content';
import {assistantPresentation} from '../apps/web/lib/assistant-presentation';
import {appendReply} from '../apps/web/lib/student-conversation';

test('v172 assistant greeting uses real first name, role and Istanbul time without accepting email as a name',()=>{
 const student=assistantPresentation('  Deniz Örnek ','STUDENT',new Date('2026-12-08T16:00:00Z'));
 assert.equal(student.greeting,'İyi akşamlar, Deniz!');assert.match(student.prompt,/konuya/);
 assert.match(assistantPresentation('Ada','SCHOOL_ADMIN',new Date('2026-12-08T04:00:00Z')).greeting,/Günaydın, Ada/);
 assert.match(assistantPresentation(undefined,'DEALER').prompt,/sınavı/);
 assert.equal(assistantPresentation('private@example.invalid').greeting,'Merhaba!');
});
test('v172 restricted Markdown renders headings, lists, table, code and safe links while escaping raw HTML',()=>{
 const html=renderToStaticMarkup(React.createElement(AssistantContent,{text:'## Tekrar planı\n\n**Öncelik** ve `konu`\n\n- Paragraf\n- Anlam\n\n| Ders | Öncelik |\n| --- | --- |\n| Türkçe | Yüksek |\n\n```\n<script>alert(1)</script>\n```\n\n[Kaynak](https://example.test) [Güvensiz](javascript:alert)'}));
 for(const tag of ['<h4>','<strong>','<ul>','<table>','<pre>','<code>'])assert(html.includes(tag),tag);
 assert(html.includes('Türkçe'));assert(html.includes('href="https://example.test"'));assert(!html.includes('href="javascript:'));assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));
});
test('v172 reply history retains the previous bounded immutable conversation contract',()=>{
 const history=Array.from({length:12},(_,i)=>({id:String(i),question:'Soru',reply:{text:'Yanıt'}}));
 const next=appendReply(history,{id:'next',question:'Yeni soru',reply:{text:'Yeni yanıt'}});
 assert.equal(next.length,12);assert.equal(next[0],history[1]);assert.equal(history[0].id,'0');assert.equal(next.at(-1)?.id,'next');
});
