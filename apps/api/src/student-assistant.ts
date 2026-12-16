import type {Insights,StudentExam} from './student-insights';
import {studentAssistantExamples,studentAssistantQuestions,availableAssistantQuestion} from './student-assistant-questions';
export const normalizeTurkish=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
export const intentPhrases={
 assignment:['bana sinav atanmis mi','hangi sinavim kaldi','sinav kac dakika','suresiz girebilir miyim','sinavlarim'],
 status:['sinavim teslim edildi mi','sonucum aciklandi mi','sinav teslim durumu','sonuc yayimlandi mi'],
 files:['bana pdf atilmis mi','dosyalarimi goster','pdf dosyalarim'],
 study:['calisma onerisi al','hangi konulari tekrar etmeliyim','hangi konudan baslamaliyim','bugun ne calisayim','nereden baslamaliyim','hangi konuyu unutuyorum','nerede ilerledim','matematik nasil gidiyor'],
 thanks:['tesekkurler','sag ol','tesekkur ederim'],
 farewell:['gorusuruz','hosca kal','iyi geceler'],
 wellbeing:['nasilsin','naber','ne haber'],
 totals:['kac dogru yanlis ve bosum var','tum derslerin netini goster'],
 improved:['en cok gelisen ders','en cok hangi derste gelistim','en cok ilerledigim ders'],
 latest:['son sinavimi goster','son sinavim kac geldi','en son denemede ne yaptim','son sonucumu goster','en son neye girdim','bir onceki denemem hangisiydi','son sinavim','en son deneme','sonucum ne','son sinavim hangisi','hangi sinava girdim','en yeni sonuc','son denemem hangisi'],
 score:['son notum ne','son sinav notum ne','son denemede kac puan yaptim','kac aldim','puanim kac','kac puan','notum ne','sinav puani','puanimi soyle','son sinavdan kac aldim'],
 highest:['en yuksek notum kac','en yuksek puan','puan rekorum','en iyi puanim','rekorum kac','en basarili sinavim','tavan puanim','maksimum puan'],
 lowest:['en az hangi sinavda puan aldim','en dusuk puan','en kotu puanim','minimum puan','taban puanim','en zayif sinavim','dusuk notum','en az kac aldim'],
 net:['netim kac','kac net','net sayisi','toplam net','netlerim nasil','netimi goster','net sonucum'],
 wrong:['kac yanlis','yanlisim kac','yanlis sayisi','hata sayim','yanlislarim ne','hatam kac','yanlisimi goster'],
 blank:['kac bos','bos sayisi','bosum kac','bos biraktim','isaretlemedim','bos sorularim','boslarimi goster'],
 correct:['kac dogru','dogrum kac','dogru sayisi','dogru cevaplarim','dogrularimi goster','dogru sonucum','dogru isaretim'],
 compare:['karsilastir','ikisi arasinda','oncekiyle fark','ne kadar degisti','iki sinavi kiyasla','son iki sinav','ikisini kiyasla'],
 bestLesson:['en basarili ders','en iyi dersim','hangi derste iyiyim','guclu dersim','en yuksek ders','ders basarim','iyi oldugum ders'],
 decline:['hangi derste geriledim','dususten bahset','net dususu','gerileme var mi','kotu gidiyor mu','hangi ders dustu','dusuk performans'],
 outcomes:['konu eksiklerimi goster','tekrar eden konu eksiklerim','kazanimlar','hangi kazanim','konularda zorlaniyorum','konu eksigim','tekrar alanlari','hangi konuda zor','ogrenme acigim'],
 analysis:['analizim','gelisimim','gelisim grafigi','erken uyari','nasil gidiyorum','calisma onerisi','performans analizi'],
 results:['sonuclarim nerede','sinav sonuclarimi goster','tum sonuclar','karnelerim nerede','sinav listem','sonuclarimi ac','denemelerim'],
 report:['son karnemi ac','gecen sinavin karnesini indir','karnemi goster','karneyi ac','karnemi indir','pdf indir','o sinavin karnesi','karne baglantisi','raporumu goster'],
 announcements:['duyurular','yeni duyuru','haber var mi','duyuru merkezi','guncel duyuru','duyurulari goster','ne duyuruldu'],
 help:['sana ne sorabilirim','yardim','neler sorabilirim','ne yapabilirsin','nasil kullanirim','ornek soru','komutlar','sana ne sorayim'],
 greeting:['merhaba','selam','gunaydin','iyi aksamlar','iyi gunler','selamlar','merhabalar'],
 videos:['yanlislarimin videolarini goster','video var mi','konu videolari','videolari ac','video goster','videoyu izleyeyim'],
 weather:['hava nasil','bugun hava','yarin hava','hava durumu','yagmur var mi','sisme alayim mi','disarisi soguk'],
 ranking:['sinifimda kacinc','kurum siralamam','genel siralamam','kac kisi katildi'],
 mostWrong:['en cok hangi derste yanlisim var'],
 repeatOutcomes:['tekrar eden yanlis kazanimi','hangi kazanimlarda tekrar eden yanlis'],
 follow:['bunu daha kisa anlat','ilk yapacagim seyi']
} as const;
export type Intent=keyof typeof intentPhrases;
export type AssistantContext={intent?:Intent;examId?:string;lesson?:string;outcome?:string};
const typo:Record<string,string>={matamatik:'matematik',matematikte:'matematik',turkceye:'turkce',turkcede:'turkce',yanlislar:'yanlis',yanls:'yanlis',yanlsim:'yanlisim',matamatikte:'matematik',matamatikten:'matematik',sinaw:'sinav',karsilastirma:'karsilastir',karsilastirirmisin:'karsilastir',kazanmlar:'kazanimlar',puanm:'puanim',mat:'matematik',tr:'turkce',fkb:'fen'};
const aliases:Record<string,string[]>={turkce:['turkce','turk','edebiyat'],matematik:['matematik','mat'],fen:['fen','fizik','kimya','biyoloji'],sosyal:['sosyal','inkilap','tarih','cografya'],din:['din','dkab'],ingilizce:['ingilizce','ing','yabanci dil']};
export function recognize(message:string,lessons:string[],context:AssistantContext={}){
 const raw=normalizeTurkish(message),text=raw.split(' ').map(w=>typo[w]??w).join(' ');
 const requested=Object.entries(aliases).find(([,words])=>words.some(w=>new RegExp(`\\b${w}(?:de|da|te|ta|ten|den|im|um)?\\b`).test(text)))?.[0];
 const lesson=lessons.find(l=>{const n=normalizeTurkish(l);return text.includes(n)||Object.entries(aliases).some(([key,words])=>n.includes(key)&&words.some(w=>new RegExp(`\\b${w}(?:de|da|te|ta|ten|den|im|um)?\\b`).test(text)));})??(requested?requested.toLocaleUpperCase('tr-TR'):undefined);
 let intent:Intent|undefined;let best=0;
 for(const [key,phrases]of Object.entries(intentPhrases))for(const phrase of phrases){const tokens=phrase.split(' '),score=text.includes(phrase)?100+tokens.length:tokens.length>1&&tokens.every(w=>text.split(' ').some(t=>t===w||w.length>3&&t.startsWith(w)))?tokens.length:0;if(score>best){best=score;intent=key as Intent;}}
 const curated=studentAssistantQuestions.find(q=>normalizeTurkish(q.text.replace(/[.!?]$/,''))===raw);
 if(curated){intent=curated.intent;best=200;}
 // Productive grammar complements the curated examples, including Turkish suffixes.
 if(best<100){if(/\b(yanlis|hata)/.test(text))intent='wrong';else if(/\bbos/.test(text))intent='blank';else if(/\bdogru/.test(text))intent='correct';else if(/\bnet/.test(text))intent='net';
 else if(/karsilastir|kiyasla/.test(text))intent='compare';else if(/karne|\bpdf\b/.test(text))intent='report';else if(/kazanim|zorlan|konu eksig/.test(text))intent='outcomes';
 else if(/en yuksek|rekor/.test(text))intent='highest';else if(/en dusuk/.test(text))intent='lowest';else if(/puan|kac aldim/.test(text))intent='score';
 }
 if(/kac dogru.*yanlis.*bos|tum ders.*net/.test(text))intent='totals';
 if(/en cok.*konu|konuda.*yanlis/.test(text))intent='outcomes';
 if(/en az hangi sinav.*puan/.test(text))intent='lowest';
 if(/son iki|gecen sinava gore|ne kadar degisti/.test(text))intent='compare';
 if(/bana.*pdf|dosyalar/.test(text))intent='files';
 if(/teslim.*mi|sonucum aciklandi/.test(text))intent='status';
 if(/atanmis|sinavim kaldi|kac dakika|suresiz/.test(text))intent='assignment';
 if(/bugun ne calis|nereden basla|hangi konudan basla|unutuyor|nerede ilerle|nasil gidiyor\b/.test(text))intent='study';
 if(curated)intent=curated.intent;
 // A video request can also contain 'son sınavım'; the action determines the intent.
 if(!curated&&/\bvideo[a-z]*/.test(text))intent='videos';
 if(/^(bugun ne calisayim|hangi konulari tekrar etmeliyim|hangi konudan baslamaliyim|calisma onerisi al)$/.test(raw))intent='study';
 const previous=!['compare','improved'].includes(intent??'')&&/gecen|onceki/.test(text),follow=!!lesson||previous||/^(peki|o sinav|ikisi)/.test(text);
 const needsContext=!!curated?.followUp&&!context.intent&&!['latest','weather'].includes(intent??'');
 if(needsContext)intent='follow';
 const resolvedIntent=intent==='follow'?context.intent:intent??(follow?context.intent??'net':undefined);
 return{explicitLesson:!!lesson,intent:resolvedIntent??intent,lesson:lesson??(follow||intent&&['net','wrong','blank','correct','score','report','compare','videos'].includes(intent)?context.lesson:undefined),previous,needsContext,followUp:curated?.followUp??false};
}
export function assistantReply(message:string,insights:Insights,context:AssistantContext={},announcements:{id:string;title:string;summary:string}[]=[],activity:{exams?:any[];files?:any[]}={}){
 const lessons=[...new Set(insights.exams.flatMap(e=>e.lessons.map(l=>l.lesson)))],parsed=recognize(message,lessons,context),intent=parsed.intent;
 const explicitLatest=/\bson\b|en son|en yeni/.test(normalizeTurkish(message))&&!/onceki|gecen/.test(normalizeTurkish(message));
 if((explicitLatest||['report','latest','highest','lowest','bestLesson'].includes(intent??''))&&!parsed.explicitLesson)parsed.lesson=undefined;
 let exam=parsed.previous?insights.exams[1]:insights.exams.find(e=>e.id===context.examId)??insights.exams[0];if((intent==='latest'||explicitLatest)&&!parsed.previous)exam=insights.exams[0];
 const named=insights.exams.filter(e=>normalizeTurkish(message).includes(normalizeTurkish(e.name)));if(named.length===1)exam=named[0];
 const actions:{kind:'report'|'results'|'analysis'|'exams'|'files';id?:string;label:string}[]=[],table:{label:string;value:string}[]=[];let text='';
 const f=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:2});
 const raw=normalizeTurkish(message),suggestions:string[]=[];
 const outcomeSource=(explicitLatest||parsed.previous||named.length||/o sinav/.test(raw))&&exam?exam.outcomes.map(o=>({...o,evidence:`${exam!.name} sınavındaki ${o.questions} ilgili soru`})):insights.outcomes;
 const topic=outcomeSource.filter(o=>{const n=normalizeTurkish(o.name);return n.length>3&&(raw.includes(n)||n.split(' ').every(w=>w.length<3||raw.split(' ').some(v=>v.startsWith(w))));});
 const contextOutcome=topic[0]?.name??(['outcomes','study'].includes(intent??'')?outcomeSource.filter(o=>o.wrong>0).sort((a,b)=>b.wrong-a.wrong)[0]?.name:context.outcome);
 const next:AssistantContext={intent,examId:exam?.id,lesson:parsed.lesson??(explicitLatest?undefined:context.lesson),...(contextOutcome?{outcome:contextOutcome}:{})};
 if(/\bnutum\b/.test(raw)){text='Şunu mu demek istedin?';suggestions.push('Son notum ne?','Son sınavım hangisi?');}
 else if(intent==='wellbeing')text='İyiyim, teşekkür ederim! Sonuçlarını incelemeye hazırım. Sen nasılsın?';
 else if(intent==='thanks')text='Rica ederim! Çalışmalarında kolay gelsin.';
 else if(intent==='farewell')text='Görüşürüz! İyi çalışmalar.';
 else if(intent==='assignment'||intent==='status'){
  const rows=(activity.exams??[]).filter(a=>intent==='status'||!a.submittedAt),named=rows.filter(a=>raw.includes(normalizeTurkish(a.exam.name))),chosen=named.length?named:rows;
  if(chosen.length>1&&/bu sinav|kac dakika|suresiz|teslim|aciklandi/.test(raw)){text='Hangi sınavı kastediyorsun?';suggestions.push(...chosen.slice(0,3).map(a=>`${a.exam.name} ${intent==='status'?'sonucu açıklandı mı?':'kaç dakika?'}`));}
  else text=chosen.length?chosen.map(a=>`${a.exam.name}: ${a.result?.studentPublished?'Sonucun yayımlandı.':a.submittedAt?'Teslim edildi, değerlendiriliyor.':a.endsAt&&+new Date(a.endsAt)<=Date.now()?'Süren doldu; son kaydedilen cevapların değerlendirmeyi bekliyor.':a.startedAt?'Başladın, devam ediyor.':'Sana atandı.'} ${a.exam.allowTimed?a.exam.durationMinutes+' dakika. ':''}${a.exam.allowUntimed?'Süresiz girişe izin var.':'Süresiz girişe izin yok.'}`).join('\n'):'Sana açık eşleşen sınav ataması bulunmuyor.';
  actions.push({kind:intent==='status'?'results':'exams',label:intent==='status'?'Sonuçlarım':'Sınavlarım'});
 }
 else if(intent==='files'){text=(activity.files??[]).length?`${activity.files!.length} PDF sana açık: ${activity.files!.map(f=>f.file.name).join(', ')}.`:'Şu anda sana açılmış PDF bulunmuyor.';actions.push({kind:'files',label:'Dosyalarım'});}
 else if(topic.length&&intent!=='compare'&&intent!=='report'){text=topic.slice(0,2).map(o=>`${o.lesson} / ${o.name}: ${o.questions} ilgili soru, ${o.wrong} yanlış, ${o.blank} boş. ${o.evidence}.`).join('\n');}
 else if(intent==='study'){
  const supported=(exam?.outcomes??[]).filter(o=>(!parsed.lesson||o.lesson===parsed.lesson)&&o.wrong>0).sort((a,b)=>b.wrong-a.wrong).slice(0,3);
  text=supported.length?[...new Set(supported.map(o=>o.lesson))].map(lesson=>lesson+"\n"+supported.filter(o=>o.lesson===lesson).map(o=>{
    const numbers=(exam?.wrongQuestions??[]).filter(q=>q.lesson===o.lesson&&(q.code===o.code||q.outcome===o.name)).map(q=>q.number);
    return `• ${o.name}: ${o.wrong} yanlış${numbers.length?` · ${numbers.join(', ')}. soru`:''}. İlk adım: kısa konu tekrarı, ardından birkaç alıştırma.`;
  }).join("\n")).join("\n\n"):insights.exams.length?'Yayımlanmış sınavlarında yanlış kazanım kaydı yok. Bu verilerden özel bir konu önerisi çıkarmıyorum.':'Öneri verebilmem için sana bağlı yayımlanmış sonuç gerekli.';
  if(/unut/.test(raw))text+=' Bu verilerden öğrenme veya unutma teşhisi çıkaramam.';
  if(supported.length)suggestions.push('Yanlışlarımın videolarını göster');
  actions.push({kind:'analysis',label:'Analizim'});
 }
 else if(intent==='follow'&&parsed.needsContext)text='Hangi sınavı, dersi veya konuyu kastediyorsun?';
 else if(!intent||intent==='help'||intent==='greeting')text=intent==='greeting'?'Merhaba! Yayımlanmış sonuçlarını birlikte inceleyebiliriz. “Son sınavdan kaç aldım?” veya “Analizim” diye sorabilirsin.':'Son sınavını, netlerini, doğru/yanlış/boş sayılarını, kazanımlarını ve duyurularını inceleyebilir; çalışma önerisi ve video eşleşmeleri isteyebilirsin.';
 else if(intent==='announcements')text=announcements.length?announcements.map(a=>`${a.title}: ${a.summary}`).join('\n'):'Şu anda sana açık güncel duyuru yok.';
 else if(intent==='results'){text='Yayımlanmış ve sana bağlanmış sonuçlar aşağıdaki listede.';actions.push({kind:'results',label:'Sınavlarım'});}
 else if(intent==='ranking')text='Bu oturumdaki kişisel yayımlanmış sonuçlarda sıralama veya katılımcı sayısı verisi yok; sayı tahmin etmiyorum.';
 else if(intent==='weather')text='Hava tahmini için girişte seçilen il ve ilçe bilgisi kullanılacak. Tahmin şu anda alınamıyorsa bunu ayrıca belirtirim.';
 else if(!exam)text='Bu soru için erişime açık yayımlanmış sınav verisi yok.';
 else if(parsed.lesson&&!exam.lessons.some(l=>l.lesson===parsed.lesson))text='Bu derse ait yayımlanmış sonuç verisi bulunmuyor.';
 else if(intent==='analysis'||intent==='outcomes'){const candidates=outcomeSource.filter(o=>(!parsed.lesson||o.lesson===parsed.lesson)&&o.wrong>0).sort((a,b)=>Number(insights.outcomes.find(o=>o.code===b.code&&o.lesson===b.lesson)?.status==='repeat')-Number(insights.outcomes.find(o=>o.code===a.code&&o.lesson===a.lesson)?.status==='repeat')||b.wrong-a.wrong);text=intent==='outcomes'?candidates.length?candidates.slice(0,3).map(o=>`${o.lesson} / ${o.name}: ${o.evidence}, ${o.wrong} yanlış`).join('\n'):'Yayımlanmış sınavlarında yanlış kazanım kaydı yok.':outcomeSource.length?candidates.slice(0,2).map(o=>`${o.lesson} / ${o.name}: ${o.evidence}, ${o.wrong} yanlış; kısa konu tekrarı ve birkaç alıştırmayla başlayabilirsin.`).join('\n')||'Yayımlanmış sınavlarında tekrar edilecek yanlış kazanım kaydı yok.':'Kazanım bilgisi bulunmuyor.';actions.push({kind:'analysis',label:'Analizimi aç'});}
 else if(intent==='mostWrong'){const row=exam.lessons.filter(l=>!l.missing).sort((a,b)=>b.wrong-a.wrong)[0];text=row?`${exam.name}: yanlış sayısı en yüksek dersin ${row.lesson} (${f(row.wrong)} yanlış).`:'Karşılaştırılabilir ders sonucu yok.';}
 else if(intent==='totals'){if(/kac soru/.test(raw))text=`${exam.name}: ${exam.questionCount} değerlendirilen soru.`;else{ text=exam.name;const rows=/tum ders|ders ders/.test(raw)?exam.lessons:parsed.lesson?exam.lessons.filter(l=>l.lesson===parsed.lesson):[exam];for(const row of rows)table.push({label:'lesson' in row?row.lesson:'Toplam',value:`${f(row.correct)} doğru · ${f(row.wrong)} yanlış · ${f(row.blank)} boş · ${row.net===null?'—':f(row.net)} net`});}}
 else if(intent==='compare'){
  const pair=raw.includes('ilk ve son')?[insights.exams.at(-1),insights.exams[0]]:insights.exams.slice(0,2),metric=raw.includes('puan')?'score':raw.includes('bos')?'blank':'net';
  if(pair.length<2||!pair[0]||!pair[1])text='Karşılaştırma için iki yayımlanmış sınav gerekir.';
  else if(pair[0].scale!==pair[1].scale)text=insights.comparisonNote;
  else{
   const values=pair.map(e=>{const row=parsed.lesson?e!.lessons.find(l=>l.lesson===parsed.lesson):e;if(!row||'missing'in row&&row.missing)return null;if(metric==='score')return 'score'in row?row.score:null;return metric==='blank'?row.blank:row.net;});
   if(values.some(value=>value===null))text=metric==='score'?'Puan karşılaştırması yapılamıyor; sınavlardan birinde puan hesaplanmamış.':'Karşılaştırılabilir ders verisi eksik.';
   else{text='Aynı ölçme içeriği ve kuralları olan sonuçlar; çalışma koşulları da sonucu etkileyebilir.';for(const [i,e]of pair.entries())table.push({label:e!.name,value:`${f(values[i]!)} ${metric==='score'?'puan':metric==='blank'?'boş':'net'}`});table.push({label:'Fark (yeni − önceki)',value:f(values[1]!-values[0]!)+' '+(metric==='score'?'puan':metric==='blank'?'boş':'net')});}
  }
 }
 else if(intent==='decline'){const [latest,previous]=insights.exams;if(!previous)text='Derslerde gerileme olup olmadığını değerlendirmek için iki yayımlanmış sınav gerekir.';else if(latest.scale!==previous.scale)text=insights.comparisonNote;else{const decreases=latest.lessons.flatMap(row=>{const before=previous.lessons.find(item=>item.lesson===row.lesson);return before&&!row.missing&&!before.missing&&row.net!==null&&before.net!==null&&row.net<before.net?[{lesson:row.lesson,delta:row.net-before.net}]:[];});text=decreases.length?decreases.map(row=>`${row.lesson}: aynı içerik ve kurallardaki ölçümlerde ${f(Math.abs(row.delta))} net düşüş.`).join('\n'):'Karşılaştırılabilir derslerde net düşüşü yok.';}}
 else if(intent==='repeatOutcomes'){const repeated=insights.outcomes.filter(o=>o.status==='repeat'&&(!parsed.lesson||o.lesson===parsed.lesson));text=repeated.length?repeated.slice(0,3).map(o=>`${o.lesson} / ${o.name}: ${o.evidence}, ${o.wrong} yanlış.`).join('\n'):'Tekrarlayan zorlanma için yeterli kazanım kanıtı yok.';}
 else if(intent==='improved'){
  const [latest,previous]=insights.exams;
  if(!previous)text='En çok gelişen dersi bulmak için iki yayımlanmış sınav gerekir.';
  else if(latest.scale!==previous.scale)text=insights.comparisonNote;
  else {const deltas=latest.lessons.filter(l=>!l.missing&&l.net!==null&&(!parsed.lesson||l.lesson===parsed.lesson)).flatMap(l=>{const p=previous.lessons.find(p=>p.lesson===l.lesson&&!p.missing&&p.net!==null);return p?[{lesson:l.lesson,delta:l.net!-p.net!}]:[];}).sort((a,b)=>b.delta-a.delta);text=deltas[0]?.delta>0?`${deltas[0].lesson}: aynı içerik ve kurallardaki son iki sonuçta en yüksek net artışı ${f(deltas[0].delta)} net. Çalışma koşulları da sonucu etkileyebilir.`:'Karşılaştırılabilir derslerde pozitif net artışı bulunmuyor.';}
 }
 else if(intent==='highest'||intent==='lowest'){const comparable=insights.exams.filter(e=>e.scale===exam!.scale&&e.score!==null).sort((a,b)=>intent==='highest'?b.score!-a.score!:a.score!-b.score!);if(!comparable.length)text='Bu ölçekte hesaplanmış puan yok.';else{exam=comparable[0];text=`Son beş uygun sonuç içinde aynı içerik ve kurallardaki ${intent==='highest'?'en yüksek':'en düşük'} puanın ${f(exam.score!)} (${exam.name}). Farklı ölçekler bu sıralamaya alınmadı.`;}}
 else if(intent==='report'){text=`${exam.name} karneni güvenli bağlantıyla açabilirsin.`;actions.push({kind:'report',id:exam.id,label:'Bu sınavın karnesini aç'});}
 else if(intent==='latest'){text=`Son yayımlanmış sonuç kaydın: ${exam.name}. ${f(exam.net)} net · ${exam.score===null?'Puan hesaplanmadı':f(exam.score)+' puan'}. Kayıt tarihi: ${new Date(exam.date).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'})}.`;actions.push({kind:'report',id:exam.id,label:'Karnemi Aç'});}
 else if(intent==='bestLesson'){const ranked=exam.lessons.filter(l=>!l.missing&&l.net!==null&&l.correct+l.wrong+l.blank>=5).sort((a,b)=>b.net!/(b.correct+b.wrong+b.blank)-a.net!/(a.correct+a.wrong+a.blank));text=ranked.length?`${exam.name}: soru sayısına göre net oranı en yüksek dersin ${ranked[0].lesson}. Bu yalnız bu sınavın betimsel sonucudur.`:'Ders karşılaştırması için yeterli soru yok.';}
 else {const row=parsed.lesson?exam.lessons.find(l=>l.lesson===parsed.lesson):exam;if(!row||'missing'in row&&row.missing)text='Bu derste değerlendirilebilir oturum bulunmuyor.';else{const key=intent==='net'?'net':intent==='score'?'score':intent==='correct'?'correct':intent==='wrong'?'wrong':'blank';const value=key==='score'?parsed.lesson?'weighted'in row?row.weighted:null:exam.score:(row as any)[key];text=`${exam.name}${parsed.lesson?' · '+parsed.lesson:''}: ${value===null?key==='score'?'Puan hesaplanmadı.':'Bu ölçü hesaplanmadı.':f(value)+' '+({net:'net',score:parsed.lesson?'katsayılı puan katkısı (başlangıç puanı hariç)':'puan',correct:'doğru',wrong:'yanlış',blank:'boş'}[key])}`;}}
 if(!intent&&!topic.length&&!suggestions.length){text='Şunu mu demek istedin?';suggestions.push('Son notum ne?','Bugün ne çalışayım?','Sana ne sorabilirim?');}
 if(intent==='help')suggestions.push(...studentAssistantExamples);
 else if(!suggestions.length&&exam&&intent!=='study'){if(intent==='outcomes')suggestions.push('Hangi konudan başlamalıyım?');else if(intent==='compare'||intent==='improved')suggestions.push('Peki matematikte?','En çok gelişen ders hangisi?');else suggestions.push('Konu eksiklerimi göster','Önceki sınavla karşılaştır');}
 return{text,table,actions,suggestions:[...new Set(suggestions)].filter(q=>availableAssistantQuestion(q,new Set(insights.exams.map(e=>e.id)).size)&&normalizeTurkish(q)!==raw),context:{...next,examId:exam?.id},scope:'Yalnız hesabına bağlı yayımlanmış son beş uygun sınav.'};
}
