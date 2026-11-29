import {numberOf,recognitionScore,suggest,zipPath} from "./question-layout.mjs";
function button(label,click){const el=document.createElement("button");el.type="button";el.textContent=label;el.onclick=click;return el;}
function rotate(source,angle){
  if(!angle)return source;
  const c=document.createElement("canvas"),side=angle%180!==0;
  c.width=side?source.height:source.width;c.height=side?source.width:source.height;
  const ctx=c.getContext("2d");ctx.translate(c.width/2,c.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(source,-source.width/2,-source.height/2);return c;
}
async function raster(doc,n,angle=0){
  const page=await doc.getPage(n),unit=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(3,2000/Math.max(unit.width,unit.height)),rotation:page.rotate+angle});
  const c=document.createElement("canvas");c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);
  await page.render({canvasContext:c.getContext("2d"),viewport}).promise;page.cleanup();return c;
}
function ocrLines(data,c){
  const lines=[];
  for(const block of data.blocks||[])for(const paragraph of block.paragraphs)for(const line of paragraph.lines){
    let part=[];
    const flush=()=>{if(!part.length)return;const b=part[0].bbox;
      const y=Math.min(...part.map(w=>w.bbox.y0)),end=Math.max(...part.map(w=>w.bbox.y1));
      lines.push({x:b.x0/c.width,y:y/c.height,h:(end-y)/c.height,text:part.map(w=>w.text).join(" "),confidence:line.confidence});part=[];
    };
    for(const word of line.words){
      if(part.length&&word.bbox.x0-part.at(-1).bbox.x1>c.width*.045)flush();
      part.push(word);
    }
    flush();
  }
  return lines;
}
async function readPage(engine,canvas){
  let best;
  for(const angle of [0,90,270,180]){
    const upright=rotate(canvas,angle);
    const {data}=await engine.recognize(upright,{}, {blocks:true,text:true});
    const lines=ocrLines(data,upright),score=recognitionScore(lines);
    if(!best||score>best.score)best={angle,lines,score};
    if(lines.some(l=>numberOf(l.text)&&l.confidence>=65)&&score>=38)break;
  }
  return best;
}
export function questionCutter(host,status,download){
  let session=0,view=0,doc=null,worker=null,pages=[],pageIndex=0,sourceName="",currentCanvas,selected=-1,drawing=false;
  const alive=id=>{if(id!==session)throw Error("Tarama kapatıldı.");};
  function clear(){session++;view++;pages=[];currentCanvas=null;host.inert=false;host.replaceChildren();host.hidden=true;if(worker)void worker.terminate();worker=null;if(doc)void doc.destroy();doc=null;}
  async function scan(file){
    clear();const id=session;sourceName=file.name;
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
    if(id!==session){await pdf.destroy();return;}
    doc=pdf;let n=1;
    try{
      const engine=await Tesseract.createWorker("tur",1,{workerPath:"/vendor/ocr/worker.min.js",corePath:"/vendor/ocr",langPath:"/vendor/ocr",logger:m=>{
        if(session===id&&m.status==="recognizing text")status(`Sayfa ${n}/${pdf.numPages} · Türkçe OCR %${Math.round(m.progress*100)}`);
      }});
      if(id!==session){await engine.terminate();return;}
      worker=engine;await engine.setParameters({tessedit_pageseg_mode:"11"});
      let subject="",counts=new Map();
      for(n=1;n<=pdf.numPages;n++){
        alive(id);status(`Sayfa ${n}/${pdf.numPages} okunuyor…`);
        const image=await raster(pdf,n),result=await readPage(engine,image);alive(id);
        const boxes=suggest(rotate(image,result.angle),result.lines,subject,s=>(counts.get(s)||0)+1);
        for(const b of boxes){counts.set(b.subject,Number(b.number)||0);subject=b.subject;}
        pages.push({angle:result.angle,boxes});
      }
      pageIndex=0;selected=0;drawing=false;host.hidden=false;await render();
      return "Tarama tamamlandı. Kutuları kontrol edip ZIP dosyasını indirin.";
    }finally{if(id===session&&worker){await worker.terminate();worker=null;}}
  }
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  async function render(){
    const revision=++view,state=pages[pageIndex],canvas=await raster(doc,pageIndex+1,state.angle);
    if(view!==revision)return;currentCanvas=canvas;
    const toolbar=document.createElement("div"),stage=document.createElement("div"),fields=document.createElement("div"),counter=document.createElement("strong");
    host.replaceChildren(toolbar,stage,fields);toolbar.className="pdf-extra-actions";stage.className="cut-stage";fields.className="cut-fields";stage.append(canvas);
    const nav=async step=>{host.inert=true;pageIndex+=step;selected=0;drawing=false;try{await render();}catch(e){status(e.message,"error");}finally{host.inert=false;}};
    const prev=button("Önceki",()=>nav(-1)),next=button("Sonraki",()=>nav(1));prev.disabled=pageIndex===0;next.disabled=pageIndex===pages.length-1;
    counter.textContent=`Sayfa ${pageIndex+1} / ${pages.length}`;
    const draw=button("Kutu çiz",()=>{drawing=!drawing;draw.setAttribute("aria-pressed",String(drawing));stage.dataset.draw=String(drawing);});
    const zip=button("Ders klasörlerini ZIP indir",async()=>{
      host.inert=true;
      try{await exportZip();status("Soru görselleri ZIP olarak indirildi.","success");}catch(e){status(e.message,"error");}finally{host.inert=false;}
    });
    toolbar.append(prev,counter,next,draw,zip);
    function edit(){
      fields.replaceChildren();const b=state.boxes[selected];if(!b)return;
      for(const [key,label] of [["subject","Ders adı"],["number","Soru numarası"]]){
        const wrap=document.createElement("label"),input=document.createElement("input");wrap.className="pdf-field";wrap.textContent=label;input.value=b[key];
        input.oninput=()=>{b[key]=input.value;if(key==="number")b.guessed=false;paint();};wrap.append(input);fields.append(wrap);
      }
      const note=document.createElement("p");note.textContent=[b.guessed?"Numara tahmin edildi.":"",...b.flags].filter(Boolean).join(" ");fields.append(note);
      fields.append(button("Kutuyu sil",()=>{state.boxes.splice(selected,1);selected=Math.min(selected,state.boxes.length-1);paint();edit();}));
    }
    function paint(){
      stage.querySelectorAll(".cut-box").forEach(e=>e.remove());
      state.boxes.forEach((b,i)=>{
        const el=document.createElement("button"),label=document.createElement("span"),handle=document.createElement("i");el.type="button";el.className="cut-box";el.dataset.index=i;el.setAttribute("aria-pressed",String(i===selected));
        label.textContent=b.subject+" · "+b.number+(b.guessed?" (?)":"")+(b.flags.length?" ⚑":"");el.style.cssText=`left:${100*b.x}%;top:${100*b.y}%;width:${100*b.w}%;height:${100*b.h}%`;
        handle.dataset.resize="true";el.append(label,handle);el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selected=i;paint();edit();}};stage.append(el);
      });
    }
    let drag;
    const point=e=>{const rect=stage.getBoundingClientRect();return {x:clamp((e.clientX-rect.left)/rect.width,0,1),y:clamp((e.clientY-rect.top)/rect.height,0,1)};};
    stage.onpointerdown=e=>{
      const target=e.target.closest(".cut-box"),p=point(e);if(!drawing&&!target)return;
      e.preventDefault();stage.setPointerCapture(e.pointerId);
      const kind=drawing?"draw":e.target.dataset.resize?"resize":"move";
      if(drawing){state.boxes.push({...p,w:.01,h:.01,subject:state.boxes[selected]?.subject||"Belirsiz",number:String(state.boxes.length+1),guessed:true,flags:[]});selected=state.boxes.length-1;drawing=false;draw.setAttribute("aria-pressed","false");stage.dataset.draw="false";}
      else selected=Number(target.dataset.index);
      drag={kind,p,initial:{...state.boxes[selected]}};paint();edit();
    };
    stage.onpointermove=e=>{
      if(!drag)return;const p=point(e),{initial:b,kind}=drag,dx=p.x-drag.p.x,dy=p.y-drag.p.y,box=state.boxes[selected];
      if(kind==="move"){box.x=clamp(b.x+dx,0,1-b.w);box.y=clamp(b.y+dy,0,1-b.h);}
      else if(kind==="resize"){box.w=clamp(b.w+dx,.01,1-b.x);box.h=clamp(b.h+dy,.01,1-b.y);}
      else {box.x=Math.min(drag.p.x,p.x,.99);box.y=Math.min(drag.p.y,p.y,.99);box.w=clamp(Math.abs(dx),.01,1-box.x);box.h=clamp(Math.abs(dy),.01,1-box.y);}
      paint();
    };
    stage.onpointerup=stage.onpointercancel=()=>{drag=null;};paint();edit();
  }
  async function exportZip(){
    const id=session,zip=new JSZip(),used=new Set();
    if(!pages.some(p=>p.boxes.length))throw Error("En az bir soru kutusu çizin.");
    for(const [i,p] of pages.entries()){
      alive(id);status(`Görseller hazırlanıyor · ${i+1}/${pages.length}`);
      const page=i===pageIndex?currentCanvas:await raster(doc,i+1,p.angle);
      for(const b of p.boxes){
        if(!b.subject.trim()||!b.number.trim())throw Error(`Sayfa ${i+1} için ders ve soru numarasını girin.`);
        const crop=document.createElement("canvas");crop.width=Math.max(1,Math.round(page.width*b.w));crop.height=Math.max(1,Math.round(page.height*b.h));
        crop.getContext("2d").drawImage(page,b.x*page.width,b.y*page.height,b.w*page.width,b.h*page.height,0,0,crop.width,crop.height);
        const blob=await new Promise(resolve=>crop.toBlob(resolve,"image/png"));
        zip.file(zipPath(b.subject,b.number,used),await blob.arrayBuffer());crop.width=crop.height=0;
      }
    }
    const blob=await zip.generateAsync({type:"blob"});alive(id);download(blob,sourceName.replace(/\.pdf$/i,"")+"-sorular.zip");
  }
  return {clear,scan};
}
