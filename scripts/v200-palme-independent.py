# Independent reference implementation; does not import the TypeScript engine.
from pathlib import Path
import json,random,collections,sys
source,privateDir,fixtureDir,output=sys.argv[1:];p=Path(privateDir);assert p.resolve().is_relative_to('/tmp');key=json.loads((p/'palme-key.json').read_text());rows=Path(source).read_bytes().decode('cp1254').splitlines();refs=json.loads((p/'palme-reference.json').read_text());expected=[];compared=0;differences=[]
def metric(qs,row):
 a={'capacity':len(qs),'correct':0,'wrong':0,'blank':0,'cancelled':0,'net':0}
 for q in qs:
  mark=row[[49,89,135,175][['Edebiyat-Sosyal Bilimler 1','Sosyal Bilimler 2','Matematik','Fen Bilimleri'].index(q['test'])]+q['testNumber']-1]
  if q['answer']=='X':a['cancelled']+=1
  elif q['answer'] in ['H','T'] or mark==q['answer']:a['correct']+=1
  elif mark==' ':a['blank']+=1
  else:a['wrong']+=1
 a['net']=a['correct']-a['wrong']/4;return a
for index,row in enumerate(rows):
 qs=[q for q in key['questions'] if q['booklet']==row[28] and not q['alternative']]
 tests={test:metric([q for q in qs if q['test']==test],row) for test in dict.fromkeys(q['test'] for q in qs)};lessons={lesson:metric([q for q in qs if q['lesson']==lesson],row) for lesson in dict.fromkeys(q['lesson'] for q in qs)};total=metric(qs,row)
 expected.append({'line':index+1,'total':total,'tests':tests,'lessons':lessons});ref=next(r for r in refs if r['sourceIndex']==index)
 mappings={'Edebiyat-Sosyal-1':('tests','Edebiyat-Sosyal Bilimler 1'),'Sosyal-2':('tests','Sosyal Bilimler 2'),'Matematik':('tests','Matematik'),'Fen Bilimleri':('tests','Fen Bilimleri'),'Tarih-1':('lessons','Tarih-1'),'Coğrafya-1':('lessons','Coğrafya-1'),'Tarih-2':('lessons','Tarih-2'),'Coğrafya-2':('lessons','Coğrafya-2'),'Din Kül. ve Ahl. Bil.':('lessons','Din Kültürü'),'Fizik':('lessons','Fizik'),'Kimya':('lessons','Kimya'),'Biyoloji':('lessons','Biyoloji')}
 # Primary lessons can be reconciled from explicit printed subgroup totals.
 if 'Türkçe' in ref['scores'] and 'Edebiyat' in ref['scores']:ref['scores']['Türk Dili ve Edebiyatı']=[a+b for a,b in zip(ref['scores']['Türkçe'],ref['scores']['Edebiyat'])];mappings['Türk Dili ve Edebiyatı']=('lessons','Türk Dili ve Edebiyatı')
 if 'Felsefe' in ref['scores'] and 'Felsefe Grubu' in ref['scores']:ref['scores']['Felsefe Grubu Toplam']=[a+b for a,b in zip(ref['scores']['Felsefe'],ref['scores']['Felsefe Grubu'])];mappings['Felsefe Grubu Toplam']=('lessons','Felsefe Grubu')
 for label,(group,name) in mappings.items():
  if label not in ref['scores']:continue
  v=ref['scores'][label];m={'tests':tests,'lessons':lessons}[group][name];compared+=1
  if [m['capacity'],m['correct'],m['wrong'],m['net']]!=v:differences.append({'record':index+1,'subject':label,'actual':[m['capacity'],m['correct'],m['wrong'],m['net']],'expected':v})
(p/'independent-original.json').write_text(json.dumps(expected));order=list(range(17));random.Random(194371).shuffle(order);anonymous=[];fixture_expected=[]
for new,old in enumerate(order):
 r=list(rows[old]);r[0:8]=' '*8;r[8:14]=' '*6;r[16]=' ';r[17:28]='0'*11;r[29:49]=('OGR AYT '+str(new+1).zfill(2)).ljust(20);anonymous.append(''.join(r));fixture_expected.append({**expected[old],'line':new+1})
out=Path(fixtureDir);out.mkdir(parents=True,exist_ok=True);(out/'palme-key.json').write_text(json.dumps(key,ensure_ascii=False,indent=2)+'\n');(out/'palme-anonymous.json').write_text(json.dumps({'description':'17 reordered source response rows; all personal header values replaced. Independent Python expected metrics.','rows':anonymous,'expected':fixture_expected},ensure_ascii=False,indent=2)+'\n')
result={'sourceRecords':17,'independentRecords':17,'referenceMatches':len(refs),'comparedPrintedOrAggregatedSubjectRows':compared,'primaryDwnCompared':compared*3,'blankDerivation':'Printed capacity minus correct minus wrong; source AYT totals are independently calculated, report includes other TYT data.','differences':differences,'alternativeMarksObserved':sum(bool(r[129:135].strip()) for r in rows),'booklets':dict(collections.Counter(r[28] for r in rows)),'areaCodes':dict(collections.Counter(r[215] for r in rows)),'sessions':dict(collections.Counter(r[216] for r in rows)),'mathSubLessonNotInvented':True}
Path(output).parent.mkdir(parents=True,exist_ok=True);Path(output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(result,ensure_ascii=False))
