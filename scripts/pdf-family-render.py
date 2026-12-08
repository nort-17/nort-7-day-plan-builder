from pathlib import Path
import fitz,json
from PIL import Image,ImageOps,ImageDraw
p=Path('audits/2026-10-15-library'); report=[]
for f in p.glob('*.pdf'):
 d=fitz.open(f); ims=[]
 for i,page in enumerate(d):
  image=p/f'{f.stem}-page-{i+1}.png';page.get_pixmap(matrix=fitz.Matrix(1.5,1.5)).save(str(image))
  text=page.get_text();assert len(text)>100
  assert 'NORT FITNESS' in page.get_textbox(fitz.Rect(0,0,595,80)),(f,i,'Missing continuation branding')
  assert page.get_images(),(f,i,'Missing logo')
  assert f'{i+1} / {len(d)}' in text,(f,i,'Wrong page number')
  assert all(abs(v-14/255)<0.006 for v in page.get_drawings()[0]['fill']),(f,i,'Wrong page background')
  for block in page.get_text('dict')['blocks']:
   if 'lines' in block:
    for line in block['lines']:
     for span in line['spans']:
      if span['text'] in ['Repeat your week','Progress when ready','Missed a session?','Support fat loss']:assert span['color']==0xc3f74a,(f,i,'Guidance color mismatch')
  assert '5-Minute' not in text and 'short backup' not in text
  for b in page.get_text('blocks'): assert b[0]>=39 and b[2]<=556 and b[1]>=0 and b[3]<page.rect.height,(f,i,b)
  im=Image.open(image).convert('RGB');im.thumbnail((397,562));ims.append(im)
 links=[l.get('uri','') for page in d for l in page.get_links()];assert any('/apply/' in l for l in links)
 board=Image.new('RGB',(len(ims)*413,590),'#dddddd')
 for i,im in enumerate(ims):board.paste(im,(8+i*413,18))
 board.save(p/f'{f.stem}-all-pages.png')
 report.append({'file':f.name,'pages':len(d),'bounds':'pass','no_fallback':'pass','apply_links':links})
(p/'pdf-verification.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
