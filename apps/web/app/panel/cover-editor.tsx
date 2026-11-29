"use client";
import {useEffect,useRef,useState} from "react";
import ActionButton from "./action-button";
import {adminRequest} from "../../lib/admin-request";

type Props = {token?:string; id?:string; initial?:string|null; onImage?:(image:string|null)=>void; disabled?:boolean};

export default function CoverEditor({token,id,initial,onImage,disabled=false}:Props){
  const [source,setSource]=useState<File|null>(null);
  const [image,setImage]=useState(initial??"");
  const [crop,setCrop]=useState({zoom:1,x:50,y:50});
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [ready,setReady]=useState(false);
  const preview=useRef<HTMLCanvasElement>(null);
  const fileInput=useRef<HTMLInputElement>(null);

  useEffect(()=>setImage(initial??""),[initial]);
  useEffect(()=>{
    fileInput.current?.setCustomValidity(source&&!id?"Önizlemeyi kontrol edip kapağı uygulayın.":"");
  },[source,id]);
  useEffect(()=>{
    setReady(false);
    if(!source)return;
    const url=URL.createObjectURL(source);
    const img=new Image();
    img.onload=()=>{
      const canvas=preview.current;
      if(!canvas)return;
      const scale=Math.min(450/img.width,600/img.height,1);
      canvas.width=Math.max(1,Math.round(img.width*scale));
      canvas.height=Math.max(1,Math.round(img.height*scale));
      const width=img.width/crop.zoom, height=img.height/crop.zoom;
      const left=(img.width-width)*crop.x/100, top=(img.height-height)*crop.y/100;
      canvas.getContext("2d")!.drawImage(img,left,top,width,height,0,0,canvas.width,canvas.height);
      setReady(true);
    };
    img.onerror=()=>{setError("Görsel okunamadı.");setSource(null);};
    img.src=url;
    return ()=>{img.onload=null;img.onerror=null;URL.revokeObjectURL(url);};
  },[source,crop]);

  function select(file?:File){
    if(!file)return;
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10*1024*1024){
      setError("En fazla 10 MB PNG/JPEG/WebP seçin.");
      return;
    }
    setError("");
    setReady(false);
    setCrop({zoom:1,x:50,y:50});
    setSource(file);
  }
  async function save(value:string|null){
    setBusy(true);
    setError("");
    try{
      const saved=id&&token
        ? (await adminRequest(token,`/answer-keys/${id}/cover`,"PATCH",{image:value})).coverImage??null
        : value;
      setImage(saved??"");
      onImage?.(saved);
      setSource(null);
    }catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  }
  const locked=disabled||busy;
  return <details className="cover-editor">
    <summary data-help-id="panel-cover-editor-1">Kapak Görseli {image?"· Görsel var":""}</summary>
    <p>Yayımlanan sınavın listesinde ve detayında görünür. PNG, JPEG veya WebP seçin.</p>
    {image&&!source&&<img className="cover-thumbnail" src={image} alt="Sınav kapağı"/>}
    <label>Kapak görseli<input data-help-id="panel-cover-editor-2" ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" disabled={locked} onChange={e=>{select(e.target.files?.[0]);e.target.value="";}}/></label>
    {source&&<>
      <canvas ref={preview} className="cover-crop-preview" aria-label="Kapak önizlemesi"/>
      <label>Yakınlaştır<input data-help-id="panel-cover-editor-3" type="range" min="1" max="3" step=".05" disabled={locked} value={crop.zoom} onChange={e=>setCrop({...crop,zoom:Number(e.target.value)})}/></label>
      <label>Yatay konum<input data-help-id="panel-cover-editor-4" type="range" min="0" max="100" disabled={locked} value={crop.x} onChange={e=>setCrop({...crop,x:Number(e.target.value)})}/></label>
      <label>Dikey konum<input data-help-id="panel-cover-editor-5" type="range" min="0" max="100" disabled={locked} value={crop.y} onChange={e=>setCrop({...crop,y:Number(e.target.value)})}/></label>
      <ActionButton data-help-id="panel-cover-editor-6" intent="save" loading={busy} className="button button-navy" type="button" disabled={locked||!ready} onClick={()=>void save(preview.current!.toDataURL("image/webp",.8))}>Kapağı uygula</ActionButton>
      <ActionButton data-help-id="panel-cover-editor-7" intent="manage" className="button button-quiet" type="button" disabled={locked} onClick={()=>setSource(null)}>Vazgeç</ActionButton>
    </>}
    {image&&<ActionButton data-help-id="panel-cover-editor-8" intent="neutral" loading={busy} className="button button-quiet" type="button" disabled={locked} onClick={()=>void save(null)}>Kapağı kaldır</ActionButton>}
    {error&&<p role="alert">{error}</p>}
  </details>;
}
