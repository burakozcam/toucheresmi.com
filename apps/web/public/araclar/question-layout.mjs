const normalize=text=>text.toLocaleUpperCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const subjects=[["TURKCE","Türkçe"],["MATEMATIK","Matematik"],["FEN(?: BILIMLERI)?","Fen"],["SOSYAL(?: BILGILER)?","Sosyal"],["INGILIZCE","İngilizce"],["DIN KULTURU","Din Kültürü"],["INKILAP","İnkılap"],["FIZIK","Fizik"],["KIMYA","Kimya"],["BIYOLOJI","Biyoloji"],["EDEBIYAT","Edebiyat"],["TARIH","Tarih"],["COGRAFYA","Coğrafya"]];
export const subjectOf=text=>subjects.find(([pattern])=>new RegExp("^(?:[0-9. ]*SINIF\\s+)?"+pattern+"(?:\\s|$)").test(normalize(text.trim()))&&text.length<68)?.[1];
export const numberOf=text=>text.match(/^\s*(?:Soru\s+)?(\d{1,3})\s*[.)-](?=\s|\p{L}|$)/iu)?.[1];
export function recognitionScore(lines){
  return lines.reduce((score,l)=>score+(subjectOf(l.text)?45:0)+(numberOf(l.text)?30:0)+Math.min(8,(l.text.match(/\p{L}{3,}/gu)||[]).length)*(l.confidence??80)/100,0);
}
// Sample ink across the page to locate the actual inter-column gap, including graphics.
function inkGrid(canvas){
  const small=document.createElement("canvas");small.width=240;small.height=Math.max(32,Math.round(240*canvas.height/canvas.width));
  const ctx=small.getContext("2d",{willReadFrequently:true});ctx.drawImage(canvas,0,0,small.width,small.height);
  const {data}=ctx.getImageData(0,0,small.width,small.height);
  return {w:small.width,h:small.height,dark:(x,y)=>{const i=4*(y*small.width+x);return Math.min(data[i],data[i+1],data[i+2])<180;}};
}
function gutter(grid,left,right){
  let best=(left+right)/2,score=Infinity;
  for(let x=Math.floor(left*grid.w)+1;x<right*grid.w-1;x++){
    let ink=0;for(let y=Math.floor(grid.h*.09);y<grid.h*.96;y++)for(let dx=-1;dx<=1;dx++)ink+=grid.dark(x+dx,y)?1:0;
    const cost=ink+Math.abs(x/grid.w-(left+right)/2);
    if(cost<score){score=cost;best=x/grid.w;}
  }
  return best;
}
function inkBounds(grid,x,y,right,bottom){
  let x0=grid.w,y0=grid.h,x1=-1,y1=-1;
  for(let j=Math.ceil(y*grid.h);j<bottom*grid.h&&j<grid.h;j++){
    for(let i=Math.ceil(x*grid.w);i<right*grid.w&&i<grid.w;i++){
      if(!grid.dark(i,j))continue;
      x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j);
    }
  }
  if(x1<x0)return null;
  const left=Math.max(x,(x0-2)/grid.w),top=Math.max(y,(y0-2)/grid.h);
  return {x:left,y:top,w:Math.min(right,(x1+3)/grid.w)-left,h:Math.min(bottom,(y1+3)/grid.h)-top};
}
export function suggest(canvas,lines,previousSubject,nextNumber){
  const grid=inkGrid(canvas), headings=lines.filter(l=>subjectOf(l.text)).sort((a,b)=>a.y-b.y);
  const anchors=lines.filter(l=>numberOf(l.text));
  const left=anchors.filter(l=>l.x<.34),right=anchors.filter(l=>l.x>.4&&l.x<.78);
  const split=left.length&&right.length?gutter(grid,Math.max(.30,Math.min(...right.map(l=>l.x))-.12),Math.min(...right.map(l=>l.x))):null;
  const columns=split?[{x:0,end:split},{x:split,end:1}]:[{x:0,end:1}];
  const boxes=[];let subject=previousSubject;
  for(const col of columns){
    const inColumn=l=>l.x>=col.x-.005&&l.x<col.end-.005;
    const candidates=anchors.filter(inColumn).sort((a,b)=>a.y-b.y);
    const edge=candidates.length?Math.min(...candidates.map(l=>l.x)):col.x;
    const ordered=candidates.filter(l=>l.x-edge<.09);
    if(!ordered.length&&split)continue;
    const entries=ordered.length?ordered:[{x:0,y:0,text:"",confidence:0}];
    for(const [i,l] of entries.entries()){
      const number=numberOf(l.text),next=entries[i+1],flags=[];
      const heading=number?headings.filter(h=>h.y<=l.y+.005&&(inColumn(h)||h.y<.12)).at(-1):headings[0];
      subject=heading?subjectOf(heading.text):subject;
      const finalHeading=number&&anchors.length>1&&headings.find(h=>inColumn(h)&&h.y>l.y+.025&&(!next||h.y<next.y));
      const y=anchors.length===1||!number?0:Math.max(0,l.y-.009),bottom=Math.min(1,(finalHeading||{}).y??1,next?next.y-.009:1);
      const related=lines.filter(t=>inColumn(t)&&t.y>=y&&t.y<bottom);
      const bounds=inkBounds(grid,col.x,y,col.end,bottom);
      const prelude=i===0&&number&&entries.length>1&&l.y>.18&&inkBounds(grid,col.x,Math.min(l.y,(heading?.y??0)+(heading?.h??0)+.02),col.end,y-.015);
      if(prelude||lines.some(t=>/(?:ortak|aşağıdaki (?:met|parça|görsel)|\d+\s*[-–]\s*\d+.{0,18}soru)/iu.test(t.text)&&inColumn(t)&&(t.y<=bottom&&t.y>=y-.18)))flags.push("Ortak metin veya görseli kontrol edin.");
      if(!next&&((bounds&&bounds.y+bounds.h>.96)||related.some(t=>t.y+t.h>.93||/devam/i.test(t.text))))flags.push("Soru sonraki sayfaya taşabilir.");
      if(!number||l.confidence<65||!subject||candidates.length!==ordered.length)flags.push("Sınırı ve okunan alanları kontrol edin.");
      const rect=anchors.length>1&&bounds?bounds:{x:col.x,y,w:col.end-col.x,h:Math.max(.01,bottom-y)};
      boxes.push({...rect,subject:subject||"Belirsiz",number:number||String(nextNumber(subject||"Belirsiz")),guessed:!number,flags});
    }
  }
  return boxes;
}
export function zipPath(subject,number,used){
  const slug=value=>normalize(value).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  const folder=slug(subject)||"belirsiz",base=folder+"/"+folder+"_"+(slug(number)||"soru");
  let path=base+".png",n=2;while(used.has(path))path=base+"_"+n++ +".png";used.add(path);return path;
}
