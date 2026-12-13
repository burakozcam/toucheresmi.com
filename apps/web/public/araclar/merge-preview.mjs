export function mergeControls(host, getFiles, refresh) {
  let generation=0, observer, documents=[], open=false;
  const directions={name:1,date:-1};
  const collator=new Intl.Collator("tr",{numeric:true,sensitivity:"base"});
  const controls=document.createElement("div"), grid=document.createElement("div");
  controls.className="pdf-extra-actions";grid.className="merge-thumbnails";
  function button(){const b=document.createElement("button");b.type="button";controls.append(b);return b;}
  const name=button(),date=button(),toggle=button();
  function labels(){
    name.textContent="Dosya adı · "+(directions.name===1?"A–Z":"Z–A");
    date.textContent="Değişiklik tarihi · "+(directions.date===-1?"Yeni → eski":"Eski → yeni");
    toggle.textContent=open?"Yalnız ilk sayfalar":"Tüm sayfaları önizle";
    toggle.setAttribute("aria-expanded",String(open));
  }
  for(const [key,b] of [["name",name],["date",date]])b.onclick=()=>{
    getFiles().sort((a,b)=>directions[key]*(key==="name"?collator.compare(a.name,b.name):a.lastModified-b.lastModified));
    directions[key]*=-1;refresh();
  };
  toggle.onclick=()=>{open=!open;refresh();};
  function clear(){generation++;observer?.disconnect();for(const doc of documents)void doc.destroy();documents=[];grid.replaceChildren();}
  async function render(active){
    clear();host.hidden=!active||!getFiles().length;
    if(!active){open=false;directions.name=1;directions.date=-1;}
    labels();grid.hidden=false;
    if(!active)return;
    let totalPages=0;
    const version=generation;
    observer=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries){
      const canvas=target.querySelector("canvas");
      if(!isIntersecting){target._task?.cancel();target._pass++;canvas.width=canvas.height=0;continue;}
      const pass=++target._pass;
      (async()=>{
        const page=await target._doc.getPage(target._number);
        if(version!==generation||pass!==target._pass)return;
        const viewport=page.getViewport({scale:196/page.getViewport({scale:1}).width});
        canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        target._task=page.render({canvasContext:canvas.getContext("2d"),viewport});await target._task.promise;
      })().catch(e=>{if(version===generation&&pass===target._pass&&e.name!=="RenderingCancelledException")target.append("Küçük resim okunamadı.");});
    }},{root:grid,rootMargin:"150px"});
    for(const file of [...getFiles()]){
      try{
        const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
        if(version!==generation){await doc.destroy();return;}
        documents.push(doc);totalPages+=doc.numPages;
        for(let i=1;i<=(open?doc.numPages:1);i++){
          const tile=document.createElement("figure"),label=document.createElement("figcaption"),canvas=document.createElement("canvas");
          label.textContent=file.name+" · Sayfa "+i;tile.append(label,canvas);tile._doc=doc;tile._number=i;tile._pass=0;
          grid.append(tile);observer.observe(tile);
        }
      }catch{if(version===generation){const note=document.createElement("p");note.textContent=file.name+" önizlenemedi.";grid.append(note);}}
    }
    if(version===generation){const stats=document.getElementById('file-summary');if(stats)stats.textContent=getFiles().length+' dosya · '+totalPages+' sayfa · '+(getFiles().reduce((n,f)=>n+f.size,0)/1024).toLocaleString('tr-TR',{maximumFractionDigits:1})+' KB';}
  }
  host.append(controls,grid);return render;
}
