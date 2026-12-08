from pathlib import Path
import math,base64,json,fitz
from PIL import Image,ImageDraw,ImageFont
ROOT=Path.cwd();DEST=ROOT/'public/exercises';DEST.mkdir(exist_ok=True)
white='#EAEAEA';far='#969B91';lime='#C3F74A';metal='#73796C';dark='#39402F'
def line(points,c=white,w=10):return '<polyline points="'+ ' '.join(f'{x},{y}' for x,y in points)+f'" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def circle(x,y,r=9,c=white):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def rect(x,y,w,h,c=metal,r=2):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def body(head,shoulder,hip,arms,legs):
 s=''
 for index,limb in enumerate(legs):s+=line(limb,far if index==0 and len(legs)>1 else white,12)
 for index,limb in enumerate(arms):s+=line(limb,far if index==0 and len(arms)>1 else white,9)
 s+=line([shoulder,hip],white,22)+line([head,shoulder],white,10)+circle(*head)
 return s

def db(x,y):return line([(x-9,y),(x+9,y)],lime,4)+rect(x-12,y-8,5,16,lime)+rect(x+7,y-8,5,16,lime)
def arrow(a,b):
 angle=math.atan2(b[1]-a[1],b[0]-a[0]);p1=(b[0]-5*math.cos(angle-.6),b[1]-5*math.sin(angle-.6));p2=(b[0]-5*math.cos(angle+.6),b[1]-5*math.sin(angle+.6))
 return line([a,b],lime,2)+line([p1,b,p2],lime,2)
def floor():return line([(15,130),(205,130)],dark,2)
def wall(x=180):return line([(x,26),(x,130)],metal,5)
def squat(weight=False):
 arms=[[(103,56),(129,75),(115,52)]] if weight else [[(99,54),(124,62),(142,49)]]
 s=floor()+body((109,34),(103,55),(81,86),arms,[[(84,86),(129,91),(113,126),(130,126)]])
 return s+(db(115,50) if weight else '')+arrow((58,72),(58,96))
def wallpush(close=False):
 sh=(135,57) if close else (119,62);hip=(126,92) if close else (102,95);foot=(120,126) if close else (80,126)
 return floor()+wall()+body((sh[0]+4,sh[1]-20),sh,hip,[[sh,(153,80),(177,61)]],[[hip,(foot[0]+4,110),foot,(foot[0]+16,126)]])+arrow((146,33),(166,33))
def hinge(band=False):
 s=floor();s+=body((131,47),(114,61),(75,75),[[(113,64),(126,87),(128,110)]],[[(76,77),(86,100),(78,126),(96,126)]])
 if band:s+=line([(80,126),(122,111)],lime,2)+line([(89,126),(134,111)],lime,2)
 else:s+=db(128,112)
 return s+arrow((45,69),(63,69))
def bandrow(easy=False):
 hands=(126,100) if easy else (104,89)
 s=floor()+body((58,46),(58,66),(59,115),[[(62,67),(83,96),hands]],[[(63,115),(123,112),(179,121),(189,110)]])
 s+=line([hands,(183,116),(hands[0],hands[1]+5)],lime,2)
 return s+arrow((129,76),(105,76))
items={}
def add(name,slug,s,angle='side'):
 items[name]={'id':slug,'angle':angle,'svg':f'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="140" viewBox="0 0 220 140"><title>{name}</title>{s}</svg>','alt':f'{name}: {angle} view of the exercise setup.'}
