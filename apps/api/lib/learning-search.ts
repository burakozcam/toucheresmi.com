/** Only curriculum metadata belongs in external queries; never pass a student or report. */
export function learningSearch(grade:number|null|undefined,lesson:string,outcome:string){
 const clean=(value:string)=>value.replace(/https?:\/\/\S+|\S+@\S+|\b\d{10,}\b/gi,'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();
 const subject=clean(lesson).slice(0,80),topic=clean(outcome).slice(0,240);
 const meaningful=topic&&!/^(?:[A-ZÇĞİÖŞÜ][.\d-]+|kazanım bilgisi yok)$/iu.test(topic);
 const query=[typeof grade==='number'&&Number.isInteger(grade)&&grade>=1&&grade<=12?`${grade}. sınıf`:'',subject,meaningful?topic:'genel konu tekrarı','konu anlatımı'].filter(Boolean).join(' ');
 return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
