'use strict';
// Synthetic local applications only. No live paths, network, Selector or database.
const { test } = require('node:test');
const A = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const d = require('../scripts/quick-deploy.cjs');
function put(file, body) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, body); }
const read = p => fs.readFileSync(p, 'utf8');
function snapshot(root) {
  const result = {};
  function walk(p) {
    const stat = fs.lstatSync(p), key = path.relative(root, p);
    if (stat.isSymbolicLink()) result[key] = ['link', fs.readlinkSync(p)];
    else if (stat.isDirectory()) { result[key] = ['dir']; for (const n of fs.readdirSync(p)) walk(path.join(p, n)); }
    else result[key] = ['file', read(p)];
  }
  walk(root); return result;
}
function heapEnvironment(t, overrides = {}) {
  for (const key of ['KS_BUILD_API_HEAP_MB', 'KS_BUILD_WEB_HEAP_MB', 'NODE_OPTIONS']) {
    const previous = process.env[key];
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
    delete process.env[key];
  }
  Object.assign(process.env, overrides);
}
function fixture(t, heaps = { api: 768, web: 768 }) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-quick-test-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const c = { source: path.join(home, 'github-deploy') };
  const lock={packages:{'':{version:'1.4.3'}}};
  put(path.join(c.source, 'package.json'), '{"version":"1.4.3"}');
  for (const name of ['web', 'api']) {
    const root = path.join(home, name), modules = path.join(home, 'nodevenv', name, '22/lib/node_modules');
    c[name] = { root, node: process.execPath };
    const source = path.join(c.source, 'apps', name);
    const deps = name === 'web' ? ['next', 'react', 'react-dom'] : ['express', '@prisma/client'];
    put(path.join(source, 'package.json'), JSON.stringify({ version: '1.4.3', dependencies: Object.fromEntries(deps.map(n => [n, n==='next'?'15.5.29':'*'])) }));
    put(path.join(root, 'package.json'), JSON.stringify({ version: '1.4.2', scripts: { start: 'node custom.cjs' }, dependencies: { keep: 'unchanged' } }));
    for (const dep of [...deps, 'typescript', '@types/node', '@types/react', '@types/react-dom']) {const version=dep==='next'?'15.5.29':'0.0.0';put(path.join(modules, dep, 'package.json'), JSON.stringify({ name: dep, version }));lock.packages['node_modules/'+dep]={version};}
    put(path.join(modules, 'typescript/bin/tsc'), '/* synthetic compiler */');
    if (name === 'web') {
      put(path.join(modules, 'next/dist/bin/next'), '/* synthetic next */');
      put(path.join(modules,'@next/env/package.json'),JSON.stringify({version:'15.5.29'}));
      put(path.join(modules,`@next/swc-linux-${process.arch}-gnu/package.json`),JSON.stringify({version:'15.5.29'}));
      put(path.join(modules, `@next/swc-linux-${process.arch}-gnu/index.js`), 'module.exports = {};');
    }
    else {put(path.join(modules, '.prisma/client/default.js'), '/* synthetic generated client */');const schema='model ScoreProfile { id String @id }';put(path.join(source,'prisma/schema.prisma'),schema);put(path.join(modules,'.prisma/client/schema.prisma'),schema);put(path.join(source,'prisma/migrations/20261128010000_v150_profile_type/migration.sql'),'ALTER TABLE sample ADD COLUMN test TEXT;');}
    fs.symlinkSync(name === 'web' ? path.relative(root, modules) : modules, path.join(root, 'node_modules'));
    put(path.join(root, '.env'), name === 'web' ? 'NEXT_PUBLIC_API_URL=https://api.example.test\n' : 'DATABASE_URL=must-not-reach-build\n');
    put(path.join(root, '.htaccess'), 'PassengerStartupFile scripts/custom.cjs\n# original rules\n');
    put(path.join(root, 'scripts/custom.cjs'), 'existing Passenger entry');
    put(path.join(source, 'scripts/custom.cjs'), 'must not replace Passenger entry');
    put(path.join(source, '.env'), 'must not deploy');
    put(path.join(root, 'storage/student.enc'), 'private data');
    put(path.join(root, 'uploads/user.pdf'), 'user PDF');
    put(path.join(root, 'private/key'), 'private key');
  }
  put(path.join(c.source,'package-lock.json'),JSON.stringify(lock));
  fs.symlinkSync(c.web.root, path.join(home, 'public_html'));
  put(path.join(c.source, 'apps/web/config/site.ts'), 'import manifest from "../../../package.json";\n');
  put(path.join(c.source, 'apps/web/next.config.ts'), 'export default {experimental:process.env.KS_LOW_RESOURCE_BUILD ? {cpus:1}: {}};');
  put(path.join(c.source, 'apps/web/scripts/prepare-ocr.cjs'), '// fixture');
  put(path.join(c.source,'apps/web/scripts/release-headers.cjs'),'exports.releaseHeaders=rows=>rows;');
  put(path.join(c.source, 'apps/api/scripts/copy-assets.cjs'), '// fixture');
  put(path.join(c.source, 'apps/web/app/interactions.css'), '.card:hover { transform: scale(1.02) }');
  put(path.join(c.web.root, '.next/BUILD_ID'), 'old-web');
  put(path.join(c.web.root, '.next/static/old.js'), 'keep old chunk');
  put(path.join(c.web.root, '.next/server/route-cache/APP_PAGE/arbitrary-old-hash/panel.html'), 'old cached panel');
  put(path.join(c.web.root, '.next/server/route-cache/APP_PAGE/arbitrary-old-hash/panel.rsc'), 'old cached RSC');
  put(path.join(c.api.root, 'dist/src/server.js'), 'old-api');
  put(path.join(c.web.root, 'public/uploads/user.pdf'), 'nested user PDF');
  put(path.join(c.web.root, 'public/custom-user-file.pdf'), 'unknown user PDF');
  put(path.join(c.web.root, 'public/araclar/.htaccess'), 'nested rules');
  const calls = [];
  function execute(label, node, args, cwd, env) {
    calls.push({ label, node, args, cwd, env });
    A.equal(node, process.execPath); A.equal(env.KS_LOW_RESOURCE_BUILD, '1');
    A.equal(env.NODE_OPTIONS, `--max-old-space-size=${heaps[path.basename(cwd)]}`); A.equal(env.UV_THREADPOOL_SIZE, '1');
    A.equal(env.DATABASE_URL,label==='Migration ve Prisma Client salt okunur kontrolü'?'must-not-reach-build':undefined); A.equal(env.JWT_SECRET, undefined);
    A(!args.some(a => /^(?:install|generate|migrate|db:generate)$/.test(a)));
    if (label === 'API TypeScript derlemesi') put(path.join(cwd, 'dist/src/server.js'), 'new-api');
    if (label === 'API statik dosyaları') {
      put(path.join(cwd, 'dist/lib/pdf-text.cjs'), 'PDF helper');
      put(path.join(cwd, 'dist/assets/fonts/LiberationSans-Regular.ttf'), 'font');
      put(path.join(cwd, 'dist/assets/migrations-manifest.json'), '[]');
    }
    if (label === 'Web OCR/PDF dosyaları') {
      for (const file of d.PDF_FILES) put(path.join(cwd, 'public', file), 'new PDF asset');
      for (const file of d.PROTECTED_PDF_FILES) put(path.join(cwd, 'server-assets/pdf-tools', file), 'new protected PDF asset');
      put(path.join(cwd, 'public/araclar/pdf-text-recovery.js'), 'generated recovery');
      put(path.join(cwd, 'public/vendor/ocr/worker.min.js'), 'generated OCR');
    }
    if (label === 'Web Next.js derlemesi') {
      put(path.join(cwd, '.next/BUILD_ID'), 'new-web');
      for (const n of ['build-manifest.json', 'routes-manifest.json', 'required-server-files.json']) put(path.join(cwd, '.next', n), '{}');
      put(path.join(cwd, '.next/server/app/page.js'), 'new server');
      put(path.join(cwd, '.next/static/new.js'), 'new chunk');
      put(path.join(cwd, '.next/app-build-manifest.json'), JSON.stringify({ pages: { '/layout':['static/css/new.css'],'/panel/page': ['static/chunks/app/panel/page-new.js'] } }));
      put(path.join(cwd, '.next/static/chunks/app/panel/page-new.js'), 'new panel chunk');
      put(path.join(cwd,'.next/static/css/new.css'),'body{color:navy}');
      put(path.join(cwd, '.next/cache/large-cache'), 'do not transfer');
    }
  }
  return { home, c, calls, execute, before: () => ({ web: snapshot(c.web.root), api: snapshot(c.api.root) }) };
}

