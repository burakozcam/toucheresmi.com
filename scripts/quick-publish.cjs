'use strict';
// Explicit operator entrypoint. Never run by build/install hooks.
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const d=require('./quick-deploy.cjs');
function hiddenInput(){return new Promise((resolve,reject)=>{
 if(!process.stdin.isTTY||!process.stdin.setRawMode)return reject(Error('DATABASE_URL ortamda yok. Etkileşimli cPanel terminalinde çalıştırın; gizli bağlantıyı komut satırına yazmayın.'));
 let value='';const input=process.stdin;process.stderr.write('cPanel DATABASE_URL (gizli giriş): ');input.setRawMode(true);input.setEncoding('utf8');input.resume();
 const finish=(error)=>{input.removeListener('data',read);input.setRawMode(false);input.pause();process.stderr.write('\n');error?reject(error):resolve(value);};
 function read(chunk){for(const char of chunk){if(char==='\u0003')return finish(Error('İşlem iptal edildi; canlı dosyalar değişmedi.'));if(char==='\r'||char==='\n')return finish();if(char==='\u007f'||char==='\b')value=value.slice(0,-1);else if(char>=' ')value+=char;if(value.length>8192)return finish(Error('Bağlantı değeri çok uzun.'));}}
 input.on('data',read);
});}
async function main(){
 if(path.resolve(__dirname,'..')!==d.SERVER.source)throw Error(`Bu komut yalnız ${d.SERVER.source} sunucu deposunda çalıştırılır.`);
 const action=process.argv[2]??'deploy';
 if(action==='rollback'){
  const backup=process.argv[3]??JSON.parse(fs.readFileSync(path.join(path.dirname(d.SERVER.source),'release-backups/latest-quick.json'),'utf8')).backup;
  const lock=path.join(d.SERVER.source,'.quick-deploy.lock');fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600});
  try{d.rollback(d.SERVER,backup);}finally{fs.unlinkSync(lock);}return;
 }
 if(action!=='deploy')throw Error('Geçerli işlemler: deploy, rollback.');
 const settings=d.liveSettings(d.SERVER.api);
 let entered=false;
 try{
  if(!process.env.DATABASE_URL&&!settings.env.DATABASE_URL){process.env.DATABASE_URL=await hiddenInput();entered=true;}
  // Known, user-supplied live origins. Other public flags come from the existing Web environment.
  process.env.NEXT_PUBLIC_API_URL??='https://api.kurumsalsinav.com';
  process.env.WEB_ORIGIN??='https://kurumsalsinav.com';
  if(process.env.NEXT_PUBLIC_API_URL!=='https://api.kurumsalsinav.com'||process.env.WEB_ORIGIN!=='https://kurumsalsinav.com')throw Error('Canlı API/Web origin değerleri bilinen hedeflerle eşleşmiyor.');
  d.deploy(d.SERVER,d.run,({commit,version})=>{
   const result=spawnSync(d.SERVER.web.node,[path.join(__dirname,'verify-release.cjs'),'--commit',commit,'--version',version,'--attempts','6'],{stdio:'inherit',env:{PATH:process.env.PATH},timeout:300000});
   if(result.status!==0)throw Error('Dosyalar aktarıldı ancak yayın doğrulanamadı. cPanel API/Web uygulamalarını yeniden başlatın ve verify-release komutunu tekrarlayın. Kritik hata sürüyorsa aşağıdaki release yedeğiyle rollback yapın.');
   const voice=spawnSync(d.SERVER.web.node,[path.join(__dirname,'voice-distribution.cjs'),'verify-http','https://kurumsalsinav.com'],{stdio:'inherit',env:{PATH:process.env.PATH},timeout:600000});
   if(voice.status!==0)throw Error('Uygulama aktarıldı ancak canlı ses statik checksum/MIME kontrolü başarısız. Yeni build başlatmadan statik sunumu inceleyin veya bu yayının eşlenik yedeğine dönün.');
  });
 }finally{if(entered)delete process.env.DATABASE_URL;}
}
module.exports={hiddenInput};
if(require.main===module)main().catch(error=>{console.error('YAYIN DURDURULDU: '+(error.code==='EEXIST'?'Başka yayın çalışıyor veya eski .quick-deploy.lock mevcut. PID’yi doğrulamadan kilidi silmeyin.':error.message));process.exitCode=1;});
