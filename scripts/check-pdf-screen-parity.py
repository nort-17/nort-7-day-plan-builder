from pathlib import Path
import fitz,json,re,sys
out=Path('audits/2026-10-15-library');name=sys.argv[1] if len(sys.argv)>1 else 'local';d=fitz.open(out/f'{name}-browser-download.pdf');screen=json.loads((out/f'{name}-screen-content.json').read_text());norm=lambda v:re.sub(r'\s+',' ',v).strip();text=norm(' '.join(p.get_text() for p in d));assert norm(screen['title']) in text
for row in screen['week']:
 for cell in row:assert norm(cell) in text,(cell,'weekly mismatch')
for w in screen['workouts']:
 p,title=next((p,r) for p in d for r in p.search_for(w['title']) if r.x0<70)
 limit=min([r.y0 for later in screen['workouts'] if later['title']!=w['title'] for r in p.search_for(later['title']) if r.y0>title.y0 and r.x0<70] or [762])
 for row in w['rows']:
  r=next(r for r in p.search_for(row['name']) if title.y0<r.y0<limit)
  for key,x0,x1 in [('sets',287,339),('reps',339,462),('rest',462,555)]:
   actual=norm(p.get_textbox(fitz.Rect(x0,r.y0-2,x1,r.y1+40)));assert actual==row[key],(w['title'],row['name'],key,actual,row[key])
  assert norm(row['summary']) in text
for cell in screen['guidance']:assert norm(cell) in text
(out/f'{name}-parity.json').write_text(json.dumps({'pages':len(d),'weekly_cells':'match','workout_rows':sum(len(w['rows']) for w in screen['workouts']),'exercise_names_cues_sets_reps_rest':'match','guidance':'match'},indent=2));print((out/f'{name}-parity.json').read_text())