test('animation staging resolves the real modules and types while excluding review content and models', async t => {
  const f = fixture(t), root = path.resolve(__dirname, '..');
  const files = ['light-form.js', 'render-budget.js', 'light-form.d.ts'];
  put(path.join(f.c.source, 'apps/web/app/voice-visual-preview.tsx'), read(path.join(root, 'apps/web/app/voice-visual-preview.tsx')));
  for (const name of files) put(path.join(f.c.source, 'design-reviews/v213-ai', name), read(path.join(root, 'design-reviews/v213-ai', name)));
  for (const file of ['v213-ai/index.html', 'v213-ai/private.onnx', 'v213-device-voice/worker.js']) put(path.join(f.c.source, 'design-reviews', file), 'must not stage');
  const stage = fs.mkdtempSync(path.join(f.home, 'stage-'));
  d.stageSource(f.c, stage, { web: d.liveSettings(f.c.web), api: d.liveSettings(f.c.api) });
  A.deepEqual(fs.readdirSync(path.join(stage, 'design-reviews')), ['v213-ai']);
  A.deepEqual(fs.readdirSync(path.join(stage, 'design-reviews/v213-ai')).sort(), [...files].sort());
  for (const name of files) A.equal(read(path.join(stage, 'design-reviews/v213-ai', name)), read(path.join(root, 'design-reviews/v213-ai', name)));
  const { pathToFileURL } = require('node:url');
  const entry = path.resolve(stage, 'apps/web/app', '../../../design-reviews/v213-ai/light-form.js');
  const module = await import(pathToFileURL(entry).href);
  A.equal(typeof module.LightForm, 'function');
  fs.unlinkSync(path.join(f.c.source, 'design-reviews/v213-ai/render-budget.js'));
  const incomplete = fs.mkdtempSync(path.join(f.home, 'incomplete-'));
  A.throws(() => d.stageSource(f.c, incomplete, { web: { env: {} }, api: { env: {} } }), /ENOENT/);
});

