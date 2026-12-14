# Local O8126 card extraction: only counts, score and rotated answer slots leave memory.
# python3 scripts/extract-v182-card-reference.py <PDF> <anonymous-output.json>
import xml.etree.ElementTree as E,re,json,hashlib,subprocess,tempfile,sys
from pathlib import Path
source=Path(sys.argv[1]);output=Path(sys.argv[2])
private=tempfile.TemporaryDirectory(prefix="v182-cards-")
xml=Path(private.name)/"pages.html"
subprocess.run(["pdftotext","-bbox-layout",str(source),str(xml)],check=True)
root=E.parse(xml).getroot();ns='{http://www.w3.org/1999/xhtml}'
lessons=[('TÜRKÇE',93.375,291,20),('MATEMATİK',93.375,320,20),('DİN',93.375,348,10),('FEN',373.95,291,20),('SOSYAL',373.95,320,10),('İNGİLİZCE',373.95,348,10)]
result=[]
for idx,p in enumerate(root.iter(ns+'page')):
 words=[(float(w.attrib['xMin']),float(w.attrib['yMin']),float(w.attrib['xMax']),w.text or '') for w in p.iter(ns+'word')]
 def chain(start,y,count):
  slots=[' ']*count
  for x,top,right,t in words:
   if abs(top-y)>2 or not re.fullmatch('[ABCDETabcde*]+',t):continue
   step=(right-x-5.4)/(len(t)-1) if len(t)>1 else 0
   for i,c in enumerate(t):
    delta=x+i*step-start
    block=round(delta/69.449) if abs(delta/69.449-round(delta/69.449))<.02 else int(delta//69.449)
    inner=round((delta-block*69.449)/6.1245)
    pos=block*10+inner
    if 0<=inner<10 and 0<=pos<count and abs(delta-block*69.449-inner*6.1245)<2:slots[pos]=c
  return ''.join(slots)
 def row(y):return [int(t) for x,top,right,t in sorted(words) if abs(top-y)<2 and 85<x<340 and t.isdigit()]
 score=[t for x,y,r,t in words if 490<x<560 and 95<y<103 and re.fullmatch(r'\d+,\d+',t)]
 if len(score)!=1:raise ValueError('Score extraction '+str(idx+1))
 course=[]
 for name,x,y,n in lessons:
  key=chain(x,y,n);answers=chain(x,y+14,n)
  if ' ' in key:raise ValueError('Key extraction '+str(idx+1)+' '+name)
  rotate=lambda s:''.join('CDAB'['ABCD'.index(c.upper())] if c.upper() in 'ABCD' else c for c in s)
  course.append({'lesson':name,'key':rotate(key),'answers':rotate(answers)})
 correct=row(92);wrong=row(106)
 if len(correct)!=6 or len(wrong)!=6:raise ValueError('Count extraction '+str(idx+1))
 result.append({'page':idx+1,'correct':correct,'wrong':wrong,'score':float(score[0].replace(',','.')),'lessons':course})
open(output,'w').write(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'pages':len(result),'sourceSha256':hashlib.sha256(open(source,'rb').read()).hexdigest(),'containsStudentIdentifiers':False}))
