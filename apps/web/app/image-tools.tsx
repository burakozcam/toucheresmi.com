"use client";
import FloatingToolbar from './floating-toolbar';
import {WorkflowSteps} from './experience';
import UiIcon from './ui-icon';
import {useEffect,useRef,useState} from "react";

type Mode="crop"|"resize"|"convert"|"blur";
type Crop={x:number;y:number;w:number;h:number};
const labels:Record<Mode,string>={crop:"Resim Kırpıcı",resize:"Resim Boyutlandırıcı",convert:"Resim Formatı Dönüştürücü",blur:"Resim Bulanıklaştırıcı"};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const size=(n:number)=>n<1024*1024?`${(n/1024).toLocaleString('tr-TR',{maximumFractionDigits:1})} KB`:`${(n/1024/1024).toLocaleString('tr-TR',{maximumFractionDigits:2})} MB`;
function encode(canvas:HTMLCanvasElement,type:string,quality:number){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type===type?resolve(blob):reject(Error("Tarayıcınız seçilen formatta çıktı üretemedi.")),type,quality));}
export default function ImageTools({initialMode="crop",active=true}:{initialMode?:Mode;active?:boolean}){
 useEffect(()=>{if(active)window.dispatchEvent(new Event('ks-tool-navigation-end'))},[active]);
 const [mode,setMode]=useState<Mode>(initialMode),[source,setSource]=useState<{url:string;name:string;w:number;h:number;bytes:number}|null>(null),[crop,setCrop]=useState<Crop>({x:0,y:0,w:1,h:1}),[ratio,setRatio]=useState("free"),[width,setWidth]=useState(800),[height,setHeight]=useState(600),[locked,setLocked]=useState(true),[kind,setKind]=useState("pixels"),[limit,setLimit]=useState(200),[unit,setUnit]=useState("KB"),[format,setFormat]=useState("image/png"),[background,setBackground]=useState("#ffffff"),[blurPercent,setBlurPercent]=useState(35),[busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState<{url:string;blob:Blob;w:number;h:number;within:boolean}|null>(null);
 const bitmap=useRef<ImageBitmap|null>(null),sourceUrl=useRef(""),resultUrl=useRef(""),generation=useRef(0),anchor=useRef<{x:number;y:number;id:number}|null>(null),lock=useRef(false);
 useEffect(()=>setMode(initialMode),[initialMode]);
 useEffect(()=>()=>{generation.current++;bitmap.current?.close();URL.revokeObjectURL(sourceUrl.current);URL.revokeObjectURL(resultUrl.current);},[]);
 function invalidate(){setResult(null);setError("");if(resultUrl.current){URL.revokeObjectURL(resultUrl.current);resultUrl.current="";}}
 async function load(file:File){
  if(lock.current)return;const version=++generation.current;invalidate();setBusy(true);
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>40*1024*1024)throw Error("En fazla 40 MB boyutunda PNG, JPG veya WebP seçin.");
   const next=await createImageBitmap(file,{imageOrientation:"from-image"});
   if(version!==generation.current){next.close();return;}
   if(next.width*next.height>40_000_000){next.close();throw Error("Görsel en fazla 40 megapiksel olabilir.");}
   bitmap.current?.close();bitmap.current=next;URL.revokeObjectURL(sourceUrl.current);sourceUrl.current=URL.createObjectURL(file);
   setSource({url:sourceUrl.current,name:file.name,w:next.width,h:next.height,bytes:file.size});setWidth(next.width);setHeight(next.height);setCrop({x:0,y:0,w:1,h:1});setRatio("free");setFormat(file.type);
  }catch(e){setError((e as Error).message);}finally{if(version===generation.current)setBusy(false);}
 }
 function selectRatio(value:string){
  setRatio(value);invalidate();if(!source||value==='free'){setCrop({x:0,y:0,w:1,h:1});return;}
  const r=Number(value),w=Math.min(source.w,source.h*r),h=w/r;setCrop({x:(source.w-w)/source.w/2,y:(source.h-h)/source.h/2,w:w/source.w,h:h/source.h});
 }
 function drawCrop(event:React.PointerEvent<HTMLDivElement>){
  if(!anchor.current||!source)return;
  const rect=event.currentTarget.getBoundingClientRect(),ex=clamp((event.clientX-rect.left)/rect.width,0,1),ey=clamp((event.clientY-rect.top)/rect.height,0,1),a=anchor.current;
  let w=Math.abs(ex-a.x)*source.w,h=Math.abs(ey-a.y)*source.h;
  if(ratio!=="free"){
   const r=Number(ratio);h=w/r;
   const maxH=(ey>=a.y?1-a.y:a.y)*source.h;
   if(h>maxH){h=maxH;w=h*r;}
  }
  setCrop({x:ex>=a.x?a.x:a.x-w/source.w,y:ey>=a.y?a.y:a.y-h/source.h,w:w/source.w,h:h/source.h});
 }
 async function process(){
  const image=bitmap.current;if(!image||lock.current)return;lock.current=true;setBusy(true);invalidate();
  const version=generation.current;
  try{
   const c=mode==='crop'?crop:{x:0,y:0,w:1,h:1},sx=Math.round(c.x*image.width),sy=Math.round(c.y*image.height),sw=Math.max(1,Math.round(c.w*image.width)),sh=Math.max(1,Math.round(c.h*image.height));
   let w=mode==='resize'&&kind==='pixels'?width:sw,h=mode==='resize'&&kind==='pixels'?height:sh;
   if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1||w>16384||h>16384||w*h>40_000_000)throw Error("Çıktı boyutlarını kontrol edin: 1–16.384 piksel, en fazla 40 megapiksel.");
   const max=mode==='resize'&&kind==='bytes'?limit*(unit==='MB'?1024*1024:1024):Infinity;
   if(max!==Infinity&&(!Number.isFinite(max)||max<64))throw Error("Geçerli bir dosya boyutu sınırı girin.");
   const canvas=document.createElement('canvas');let blob:Blob|null=null;
   for(let attempt=0;attempt<10;attempt++){
    canvas.width=Math.max(1,Math.round(w));canvas.height=Math.max(1,Math.round(h));const ctx=canvas.getContext('2d')!;
    if(format==='image/jpeg'){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);}
    if(mode==='blur')ctx.filter=`blur(${Math.max(0,Math.min(128,Math.round(Math.min(sw,sh)*blurPercent/100*.08)))}px)`;
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    blob=await encode(canvas,format,.94);
    if(blob.size<=max)break;
    if(format!=='image/png'){
     let low=.18,high=.94,best:Blob|null=null;
     for(let i=0;i<7;i++){const quality=(low+high)/2,candidate=await encode(canvas,format,quality);if(candidate.size<=max){best=candidate;low=quality;}else{high=quality;blob=candidate;}}
     if(best){blob=best;break;}
    }
    if(canvas.width===1&&canvas.height===1)break;
    const scale=clamp(Math.sqrt(max/blob.size)*.85,.1,.85);w=Math.max(1,canvas.width*scale);h=Math.max(1,canvas.height*scale);
   }
   if(!blob)throw Error("Çıktı oluşturulamadı.");if(version!==generation.current)return;
   resultUrl.current=URL.createObjectURL(blob);setResult({url:resultUrl.current,blob,w:canvas.width,h:canvas.height,within:blob.size<=max});
   if(blob.size>max)setError("Bu format ve boyut sınırıyla hedefe ulaşılamadı. Sınırı artırın veya başka format seçin.");
  }catch(e){if(version===generation.current)setError((e as Error).message);}finally{lock.current=false;if(version===generation.current)setBusy(false);}
 }
 return <section className="image-tools" aria-label="Görsel Araçları"><WorkflowSteps labels={['Görsel seç','Ayarla','Sonucu indir']} current={result?2:source?1:0}/><div className="image-tool-tabs" role="group" aria-label="Görsel aracı">{(Object.entries(labels) as [Mode,string][]).map(([id,label])=><button data-help-id="image-tools-1" type="button" key={id} aria-pressed={mode===id} disabled={busy} onClick={()=>{setMode(id);invalidate();}}><UiIcon name={`tool-${id==='convert'?'image-image':'image-'+id}`}/>{label}</button>)}</div><p>Görsel cihazınızda işlenir; sunucuya yüklenmez.</p>
 <label className="image-upload">PNG, JPG veya WebP seç<input data-help-id="image-tools-2" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)void load(file);e.target.value='';}}/></label>
 {source&&<><p className="field-help">{source.name} · {source.w} × {source.h} piksel · {size(source.bytes)}</p><div className="image-tool-workspace"><div><h3>{mode==='crop'?'Kırpılacak alanı sürükleyerek seçin':'Kaynak önizleme'}</h3><div className="image-crop-stage" data-selecting={mode==='crop'} onPointerDown={e=>{if(mode!=='crop'||busy)return;e.preventDefault();invalidate();e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();anchor.current={x:clamp((e.clientX-r.left)/r.width,0,1),y:clamp((e.clientY-r.top)/r.height,0,1),id:e.pointerId};}} onPointerMove={drawCrop} onPointerUp={e=>{if(anchor.current?.id===e.pointerId){drawCrop(e);anchor.current=null;}}} onPointerCancel={()=>{anchor.current=null;}}>
 <img src={source.url} alt="Yüklenen görsel önizlemesi" draggable={false}/>{mode==='crop'&&<div className="image-crop-selection" style={{left:crop.x*100+'%',top:crop.y*100+'%',width:crop.w*100+'%',height:crop.h*100+'%'}}/>}</div></div><div className="image-tool-settings">
 {mode==='crop'&&<><label>Kırpma oranı<select data-help-id="image-tools-3" aria-label="Kırpma oranı" value={ratio} disabled={busy} onChange={e=>selectRatio(e.target.value)}><option value="free">Serbest</option><option value="1">1:1</option><option value={4/3}>4:3</option><option value={16/9}>16:9</option></select></label><p>{Math.max(1,Math.round(crop.w*source.w))} × {Math.max(1,Math.round(crop.h*source.h))} piksel seçildi</p><button data-help-id="image-tools-4" className="button button-quiet" disabled={busy} onClick={()=>selectRatio('free')}>Seçimi sıfırla</button></>}
 {mode==='resize'&&<><label>Boyutlandırma yöntemi<select data-help-id="image-tools-5" aria-label="Boyutlandırma yöntemi" value={kind} disabled={busy} onChange={e=>{setKind(e.target.value);invalidate();}}><option value="pixels">Piksel</option><option value="bytes">Dosya Boyutu</option></select></label>{kind==='pixels'?<><label>Genişlik (piksel)<input data-help-id="image-tools-6" type="number" min="1" max="16384" value={width} disabled={busy} onChange={e=>{const w=Number(e.target.value);setWidth(w);if(locked)setHeight(Math.max(1,Math.round(w*source.h/source.w)));invalidate();}}/></label><label>Yükseklik (piksel)<input data-help-id="image-tools-7" type="number" min="1" max="16384" value={height} disabled={busy} onChange={e=>{const h=Number(e.target.value);setHeight(h);if(locked)setWidth(Math.max(1,Math.round(h*source.w/source.h)));invalidate();}}/></label><label className="checkbox-row"><input data-help-id="image-tools-8" type="checkbox" checked={locked} disabled={busy} onChange={e=>setLocked(e.target.checked)}/>Oranı kilitle</label></>:<><label>Dosya boyutu üst sınırı<input data-help-id="image-tools-9" type="number" min="0.1" step="0.1" value={limit} disabled={busy} onChange={e=>{setLimit(Number(e.target.value));invalidate();}}/></label><label>Birim<select data-help-id="image-tools-10" value={unit} disabled={busy} onChange={e=>{setUnit(e.target.value);invalidate();}}><option>KB</option><option>MB</option></select></label><p className="field-help">Hedef için kalite ve gerekirse piksel boyutları azaltılır. Gerçek çıktı boyutu aşağıda gösterilir.</p></>}</>}
 {mode==='blur'&&<><label>Bulanıklaştırma miktarı: %{blurPercent}<input data-help-id="image-tools-11x" type="range" min="0" max="100" step="1" value={blurPercent} disabled={busy} onChange={e=>{setBlurPercent(Number(e.target.value));invalidate();}}/></label><p className="field-help">0% net, 100% en yüksek bulanıklık düzeyidir.</p></>}
 <label>Çıktı formatı<select data-help-id="image-tools-11" aria-label="Çıktı formatı" value={format} disabled={busy} onChange={e=>{setFormat(e.target.value);invalidate();}}><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label>{format==='image/jpeg'&&<label>Şeffaf alanlar için arka plan<input data-help-id="image-tools-12" type="color" value={background} disabled={busy} onChange={e=>{setBackground(e.target.value);invalidate();}}/></label>}
 </div></div></>}
 {error&&<p className="notice error" role="alert">{error}</p>}{result&&<section className="image-output" aria-label="Çıktı önizlemesi"><h3>Çıktı önizlemesi</h3><img src={result.url} alt="İşlenmiş görsel önizlemesi"/><p role="status">{result.w} × {result.h} piksel · {size(result.blob.size)} · {result.blob.type}</p></section>}
 {active&&source&&<FloatingToolbar actions={[{id:'process',label:busy?'İşleniyor…':mode==='crop'?'Kırp ve önizle':mode==='resize'?'Boyutlandır ve önizle':mode==='blur'?'Bulanıklaştır ve önizle':'Dönüştür ve önizle',disabled:busy,primary:!result},{id:'download',label:'Görseli indir',disabled:busy||!result?.within,primary:!!result},{id:'reset',label:'Yeniden başla',disabled:busy}]} onAction={id=>{if(id==='process')void process();if(id==='download'&&result?.within){const a=document.createElement('a');a.href=result.url;a.download=`${source.name.replace(/\.[^.]+$/,'')}-${mode}.${format==='image/jpeg'?'jpg':format==='image/webp'?'webp':'png'}`;a.click()}if(id==='reset'&&confirm('Görsel ve indirilmemiş sonuç temizlensin mi?')){generation.current++;invalidate();bitmap.current?.close();bitmap.current=null;URL.revokeObjectURL(sourceUrl.current);sourceUrl.current='';setSource(null)}}}/>}
 </section>;
}