test('server constants keep the supplied source, live roots and absolute node paths', () => {
  A.equal(d.SERVER.source, '/home/kurums22/github-deploy');
  for (const name of ['api', 'web']) {
    A.equal(d.SERVER[name].root, '/home/kurums22/' + name);
    A.equal(d.SERVER[name].node, `/home/kurums22/nodevenv/${name}/22/bin/node`);
  }
});

for (const [label, overrides, heaps] of [
  ['defaults', {}, { api: 768, web: 768 }],
  ['API override only', { KS_BUILD_API_HEAP_MB: '1536' }, { api: 1536, web: 768 }],
  ['Web override only', { KS_BUILD_WEB_HEAP_MB: '1024' }, { api: 768, web: 1024 }],
  ['independent overrides', { KS_BUILD_API_HEAP_MB: '1536', KS_BUILD_WEB_HEAP_MB: '1024' }, { api: 1536, web: 1024 }],
]) {
  test(`build heap ${label} reaches real Node children and grandchildren without CLI conflicts`, t => {
    heapEnvironment(t, { NODE_OPTIONS: '--max-old-space-size=256 --trace-warnings', ...overrides });
    const f = fixture(t, heaps), before = f.before();
    const stage = fs.mkdtempSync(path.join(f.home, 'stage-'));
    const env = d.stageSource(f.c, stage, { web: d.liveSettings(f.c.web), api: d.liveSettings(f.c.api) });
    const probe = `({options:process.env.NODE_OPTIONS,args:process.execArgv,heap:require('node:v8').getHeapStatistics().heap_size_limit})`;
    const script = `const {spawnSync}=require('node:child_process');
      const child=spawnSync(process.execPath,['-p',${JSON.stringify('JSON.stringify(' + probe + ')')}],{encoding:'utf8'});
      if(child.error||child.status!==0)throw Error('Synthetic child failed: '+(child.error?.message||child.stderr));
      require('node:fs').writeFileSync(require('node:path').basename(__filename)+'.heap.json',JSON.stringify({self:${probe},child:JSON.parse(child.stdout)}));`;
    for (const app of ['api', 'web']) {
      const root = path.join(stage, 'apps', app);
      put(path.join(root, 'node_modules', app === 'api' ? 'typescript/bin/tsc' : 'next/dist/bin/next'), script);
      put(path.join(root, 'scripts', app === 'api' ? 'copy-assets.cjs' : 'prepare-ocr.cjs'), script);
    }
    const calls = [];
    d.build(f.c, stage, env, (label, node, args, cwd, childEnv) => {
      calls.push(label);
      A.equal(childEnv.UV_THREADPOOL_SIZE, '1'); A.equal(childEnv.RAYON_NUM_THREADS, '1');
      A.equal(childEnv.KS_LOW_RESOURCE_BUILD, '1');
      A.equal(childEnv.DATABASE_URL, undefined); A.equal(childEnv.JWT_SECRET, undefined);
      A(!args.some(arg => /max[-_]old[-_]space[-_]size/.test(arg)));
      d.run(label, node, args, cwd, childEnv);
    }, 'a'.repeat(32), 'a'.repeat(40));
    A.deepEqual(calls, ['API TypeScript derlemesi', 'API statik dosyaları', 'Web OCR/PDF dosyaları', 'Web Next.js derlemesi']);
    for (const app of ['api', 'web']) {
      for (const file of app === 'api' ? ['tsc', 'copy-assets.cjs'] : ['next', 'prepare-ocr.cjs']) {
        const result = JSON.parse(read(path.join(stage, 'apps', app, file + '.heap.json')));
        for (const actual of [result.self, result.child]) {
          A.equal(actual.options, `--max-old-space-size=${heaps[app]}`);
          A(!actual.args.some(arg => /^--max[-_]old[-_]space[-_]size/.test(arg)));
          A(actual.heap >= heaps[app] * 1024 * 1024 && actual.heap <= (heaps[app] + 64) * 1024 * 1024);
        }
      }
    }
    A.deepEqual(f.before(), before);
    A.equal(env.NODE_OPTIONS, `--max-old-space-size=${heaps.api}`);
    A.equal(process.env.NODE_OPTIONS, '--max-old-space-size=256 --trace-warnings');
  });
}

