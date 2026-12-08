from pathlib import Path
from PIL import Image
import fitz,hashlib,json,io,sys
p=Path('audits/2026-10-15-library');variant=sys.argv[1] if len(sys.argv)>1 else ''
files=[p/f'{variant}-browser-download.pdf'] if variant else sorted(p.glob('all-exercises-*.pdf'))
assert files, 'No catalogue PDF fixtures found; generate them first'
docs=[fitz.open(f) for f in files];embedded={}
for doc in docs:
 for page in doc:
  for info in page.get_images(full=True):
   xref,smask=info[:2];data=doc.extract_image(xref);im=Image.open(io.BytesIO(data['image'])).convert('RGBA')
   if smask:im.putalpha(Image.open(io.BytesIO(doc.extract_image(smask)['image'])).convert('L'))
   embedded[hashlib.sha256(im.tobytes()).hexdigest()]=(im.size,xref)
rows=[]
catalogue=json.loads((p/'catalogue.json').read_text());selected={r['id'] for r in catalogue}
if variant:
 screen=json.loads((p/f'{variant}-screen-content.json').read_text());names={r['name'] for w in screen['workouts'] for r in w['rows']};selected={r['id'] for r in catalogue if r['name'] in names}
 assert sum(len(page.get_image_info()) for doc in docs for page in doc)==sum(len(doc) for doc in docs)+sum(len(w['rows']) for w in screen['workouts']), 'Missing row illustrations'
else:
 coverage=json.loads((p/'catalogue-fixture-coverage.json').read_text())
 assert set(coverage['exercises'])=={r['name'] for r in catalogue}, 'Catalogue fixture omitted exercises'
for asset_id in sorted(selected):
 f=Path('public/exercises-premium')/(asset_id+'.png');assert f.exists(),('Missing public artwork',f.name)
 im=Image.open(f).convert('RGBA');key=hashlib.sha256(im.tobytes()).hexdigest();assert key in embedded,('Artwork PDF mismatch',f.name)
 rows.append({'asset':f.name,'same_pdf_pixels':True})
assert len(rows)==len(selected), 'Missing selected assets in PDF validation'
for doc in docs:
 for page in doc:
  for block in page.get_image_info():
   x0,y0,x1,y1=block['bbox'];assert x0>=39 and x1<=556 and y0>=19 and y1<=763,(page.number,block['bbox'])
(p/(f'{variant}-artwork-pdf-parity.json' if variant else 'artwork-pdf-parity.json')).write_text(json.dumps(rows,indent=2));print('PASS exact embedded RGBA artwork for all',len(rows),'exercises across',len(files),'PDF files; image bounds pass.')
