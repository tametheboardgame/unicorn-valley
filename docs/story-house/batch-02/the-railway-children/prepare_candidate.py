from pathlib import Path
import json,re,hashlib
from PIL import Image
p=Path('.');out=p/'candidate'; art=p/'historic'
def dump(q,x):q.parent.mkdir(parents=True,exist_ok=True);q.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
idx=json.load(open('PARA-INDEX.json')); modern=json.load(open('modern.json'))
# Restore the memorable red cloth as a non-operational visual motif, whilst all
# actual railway emergency actions remain the responsibility of adults.
for c in modern:
 for s in c['scenes']:
  if s['scene']=='11-landslide':
   s['text']=s['text'].replace('In the old story, the children used their red petticoats as warning flags. Here, the worker took their warning and made sure railway staff could act immediately. The railway was no place for children to enter, even in an emergency.', 'Bobbie waved her bright red flannel petticoat from the path so that the railway worker could see where they were. He listened to their warning, and made sure railway staff could act immediately. The children waited safely behind the fence.')
   s['alt']='From a safe public footpath behind a fence, Bobbie waves a red cloth to a railway worker as the frightened children see fallen earth and trees blocking the distant railway.'
  if s['scene']=='12-train-stopped':
   s['text']=s['text'].replace('A railway worker came to thank the three of them.', 'Bobbie folded the red cloth, her fingers trembling. A railway worker came to thank the three of them.')
# Root prose review: avoid implying the child handled a rescued baby, and smooth repeated subject.
for c in modern:
 for s in c['scenes']:
  s['text']=s['text'].replace("Bobbie's heart hammered. Bobbie waved","Her heart hammered as she waved").replace("Bobbie wished she could have held it for a little longer.","Bobbie hoped she would see the smiling baby again soon.")
# Stable IDs. Modern-to-Classic art mapping only where actual historical passage
# shares the visual details. Safety-adapted incidents are deliberately unmapped.
# Other scenes can be added after real generated image review.
compat={
'02-three-chimneys':'c01-p144','03-first-railway':None,'05-old-gentleman':None,
'06-basket-of-kindness':None,'07-bobbie-birthday':'c04-p079',
'08-engine-repaired':None,'09-russian-stranger':None,'10-warm-welcome':'c05-p083',
'11-landslide':None,'12-train-stopped':None,'13-watches':None,
'14-find-family':None,'15-canal':'c08-p056','16-barge-rescue':None,
'17-gifts':None,'18-perks-party':None,'19-father-news':None,'20-letter':None,
'21-paper-chase':None,'22-jim-home':None,'23-jims-recovery':None,
'24-grandfather':None,'25-father-arrives':'c14-p085','26-family-reunion':None,
'01-model-engine':None,'04-coal-apology':None}
# Hold mapping decisions until final artwork evidence: exact compatible historic
# source matches are easier and safer than invented New art Classic mappings.
story='the-railway-children'; scenes=[]; chapters=[]
for i,c in enumerate(modern,1):
 path=f'chapters/{i:02}.md'
 (out/path).write_text('\n\n'.join(f"<!-- block:{s['scene']} -->\n{s['text']}" for s in c['scenes'])+'\n',encoding='utf8')
 chapters.append(dict(id=c['id'],title=c['title'],path=path))
 for s in c['scenes']:
  # no Classic mapping before final visual inspection - suggested below
  scenes.append(dict(scene=s['scene'],chapterId=c['id'],blockId=s['scene'],classicChapterId=None,classicBlockId=None,alt=s['alt']))