for (const key of ['KS_BUILD_API_HEAP_MB', 'KS_BUILD_WEB_HEAP_MB']) {
  test(`${key} rejects invalid heap settings before compilation or live writes`, t => {
    heapEnvironment(t);
    const f = fixture(t), before = f.before();
    for (const value of ['', '0', '-1', '127', '8193', '1.5', '1e3', 'Infinity', 'NaN', ' 1536', '1536 ', '1536 --require=untrusted.cjs']) {
      process.env[key] = value;
      A.throws(() => d.deploy(f.c, (...args) => {
        A.equal(args[0], 'Migration ve Prisma Client salt okunur kontrolü');
        f.execute(...args);
      }), new RegExp(key + ':.*128–8192 MB'));
      A.deepEqual(f.before(), before);
      A(!fs.existsSync(path.join(f.c.source, '.quick-deploy.lock')));
    }
  });
}

test('custom build heaps preserve publication and paired rollback', t => {
  heapEnvironment(t, { KS_BUILD_API_HEAP_MB: '1536', KS_BUILD_WEB_HEAP_MB: '1024' });
  const f = fixture(t, { api: 1536, web: 1024 });
  const { backup } = d.deploy(f.c, f.execute);
  A.equal(read(path.join(f.c.api.root, 'dist/src/server.js')), 'new-api');
  A.equal(read(path.join(f.c.web.root, '.next/BUILD_ID')), 'new-web');
  d.rollback(f.c, backup);
  A.equal(read(path.join(f.c.api.root, 'dist/src/server.js')), 'old-api');
  A.equal(read(path.join(f.c.web.root, '.next/BUILD_ID')), 'old-web');
});

