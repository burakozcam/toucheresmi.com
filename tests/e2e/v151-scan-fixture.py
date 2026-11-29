from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
out=Path(sys.argv[1])
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def txt(draw,x,y,s,size=27):
 draw.text((x,y),s,font=ImageFont.truetype(font,size),fill='black')
colors=['#d3193b','#146add','#14a34e','#d37809','#862bc4','#1b9dad','#ba2685']
def question(img,n,x,y):
 d=ImageDraw.Draw(img)
 txt(d,x,y,f'{n}. Verilen şekli inceleyiniz.')
 d.rectangle((x+24,y+70,x+175,y+142),fill=colors[n-1],outline='black',width=3)
 for j,a in enumerate(['A) Bir','B) İki','C) Üç','D) Dört']):
  txt(d,x+12,y+172+j*45,a)
  d.rectangle((x+215,y+180+j*45,x+234,y+198+j*45),fill=colors[n-1])
pages=[]
def new(w,h,heading):
 img=Image.new('RGB',(w,h),'white');txt(ImageDraw.Draw(img),60,32,heading,35);return img
im=new(1100,1250,'TÜRKÇE TESTİ')
for n,x,y in [(1,55,145),(2,55,730),(3,590,145),(4,590,730)]:question(im,n,x,y)
pages.append(im)
im=new(1500,850,'MATEMATİK TESTİ');question(im,5,65,180);pages.append(im)
im=new(850,1150,'FEN BİLİMLERİ');question(im,6,65,200);pages.append(im.transpose(Image.Transpose.ROTATE_90))
im=new(850,1150,'TÜRKÇE TESTİ');question(im,7,65,135);ImageDraw.Draw(im).rectangle((100,690,740,1020),fill=colors[6]);pages.append(im)
pages[0].save(out/'scan.pdf',save_all=True,append_images=pages[1:],resolution=144,quality=97)
for name, page in [('2.pdf', pages[0]), ('10.pdf', pages[1])]:
 page.save(out/name,resolution=144)
