const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {migrationFiles,verifyMigrationRows,generatedClient,canonicalSchema}=require('../scripts/quick-deploy-db-check.cjs');
const expected=[{name:'20261128010000_v150_profile_type',checksum:'expected'}];
const complete={migration_name:expected[0].name,checksum:'expected',finished_at:new Date(),rolled_back_at:null};
test('migration gate accepts only completed, matching checksums',()=>{
 assert.doesNotThrow(()=>verifyMigrationRows(expected,[complete]));
 assert.throws(()=>verifyMigrationRows(expected,[]),/uygulanmamış/);
 assert.throws(()=>verifyMigrationRows(expected,[{...complete,finished_at:null}]),/Tamamlanmamış/);
 assert.throws(()=>verifyMigrationRows(expected,[{...complete,checksum:'other'}]),/checksum farklı/);
 assert.throws(()=>verifyMigrationRows(expected,[{...complete,rolled_back_at:new Date()}]),/uygulanmamış/);
 assert.doesNotThrow(()=>verifyMigrationRows(expected,[{...complete,finished_at:null,rolled_back_at:new Date()},complete]));
});
test('schema comparison accepts Prisma formatting but preserves token boundaries and quoted defaults',()=>{
 assert.equal(canonicalSchema('model Test {\n id String @id\n}'),canonicalSchema('// Comment\nmodel Test {\n  id     String   @id\n}\n'));
 assert.notEqual(canonicalSchema('model Test { id String @id }'),canonicalSchema('model Test { idString @id }'));
 assert.notEqual(canonicalSchema('x String @default("A B")'),canonicalSchema('x String @default("AB")'));
 assert.equal(canonicalSchema('model Test { id String @@index([id]) @@unique([id]) }'),canonicalSchema('model Test { id String @@unique([id]) @@index([id]) }'));
 assert.notEqual(canonicalSchema('model Test { id String @@unique([id,other]) }'),canonicalSchema('model Test { id String @@unique([other,id]) }'));
});
test('migration files are hashed from SQL bytes and generated client must match source schema',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ks-db-gate-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const schema=path.join(root,'prisma/schema.prisma'),modules=path.join(root,'node_modules');
 const put=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s);};
 put(schema,'model Test { id String @id }\n');put(path.join(root,'prisma/migrations/20261128010000_v150_profile_type/migration.sql'),'SELECT 1;\n');
 put(path.join(modules,'@prisma/client/default.js'),'');put(path.join(modules,'.prisma/client/schema.prisma'),'model Old { id String @id }');
 assert.throws(()=>generatedClient(root,schema),/eşleşmiyor/);
 put(path.join(modules,'.prisma/client/schema.prisma'),'model Test { id String @id }\r\n');
 assert.equal(generatedClient(root,schema).schemaHash.length,64);
 const migrations=migrationFiles(schema);assert.equal(migrations.length,1);assert.equal(migrations[0].checksum.length,64);
});