test('cache lock recovery preflight requires working Python fcntl and proc identity', () => {
  d.cacheLockRecoveryReady();
  for (const result of [{status:1}, {status:null,error:new Error('ENOENT')}]) {
    A.throws(() => d.cacheLockRecoveryReady(() => result), /Python3 fcntl gerekli/);
  }
});
test('Web build uses the source HEAD prefix even when staging has no Git metadata', t => {
  const source = path.resolve(__dirname, '..');
  const head = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], {cwd:source, encoding:'utf8'});
  if (head.status !== 0) return t.skip('Source checkout has no Git HEAD');
  const f = fixture(t);
  const stage = fs.mkdtempSync(path.join(f.home, 'stage-'));
  const settings = {web:d.liveSettings(f.c.web), api:d.liveSettings(f.c.api)};
  const env = d.stageSource(f.c, stage, settings);
  env.NEXT_PUBLIC_BUILD_COMMIT = 'stale-setting';
  for (const repo of [source, stage]) {
    const prefix = d.sourceCommitPrefix(repo);
    d.build(f.c, stage, env, (label, node, args, cwd, childEnv) => {
      if (label === 'Web Next.js derlemesi') {
        A.equal(cwd, path.join(stage, 'apps/web'));
        A.equal(childEnv.NEXT_PUBLIC_BUILD_COMMIT, repo === source ? head.stdout.trim().slice(0,32) : '');
      }
    }, prefix);
  }
});
for (const failing of ['API TypeScript derlemesi', 'API statik dosyaları', 'Web OCR/PDF dosyaları', 'Web Next.js derlemesi']) {
  test(`${failing} failure leaves both live trees unchanged`, t => {
    const f = fixture(t), before = f.before();
    A.throws(() => d.deploy(f.c, (...args) => { if (args[0] === failing) throw Error('synthetic build failure'); f.execute(...args); }), /synthetic build failure.*\nCanlı dosyalar değiştirilmedi/);
    A.deepEqual(f.before(), before);
    A(!fs.existsSync(path.join(f.c.source, '.quick-deploy.lock')));
  });
}
test('success transfers both apps, PDF/OCR assets and hover code after all build commands', t => {
  const f = fixture(t);
  d.deploy(f.c, (...args) => {
    A.equal(read(path.join(f.c.api.root, 'dist/src/server.js')), 'old-api');
    A.equal(read(path.join(f.c.web.root, '.next/BUILD_ID')), 'old-web');
    f.execute(...args);
  });
  A.equal(f.calls.length, 6);
  A.equal(read(path.join(f.c.api.root, 'dist/src/server.js')), 'new-api');
  A.equal(read(path.join(f.c.web.root, '.next/BUILD_ID')), 'new-web');
  for (const file of d.PDF_FILES) A.equal(read(path.join(f.c.web.root, 'public', file)), 'new PDF asset');
  A.equal(read(path.join(f.c.web.root, 'public/araclar/pdf-text-recovery.js')), 'generated recovery');
  A.equal(read(path.join(f.c.web.root, 'app/interactions.css')), '.card:hover { transform: scale(1.02) }');
  A(!fs.existsSync(path.join(f.c.web.root, '.next/cache')));
  A.equal(read(path.join(f.c.web.root, '.next/static/old.js')), 'keep old chunk');
  const manifest = JSON.parse(read(path.join(f.c.web.root, 'package.json')));
  A.equal(manifest.version, '1.4.3'); A.deepEqual(manifest.scripts, { start: 'node custom.cjs' }); A.deepEqual(manifest.dependencies, { keep: 'unchanged' });
});
test('module links, dependencies, env, htaccess, startup, storage and unknown user files survive two runs', t => {
  const f = fixture(t), saved = {};
  for (const name of ['api', 'web']) {
    saved[name] = {};
    for (const file of ['.env', '.htaccess', 'scripts/custom.cjs', 'storage/student.enc', 'uploads/user.pdf', 'private/key']) saved[name][file] = read(path.join(f.c[name].root, file));
    saved[name].link = fs.readlinkSync(path.join(f.c[name].root, 'node_modules'));
    saved[name].modules = snapshot(fs.realpathSync(path.join(f.c[name].root, 'node_modules')));
  }
  for (let i = 0; i < 2; i++) d.deploy(f.c, f.execute);
  for (const name of ['api', 'web']) {
    for (const [file, text] of Object.entries(saved[name]).filter(([key]) => !['link', 'modules'].includes(key))) A.equal(read(path.join(f.c[name].root, file)), text);
    A.equal(fs.readlinkSync(path.join(f.c[name].root, 'node_modules')), saved[name].link);
    A.deepEqual(snapshot(fs.realpathSync(path.join(f.c[name].root, 'node_modules'))), saved[name].modules);
  }
  A.equal(fs.readlinkSync(path.join(f.home, 'public_html')), f.c.web.root);
  A.equal(read(path.join(f.c.web.root, 'public/uploads/user.pdf')), 'nested user PDF');
  A.equal(read(path.join(f.c.web.root, 'public/custom-user-file.pdf')), 'unknown user PDF');
  A.equal(read(path.join(f.c.web.root, 'public/araclar/.htaccess')), 'nested rules');
});
test('missing build artifact prevents every live write and restart', t => {
  const f = fixture(t), before = f.before();
  A.throws(() => d.deploy(f.c, (...args) => { f.execute(...args); if (args[0] === 'Web Next.js derlemesi') fs.unlinkSync(path.join(args[3], '.next/BUILD_ID')); }), /Derleme dosyası eksik/);
  A.deepEqual(f.before(), before);
});
test('a second deploy is rejected while the release lock exists',t=>{
  const f=fixture(t),lock=path.join(f.c.source,'.quick-deploy.lock');put(lock,'999999');const before=f.before();
  A.throws(()=>d.deploy(f.c,f.execute),/Aynı anda ikinci yayın engellendi/);A.deepEqual(f.before(),before);A.equal(f.calls.length,0);
});
test('missing PDF asset prevents publication', t => {
  const f = fixture(t), before = f.before();
  A.throws(() => d.deploy(f.c, (...args) => { f.execute(...args); if (args[0] === 'Web Next.js derlemesi') fs.unlinkSync(path.join(args[3], 'public/vendor/pdfjs/pdf.worker.min.mjs')); }), /pdf.worker.min.mjs/);
  A.deepEqual(f.before(), before);
});
for (const dep of ['next', 'typescript', '@types/react', '@types/react-dom']) {
  test(`missing ${dep} fails without installing or changing live code`, t => {
    const f = fixture(t);
    fs.rmSync(path.join(f.c.web.root, 'node_modules', dep), { recursive: true });
    const before = f.before();
    A.throws(() => d.deploy(f.c, f.execute), /bağımlılık eksik/);
    A.deepEqual(f.before(), before); A.equal(f.calls.length, 0);
  });
}
test('missing generated Prisma client fails without generate or DB access', t => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.c.api.root, 'node_modules/.prisma/client/default.js'));
  const before = f.before(); A.throws(() => d.deploy(f.c, f.execute), /Prisma Client eksik/); A.deepEqual(f.before(), before);
});
test('shared source .env public fallback works without passing DB secrets', t => {
  const f = fixture(t);
  put(path.join(f.c.web.root, '.env'), '');
  put(path.join(f.c.source, '.env'), 'NEXT_PUBLIC_API_URL=https://api.example.test\nDATABASE_URL=not-for-build\n');
  d.deploy(f.c, f.execute);
  A.equal(f.calls[0].env.NEXT_PUBLIC_API_URL, 'https://api.example.test');
  A.equal(f.calls.find(c=>c.label==='API TypeScript derlemesi').env.DATABASE_URL, undefined);
});
test('missing SWC fails without allowing Next to download into live dependencies', t => {
  const f = fixture(t);
  fs.rmSync(path.join(f.c.web.root, `node_modules/@next/swc-linux-${process.arch}-gnu`), { recursive: true });
  const before = f.before(); A.throws(() => d.deploy(f.c, f.execute), /SWC derleyicisi yüklenemedi/); A.deepEqual(f.before(), before);
});
test('destination symlink collision is found before any live write', t => {
  const f = fixture(t);
  put(path.join(f.home, 'private-outside/sample.js'), 'private outside');
  fs.symlinkSync(path.join(f.home, 'private-outside'), path.join(f.c.web.root, 'public/araclar/link'));
  put(path.join(f.c.source, 'apps/web/public/araclar/link/sample.js'), 'must not overwrite private');
  const before = f.before(); A.throws(() => d.deploy(f.c, f.execute), /hedefi symlink/); A.deepEqual(f.before(), before);
  A.equal(read(path.join(f.home, 'private-outside/sample.js')), 'private outside');
});
test('custom storage directory is protected even if source contains a matching file', t => {
  const f = fixture(t);
  put(path.join(f.c.api.root, '.env'), 'STORAGE_DIR=assets/customer-data\nDATABASE_URL=must-not-reach-build\n');
  put(path.join(f.c.api.root, 'assets/customer-data/a.txt'), 'private content');
  put(path.join(f.c.source, 'apps/api/assets/customer-data/a.txt'), 'must not overwrite');
  d.deploy(f.c, f.execute);
  A.equal(read(path.join(f.c.api.root, 'assets/customer-data/a.txt')), 'private content');
});
test('Passenger touch markers advance for both apps and custom restart dirs are honored', t => {
  const f = fixture(t);
  put(path.join(f.c.api.root, '.htaccess'), 'PassengerRestartDir "passenger-state"\n');
  d.deploy(f.c, f.execute);
  const file = path.join(f.c.api.root, 'passenger-state/restart.txt'), before = fs.statSync(file).mtimeMs;
  A(fs.existsSync(path.join(f.c.web.root, 'tmp/restart.txt')));
  d.deploy(f.c, f.execute); A(fs.statSync(file).mtimeMs > before);
});
test('restart path collision prevents publication before live code changes', t => {
  const f = fixture(t); put(path.join(f.c.api.root, 'tmp'), 'not a directory');
  const before = f.before(); A.throws(() => d.deploy(f.c, f.execute), /dosya\/dizin çakışması/); A.deepEqual(f.before(), before);
});
test('existing custom Next config is kept and staged with low-worker wrapper', t => {
  const f = fixture(t), config = 'module.exports = { async redirects() { return [{source:"/old",destination:"/new",permanent:false}] } };';
  put(path.join(f.c.web.root, 'next.config.js'), config);
  d.deploy(f.c, (...args) => {
    if (args[0] === 'Web Next.js derlemesi') {
      A.match(read(path.join(args[3], 'next.config.ts')), /cpus: 1/);
      A.equal(read(path.join(args[3], 'quick-original-next.config.js')), config);
    }
    f.execute(...args);
  });
  A.equal(read(path.join(f.c.web.root, 'next.config.js')), config);
  A(!fs.existsSync(path.join(f.c.web.root, 'next.config.ts')));
});
test('transfer/restart errors are reported as potentially partial, never as success', t => {
  const f = fixture(t);
  // Inject a late write failure after preflight by replacing the prepared restart directory.
  const original = fs.utimesSync;
  fs.utimesSync = () => { throw Error('synthetic restart write denied'); };
  try { A.throws(() => d.deploy(f.c, f.execute), /synthetic restart write denied.*\nYAYIN KISMEN AKTARILMIŞ OLABİLİR/); }
  finally { fs.utimesSync = original; }
});
test('actual child process failure is printed and produces a failed command', () => {
  const script = `const d=require(${JSON.stringify(path.resolve(__dirname, '../scripts/quick-deploy.cjs'))}); d.run('failed-build',process.execPath,['-e','console.error("visible-build-error");process.exit(23)'],process.cwd(),process.env);`;
  const r = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' });
  A.notEqual(r.status, 0); A.match(r.stderr, /visible-build-error/); A.match(r.stderr, /failed-build başarısız \(23\)/);
});
test('the real CLI refuses the local workspace without touching any server path', () => {
  const r = spawnSync(process.execPath, [path.resolve(__dirname, '../scripts/quick-deploy.cjs')], { encoding: 'utf8' });
  A.equal(r.status, 1); A.match(r.stderr, /yalnız \/home\/kurums22\/github-deploy/);
});