draft=dict(schemaVersion=1,status='manuscript_ready',titleId=story,title='The Railway Children',author='E. Nesbit',modernByline='E. Nesbit, retold by Quill',description='When Father suddenly disappears, Bobbie, Peter and Phyllis move to a cottage in the countryside. Together they discover the railway, befriend their neighbours and learn that courage can mean asking for help. A warm illustrated retelling of E. Nesbit’s family adventure, with the complete historical text available separately.',catalogueBlurb='Three children, a country railway and the hope of finding Father.',discovery=dict(format='Chapter Book',genres=['Adventure','Classics','Family'],audiences=['Read Together','Independent Reader'],length='Longer Read'),series=None,tags=['family','railways','courage','friendship','kindness','countryside'],modern=dict(id='story-house',label='Story House Edition',readingMode='flowing',chapters=chapters),sceneMap=scenes)
dump(out/'TITLE-DRAFT.json',draft)
rights=dict(titleId=story,rightsVerified=True,sourceRecord='SOURCE-RECORD.md',includeClassic=True,classicByline='E. Nesbit',modernRights=dict(text=dict(status='original',source='New modern Story House retelling of E. Nesbit’s original historical novel',sourceUrl='https://www.gutenberg.org/ebooks/1874',notes='Original retelling, family mystery and all main chapter arcs retained in 13 chapters. Railway, barge and tunnel emergencies explicitly adapted so adults/professional staff act, children raise alarm from safety. No later adaptation text or designs.'),illustrations=dict(status='original',source='New original artwork for Everhorn Story House',notes='Imagegen-generated independent images; review and WIF pending. No film, TV or modern publisher designs.'),edition=dict(status='original',source='Everhorn Story House modern edition'),originalPublicationYear=1905,curatorNotes='Modern child-first wording. Read-aloud / independent readers; historic rail behaviour differs from modern safety conventions.'),classicRights=dict(text=dict(status='public-domain',source='E. Nesbit, The Railway Children, 1905 Macmillan New York edition transcribed and validated on Wikisource',sourceUrl='https://en.wikisource.org/wiki/The_Railway_Children',notes='Complete validated transcription, all 14 historical chapters, 2,134 blocks, 59,450 whitespace-separated words; 143 paged-prose pages. Actual title and copyright leaves of the 334-leaf source scan read 1905, despite Commons metadata 1906. Complete source narrative preserved, including period diction. PG1874 compared but not selected because it omits some historical passages.'),illustrations=dict(status='public-domain',source='C. E. Brock original 1906 Wells Gardner, Darton UK edition illustrations',sourceUrl='https://webapp1.dlib.indiana.edu/vwwp/view?docId=VAB7139',notes='Distinct illustrated UK edition; all 19 interior plates and frontispiece sourced from accessible mirror of attributed Indiana transcription; actual illustrated title page independently sourced and read. Caption-matched to validated American text, explicitly credited as artwork from a different historical edition.'),edition=dict(status='original',source='Everhorn complete-text reading arrangement of 1905 Macmillan; restored 1906 UK illustrations independently mapped'),originalPublicationYear=1905,curatorNotes='Historical text unchanged, including potentially unsafe rail/fire actions, era-specific prejudice and attitudes. Read alongside a trusted adult if helpful. Modern retelling clearly differs for railway safety.'))
dump(out/'RIGHTS-DRAFT.json',rights)
hist=[
('000','c04-p135','The engine driver and fireman examine Bobbie’s little toy engine.','The engine-driver took the little engine and looked at it.'),
('003','c01-p008','Peter recoils when the toy engine goes off with a bang.','The Engine suddenly went off with a bang.'),
('031','c02-p053','Mother finds the sleeping children together on the sunny hillside.','She found them deeply asleep.'),
('055','c03-p027','The station master listens to Peter’s nervous confession.','“Eh?” said the Station Master.'),
('069','c03-p133','A child passes a letter to the old gentleman in the carriage.','“Here, take it.”'),
('080','c04-p052','Bobbie speaks to the doctor in his horse-drawn conveyance.','“Now, then, what’s the trouble?”'),
('104','c05-p029','The children and bewildered railway passengers meet the unfamiliar Russian traveller.','“There!” said he. “That’s French.”'),
('119','c06-p002','Mother corrects proofs in the sunny garden near the Russian guest.','Only corrected proofs as she sat in the sun near the Russian.'),
('120','c06-p009','Perks reads his newspaper while the children come to speak to him.','“’Ighly honoured, I’m sure,” he said.'),
('135','c06-p121','In the original historic account, Bobbie still waves the red flags just as the engine stops.','Bobbie still waved the flags.'),
('155','c07-p115','Phyllis proudly offers the old gentleman afternoon tea.','“Afternoon tea,” she announced proudly.'),
('166','c08-p044','The barge man catches Peter by the leg during their quarrel.','He made one spring up the bank and caught Peter by the leg.'),
('189','c09-p052','Phyllis thanks the old lady who gives gooseberries for Perks’s children.','“You are an old dear,” said Phyllis.'),
('195','c09-p090','Perks speaks angrily to his wife about what he believes is charity.','“I’m not going to begin these sort o’ charity goings-on.”'),
('210','c10-p043','The friendly farmer stands near his garden and poultry.','A most amiable man.'),
('227','c11-p029','Bobbie cuddles close to Mother as she learns the truth about Father.','So then Bobbie heard all about it.'),
('231','c11-p171','The three children find Jim in his red jersey in the tunnel in the historical account.','“What on earth are we to do?”'),
('259','c12-p098','Peter speaks sharply to the sleeping signalman in the historical account.','“My hat!” cried Peter. “Wake up!”'),
('285','c13-p138','The children discover their own old gentleman in Father’s leather-covered armchair.','In the leather-covered arm-chair… sat THEIR OWN OLD GENTLEMAN!'),
('307','c14-p085','Bobbie clings to Father after he steps off the train.','“Oh! my Daddy, my Daddy!”')]
ledger=[]
histout=p/'historic-webp';histout.mkdir(exist_ok=True)
for n,block,alt,caption in hist:
 src=art/f'nesbit-railway{n}.jpg';dst=histout/f'brock-{n}.webp'
 with Image.open(src) as im:
  im.convert('RGB').save(dst,'WEBP',quality=90,method=6)
  size=list(im.size)
 ledger.append(dict(id=f'brock-{n}',sourceUrl=f'https://www.gracetoread.com/illustrations/railway/nesbit-railway{n}.jpg',sourceSha256=hashlib.sha256(src.read_bytes()).hexdigest(),sourceFilename=src.name,sourceEdition='1906 Wells Gardner, Darton, London; C.E. Brock; Indiana University VWWP scan mirrored as GraceToRead',destination=f'public/stories/{story}/illustrations/historic/brock-{n}.webp',webpSha256=hashlib.sha256(dst.read_bytes()).hexdigest(),dimensions=size,alt=alt,caption=caption,chapterId=idx[block]['id'],blockId=block,verifiedPassage=idx[block]['text'],visualReview='Actual source image and caption contact sheet inspected; caption and picture correspond to selected actual historical text passage.'))
