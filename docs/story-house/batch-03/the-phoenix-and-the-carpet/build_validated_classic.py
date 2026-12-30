from pathlib import Path
from lxml import html
import re, json, hashlib, fitz, difflib, collections
P=Path('candidate/public/stories/the-phoenix-and-the-carpet'); D=Path('candidate/docs/story-house/batch-03/the-phoenix-and-the-carpet')
def dump(path,o):path.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
def norm(s):return ' '.join(s.split())
def hashfile(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def words(s):return re.findall(r'[\w]+',s.lower().replace('œ','oe').replace('æ','ae'))
def tok(s):return words(s.replace('phœnix','phoenix').replace('Phœnix','Phoenix'))
def render(el):
 t=el.text or ''
 for ch in el:
  if not isinstance(ch.tag,str): # comments are markup only
   t+=ch.tail or '';continue
  if ch.tag=='br':t+='\n'
  else:
   txt=render(ch)
   if ch.tag in ('i','em') and txt.strip():txt='*'+txt.strip()+'*'
   t+=txt
  t+=ch.tail or ''
 return t

def block(el):
 if el.tag=='pre':return '\n'.join(line.strip()+('  ' if line.strip() else '') for line in render(el).strip().splitlines()).rstrip()
 return norm(render(el))

x=html.parse('pg836.html');heads=x.xpath('//h2[starts-with(normalize-space(.),"CHAPTER")]');assert len(heads)==12
names=['The Egg','The Topless Tower','The Queen Cook','Two Bazaars','The Temple','Doing Good','Mews from Persia','The Cats, the Cow, and the Burglar','The Burglar’s Bride','The Hole in the Carpet','The Beginning of the End','The End of the End']
leaves=[(2,11),(12,21),(22,29),(30,38),(39,46),(47,54),(55,62),(63,70),(71,78),(79,87),(88,95),(96,104)]
scan=fitz.open('strand.pdf'); chapters=[]; paras={}; comparisons=[]; all_source=[]
# Keep the genuine dedication as separate front-matter page and preserve the poem's line breaks.
ded=x.xpath('//h4')[0]; pre=ded.getnext(); assert pre.tag=='pre' and 'TO HUBERT' in pre.text_content()
dedication='To My Dear Godson Hubert Griffith and his sister Margaret'
raw=pre.text_content(); ded_md='<!-- block:dedication-title -->\n'+dedication+'\n\n<!-- block:dedication-poem -->\n'+block(pre)+'\n';(P/'editions/full-classic/pages/dedication.md').write_text(ded_md)
chapters.append({'id':'dedication','title':'Dedication','path':'editions/full-classic/pages/dedication.md'});
for c,(h,name,(first,last)) in enumerate(zip(heads,names,leaves),1):
 raw=[]
 for e in h.itersiblings():
  if e.tag in ('h2','footer'):break
  if not e.text_content().strip():continue
  assert e.tag in ('p','pre'),(c,e.tag)
  m=block(e);plain=e.text_content();assert words(m.replace('*',''))==words(plain),(c,plain[:100],m[:100]);raw.append((plain,m))
 all_source.extend(t for t,m in raw)
 # retain whole source paragraphs/poems, split only at boundaries.
 chunk=[];wc=0;pg=1
 def flush():
  global pg,chunk,wc
  cid=f'chapter-{c:02d}-page-{pg:02d}';path=f'editions/full-classic/pages/{cid}.md';
  (P/path).write_text('\n\n'.join(f'<!-- block:{bid} -->\n{md}' for bid,md in chunk)+'\n')
  chapters.append({'id':cid,'title':f'{c}. {name}'+(' (continued)' if pg>1 else ''),'path':path});pg+=1;chunk=[];wc=0
 for i,(plain,md) in enumerate(raw,1):
  bid=f'c{c:02d}-p{i:03d}';n=len(words(plain))
  if chunk and wc+n>480:flush()
  paras[bid]={'chapterId':f'chapter-{c:02d}-page-{pg:02d}','text':norm(plain)};chunk.append((bid,md));wc+=n
 if chunk:flush()
 serial='\n'.join(scan[i-1].get_text() for i in range(first,last+1))
 # magazine OCR contains captions, running headers, typos, column-order shifts, and genuine serial/book variants.
 # A 5-token window provides robust evidence that each long passage occurs on the early print leaves without pretending the OCR is verbatim.
 serial=re.sub(r'-\s*\n\s*','',serial)
 st=tok(serial); pt=tok(' '.join(t for t,m in raw)); sg=set(zip(st,st[1:],st[2:],st[3:],st[4:]));pgs=list(zip(pt,pt[1:],pt[2:],pt[3:],pt[4:]));
 seen=sum(t in sg for t in pgs)
 # Also check paragraph windows after forgiving OCR by character edit similarity / short signpost matches.
 longparas=[]
 for i,(s,m) in enumerate(raw,1):
  a=tok(s);n=len(a);g=list(zip(a,a[1:],a[2:],a[3:],a[4:]));nm=sum(q in sg for q in g)
  if n>=30:longparas.append({'id':f'c{c:02d}-p{i:03d}','tokens':n,'matchingFiveWords':nm,'firstWords':' '.join(a[:10])})
 missing=[q for q in longparas if q['matchingFiveWords']==0];
 sm=difflib.SequenceMatcher(a=pt,b=st,autojunk=False);matched=sm.ratio()
 comparisons.append({'chapter':c,'name':name,'scanLeaves':[first,last],'pgBlocks':len(raw),'pgWords':len(pt),'ocrWords':len(st),'pg5gramCoverage':round(seen/len(pgs),4),'ocrOrderedSimilarity':round(matched,4),'longParagraphs':len(longparas),'noExactFiveWordMatches':missing})
# confirm exact sequence and one occurrence of each source text token after encoding all Markdown blocks.
all_out=[]
for ch in chapters[1:]:
 s=(P/ch['path']).read_text();all_out.append(re.sub(r'<!-- block:[^>]+ -->','',s).replace('*',''))
assert words(' '.join(all_out))==words(' '.join(all_source))
assert len(set(paras))==len(paras)
report={'transcription':'Project Gutenberg #836, source text only','pgHTMLSHA256':hashfile('pg836.html'),'earlyPrint':'The Strand Magazine, George Newnes, 1903–04, all twelve serialized installments. Distinct magazine version not claimed identical to 1904 bound-book typesetting. Actual article credits and 1903/1904 article copyright notices visible, source crop signatures H. R. Millar 1903/04.','earlyPrintPDFSHA256':hashfile('strand.pdf'),'editionPolicy':'Use complete named PG836 book text; preserve dedication and all twelve chapters with no omission, narrative token equality; independently corroborate narrative from contemporaneous Strand serialization, not claim exact first book facsimile. Magazine OCR is approximate and includes interleaved column/caption text; text variation expected.','textPages':len(chapters),'storyBlocks':len(paras),'lexicalNarrativeTokens':len(words(' '.join(all_source))),'pgToMarkdownNarrativeTokenEquality':True,'chapters':comparisons}
dump(D/'CLASSIC-DRAFT.json',{'title':'The Phoenix and the Carpet','editionId':'full-classic','readingMode':'paged-prose','chapters':chapters});dump(D/'SOURCE-COLLATION.json',report);dump(Path('PARA-INDEX.json'),paras);print(json.dumps({k:v for k,v in report.items() if k!='chapters'},indent=2));
for q in comparisons: print(q['chapter'],q['pgBlocks'],q['pgWords'],q['ocrWords'],q['pg5gramCoverage'],q['ocrOrderedSimilarity'],len(q['noExactFiveWordMatches']),q['longParagraphs'])