test('old APP_PAGE cache is quarantined after successful builds, independent of hash', t => {
  const f = fixture(t);
  const cache = path.join(f.c.web.root, '.next/server/route-cache');
  d.deploy(f.c, (...args) => {
    A.equal(read(path.join(cache, 'APP_PAGE/arbitrary-old-hash/panel.html')), 'old cached panel');
    f.execute(...args);
    if (args[0] === 'Web Next.js derlemesi') {
      put(path.join(args[3], '.next/server/app/panel.html'), 'new panel HTML');
      put(path.join(args[3], '.next/server/route-cache/new-build/entry'), 'new build cache');
    }
  });
  A(!fs.existsSync(path.join(cache, 'APP_PAGE')));
  A.equal(read(path.join(cache, 'new-build/entry')), 'new build cache');
  A.equal(read(path.join(f.c.web.root, '.next/server/app/panel.html')), 'new panel HTML');
  const root = path.join(f.c.source, '.quick-deploy-route-cache');
  const saved = path.join(root, fs.readdirSync(root)[0]);
  A.equal(read(path.join(saved, 'route-cache/APP_PAGE/arbitrary-old-hash/panel.rsc')), 'old cached RSC');
  A.equal(JSON.parse(read(path.join(saved, 'restore.json'))).original, cache);
  A.equal(fs.statSync(root).mode & 0o777, 0o700);
});
test('a symlink route cache is refused before artifact transfer', t => {
  const f = fixture(t), cache = path.join(f.c.web.root, '.next/server/route-cache');
  fs.renameSync(cache, path.join(f.home, 'external-cache'));
  fs.symlinkSync(path.join(f.home, 'external-cache'), cache);
  const before = f.before();
  A.throws(() => d.deploy(f.c, f.execute), /hedefi symlink/);
  A.deepEqual(f.before(), before);
});

