"use client";
import {WorkflowSteps} from './experience';
import {useEffect,useRef,useState} from "react";

type Loaded={name:string;url:string;duration:number;buffer:AudioBuffer};
const stamp=(seconds:number)=>{const m=Math.floor(seconds/60),s=seconds-m*60;return `${String(m).padStart(2,"0")}:${s.toFixed(1).padStart(4,"0")}`;};
function wav(buffer:AudioBuffer,start:number,end:number){
 const rate=buffer.sampleRate,channels=Math.min(2,buffer.numberOfChannels),from=Math.floor(start*rate),to=Math.min(buffer.length,Math.floor(end*rate)),frames=to-from;
 if(frames<1)throw Error("Kesilecek aralık çok kısa.");
 if(frames*channels*2>64*1024*1024)throw Error("Çıktı 64 MB sınırını aşıyor. Daha kısa bir bölüm seçin.");
 const bytes=new ArrayBuffer(44+frames*channels*2),view=new DataView(bytes),write=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
 write(0,"RIFF");view.setUint32(4,36+frames*channels*2,true);write(8,"WAVE");write(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,frames*channels*2,true);
 const input=Array.from({length:channels},(_,channel)=>buffer.getChannelData(channel));let offset=44;
 for(let i=from;i<to;i++)for(let channel=0;channel<channels;channel++){const value=Math.max(-1,Math.min(1,input[channel][i]));view.setInt16(offset,value<0?value*32768:value*32767,true);offset+=2;}
 return new Blob([bytes],{type:"audio/wav"});
}
export default function AudioCutter({active=true}:{active?:boolean}){
 useEffect(()=>{if(active)window.dispatchEvent(new Event('ks-tool-navigation-end'))},[active]);
 const [loaded,setLoaded]=useState<Loaded|null>(null),[start,setStart]=useState(0),[end,setEnd]=useState(0),[error,setError]=useState(""),[output,setOutput]=useState<string>("");
 const generation=useRef(0),objectUrl=useRef("");
 useEffect(()=>()=>{if(output)URL.revokeObjectURL(output);},[output]);
 useEffect(()=>()=>{generation.current++;if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);},[]);
 async function load(file:File){
  const id=++generation.current;setError("");setLoaded(null);if(objectUrl.current){URL.revokeObjectURL(objectUrl.current);objectUrl.current="";}if(output){URL.revokeObjectURL(output);setOutput("");}
  if(file.size>30*1024*1024){setError("Ses dosyası en fazla 30 MB olabilir.");return;}
  let context:AudioContext|undefined;
  try{context=new AudioContext();const buffer=await context.decodeAudioData(await file.arrayBuffer());if(id!==generation.current)return;if(buffer.duration>900||buffer.numberOfChannels>8)throw Error("Ses en fazla 15 dakika ve 8 kanal olabilir.");const url=URL.createObjectURL(file);objectUrl.current=url;setLoaded({name:file.name,url,duration:buffer.duration,buffer});setStart(0);setEnd(buffer.duration);}
  catch(e){if(id===generation.current)setError(e instanceof Error?`Bu ses dosyası açılamadı. ${e.message}`:"Bu ses biçimi tarayıcıda açılamadı.");}
  finally{await context?.close().catch(()=>{});}
 }
 function exportClip(){if(!loaded)return;try{const blob=wav(loaded.buffer,start,end),url=URL.createObjectURL(blob);if(output)URL.revokeObjectURL(output);setOutput(url);setError("");}catch(e){setError(e instanceof Error?e.message:"Ses bölümü oluşturulamadı.");}}
 return <section className="audio-cutter" aria-label="Müzik Kesici"><WorkflowSteps labels={['Ses seç','Aralığı ayarla','WAV indir']} current={output?2:loaded?1:0}/><p>Ses dosyanız bu tarayıcıda işlenir ve sunucuya gönderilmez. WAV olarak dışa aktarılır.</p><label className="image-upload">Ses dosyası seç<input type="file" accept="audio/*" onChange={event=>{const file=event.target.files?.[0];if(file)void load(file);event.target.value="";}}/></label>
 {loaded&&<div className="audio-cutter-workspace"><p>{loaded.name} · {stamp(loaded.duration)} · {loaded.buffer.sampleRate.toLocaleString("tr-TR")} Hz</p><audio controls preload="metadata" src={loaded.url}/><div className="audio-cutter-range"><label>Başlangıç: {stamp(start)}<input type="range" min="0" max={loaded.duration} step="0.1" value={start} onChange={event=>{setOutput("");setStart(Math.min(Number(event.target.value),Math.max(0,end-.1)));}}/></label><label>Bitiş: {stamp(end)}<input type="range" min="0" max={loaded.duration} step="0.1" value={end} onChange={event=>{setOutput("");setEnd(Math.min(loaded.duration,Math.max(Number(event.target.value),start+.1)));}}/></label></div><p>Seçilen bölüm: {stamp(Math.max(0,end-start))}</p><button type="button" className="button button-navy" onClick={exportClip}>Kesilen müziği hazırla</button>{output&&<a className="button button-quiet" href={output} download={`${loaded.name.replace(/\.[^.]+$/i,"")}-kesildi.wav`}>WAV dosyasını indir</a>}</div>}
 {error&&<p className="notice error" role="alert">{error}</p>}</section>;
}
