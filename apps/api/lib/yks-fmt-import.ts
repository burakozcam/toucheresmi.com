import {yksFormatSpecSchema,type YksFormatSpec} from './yks-formats';
const normalize=(s:string)=>s.toLocaleUpperCase('tr-TR').replace(/[ÇĞİÖŞÜ]/g,c=>({Ç:'C',Ğ:'G',İ:'I',Ö:'O',Ş:'S',Ü:'U'}[c]!));
export function importYksFmt(text:string):YksFormatSpec{
 if(text.length>256000)throw Error('YKS FMT paketi en fazla 256.000 karakter olabilir.');
 if(text.trimStart().startsWith('{')){const portable=JSON.parse(text);if(portable.kind!=='kurumsalsinav-yks-fmt-v1')throw Error('Desteklenmeyen YKS FMT paketi.');return yksFormatSpecSchema.parse({...portable.spec,status:'DRAFT'});}
 if(text.length>64000)throw Error('FMT en fazla 64.000 karakter olabilir.');
 const lines=text.split(/\r\n|\n|\r/).filter(l=>l.trim());if(!/^\d+=\d+=\d+=/.test(lines[0]??''))throw Error('SEKONIC FMT veya YKS JSON paketi gerekir.');
 const spec:any={name:'İçe aktarılan özel YKS FMT',description:'Fiziksel koordinatlar özgün metinde saklandı. TXT karakter konumları tanım sırasından çıkarıldı; örnek dosyayla doğrulayın.',width:0,encoding:'auto',fields:{},blocks:[],literals:[],booklets:['A','B'],areaCodes:[],profiles:[],status:'DRAFT',originalFmt:text};let offset=1;
 for(const line of lines.slice(1)){const p=line.split('=');if(p.length<10||!p.slice(0,4).every(v=>/^\d+$/.test(v))||p[4]!=='K'||!['D','Y'].includes(p[5]))throw Error('FMT satırında desteklenmeyen tanım; çalıştırılabilir içerik kabul edilmez.');const [r1,r2,c1,c2]=p.slice(0,4).map(Number),name=normalize(p[8]),values=p[6];if(r2<r1||c2<c1)throw Error('Ters fiziksel koordinat.');let length=p[5]==='Y'?r2-r1+1:c2-c1+1;
  // One physical class column can export two characters (09~10~11~12~MZ~).
  if(values.includes('~')){const options=values.split('~').filter(Boolean);if(!options.length||new Set(options.map(s=>s.length)).size!==1)throw Error('Çok karakterli FMT seçenekleri tutarsız.');length*=options[0].length;}
  const f={start:offset,length};if(/^KOD-?\d/.test(name)&&values.length===length)spec.literals.push({start:offset,text:values});else if(/TURKCE|EDEBIYAT|SOSYAL|MATEMATIK|^FEN/.test(name)){spec.blocks.push({id:'block'+(spec.blocks.length+1),...f})}
  else {const role=/KURUM|OKUL/.test(name)?'schoolCode':/OGRENCI.*(NO|NUMARA)/.test(name)?'studentNo':/SINIF/.test(name)?'grade':/SUBE/.test(name)?'branch':/T\.?C|TC\/TEL/.test(name)?'identityOrPhone':/KITAPCIK/.test(name)?'booklet':/ADI.*SOYADI|AD SOYAD/.test(name)?'name':/ALAN/.test(name)?'area':/OTURUM/.test(name)?'session':/GRUP/.test(name)?'group':null;
   if(!role)throw Error('FMT alanının anlamı tanınmadı; karakter konumlarını elle tanımlayın.');if(spec.fields[role]){if(role==='grade'&&spec.fields.grade.start+spec.fields.grade.length===offset)spec.fields.grade.length+=length;else throw Error('Alan birden fazla tanımlanmış; elle açık konum girin.')}else spec.fields[role]=f;if(role==='booklet')spec.booklets=[...new Set(values.match(/[ABCD]/g)??[])];if(role==='area')spec.areaCodes=[...new Set(values.match(/[1-9]/g)??[])];}
  offset+=length;
 }spec.width=offset-1;return yksFormatSpecSchema.parse(spec);
}