test('Next mismatch stops before every build, artifact transfer and restart',t=>{
 const f=fixture(t);put(path.join(f.c.web.root,'node_modules/next/package.json'),JSON.stringify({version:'15.5.28'}));const before=f.before();
 A.throws(()=>d.deploy(f.c,f.execute),/next kurulu=15.5.28, lock=15.5.29/);A.deepEqual(f.before(),before);A.equal(f.calls.length,0);
});
test('stale generated client stops publication without changing live code',t=>{
 const f=fixture(t);put(path.join(f.c.api.root,'node_modules/.prisma/client/schema.prisma'),'old schema');const before=f.before();
 A.throws(()=>d.deploy(f.c,f.execute),/Prisma Client kaynak şemayla eşleşmiyor/);A.deepEqual(f.before(),before);A.equal(f.calls.length,0);
});
test('failed migration verification blocks builds and every live write',t=>{
 const f=fixture(t),before=f.before();
 A.throws(()=>d.deploy(f.c,(label,...args)=>{if(label==='Migration ve Prisma Client salt okunur kontrolü')throw Error('Migration uygulanmamış');f.execute(label,...args);}),/Migration uygulanmamış/);A.deepEqual(f.before(),before);
});
test('migration verification is repeated after builds before any live write',t=>{
 const f=fixture(t),before=f.before();let checks=0;
 A.throws(()=>d.deploy(f.c,(label,...args)=>{if(label==='Migration ve Prisma Client salt okunur kontrolü'&&++checks===2)throw Error('Migration kontrolü değişti');f.execute(label,...args);}),/Migration kontrolü değişti/);A.equal(checks,2);A.deepEqual(f.before(),before);
});

test('rollback restores the previous pair while preserving current storage, unknown files and nodevenv links',t=>{
 const f=fixture(t),result=d.deploy(f.c,f.execute);
 put(path.join(f.c.web.root,'storage/after-release.enc'),'new-user-content');
 d.rollback(f.c,result.backup);
 A.equal(read(path.join(f.c.api.root,'dist/src/server.js')),'old-api');
 A.equal(read(path.join(f.c.web.root,'.next/BUILD_ID')),'old-web');
 A.equal(read(path.join(f.c.web.root,'storage/after-release.enc')),'new-user-content');
 A.equal(read(path.join(f.c.web.root,'public/custom-user-file.pdf')),'unknown user PDF');
 A(fs.lstatSync(path.join(f.c.api.root,'node_modules')).isSymbolicLink());
 A(!fs.existsSync(path.join(f.c.web.root,'.next/static/new.js')));
 A(fs.existsSync(path.join(f.c.web.root,'.next/server/route-cache/APP_PAGE/arbitrary-old-hash/panel.html')));
});
test('corrupt rollback backup is rejected before any live file is restored',t=>{
 const f=fixture(t),result=d.deploy(f.c,f.execute),journal=JSON.parse(read(path.join(result.backup,'release.json')));
 put(path.join(result.backup,journal.files.find(v=>v.saved).saved),'damaged');const before=f.before();
 A.throws(()=>d.rollback(f.c,result.backup),/checksum/);A.deepEqual(f.before(),before);
});
test('rollback rejects backups that would remove or omit current result link authority before any write',t=>{
 for(const omit of [false,true]){
  const f=fixture(t),result=d.deploy(f.c,(label,node,args,cwd,env)=>{f.execute(label,node,args,cwd,env);if(label==='API TypeScript derlemesi')put(path.join(cwd,'dist/src/result-student-links.js'),'current link authority');});
  if(omit){const file=path.join(result.backup,'release.json'),journal=JSON.parse(read(file));journal.files=journal.files.filter(file=>file.to!==path.join(f.c.api.root,'dist/src/result-student-links.js'));put(file,JSON.stringify(journal));}
  const before=f.before();A.throws(()=>d.rollback(f.c,result.backup),/bağlantı otoritesini içermiyor/);A.deepEqual(f.before(),before);
 }
});
test('rollback accepts a verified earlier API/Web pair that preserves result link authority',t=>{
 const f=fixture(t),file=path.join(f.c.api.root,'dist/src/result-student-links.js');put(file,'previous compatible link authority');
 const result=d.deploy(f.c,(label,node,args,cwd,env)=>{f.execute(label,node,args,cwd,env);if(label==='API TypeScript derlemesi')put(path.join(cwd,'dist/src/result-student-links.js'),'current link authority');});
 d.rollback(f.c,result.backup);A.equal(read(file),'previous compatible link authority');A.equal(read(path.join(f.c.api.root,'dist/src/server.js')),'old-api');A.equal(read(path.join(f.c.web.root,'.next/BUILD_ID')),'old-web');
});
test('release lock covers post-restart verification, and failed verification retains a recovery backup',t=>{
 const f=fixture(t);let saved;
 A.throws(()=>d.deploy(f.c,f.execute,info=>{saved=info.backup;A(fs.existsSync(path.join(f.c.source,'.quick-deploy.lock')));throw Error('health check failed');}),/health check failed.*\nYAYIN KISMEN/);
 A(fs.existsSync(path.join(saved,'release.json')));A(!fs.existsSync(path.join(f.c.source,'.quick-deploy.lock')));
});
test('low disk rejects the release before build, backup or live writes',t=>{
 const f=fixture(t),before=f.before(),original=fs.statfsSync;fs.statfsSync=()=>({bavail:100,bsize:4096});
 try{A.throws(()=>d.deploy(f.c,f.execute),/en az 1 GiB/);A.deepEqual(f.before(),before);A.equal(f.calls.length,0);}finally{fs.statfsSync=original;}
});

