import pathlib,subprocess,json,xml.etree.ElementTree as E
root=pathlib.Path('test-results/v210-continuation');report=[]
for p in list(root.glob('ydt-*-*.pdf'))+list(root.glob('general-long-*.pdf'))+[root/name for name in ['institution-multi.pdf','ydt-postgres.pdf','tyt-page6-postgres.pdf','student-history-postgres.pdf']]:
 xml=subprocess.check_output(['pdftotext','-bbox',str(p),'-'],stderr=subprocess.DEVNULL);tree=E.fromstring(xml);pages=tree.findall('.//{*}page');bad=[];empty=[]
 for i,page in enumerate(pages):
  words=page.findall('.//{*}word')
  if not any(float(w.attrib['yMin'])<780 for w in words):empty.append(i+1)
  for w in words:
   if float(w.attrib['xMin'])<25 or float(w.attrib['xMax'])>575 or float(w.attrib['yMin'])<20 or float(w.attrib['yMax'])>815:bad.append({'page':i+1,'word':w.text,'bounds':w.attrib})
 for i in sorted(set([1,min(2,len(pages)),max(1,len(pages)//2),len(pages)])):
  subprocess.run(['pdftoppm','-f',str(i),'-l',str(i),'-scale-to','1000','-png','-singlefile',str(p),str(root/(p.stem+'-page-'+str(i)))],check=True,stderr=subprocess.DEVNULL)
 report.append({'file':p.name,'pages':len(pages),'outOfBounds':bad,'bodyEmptyPages':empty})
(root/'pdf-bounds.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False))

assert len(report)==14, len(report)
assert all(not v['outOfBounds'] and not v['bodyEmptyPages'] for v in report), 'PDF bounds or empty body failure'
