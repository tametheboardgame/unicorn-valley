from pathlib import Path
import fitz,json,hashlib
from PIL import Image,ImageDraw
D=fitz.open('strand.pdf'); root=Path('candidate/public/stories/the-phoenix-and-the-carpet/illustrations/historic'); M=2.0
rows=json.load(open('art-crop-plan.json'))
results=[]
for leaf,id,anchor,alt,box,masks in rows:
 pg=D[leaf-1]; pix=pg.get_pixmap(matrix=fitz.Matrix(M,M),clip=fitz.Rect(box),alpha=False); im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples)
 # exclude adjoining typeset prose only, not source artwork. Source coordinates in PDF points, reproducible exact crop.
 dr=ImageDraw.Draw(im)
 for x1,y1,x2,y2 in masks:dr.rectangle(((x1-box[0])*M,(y1-box[1])*M,(x2-box[0])*M,(y2-box[1])*M),fill='white')
 p=root/f'{id}.webp';im.save(p,quality=90,method=6)
 results.append({'id':id,'sourceLeaf':leaf,'pdfCrop':box,'incidentalProseMasks':masks,'anchor':anchor,'alt':alt,'path':f'illustrations/historic/{id}.webp','width':im.width,'height':im.height,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size})
for start in range(0,len(results),6):
 sheet=Image.new('RGB',(3*360,2*430),'#f3f0e9');dr=ImageDraw.Draw(sheet)
 for off,row in enumerate(results[start:start+6]):
  im=Image.open(root/Path(row['path']).name);im.thumbnail((348,390));x=(off%3)*360;y=(off//3)*430;dr.text((x+5,y+3),f"{row['id']} leaf {row['sourceLeaf']}",fill='black');sheet.paste(im,(x+(360-im.width)//2,y+25))
 sheet.save(f'crop-proof-{start//6+1}.jpg',quality=92)
Path('historic-candidates.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