test('lock errors never print arbitrary file contents or follow a secret symlink',t=>{
 for(const link of [false,true]){const f=fixture(t),lock=path.join(f.c.source,'.quick-deploy.lock'),secret='SECRET_SHOULD_NEVER_BE_LOGGED';
  if(link){const target=path.join(f.home,'protected-secret');put(target,secret);fs.symlinkSync(target,lock);}else put(lock,secret);
  A.throws(()=>d.deploy(f.c,f.execute),e=>!e.message.includes(secret)&&e.message.includes('bilinmiyor'));
 }
});
test('rollback rejects noncanonical destination paths before restoring any file',t=>{
 const f=fixture(t),result=d.deploy(f.c,f.execute),file=path.join(result.backup,'release.json'),journal=JSON.parse(read(file));
 journal.files[0].to=f.c.web.root+'/../outside';put(file,JSON.stringify(journal));const before=f.before();
 A.throws(()=>d.rollback(f.c,result.backup),/korunan alan/);A.deepEqual(f.before(),before);
});

test('v202 exact legacy PDF files and precompressed copies are journaled, deleted and restored by rollback', t=>{
 const f=fixture(t),{legacyToolPaths}=require('../scripts/protected-tool-files.cjs');
 for(const rel of legacyToolPaths)put(path.join(f.c.web.root,rel),'old protected '+rel);
 const before=f.before(),result=d.deploy(f.c,f.execute);
 for(const rel of legacyToolPaths)A(!fs.existsSync(path.join(f.c.web.root,rel)),rel);
 for(const name of d.PROTECTED_PDF_FILES)A.equal(read(path.join(f.c.web.root,'server-assets/pdf-tools',name)),'new protected PDF asset');
 const journal=JSON.parse(read(path.join(result.backup,'release.json')));
 A.equal(journal.files.filter(file=>file.deployed===null).length,legacyToolPaths.length);
 d.rollback(f.c,result.backup);
 for(const rel of legacyToolPaths)A.equal(read(path.join(f.c.web.root,rel)),'old protected '+rel);
 A.deepEqual(f.before().web['public/custom-user-file.pdf'],before.web['public/custom-user-file.pdf']);
 A.equal(read(path.join(f.c.web.root,'.htaccess')),'PassengerStartupFile scripts/custom.cjs\n# original rules\n');
});
test('v202 legacy-file symlink aborts before live writes or deletion', t=>{
 const f=fixture(t);put(path.join(f.home,'private-outside.pdf'),'private');
 fs.mkdirSync(path.join(f.c.web.root,'araclar'),{recursive:true});
 fs.symlinkSync(path.join(f.home,'private-outside.pdf'),path.join(f.c.web.root,'araclar/pdf-tools.html'));
 const before=f.before();A.throws(()=>d.deploy(f.c,f.execute),/symlink/);A.deepEqual(f.before(),before);
 A.equal(read(path.join(f.home,'private-outside.pdf')),'private');
});
test('v202 hosting merge preserves HTTPS and Passenger text and remains idempotent', t=>{
 const h=require('../scripts/web-hosting-security.cjs'),f=fixture(t);
 const original='RewriteEngine On\nRewriteCond %{HTTPS} !=on\nRewriteRule ^ https://example.test%{REQUEST_URI} [R=308,L]\nPassengerAppRoot /private/app\nPassengerNodejs /private/node\n';
 const merged=h.merge(original);A(merged.endsWith(original));A.equal(h.merge(merged),merged);
 put(path.join(f.c.web.root,'.htaccess'),merged);
 const saved=h.snapshot(f.c.web.root);h.verify(saved);
 put(path.join(f.c.web.root,'.htaccess'),merged+'# changed');A.throws(()=>h.verify(saved),/değişti/);
 A.throws(()=>h.merge('# BEGIN KS WEB SECURITY v202'),/Belirsiz/);
});
