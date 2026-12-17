import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestCatalog} from '../apps/api/src/catalog-search';
test('v191 suggestions skip short/generic input and project only eight published catalog records',async()=>{
 const queries:any[]=[];const db={$queryRaw:async(q:any)=>{queries.push(q);return []}};
 for(const text of ['','f','!!!','yayınları'])assert.deepEqual(await suggestCatalog(db as any,text),[]);
 assert.equal(queries.length,0);
 await suggestCatalog(db as any,'Fenomen Ankara 8. sınıf');
 assert.equal(queries.length,1);const q=queries[0];assert.match(q.sql,/a.published=true/);assert.match(q.sql,/LIMIT 8/);assert.match(q.sql,/a.grade=/);assert(!q.sql.includes('fenomen'));assert(!q.values.includes(' ankara '));assert(q.values.includes(8));assert(!/SELECT \*|Student|Institution|count\(\*\)/.test(q.sql));
 queries.length=0;await suggestCatalog(db as any,"Fen %'; DROP TABLE Student;--");assert(!queries[0].sql.includes('DROP TABLE'));assert(queries[0].values.includes(' fen '));
});