title=art/'title-page.gif';dst=histout/'brock-title.webp'
with Image.open(title) as im:im.convert('RGB').save(dst,'WEBP',quality=90,method=6);size=list(im.size)
cover=dict(id='brock-title',sourceUrl='https://commons.wikimedia.org/wiki/File:Nesbit-railway001.gif',rawUrl='https://upload.wikimedia.org/wikipedia/commons/a/ae/Nesbit-railway001.gif',sourceSha256=hashlib.sha256(title.read_bytes()).hexdigest(),sourceEdition='Illustrated title page of UK 1906 Wells Gardner, Darton, London; credits C.E. Brock directly',destination=f'public/stories/{story}/illustrations/historic/brock-title.webp',webpSha256=hashlib.sha256(dst.read_bytes()).hexdigest(),dimensions=size,alt='Original illustrated title page with the three railway children waving from a fence and a printed C.E. Brock credit.',visualReview='Actual GIF decoded; readable historical title and illustrator credit. Separate historic cover option; not a modern publisher cover.')
dump(out/'HISTORIC-ART-LEDGER.json',dict(titleId=story,rights=dict(status='public-domain',source='C. E. Brock (1870–1938), historical original artwork from 1906 Wells Gardner, Darton, London, UK edition',sourceUrl='https://webapp1.dlib.indiana.edu/vwwp/view?docId=VAB7139',notes='Source UK 1906 edition is distinct from validated 1905 US text. Actual plates from credited mirror; title page independently matched. All nineteen plates plus frontispiece mapped via original captions, not mirror page positions.'),cover=cover,assets=ledger))
dump(out/'CLASSIC-COMPATIBILITY-CANDIDATES.json',dict(titleId=story,notes='All generated art Classic placements withheld pending final actual image/text match. Historic set is complete and independent, default original art in Classic recommended. These are suggestions only, never auto-apply.',suggestions=[dict(scene=s,chapterId=idx[b]['id'],blockId=b,passage=idx[b]['text']) for s,b in compat.items() if b]))
print('Modern words',sum(len(s['text'].split()) for c in modern for s in c['scenes']),'scenes',len(scenes),'historic illustrations',len(ledger),'historic cover',cover['dimensions'])
