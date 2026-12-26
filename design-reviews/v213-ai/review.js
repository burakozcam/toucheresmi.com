import {LightForm} from './light-form.js';
const concepts=[
 {id:'gelgit',name:'Gelgit',index:'01 / AKIŞKAN ZAR',description:'Birbirinin içinden geçen saydam ışık zarları. İç akış, biçimin sınırlarını da sürekli yeniden kurar.',notes:['Katlanan ışık','Asimetrik sınır','Soğuk inci']},
 {id:'ipek',name:'İpek',index:'02 / IŞIK ÖRGÜSÜ',description:'Derinlikte iç içe geçen üç ışık şeridi. Açılan, bükülen ve yeniden birleşen bir akış; sabit bir kabuğu yok.',notes:['İç içe şeritler','Açık merkez','İnci ve şafak']},
 {id:'nefes',name:'Nefes',index:'03 / YAŞAYAN BİÇİM',description:'Birbirine karışan sıvı ışık hacimleri. Dış çizgisi nefes alır gibi genişler, iç katmanları farklı yönlerde akar.',notes:['Birleşen hacimler','Değişen siluet','Su yeşili ve gümüş']}
];
const canvas=document.querySelector('#light-form'),error=document.querySelector('#graphics-error'),motion=matchMedia('(prefers-reduced-motion: reduce)');
let form,selected=0,theme='dark',paused=motion.matches,override=false;
function showError(message){error.textContent=message;error.hidden=!message}
function updateInfo(){if(!form)return;const s=form.stats();document.querySelector('#render-info').textContent=`WebGL 2 · ${s.width} × ${s.height} px · ${s.layers} ışık katmanı · tek fragment geçişi · Tek çizim alanı`}
function choose(index){selected=index;const concept=concepts[index];document.querySelectorAll('[data-concept]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.concept)===index)));document.querySelector('#concept-index').textContent=concept.index;document.querySelector('#concept-title').textContent=concept.name;document.querySelector('#concept-description').textContent=concept.description;document.querySelector('#concept-notes').replaceChildren(...concept.notes.map(text=>{const el=document.createElement('span');el.textContent=text;return el}));canvas.setAttribute('aria-label',concept.name+' hareketli ışık formu');const next=concepts[(index+1)%3],link=document.querySelector('#next-concept');link.textContent='Sonraki konsept: '+next.name+' →';link.href='#'+next.id;form?.setConcept(index);history.replaceState(null,'','#'+concept.id);updateInfo()}
function setMotion(){form?.setRunning(!paused);const button=document.querySelector('#motion');button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Hareketi sürdür':'Hareketi duraklat'}
try{form=new LightForm(canvas,showError);setMotion();const initial=concepts.findIndex(c=>c.id===location.hash.slice(1));choose(initial<0?0:initial)}catch(e){showError(e.message);document.querySelector('#motion').disabled=true;document.querySelector('#quality').disabled=true}
document.querySelectorAll('[data-concept]').forEach(button=>button.addEventListener('click',()=>choose(Number(button.dataset.concept))));
document.querySelector('#next-concept').addEventListener('click',e=>{e.preventDefault();choose((selected+1)%3)});
document.querySelector('#theme').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;form?.setTheme(theme==='light');const label=theme==='dark'?'Açık temaya geç':'Koyu temaya geç';const button=document.querySelector('#theme');button.setAttribute('aria-label',label);button.textContent=theme==='dark'?'Açık tema ↗':'Koyu tema ↗'});
document.querySelector('#motion').addEventListener('click',()=>{override=true;paused=!paused;setMotion()});
document.querySelector('#quality').addEventListener('click',e=>{const high=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(high));form?.setQuality(high);updateInfo()});
motion.addEventListener('change',()=>{if(!override){paused=motion.matches;setMotion()}});
window.addEventListener('pagehide',()=>form?.dispose(),{once:true});
window.addEventListener('resize',updateInfo);
// Inspection API contains only renderer metrics; never a microphone or user payload.
window.designReview={stats:()=>form?.stats(),choose};
