'use strict';
// Prepare a reviewable candidate only. Does not install .htaccess or alter HTTPS/Passenger.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const begin = '# BEGIN KS WEB SECURITY v202', end = '# END KS WEB SECURITY v202';
const block = () => fs.readFileSync(path.join(__dirname, '../docs/v202-web-security.conf'), 'utf8').trim();
function merge(text) {
  const count = marker => text.split(marker).length - 1;
  if (count(begin) !== count(end) || count(begin) > 1) throw Error('Belirsiz hosting güvenlik bloğu.');
  if (text.includes(begin)) {
    const a = text.indexOf(begin), b = text.indexOf(end);
    if (b < a) throw Error('Geçersiz hosting güvenlik bloğu.');
    return text.slice(0, a) + block() + text.slice(b + end.length);
  }
  return block() + '\n\n' + text;
}
function fingerprint(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function snapshot(webRoot) {
  const files = ['.htaccess', 'next.config.ts', 'next.config.js', 'next.config.mjs'].map(n => path.join(webRoot, n)).filter(f => fs.existsSync(f));
  const htaccess = path.join(webRoot, '.htaccess');
  if (!files.includes(htaccess)) throw Error('Web Document Root .htaccess eksik; önce v202 hosting korumasını birleştirin.');
  const content = fs.readFileSync(htaccess, 'utf8');
  if (!content.includes(block())) throw Error('v202 hosting güvenlik bloğu eksik/değişmiş; yayın durduruldu.');
  // Protect existing HTTPS and Passenger rules byte-for-byte through deploy and rollback.
  return Object.fromEntries(files.map(f => [f, fingerprint(f)]));
}
function verify(saved) {
  for (const [file, hash] of Object.entries(saved)) if (!fs.existsSync(file) || fingerprint(file) !== hash) throw Error('Korunan hosting yapılandırması değişti: ' + file);
}
module.exports = {merge, snapshot, verify};
if (require.main === module) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output || path.resolve(input) === path.resolve(output)) throw Error('Kullanım: node scripts/web-hosting-security.cjs /web/.htaccess /WEB-DISI/.htaccess-v202-candidate');
  const stat = fs.lstatSync(input);
  if (!stat.isFile() || stat.isSymbolicLink()) throw Error('Girdi normal dosya olmalı.');
  if (path.resolve(output).startsWith(path.dirname(path.resolve(input)) + path.sep)) throw Error('Aday dosyayı Document Root dışında tutun.');
  fs.writeFileSync(output, merge(fs.readFileSync(input, 'utf8')), {flag:'wx', mode:0o600});
  console.log('İncelenecek aday hazırlandı; canlı .htaccess değiştirilmedi.');
}
