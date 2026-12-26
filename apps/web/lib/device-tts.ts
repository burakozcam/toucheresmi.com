/** Device-only candidate adapter. No model fetch, worker or microphone on import. */
export class DeviceTts {
 private worker:Worker|null=null;
 private sequence=0;
 private ready=false;
 private pending=new Map<number,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
 constructor(private url:string,readonly downloadBytes:number,private makeWorker:(url:string)=>Worker=url=>new Worker(url,{type:'module'})){}
 status(){return {ready:this.ready,workers:this.worker?1:0,pending:this.pending.size,downloadBytes:this.downloadBytes}}
 async prepare(approved:boolean,onProgress?:(event:{phase:'download'|'verify'|'prepare';loaded:number;total:number;cached?:boolean})=>void){
  if(!approved)throw new Error('Cihaz içi ses hazırlığı için açık onay gerekiyor.');
  if(typeof navigator!=='undefined'&&((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=2)throw new Error('Bu cihazın belleği için yerel Türkçe sistem sesi veya yazılı sohbet kullanılabilir.');
  if(this.ready)return;
  if(this.worker)throw new Error('Ses hazırlığı zaten sürüyor.');
  this.worker=this.makeWorker(this.url);
  this.worker.onmessage=({data})=>{const job=this.pending.get(data.id);if(!job)return;if(data.kind==='progress'){if(['download','verify','prepare'].includes(data.phase)&&Number.isFinite(data.loaded)&&data.loaded>=0&&data.loaded<=data.total&&data.total===this.downloadBytes)onProgress?.(data);return}this.pending.delete(data.id);clearTimeout(job.timer);if(data.error){job.reject(new Error('Cihaz içi ses işlemi tamamlanamadı. Bağlantını ve boş depolama alanını kontrol edip yeniden deneyebilirsin.'));this.dispose();return}if(data.kind==='ready')this.ready=true;job.resolve(data)};
  this.worker.onerror=()=>this.dispose(new Error('Bu cihazda ses motoru başlatılamadı. Yerel sistem sesi veya yazılı sohbet kullanılabilir.'));
  try{await this.request({kind:'prepare'},120000)}catch(error){this.dispose();throw error}
 }
 async synthesize(text:string,rate=1){
  if(!this.ready||!this.worker)throw new Error('Cihaz içi ses hazır değil.');
  if(this.pending.size)throw new Error('Ses motoru meşgul.');
  if(!text.trim()||text.length>800||!Number.isFinite(rate)||rate<.85||rate>1.1)throw new Error('Geçersiz ses isteği.');
  const result=await this.request({kind:'synthesize',text,rate},60000);
  if(!(result.pcm instanceof ArrayBuffer)||!result.pcm.byteLength||result.pcm.byteLength%4||result.pcm.byteLength>22050*30*4){this.dispose();throw new Error('Ses çıktısı cihaz sınırını aştı.')}
  const pcm=new Float32Array(result.pcm);if(pcm.some(v=>!Number.isFinite(v)||Math.abs(v)>4)){this.dispose();throw new Error('Ses çıktısı geçerli değil.')}
  return {pcm,sampleRate:22050,durationMs:result.durationMs as number};
 }
 private request(message:Record<string,unknown>,timeout:number):Promise<any>{const id=++this.sequence;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>this.dispose(new Error('Cihaz içi ses yanıt vermedi.')),timeout);this.pending.set(id,{resolve,reject,timer});try{this.worker!.postMessage({...message,id})}catch{this.dispose(new Error('Ses motoruna erişilemiyor.'))}})}
 /** Hard cancellation also interrupts an in-flight WASM run and model download. */
 dispose(reason:Error=new DOMException('Ses işlemi iptal edildi.','AbortError')){this.ready=false;const worker=this.worker;this.worker=null;if(worker){worker.onmessage=worker.onerror=null;worker.terminate()}for(const job of this.pending.values()){clearTimeout(job.timer);job.reject(reason)}this.pending.clear()}
}