add('Bodyweight squat','bodyweight-squat',squat())
add('Goblet squat','goblet-squat',squat(True),'three-quarter side')
add('Wall push-up','wall-push-up',wallpush())
add('Wall push-up with feet closer to the wall','wall-push-up-close',wallpush(True))
add('Dumbbell Romanian deadlift','dumbbell-romanian-deadlift',hinge())
add('Band Romanian deadlift','band-romanian-deadlift',hinge(True))
add('Seated band row','seated-band-row',bandrow())
add('Seated band row with less band stretch','seated-band-row-easy',bandrow(True))
add('Glute bridge','glute-bridge',floor()+body((32,113),(57,116),(112,88),[[(58,116),(81,122),(106,123)]],[[(112,88),(161,91),(175,126),(191,126)]])+arrow((114,112),(114,94)))
add('Dumbbell floor press','dumbbell-floor-press',floor()+body((32,114),(59,116),(112,116),[[(60,112),(61,81),(61,51)],[(67,115),(82,83),(82,56)]],[[(114,116),(152,86),(179,126),(194,126)]])+db(61,49)+db(82,54)+arrow((99,84),(99,58)))
bench=rect(24,98,90,9)+line([(34,106),(34,130)],metal,5)+line([(104,106),(104,130)],metal,5)
add('One-arm dumbbell row','one-arm-dumbbell-row',floor()+bench+body((77,46),(92,64),(145,78),[[(91,63),(72,85),(58,97)],[(98,66),(127,59),(117,83)]],[[(144,78),(123,103),(119,126),(104,126)],[(145,78),(156,105),(176,126),(192,126)]])+db(116,85)+arrow((144,102),(144,79)),'three-quarter side')
seat=rect(40,93,59,9)+line([(46,101),(46,130)],metal,5)+line([(91,101),(91,130)],metal,5)+rect(32,42,9,52)
add('Machine chest press','machine-chest-press',floor()+seat+line([(171,43),(171,127)],metal,6)+line([(155,61),(181,61)],lime,5)+body((56,27),(57,49),(61,90),[[(59,51),(90,68),(120,60)]],[[(62,90),(103,91),(107,126),(124,126)]])+line([(120,57),(120,68)],lime,5)+line([(120,61),(154,61)],metal,3)+arrow((111,37),(145,37)))
add('Seated cable row','seated-cable-row',floor()+rect(37,106,61,9)+line([(46,115),(46,130)],metal,4)+line([(88,115),(88,130)],metal,4)+rect(188,48,10,80)+line([(171,106),(179,127)],metal,5)+body((60,39),(61,62),(62,103),[[(65,64),(84,96),(104,82)]],[[(66,104),(119,99),(172,117),(176,106)]])+line([(103,83),(191,77)],lime,2)+line([(101,77),(104,90)],lime,4)+arrow((139,62),(113,62)))
add('Leg press','leg-press',floor()+line([(30,69),(64,109),(87,109)],metal,10)+line([(62,114),(61,130)],metal,6)+line([(167,47),(193,75)],metal,9)+line([(130,123),(190,74)],metal,5)+body((29,48),(44,68),(68,102),[[(45,71),(66,90),(78,102)]],[[(69,102),(115,45),(163,70),(174,57)]])+arrow((127,48),(151,32)))
add('Supported split squat','supported-split-squat',floor()+wall(190)+body((115,30),(112,52),(111,88),[[(115,54),(153,59),(187,59)]],[[(109,88),(74,110),(89,128),(70,128)],[(115,88),(151,91),(151,126),(169,126)]])+arrow((92,69),(92,88)))
add('Standing calf raise','standing-calf-raise',floor()+wall(180)+body((108,23),(109,46),(108,84),[[(111,48),(145,57),(177,56)]],[[(108,85),(111,107),(114,120),(129,128)]] )+arrow((82,123),(82,102)))
add('Prone W raise','prone-w-raise',rect(33,17,154,120,dark,10)+body((110,29),(110,54),(110,93),[[(101,53),(79,77),(62,48)],[(120,53),(142,77),(160,48)]],[[(104,94),(104,113),(104,130)],[(117,94),(117,113),(117,130)]])+arrow((49,60),(49,40))+arrow((174,60),(174,40)),'overhead')
add('Standing shoulder-blade squeeze','shoulder-blade-squeeze',floor()+body((110,23),(110,48),(110,85),[[(100,48),(88,74),(88,102)],[(120,48),(133,74),(133,102)]],[[(105,87),(101,107),(101,127),(90,127)],[(116,87),(122,107),(123,127),(135,127)]])+arrow((83,59),(102,59))+arrow((139,59),(120,59)),'rear')
add('Dead bug','dead-bug',floor()+body((37,113),(60,116),(112,116),[[(61,111),(40,87),(22,69)],[(68,112),(74,82),(74,54)]],[[(111,112),(122,76),(155,76)],[(113,116),(150,115),(183,125),(199,125)]])+arrow((162,107),(187,117)),'three-quarter side')
add('Dead bug moving one heel at a time','dead-bug-heel-slide',floor()+body((32,114),(58,116),(113,116),[[(61,117),(77,124),(101,125)]],[[(115,116),(144,84),(168,125),(184,125)],[(117,116),(160,121),(191,127),(204,127)]])+arrow((173,106),(193,106)))
manifest={};records=[]
for name,data in items.items():
 svg=DEST/(data['id']+'.svg');png=DEST/(data['id']+'.png');svg.write_text(data['svg']);doc=fitz.open(stream=data['svg'].encode(),filetype='svg');pix=doc[0].get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=True);pix.save(png)
 uri='data:image/png;base64,'+base64.b64encode(png.read_bytes()).decode();manifest[name]={'id':data['id'],'src':uri,'alt':data['alt'],'width':220,'height':140,'viewLabel': 'Top view, face down' if data['angle']=='overhead' else 'Rear view' if data['angle']=='rear' else ''};records.append({'name':name,'id':data['id'],'angle':data['angle'],'bytes':png.stat().st_size})
(ROOT/'src/lib/exerciseIllustrations.ts').write_text('export type ExerciseIllustration = {id:string;src:string;alt:string;width:number;height:number;viewLabel:string};\nexport const exerciseIllustrations: Record<string, ExerciseIllustration> = '+json.dumps(manifest,separators=(',',':'))+';\nexport function getExerciseIllustration(name:string) { return exerciseIllustrations[name]; }\n')
audit=ROOT/'audits/2026-10-14-illustrations';(audit/'catalogue.json').write_text(json.dumps(records,indent=2))
board=Image.new('RGB',(1200,5*190),'#1C1C1C');draw=ImageDraw.Draw(board);font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14)
for i,(name,data) in enumerate(items.items()):
 im=Image.open(DEST/(data['id']+'.png'));im.thumbnail((260,158));x=(i%4)*300;y=(i//4)*190;board.paste(im,(x+20,y),im);draw.text((x+12,y+154),name[:36],fill='white',font=font)
board.save(audit/'silhouette-catalogue.png');print('Generated',len(items),'distinct exercise diagrams.')
