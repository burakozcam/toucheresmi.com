'use strict';
// Read-only, explicitly invoked after the operator starts API and Web.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { spawnSync } = require('node:child_process');
const digest = value => createHash('sha256').update(value).digest('hex');
function panelChunks(buildDir) {
  const file = path.join(buildDir, 'app-build-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  const files = manifest.pages?.['/panel/page'] || manifest.pages?.['/panel'];
  const chunks = [...new Set((Array.isArray(files) ? files : []).filter(f => /^static\/chunks\/app\/panel\/page-[^/]+\.js$/.test(f)))];
  if (!chunks.length) throw Error(`Panel JS dosyası yeni derleme manifestinde bulunamadı: ${file}`);
  for (const name of chunks) if (!fs.statSync(path.join(buildDir, name)).isFile()) throw Error(`Beklenen panel JS dosyası eksik: ${name}`);
  return chunks.sort();
}
function htmlPanelChunks(html, base) {
  const found = [];
  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    const url = new URL(match[1].replace(/&amp;/g, '&'), base);
    const file = decodeURIComponent(url.pathname).replace(/^\/_next\//, '');
    if (/^static\/chunks\/app\/panel\/page-[^/]+\.js$/.test(file)) found.push({ file, url: url.href });
  }
  return found;
}
function panelStyles(buildDir){
 const pages=JSON.parse(fs.readFileSync(path.join(buildDir,'app-build-manifest.json'),'utf8')).pages??{};
 const styles=[...new Set(['/layout','/panel/layout','/panel/page','/panel'].flatMap(key=>pages[key]??[]).filter(file=>/^static\/css\/[^/]+\.css$/.test(file)))].sort();
 if(!styles.length)throw Error('Panel CSS derleme manifestinde bulunamadı.');
 for(const file of styles)if(!fs.statSync(path.join(buildDir,file)).isFile())throw Error('CSS derleme dosyası eksik: '+file);
 return styles;
}
function htmlStyles(html,base){
 return [...html.matchAll(/<link\b[^>]*>/gi)].flatMap(([tag])=>{
  if(!/\brel=["']stylesheet["']/i.test(tag))return [];
  const href=tag.match(/\bhref=["']([^"']+)["']/i)?.[1];if(!href)return [];
  const url=new URL(href.replace(/&amp;/g,'&'),base),file=decodeURIComponent(url.pathname).replace(/^\/_next\//,'');
  return /^static\/css\/[^/]+\.css$/.test(file)?[{file,url:url.href}]:[];
 });
}
async function verifyRelease({ api, web, buildDir, version, commit }, request = fetch, log = console.log) {
  const expected = panelChunks(buildDir), styles=panelStyles(buildDir), errors = [];
  const get = async (url, type) => {
    const target = new URL(url); target.searchParams.set('ks_release_check', `${Date.now()}-${Math.random().toString(16).slice(2)}`);
    const response = await request(target, { headers: { 'Cache-Control': 'no-cache, no-store', Accept: type }, redirect: 'error', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw Error(`${target.pathname}: HTTP ${response.status}`);
    return response;
  };
  try {
    const response = await get(new URL('/api/health', api), 'application/json');
    const health = await response.json();
    log(`API sürümü — beklenen: ${version}; bulunan: ${health.version ?? '(yok)'}`);
    log(`Veritabanı — beklenen: ok; bulunan: ${health.database ?? '(yok)'}`);
    if (health.status !== 'ok' || health.version !== version || health.database !== 'ok') errors.push('Canlı API sürümü veya API/veritabanı sağlığı doğrulanamadı.');
    if(commit&&health.commit!==commit)errors.push('Canlı API Git commit bilgisi beklenen kaynak commit ile eşleşmiyor.');
  } catch (e) { errors.push(`API doğrulanamadı: ${e.message}`); }
  try {
    const response=await get(new URL('/api/release',web),'application/json'),release=await response.json();
    const expectedWebVersion=`v${version}`,expectedCommit=commit?.slice(0,32)??'';
    log(`Web sürümü — beklenen: ${expectedWebVersion}; bulunan: ${release.version??'(yok)'}`);
    log(`Web Git commit — beklenen: ${expectedCommit||'(belirtilmedi)'}; bulunan: ${release.commit||'(yok)'}`);
    if(release.status!=='ok'||release.version!==expectedWebVersion)errors.push('Canlı Web sürümü doğrulanamadı.');
    if(expectedCommit&&release.commit!==expectedCommit)errors.push('Canlı Web Git commit bilgisi beklenen kaynak commit ile eşleşmiyor.');
  }catch(e){errors.push(`Web sürümü doğrulanamadı: ${e.message}`);}
  log(`Panel JS — beklenen: ${expected.join(', ')}`);
  try {
    const response = await get(new URL('/panel', web), 'text/html');
    if (!/text\/html/i.test(response.headers.get('content-type') || '')) throw Error('Panel yanıtı HTML değil.');
    const html=await response.text(),foundStyles=htmlStyles(html,web);
    if(JSON.stringify([...new Set(foundStyles.map(v=>v.file))].sort())!==JSON.stringify(styles))errors.push('Canlı panel CSS eski veya farklı derlemeye ait.');
    else for(const file of styles){const asset=foundStyles.find(v=>v.file===file);if(new URL(asset.url).origin!==new URL(web).origin)throw Error('Panel CSS farklı kaynaktan geliyor.');const css=await get(asset.url,'text/css');if(!/text\/css/i.test(css.headers.get('content-type')??'')||digest(Buffer.from(await css.arrayBuffer()))!==digest(fs.readFileSync(path.join(buildDir,file))))errors.push('Canlı panel CSS içeriği eşleşmiyor: '+file);}
    const found = htmlPanelChunks(html, web), names = [...new Set(found.map(f => f.file))].sort();
    log(`Panel JS — bulunan: ${names.join(', ') || '(yok)'}`);
    if (JSON.stringify(expected) !== JSON.stringify(names)) errors.push('Canlı /panel HTML eski veya farklı panel JS dosyası yüklüyor.');
    else for (const chunk of expected) {
      const script = found.find(f => f.file === chunk);
      if (new URL(script.url).origin !== new URL(web).origin) throw Error(`Panel JS farklı kaynaktan yükleniyor: ${script.url}`);
      const asset = await get(script.url, 'application/javascript');
      if (!/(?:javascript|ecmascript)/i.test(asset.headers.get('content-type') || '')) throw Error(`Panel JS MIME türü yanlış: ${chunk}`);
      if (digest(Buffer.from(await asset.arrayBuffer())) !== digest(fs.readFileSync(path.join(buildDir, chunk)))) errors.push(`Canlı panel JS içeriği yeni derlemeyle eşleşmiyor: ${chunk}`);
    }
  } catch (e) { log('Panel JS — bulunan: (doğrulanamadı)'); errors.push(`Panel doğrulanamadı: ${e.message}`); }
  if (errors.length) throw Error(errors.join('\n'));
  log(`Canlı yayın doğrulandı: API ${version}, /panel HTML ve panel JS/CSS içeriği yeni derlemeyle eşleşiyor.`);
  return { version, panelChunks: expected };
}
module.exports = { panelChunks, panelStyles, htmlStyles, htmlPanelChunks, verifyRelease };
if (require.main === module) {
  (async () => {
    const { values } = parseArgs({ options: { api: { type: 'string', default: 'https://api.kurumsalsinav.com' }, web: { type: 'string', default: 'https://kurumsalsinav.com' }, 'build-dir': { type: 'string', default: '/home/kurums22/web/.next' }, version: { type: 'string', default: require('../package.json').version },commit:{type:'string'},attempts:{type:'string',default:'1'} } });
    const commit=values.commit??spawnSync('git',['--git-dir',path.resolve(__dirname,'../.git'),'rev-parse','--verify','HEAD^{commit}'],{encoding:'utf8'}).stdout?.trim();
    if(!commit||!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(commit))throw Error('Kaynak Git commit doğrulanamadı. --commit ile tam commit SHA belirtin.');
    const attempts=Number(values.attempts);if(!Number.isInteger(attempts)||attempts<1||attempts>12)throw Error('--attempts 1–12 olmalı.');
    for(let i=0;i<attempts;i++){try{await verifyRelease({ api: values.api, web: values.web, buildDir: path.resolve(values['build-dir']), version: values.version,commit });break;}catch(error){if(i===attempts-1)throw error;console.log(`Passenger hazırlanıyor; doğrulama ${i+1}/${attempts} başarısız, 5 saniye sonra tekrar.`);await new Promise(resolve=>setTimeout(resolve,5000));}}
  })().catch(e => { console.error(`YAYIN DOĞRULANAMADI: ${e.message}`); process.exitCode = 1; });
}
