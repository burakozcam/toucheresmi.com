"""Independent Poppler references. Only rotated answer slots and counts leave memory.
Usage: python3 scripts/extract-v183-card-reference.py <desktop-directory> <anonymous-json>
"""
from pathlib import Path
import json,re,subprocess,tempfile,xml.etree.ElementTree as E,sys,hashlib
root=Path(sys.argv[1]);out=Path(sys.argv[2]);ns='{http://www.w3.org/1999/xhtml}'
rotate=lambda t:''.join(('CDAB'['ABCD'.index(c.upper())].lower() if c.islower() else 'CDAB'['ABCD'.index(c)]) if c.upper() in 'ABCD' else c for c in t)
result={}
with tempfile.TemporaryDirectory(prefix='ks-v183-reference-') as temp:
 for system,filename in [('okulizyon','okulizyon.pdf'),('fernus','fernus karne.pdf'),('akbim','downloadreport.pdf')]:
  source=root/filename;xml=Path(temp)/(system+'.xml');subprocess.run(['pdftotext','-bbox-layout',str(source),str(xml)],check=True)
  pages=[]
  for number,p in enumerate(E.parse(xml).getroot().iter(ns+'page'),1):
   words=[(float(w.attrib['xMin']),float(w.attrib['yMin']),float(w.attrib['xMax']),w.text or '') for w in p.iter(ns+'word')]
   def chain(x,y,n,pitch,block=0):
    slots=['']*n
    for left,top,right,text in words:
     if abs(top-y)>1.7 or left<x-1 or left>x+(block if block else n*pitch)+n*pitch or not re.fullmatch('[A-Da-dTt*0-9]+',text):continue
     step=(right-left)/len(text) if not block else ((right-left-5.4)/(len(text)-1) if len(text)>1 else pitch)
     for offset,c in enumerate(text):
      delta=left+offset*step-x;b=int(round(delta/block)) if block and abs(delta/block-round(delta/block))<.02 else int(delta//block) if block else 0
      inner=round((delta-b*block)/pitch) if block else round(delta/pitch);idx=b*10+inner if block else inner
      if 0<=idx<n and (not block or 0<=inner<10) and abs(delta-(b*block+inner*pitch if block else idx*pitch))<1.8:slots[idx]=rotate(c).upper()
    return slots
   lessons=[]
   if system=='okulizyon':
    for i,(lesson,n) in enumerate([('TÜRKÇE',20),('SOSYAL',10),('DİN',10),('İNGİLİZCE',10),('MATEMATİK',20),('FEN',20)]):
     y=289.508004+i*25.51181
     lessons.append({'name':lesson,'answers':chain(82.205079,y,n,4.2),'key':chain(82.205079,y+11.338583,n,4.2)})
   elif system=='akbim':
    for lesson,x,y,n in [('TÜRKÇE',93.375,291.239,20),('MATEMATİK',93.375,319.589,20),('DİN',93.375,347.939,10),('FEN',373.95,291.239,20),('SOSYAL',373.95,319.589,10),('İNGİLİZCE',373.95,347.939,10)]:
     lessons.append({'name':lesson,'answers':chain(x,y+14.185,n,6.1245,69.449),'key':chain(x,y,n,6.1245,69.449)})
   else:
    headers=sorted(y for x,y,r,t in words if 313<x<320 and t=='N')
    assert len(headers)==6
    for index,(lesson,n) in enumerate([('TÜRKÇE',15),('SOSYAL',10),('DİN',10),('İNGİLİZCE',10),('MATEMATİK',15),('FEN',15)]):
     start=headers[index];end=headers[index+1] if index<5 else 550
     questions=sorted([(int(t),y) for x,y,r,t in words if 313<x<320 and start<y<end and t.isdigit()])
     assert [n for n,y in questions]==list(range(1,n+1))
     answers=[];key=[]
     for num,y in questions:
      a=[t for x,top,r,t in words if 336<x<345 and abs(top-y)<1];k=[t for x,top,r,t in words if 325<x<333 and abs(top-y)<1]
      assert len(a)<=1 and len(k)==1
      answers.append(rotate(a[0]).upper() if a else '');key.append(rotate(k[0]).upper())
     lessons.append({'name':lesson,'answers':answers,'key':key})
   pages.append({'page':number,'lessons':lessons})
  result[system]={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'pages':pages}
 out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:{'pages':len(v['pages']),'answerSlots':sum(len(l['answers']) for p in v['pages'] for l in p['lessons'])} for k,v in result.items()}))
