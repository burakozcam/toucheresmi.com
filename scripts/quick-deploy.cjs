'use strict';
// Explicit server-side command only. No install/generate/migration; paired file recovery is included.
// Exact locked dependencies and completed migrations/client generation are required.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { parseEnv } = require('node:util');
const { createRequire } = require('node:module');
const {createHash}=require('node:crypto');
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const SERVER = {
  source: '/home/kurums22/github-deploy',
  web: { root: '/home/kurums22/web', node: '/home/kurums22/nodevenv/web/22/bin/node' },
  api: { root: '/home/kurums22/api', node: '/home/kurums22/nodevenv/api/22/bin/node' },
};
const hostingSecurity = require('./web-hosting-security.cjs');
const buildResources=require('./build-resources.cjs');
const voiceDistribution=require('./voice-distribution.cjs');
const {retainedStaticPlan,transferPriority}=require('./retained-static.cjs');
const {names: PROTECTED_PDF_FILES, legacyToolPaths, assertNoPublicTools} = require('./protected-tool-files.cjs');
const INPUTS = {
  web: ['server-assets', 'app', 'lib', 'config', 'data', 'public', 'scripts', 'middleware.ts', 'next.config.ts', 'next-env.d.ts', 'tsconfig.json', 'package.json'],
  api: ['src', 'lib', 'assets', 'prisma', 'scripts', 'tsconfig.json', 'package.json'],
};
const PRIVATE = /^(?:node_modules|storage|uploads?|private|tmp|logs?|\.git|\.env(?:\..*)?|\.htaccess|\.user\.ini)$/i;
const PDF_FILES = ['araclar/tool-authorization.js', 'araclar/pdf-text-selection.js', 'araclar/tool-theme.js', 'araclar/tool-theme.css', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'];
const exists = p => { try { return fs.lstatSync(p); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const inside = (root, file) => file === root || file.startsWith(root + path.sep);
function need(ok, message) { if (!ok) throw Error(message); }

function run(label, node, args, cwd, env) {
  console.log(`\n${label}`);
  const result = spawnSync(node, args, { cwd, env, stdio: 'inherit' });
  if(result.error||result.status!==0)console.error(buildResources.diagnosis());
  need(!result.error && result.status === 0, `${label} başarısız (${result.error?.message || result.signal || result.status}). Yukarıdaki derleme çıktısını inceleyin.`);
}

function buildHeapOptions(app) {
  const key = `KS_BUILD_${app.toUpperCase()}_HEAP_MB`;
  const value = process.env[key] ?? '768';
  need(/^\d+$/.test(value) && Number(value) >= 128 && Number(value) <= 8192,
    `${key}: derleme heap sınırı 128–8192 MB arasında bir tamsayı olmalı.`);
  return `--max-old-space-size=${Number(value)}`;
}

function liveSettings(app) {
  const env = {};
  for (const name of ['.env', '.env.production', '.env.local', '.env.production.local']) {
    const file = path.join(app.root, name);
    if (exists(file)) Object.assign(env, parseEnv(fs.readFileSync(file, 'utf8')));
  }
  // Only explicit Passenger directives are read; no Selector inventory is needed.
  const protectedPaths = [];
  let restart = path.join(app.root, 'tmp');
  for (const file of [path.join(path.dirname(app.root), '.htaccess'), path.join(app.root, '.htaccess')]) {
    if (!exists(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/^\s*Passenger(StartupFile|RestartDir)\s+(?:"([^"]+)"|'([^']+)'|([^\s#]+))/gmi)) {
      const target = path.resolve(app.root, match[2] || match[3] || match[4]);
      if (match[1].toLowerCase() === 'startupfile') protectedPaths.push(target);
      else restart = target;
    }
  }
  if (env.STORAGE_DIR) protectedPaths.push(path.resolve(app.root, env.STORAGE_DIR));
  if (process.env.STORAGE_DIR) protectedPaths.push(path.resolve(app.root, process.env.STORAGE_DIR));
  protectedPaths.push(restart);
  return { env, protectedPaths, restart };
}

function copySource(from, to) {
  const stat = fs.lstatSync(from);
  need(!stat.isSymbolicLink(), `Kaynak dosya symlink; kopyalanmadı: ${from}`);
  if (stat.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const name of fs.readdirSync(from)) {
      if (!PRIVATE.test(name) && !['.next', 'dist', 'cache'].includes(name) && !name.endsWith('.tsbuildinfo')) copySource(path.join(from, name), path.join(to, name));
    }
  } else {
    need(stat.isFile(), `Desteklenmeyen kaynak dosya: ${from}`);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
}

function stageSource(c, stage, settings) {
  copySource(path.join(c.source, 'package.json'), path.join(stage, 'package.json'));
  // Production imports this small animation module; never stage the review tree.
  if (exists(path.join(c.source, 'apps/web/app/voice-visual-preview.tsx'))) {
    for (const name of ['light-form.js', 'render-budget.js', 'light-form.d.ts']) {
      const file = path.join('design-reviews/v213-ai', name);
      copySource(path.join(c.source, file), path.join(stage, file));
    }
  }
  for (const name of ['web', 'api']) {
    const app = path.join(stage, 'apps', name);
    fs.mkdirSync(app, { recursive: true });
    for (const entry of INPUTS[name]) {
      const source = path.join(c.source, 'apps', name, entry);
      if (exists(source)) copySource(source, path.join(app, entry));
    }
    const modules = path.join(c[name].root, 'node_modules');
    need(exists(modules)?.isSymbolicLink() && fs.statSync(modules).isDirectory(), `${name}: mevcut node_modules bağlantısı eksik veya kırık: ${modules}`);
    fs.symlinkSync(fs.realpathSync(modules), path.join(app, 'node_modules'));
    // Reuse installed packages; a separate gate compares them with the lockfile.
    const manifest = json(path.join(app, 'package.json'));
    for (const dep of [...Object.keys(manifest.dependencies || {}), 'typescript', '@types/node', ...(name === 'web' ? ['@types/react', '@types/react-dom'] : [])]) {
      need(exists(path.join(modules, dep, 'package.json')), `${name}: bağımlılık eksik: ${dep}. Canlıya paket kurulmadı.`);
    }
    if (name === 'api') {
      const client = createRequire(path.join(modules, '@prisma/client/default.js'));
      try { client.resolve('.prisma/client/default'); } catch { throw Error('API: üretilmiş Prisma Client eksik. Otomatik generate yapılmadı.'); }
    } else {
      // Next otherwise attempts to download missing SWC into its live package.
      try { createRequire(path.join(modules, 'next/package.json'))(`@next/swc-linux-${process.arch}-gnu`); }
      catch (e) { throw Error(`Web: yerel SWC derleyicisi yüklenemedi; canlı bağımlılıklara indirme yapılmadı: ${e.message}`); }
    }
  }
  // Keep the currently installed Next routing/configuration, including custom redirects.
  const configs = ['next.config.ts', 'next.config.js', 'next.config.mjs'].filter(n => exists(path.join(c.web.root, n)));
  need(configs.length <= 1, 'Web: birden fazla next.config dosyası var; hangi yapılandırmanın kullanılacağı belirsiz.');
  if (configs.length) {
    for (const n of ['next.config.ts', 'next.config.js', 'next.config.mjs']) fs.rmSync(path.join(stage, 'apps/web', n), { force: true });
    copySource(path.join(c.web.root, configs[0]), path.join(stage, 'apps/web', configs[0]));
  }
  const configFile = path.join(stage, 'apps/web', configs[0] || 'next.config.ts');
  if (configs.length) {
    // Wrap only the temporary config; retain all routing functions and live settings.
    const original = `quick-original-${configs[0]}`;
    fs.renameSync(configFile, path.join(path.dirname(configFile), original));
    fs.writeFileSync(path.join(path.dirname(configFile), 'next.config.ts'), `// @ts-nocheck\nimport original from './${original}';\nexport default async (phase, context) => {\n  const config = await (typeof original === 'function' ? original(phase, context) : original);\n  const {releaseHeaders}=require('./scripts/release-headers.cjs');\n  return { ...config, headers:async()=>releaseHeaders(await config.headers?.()??[]), experimental: { ...config.experimental, cpus: 1, workerThreads: false, memoryBasedWorkersCount: false, webpackBuildWorker: false } };\n};\n`);
  }
  // Split Web has its own package.json; change only the disposable build copy.
  const site = path.join(stage, 'apps/web/config/site.ts');
  fs.writeFileSync(site, fs.readFileSync(site, 'utf8').replace('"../../../package.json"', '"../package.json"'));
  const sourceEnv = {};
  // Match the existing runner's shared-root .env fallback, without copying secrets.
  const sharedEnv = path.join(c.source, '.env');
  if (exists(sharedEnv)) Object.assign(sourceEnv, parseEnv(fs.readFileSync(sharedEnv, 'utf8')));
  const publicEnv = Object.fromEntries(Object.entries({ ...sourceEnv, ...settings.web.env, ...process.env }).filter(([key]) => key.startsWith('NEXT_PUBLIC_')));
  need(publicEnv.NEXT_PUBLIC_API_URL, 'NEXT_PUBLIC_API_URL eksik. Mevcut Web/kaynak .env dosyasında veya komut ortamında tanımlı olmalı.');
  // Do not pass DB credentials to build children. Runtime .env files remain in place.
  const env = {
    PATH: `${path.dirname(c.web.node)}${path.delimiter}${process.env.PATH || ''}`,
    HOME: process.env.HOME || os.homedir(), TMPDIR: process.env.TMPDIR || os.tmpdir(),
    LANG: process.env.LANG || 'C.UTF-8', ...publicEnv,
    NODE_ENV: 'production', NODE_OPTIONS: buildHeapOptions('api'),
    KS_LOW_RESOURCE_BUILD: '1', UV_THREADPOOL_SIZE: '1', RAYON_NUM_THREADS: '1',
    NEXT_TELEMETRY_DISABLED: '1', CI: '1', npm_config_offline: 'true', npm_config_ignore_scripts: 'true',
    NEXT_DISABLE_SWC_WASM: '1',
  };
  voiceDistribution.stageAssets(c.source,stage,process.env.KS_VOICE_ASSET_ROOT);
  return env;
}

function lockedDependencies(c) {
  const lock=json(path.join(c.source,'package-lock.json'));
  for(const name of ['web','api']) {
    const manifest=json(path.join(c.source,'apps',name,'package.json'));
    for(const dep of Object.keys(manifest.dependencies||{})) {
      const expected=lock.packages?.[`apps/${name}/node_modules/${dep}`]||lock.packages?.[`node_modules/${dep}`];
      need(expected?.version,`${name}: ${dep} lock kaydı eksik.`);
      const actual=json(path.join(c[name].root,'node_modules',dep,'package.json')).version;
      need(actual===expected.version,`${name}: ${dep} kurulu=${actual}, lock=${expected.version}. Canlı paketler değiştirilmedi; yayın durduruldu.`);
    }
  }
  const next=json(path.join(c.web.root,'node_modules/next/package.json')).version;
  const manifest=json(path.join(c.source,'apps/web/package.json'));
  need(manifest.dependencies.next===next,`Next manifest=${manifest.dependencies.next}, kurulu=${next}; tam sürüm eşleşmesi gerekli.`);
  const resolve=createRequire(path.join(c.web.root,'node_modules/next/package.json'));
  for(const dep of ['@next/env',`@next/swc-linux-${process.arch}-gnu`]) {
    const actual=json(resolve.resolve(dep+'/package.json')).version;
    need(actual===next,`${dep}=${actual}, Next=${next}; aynı sürüm gerekli.`);
  }
  console.log(`Kilitli runtime bağımlılıkları doğrulandı; Next ${next}.`);
}

function databaseReady(c,stage,settings,env,execute) {
  require('./quick-deploy-db-check.cjs').generatedClient(c.api.root,path.join(stage,'apps/api/prisma/schema.prisma'));
  need(!process.env.DATABASE_URL||!settings.api.env.DATABASE_URL||process.env.DATABASE_URL===settings.api.env.DATABASE_URL,'İşlem ortamı ile API .env DATABASE_URL farklı; doğru canlı ortam doğrulanmalı. Değerler yazdırılmadı.');
  const databaseUrl=settings.api.env.DATABASE_URL||process.env.DATABASE_URL;
  need(databaseUrl,'API DATABASE_URL eksik; migration durumu doğrulanmadan yayın yapılamaz.');
  execute('Migration ve Prisma Client salt okunur kontrolü',c.api.node,[path.join(c.source,'scripts/quick-deploy-db-check.cjs'),'--api-root',c.api.root,'--schema',path.join(stage,'apps/api/prisma/schema.prisma')],c.api.root,{...env,DATABASE_URL:databaseUrl});
}

function sourceCommitPrefix(source) {
  return sourceCommitHash(source).slice(0, 32);
}

function sourceCommitHash(source) {
  const result = spawnSync('git', ['--git-dir', path.join(source, '.git'), 'rev-parse', '--verify', 'HEAD^{commit}'], { cwd: source, encoding: 'utf8' });
  const hash = result.stdout?.trim();
  return result.status === 0 && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(hash) ? hash : '';
}

function build(c, stage, env, execute, commitPrefix, commitHash = sourceCommitHash(c.source)) {
  const web = path.join(stage, 'apps/web'), api = path.join(stage, 'apps/api');
  // Replace inherited Node options; one heap setting reaches each app and its workers.
  const apiEnv = { ...env, NODE_OPTIONS: buildHeapOptions('api') };
  const webEnv = { ...env, NODE_OPTIONS: buildHeapOptions('web') };
  const resolve = (app, file) => createRequire(path.join(app, 'package.json')).resolve(file);
  execute('API TypeScript derlemesi', c.api.node, [resolve(api, 'typescript/bin/tsc'), '-p', 'tsconfig.json'], api, apiEnv);
  execute('API statik dosyaları', c.api.node, ['scripts/copy-assets.cjs'], api, apiEnv);
  fs.mkdirSync(path.join(api,'dist/src'),{recursive:true});
  fs.writeFileSync(path.join(api, 'dist/src/build-info.json'), JSON.stringify({ commit: commitHash || '' }) + '\n', { mode: 0o644 });
  execute('Web OCR/PDF dosyaları', c.web.node, ['scripts/prepare-ocr.cjs'], web, webEnv);
  // Direct Next invocation, without npm install/prebuild/generate hooks.
  execute('Web Next.js derlemesi', c.web.node, [resolve(web, 'next/dist/bin/next'), 'build'], web, {
    ...webEnv, NEXT_PUBLIC_BUILD_COMMIT: commitPrefix || '',
  });
}

function artifacts(stage) {
  assertNoPublicTools(path.join(stage, 'apps/web'));
  if(exists(path.join(stage,'apps/web/public/voice-engine/seda-assets.js')))voiceDistribution.verifyPublic(path.join(stage,'apps/web/public'));
  for (const file of ['apps/api/dist/src/server.js', 'apps/api/dist/src/build-info.json', 'apps/api/dist/lib/pdf-text.cjs', 'apps/api/dist/assets/fonts/LiberationSans-Regular.ttf', 'apps/api/dist/assets/migrations-manifest.json', 'apps/web/.next/BUILD_ID', 'apps/web/.next/build-manifest.json', 'apps/web/.next/routes-manifest.json', 'apps/web/.next/required-server-files.json', ...PROTECTED_PDF_FILES.map(p => 'apps/web/server-assets/pdf-tools/' + p), ...PDF_FILES.map(p => 'apps/web/public/' + p)]) {
    const stat = exists(path.join(stage, file));
    need(stat?.isFile() && stat.size > 0, `Derleme dosyası eksik/boş: ${file}`);
  }
  for (const dir of ['apps/web/.next/server', 'apps/web/.next/static']) need(exists(path.join(stage, dir))?.isDirectory() && fs.readdirSync(path.join(stage, dir)).length, `Derleme dizini eksik/boş: ${dir}`);
  require('./verify-release.cjs').panelChunks(path.join(stage, 'apps/web/.next'));
  require('./verify-release.cjs').panelStyles(path.join(stage, 'apps/web/.next'));
}

// Refuse to write through any destination symlink, especially a private-data link.
function destination(file, directory = false) {
  for (let p = file; ; p = path.dirname(p)) {
    const stat = exists(p);
    need(!stat?.isSymbolicLink(), `Aktarma hedefi symlink; üzerine yazılmadı: ${p}`);
    if (stat) need(p === file && !directory ? stat.isFile() : stat.isDirectory(), `Aktarma hedefinde dosya/dizin çakışması: ${p}`);
    if (path.dirname(p) === p) break;
  }
}

function transferPlan(c, stage, settings) {
  const plan = [];
  for (const name of ['api', 'web']) {
    const app = path.join(stage, 'apps', name), live = c[name].root;
    const protectedPaths = settings[name].protectedPaths;
    const walk = (from, to) => {
      if (PRIVATE.test(path.basename(to)) || protectedPaths.some(p => inside(p, to))) return;
      const stat = fs.lstatSync(from);
      need(!stat.isSymbolicLink(), `Derleme çıktısı symlink: ${from}`);
      destination(to, stat.isDirectory());
      if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(from)) {
          if (to === path.join(live, '.next') && entry === 'cache') continue;
          walk(path.join(from, entry), path.join(to, entry));
        }
      } else {
        need(stat.isFile(), `Desteklenmeyen derleme dosyası: ${from}`);
        plan.push({ from, to });
      }
    };
    const entries = name === 'web'
      ? ['.next', ...INPUTS.web.filter(p => p !== 'package.json' && !p.startsWith('next.config.'))]
      : ['dist', 'src', 'lib', 'assets', 'scripts'];
    // Live Next config and startup/package scripts are preserved.
    if (name === 'web' && !['next.config.ts', 'next.config.js', 'next.config.mjs'].some(n => exists(path.join(live, n)))) entries.push('next.config.ts');
    for (const entry of entries) if (exists(path.join(app, entry))) walk(path.join(app, entry), path.join(live, entry));
    const manifest = json(path.join(live, 'package.json'));
    manifest.version = json(path.join(app, 'package.json')).version;
    const output = path.join(stage, `${name}-live-package.json`);
    fs.writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n');
    destination(path.join(live, 'package.json'));
    plan.push({ from: output, to: path.join(live, 'package.json') });
    destination(settings[name].restart, true);
    destination(path.join(settings[name].restart, 'restart.txt'));
  }
  // Deletions use the same destination checks and paired rollback journal as writes.
  for (const rel of legacyToolPaths) {
    const to = path.join(c.web.root, rel);
    destination(to);
    need(!settings.web.protectedPaths.some(p => inside(p, to)), 'Eski PDF yolu korunan canlı alanla çakışıyor.');
    if (exists(to)) plan.unshift({ to, remove: true });
  }
  plan.push(...retainedStaticPlan(c.web.root,path.join(stage,'apps/web'),plan,to=>{destination(to);need(!settings.web.protectedPaths.some(p=>inside(p,to)),'Statik geçmiş korunan canlı yolla çakışıyor.');}));
  return plan.sort((a,b)=>transferPriority(a)-transferPriority(b));
}

function transfer(plan) {
  // Remove only explicit protected legacy paths or checksum-verified assets retired by our bounded manifest.
  for (const { from, to, remove } of plan) {
    destination(to);
    if (remove) { if (exists(to)) fs.unlinkSync(to); continue; }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const temporary = path.join(path.dirname(to), `.ks-quick-${process.pid}.tmp`);
    try {
      fs.copyFileSync(from, temporary, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(temporary, (exists(to) || fs.statSync(from)).mode & 0o777);
      fs.renameSync(temporary, to);
    } finally { if (exists(temporary)) fs.unlinkSync(temporary); }
  }
}

function quarantineRouteCache(c, settings) {
  // The cache hash is generated by Next. Move the whole old cache, never a fixed hash.
  const cache = path.join(c.web.root, '.next/server/route-cache');
  const stat = exists(cache);
  if (!stat) return null;
  destination(cache, true);
  need(!settings.web.protectedPaths.some(p => inside(cache, p) || inside(p, cache)), 'Route cache korunan bir canlı yolla çakışıyor; ayrılmadı.');
  const root = path.join(c.source, '.quick-deploy-route-cache');
  destination(root, true);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  fs.chmodSync(root, 0o700);
  const backup = fs.mkdtempSync(path.join(root, 'cache-'));
  fs.chmodSync(backup, 0o700);
  fs.writeFileSync(path.join(backup, 'restore.json'), JSON.stringify({ original: cache, saved: path.join(backup, 'route-cache'), createdAt: new Date().toISOString() }, null, 2) + '\n', { mode: 0o600 });
  // Rename fails before transfer if the filesystem cannot support this operation.
  fs.renameSync(cache, path.join(backup, 'route-cache'));
  console.log(`Eski route cache geri alınabilir biçimde ayrıldı: ${backup}`);
  return backup;
}

function restart(settings) {
  // Passenger/cPanel documented touch method: restart is triggered on the next request.
  for (const name of ['api', 'web']) {
    const dir = settings[name].restart, file = path.join(dir, 'restart.txt');
    destination(dir, true); destination(file);
    fs.mkdirSync(dir, { recursive: true });
    const previous = exists(file);
    fs.closeSync(fs.openSync(file, 'a'));
    const time = new Date(Math.max(Date.now(), previous ? previous.mtimeMs + 1000 : 0));
    fs.utimesSync(file, time, time);
    console.log(`${name}: Passenger yeniden başlatma işareti yazıldı: ${file}`);
  }
}

function sourceState(source,expected){
 const git=args=>spawnSync('git',['-C',source,...args],{encoding:'utf8',timeout:5000});
 const branch=git(['branch','--show-current']),status=git(['status','--porcelain','--untracked-files=normal']);
 const hash=sourceCommitHash(source);
 need(branch.status===0&&branch.stdout.trim()==='main','Yayın kaynağı main dalında olmalı.');
 need(status.status===0&&!status.stdout.trim(),'Yayın kaynağında commit edilmemiş değişiklik var. Sunucuda kodu değiştirmeyin; onaylanan commit ile temiz main kullanın.');
 need(hash&&(!expected||hash===expected),'Kaynak commit yayın sırasında değişti; yayın durduruldu.');
 return hash;
}
function backupRelease(c,plan,settings,commit){
 const root=path.join(path.dirname(c.source),'release-backups');destination(root,true);fs.mkdirSync(root,{recursive:true,mode:0o700});
 const bytes=plan.reduce((n,p)=>n+(exists(p.to)?.size??0),0),stats=fs.statfsSync(root);
 need(Number(stats.bavail)*Number(stats.bsize)>bytes+1024**3,'Uygulama geri dönüş yedeği için yeterli boş alan yok; en az yedek boyutu + 1 GiB gerekir.');
 const dir=fs.mkdtempSync(path.join(root,'quick-'));fs.chmodSync(dir,0o700);
 const files=plan.map(({from,to,remove},i)=>{const stat=exists(to),saved=stat?String(i):null;if(saved){fs.copyFileSync(to,path.join(dir,saved),fs.constants.COPYFILE_EXCL);fs.chmodSync(path.join(dir,saved),0o600);}return{to,saved,original:stat?sha(to):null,mode:stat?.mode&0o777,deployed:remove?null:sha(from)};});
 const journal={format:1,createdAt:new Date().toISOString(),commit,roots:{api:c.api.root,web:c.web.root},restart:{api:settings.api.restart,web:settings.web.restart},files};
 fs.writeFileSync(path.join(dir,'release.json'),JSON.stringify(journal,null,2)+'\n',{mode:0o600});
 for(const file of files)if(file.saved)need(sha(path.join(dir,file.saved))===file.original,'Geri dönüş yedeği checksum doğrulaması başarısız.');
 console.log(`API/Web geri dönüş yedeği doğrulandı: ${dir} (${files.length} dosya; storage/nodevenv kopyalanmadı).`);
 return dir;
}
function rollback(c,dir){
 const root=path.join(path.dirname(c.source),'release-backups');
 need(path.dirname(path.resolve(dir))===root&&path.basename(dir).startsWith('quick-'),'Yalnız Quick Deploy release yedeği geri yüklenebilir.');
 destination(dir,true);
 const journal=json(path.join(dir,'release.json'));
 need(journal.format===1&&journal.roots.api===c.api.root&&journal.roots.web===c.web.root,'Yedek hedefleri bu sunucuyla eşleşmiyor.');
 const settings={api:liveSettings(c.api),web:liveSettings(c.web)};
 const hosting=c.source===SERVER.source?hostingSecurity.snapshot(c.web.root):null;
 let routeCache;
 if(journal.routeCache){
  const cache=path.join(c.web.root,'.next/server/route-cache'),saved=path.join(journal.routeCache,'route-cache');
  need(path.dirname(journal.routeCache)===path.join(c.source,'.quick-deploy-route-cache'),'Geçersiz route cache kaydı.');
  destination(cache,true);destination(saved,true);destination(path.join(dir,'post-release-route-cache'),true);
  routeCache={cache,saved};
 }
 // Validate every file before the first write. Runtime user files are outside this manifest.
 for(const file of journal.files){
  need(path.isAbsolute(file.to)&&file.to===path.resolve(file.to)&&['api','web'].some(name=>inside(c[name].root,file.to)&&!settings[name].protectedPaths.some(p=>inside(p,file.to)))&&!path.relative(['api','web'].map(n=>c[n].root).find(r=>inside(r,file.to)),file.to).split(path.sep).some(n=>PRIVATE.test(n)),'Yedek dosya yolu korunan alanla çakışıyor.');
  destination(file.to);
  if(file.saved){need(/^\d+$/.test(file.saved),'Geçersiz yedek dosyası.');destination(path.join(dir,file.saved));need(sha(path.join(dir,file.saved))===file.original,'Yedek checksum hatası.');}
  const current=exists(file.to)?sha(file.to):null;
  need(!current||current===file.original||current===file.deployed,`Yayından sonra dosya değişmiş; otomatik üzerine yazılmadı: ${file.to}`);
 }
 // Older APIs ignore explicit unlink records and can revive legacy code access.
 // Application rollback cannot undo those identity decisions in the database.
 const linkAuthority=path.join(c.api.root,'dist/src/result-student-links.js');
 if(exists(linkAuthority)){
  const prior=journal.files.find(file=>file.to===linkAuthority);
  need(prior?.saved,'Geri dönüş yedeği güncel sonuç–öğrenci bağlantı otoritesini içermiyor. Eski API kaldırılmış bağlantıları yeniden açabilir; dosyalar değiştirilmedi. Bağlantı modelini koruyan uyumlu API/Web yedeği veya ileri düzeltme kullanın.');
 }
 for(const file of [...journal.files].sort((a,b)=>(a.saved?(/[/\\]\.next[/\\]static[/\\]/.test(a.to)?0:1):2)-(b.saved?(/[/\\]\.next[/\\]static[/\\]/.test(b.to)?0:1):2))){
  if(file.saved){fs.mkdirSync(path.dirname(file.to),{recursive:true});const temp=file.to+'.ks-rollback-'+process.pid;fs.copyFileSync(path.join(dir,file.saved),temp,fs.constants.COPYFILE_EXCL);fs.chmodSync(temp,file.mode);fs.renameSync(temp,file.to);}
  else if(exists(file.to))fs.unlinkSync(file.to);
 }
 if(routeCache&&exists(routeCache.saved)){if(exists(routeCache.cache))fs.renameSync(routeCache.cache,path.join(dir,'post-release-route-cache'));fs.renameSync(routeCache.saved,routeCache.cache);}
 if(hosting)hostingSecurity.verify(hosting);
 restart(settings);console.log('Önceki API/Web dosyaları birlikte geri yüklendi. DB, storage, nodevenv ve kullanıcı dosyaları korunur. Önceki sürüm için health check yapın.');
}

function cacheLockRecoveryReady(probe = spawnSync) {
  const result = probe('python3', ['-I', '-c', 'import fcntl, os, sys\nassert sys.platform == "linux"\nwith open("/proc/sys/kernel/random/boot_id") as f: assert f.read().strip()\nwith open("/proc/self/stat") as f: assert len(f.read().rsplit(")", 1)[1].split()) > 19\n'], { encoding: 'utf8', timeout: 5000 });
  need(!result.error && result.status === 0, 'Public cache kilit kurtarması için Linux /proc ve Python3 fcntl gerekli. API çalışma ortamının PATH/izinlerini kontrol edin; canlı dosyalar değiştirilmedi.');
}

function deploymentPreflight(c, settings) {
  if(c.source===SERVER.source){const resources=buildResources.snapshot(),limits=buildResources.policy();console.log('Derleme kaynak ön kontrolü: '+JSON.stringify({resources,limits,scope:'UID görünürlüğü; LVE ayrıca doğrulanmalı'}));buildResources.admission(resources,limits);}
  for (const name of ['api', 'web']) {
    const app = c[name];
    let nodeAvailable=false;try{nodeAvailable=fs.statSync(app.node).isFile();}catch{}
    need(nodeAvailable, `${name}: Node.js çalıştırıcısı bulunamadı: ${app.node}. cPanel Node.js 22 ortamını kontrol edin.`);
    const version = spawnSync(app.node, ['-p', 'process.versions.node'], { encoding: 'utf8', timeout: 5000 });
    const major = Number((version.stdout || '').trim().split('.')[0]);
    need(version.status === 0 && major === 22, `${name}: Node.js 22 gerekli; mevcut sürüm doğrulanamadı. Canlı uygulamaları değiştirmeden cPanel Node.js seçimini kontrol edin.`);
    const sourceManifest = json(path.join(c.source, 'apps', name, 'package.json'));
    need(sourceManifest.version, `${name}: kaynak paket sürümü bulunamadı.`);
  }
  const spaces=[];
  for (const [label,root] of [['Staging',os.tmpdir()],['Canlı uygulamalar',c.web.root],['API',c.api.root]]) {
    const stats=fs.statfsSync(root),free=Number(stats.bavail)*Number(stats.bsize);spaces.push(`${label} ${(free/1024/1024/1024).toFixed(1)} GiB`);
    need(Number.isFinite(free)&&free>=1024*1024*1024, `${label} diski için en az 1 GiB boş alan gerekli. Alan açıp yeniden deneyin. Canlı dosyalara dokunulmadı.`);
  }
  for (const name of ['web', 'api']) need(exists(c[name].root)?.isDirectory(), `${name}: canlı uygulama dizini bulunamadı; cPanel yolunu kontrol edin. Canlı dosyalara dokunulmadı.`);
  const expected=json(path.join(c.source,'package.json')).version;
  for(const name of ['web','api']) need(json(path.join(c.source,'apps',name,'package.json')).version===expected,`${name}: uygulama sürümü ana proje sürümüyle eşleşmiyor.`);
  need(json(path.join(c.source,'package-lock.json')).packages?.['']?.version===expected, 'package-lock sürümü ana proje sürümüyle eşleşmiyor; kilit dosyalarını birlikte güncelleyin.');
  cacheLockRecoveryReady();
  if(c.source===SERVER.source)sourceState(c.source);
  console.log(`Ön kontrol başarılı: Node.js 22, API/Web sürümü ${expected}, diskler: ${spaces.join('; ')}.`);
}

function deploy(c = SERVER, execute = run, afterRestart) {
  const lock = path.join(c.source, '.quick-deploy.lock');
  let stage, backup, updating = false;
  try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 }); }
  catch (e) {
    if(e.code!=='EEXIST')throw Error('Yayın kilidi oluşturulamadı ('+e.code+'). Kaynak dizinin yazma izinlerini ve boş alanını kontrol edin. Canlı dosyalar değiştirilmedi.');
    let pid='bilinmiyor',active=false;try{const stat=fs.lstatSync(lock);if(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=32){const value=fs.readFileSync(lock,'utf8').trim();if(/^\d{1,10}$/.test(value)){pid=value;try{process.kill(Number(pid),0);active=true;}catch(error){active=(error.code==='EPERM');}}}}catch{}
    throw Error(`Aynı anda ikinci yayın engellendi. Kilit PID: ${pid}; çalışan işlem: ${active?'evet':'doğrulanamadı'}. ${active?'İşlemin bitmesini bekleyin.':'Önce sunucuda bu PID’nin çalışmadığını doğrulayın; yalnızca eski kilit olduğu kesinleşirse rm -- '+JSON.stringify(lock)+' ile silip yeniden deneyin.'}`);
  }
  try {
    const settings = { web: liveSettings(c.web), api: liveSettings(c.api) };
    deploymentPreflight(c, settings);
    const hosting = c.source === SERVER.source ? hostingSecurity.snapshot(c.web.root) : null;
    const commitHash = sourceCommitHash(c.source);
    const commitPrefix = commitHash.slice(0, 32);
    stage = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-quick-deploy-'));
    fs.chmodSync(stage, 0o700);
    const env = stageSource(c, stage, settings);
    lockedDependencies(c);
    databaseReady(c,stage,settings,env,execute);
    build(c, stage, env, execute, commitPrefix, commitHash);
    artifacts(stage);
    const plan = transferPlan(c, stage, settings);
    // Recheck immediately before the first live artifact/cache/restart write.
    databaseReady(c,stage,settings,env,execute);
    console.log('\nİki derleme başarılı. Web/API dosyaları aktarılıyor.');
    backup=backupRelease(c,plan,settings,commitHash);
    if(c.source===SERVER.source)sourceState(c.source,commitHash);
    const latest=path.join(path.dirname(c.source),'release-backups/latest-quick.json');destination(latest);fs.writeFileSync(latest,JSON.stringify({backup})+'\n',{mode:0o600});
    updating = true;
    const cache=quarantineRouteCache(c, settings);
    if(cache){const journal=json(path.join(backup,'release.json'));journal.routeCache=cache;fs.writeFileSync(path.join(backup,'release.json'),JSON.stringify(journal,null,2)+'\n',{mode:0o600});}
    if(hosting)hostingSecurity.verify(hosting);
    transfer(plan);
    if(hosting)hostingSecurity.verify(hosting);
    restart(settings);
    if(hosting)hostingSecurity.verify(hosting);
    if(afterRestart)afterRestart({backup,commit:commitHash,version:json(path.join(c.source,'package.json')).version});
    console.log(`Geri dönüş kaydı: ${backup}`);
    return {backup,commit:commitHash};

  } catch (e) {
    throw Error(`${e.message}\n${updating ? 'YAYIN KISMEN AKTARILMIŞ OLABİLİR. API/Web sağlıklarını inceleyin. Geri dönüş için quick-publish.cjs rollback komutunu çalıştırın; yedek klasörü aşağıda belirtilmiştir. Otomatik rollback yok.' : 'Canlı dosyalar değiştirilmedi. Yukarıdaki adımı düzeltip aynı komutu yeniden çalıştırın.'}${backup?'\nYedek: '+backup:''}`, { cause: e });
  } finally {
    try{if(stage)fs.rmSync(stage,{recursive:true,force:true});}catch{console.error('Geçici derleme klasörü temizlenemedi; özel staging alanını operatör kontrol etmeli.');}
    fs.unlinkSync(lock);
  }
}

module.exports = { SERVER, PDF_FILES, PROTECTED_PDF_FILES, deploy, run, sourceCommitPrefix, sourceCommitHash, deploymentPreflight, cacheLockRecoveryReady, sourceState, backupRelease, rollback, stageSource, build, artifacts, liveSettings, lockedDependencies, databaseReady, transferPlan, transfer, quarantineRouteCache, restart };
if (require.main === module) {
  try {
    need(path.resolve(__dirname, '..') === SERVER.source, `Bu komut yalnız ${SERVER.source} deposunda çalıştırılmalı.`);
    deploy();
  } catch (error) { console.error(`\nYAYIN BAŞARISIZ: ${error.message}`); process.exitCode = 1; }
}
