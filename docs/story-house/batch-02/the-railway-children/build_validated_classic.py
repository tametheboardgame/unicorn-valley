from lxml import html
from pathlib import Path
import re,json,difflib,hashlib
root=Path('.');out=root/'candidate'
titles=['The Beginning of Things','Peter’s Coal Mine','The Old Gentleman','The Engine Burglar','Prisoners and Captives','Saviours of the Train','For Valour','The Amateur Firemen','The Pride of Perks','The Terrible Secret','The Hound in the Red Jersey','What Bobbie Brought Home','The Hound’s Grandfather','The End']
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def clean(x):return re.sub(r'\s+',' ',x.replace('\u200b','').replace('\ufeff','')).strip()
def words(t):return re.findall(r'\w+',t.replace('\u200b','').lower())
def to_text(node,fmt):
    text=node.text or ''
    for e in node:
        if e.tag=='br': text+='\n'
        else:
            child=to_text(e,fmt)
            if e.tag in ['i','em'] and fmt and child.strip():child='*'+child.strip()+'*'
            text+=child
        text+=e.tail or ''
    return text
def output_block(x):
    if x.tag=='p':
        t=clean(to_text(x,True))
        if re.fullmatch(r'[\s*⁂·•]+',t):return '---'
        return t
    if 'ws-poem' in (x.get('class') or ''):
        lines=[]
        for st in x.xpath('./div[contains(@class,"ws-poem-stanza")]'):
            line=[clean(to_text(e,True)) for e in st.xpath('./span[contains(@class,"ws-poem-line")]')]
            if line:lines.extend(line)
        if lines:return '  \n'.join(lines)
    # Other printed notices/letters/poems/signed blocks and the gift list.
    raw=to_text(x,True)
    return '  \n'.join(clean(line) for line in raw.splitlines() if clean(line))
rows=[];para_index={};narrative=[];comparisons=[]
base=html.parse('gutenberg.html')
for ci,title in enumerate(titles,1):
    ws=html.parse(f'ws-ch{ci}.html').xpath('//div[contains(@class,"prp-pages-output")]')[0]
    for x in ws.xpath('.//style|.//span[contains(@class,"pagenum")]|.//div[contains(@class,"ws-noexport")]|.//div[contains(@class,"wst-heading")]'):
        x.drop_tree()
    src=[]
    for x in ws:
        cl=x.get('class') or ''
        raw=clean(to_text(x,False))
        if not raw or raw.upper()=='THE RAILWAY CHILDREN':continue
        if x.tag not in ('p','div','blockquote'):raise Exception(('UNHANDLED',ci,x.tag,raw[:80]))
        text=output_block(x)
        assert text
        assert words(text.replace('*',''))==words(to_text(x,False)),(ci,raw[:100],text[:100])
        src.append((raw,text))
    narrative.extend(t for t,md in src)
    h=base.xpath('//h2[starts-with(normalize-space(.),"Chapter")]')[ci-1]
    pg=[]
    for x in h.itersiblings():
        if x.tag=='h2' or (x.tag=='pre' and 'End of the Project Gutenberg' in x.text_content()):break
        if x.tag in ('p','pre') and x.text_content().strip():pg.append(x.text_content())
    a=words(' '.join(pg));b=words(' '.join(t for t,m in src));sm=difflib.SequenceMatcher(a=a,b=b,autojunk=False)
    comparison=dict(chapter=ci,title=title,validatedBlocks=len(src),validatedWords=sum(len(t.split()) for t,m in src),pgTokens=len(a),wsTokens=len(b),sequenceSimilarity=sm.ratio(),differences=[dict(tag=k,pg=a[i:j],ws=b[m:n]) for k,i,j,m,n in sm.get_opcodes() if k!='equal'])
    comparisons.append(comparison)
    page=1; chunk=[];wc=0
    def flush():
        pid=f'chapter-{ci:02d}-page-{page:02d}'
        rel=f'editions/full-classic/pages/{pid}.md'
        (out/rel).write_text('\n\n'.join(chunk)+'\n',encoding='utf8')
        rows.append(dict(id=pid,title=f'{ci}. {title}'+(' (continued)' if page>1 else ''),path=rel))
    for i,(raw,md) in enumerate(src,1):
        count=len(words(md))
        if chunk and wc+count>485:
            flush();page+=1;chunk=[];wc=0
        block=f'c{ci:02d}-p{i:03d}';chunk.append(f'<!-- block:{block} -->\n{md}')
        para_index[block]={'id':f'chapter-{ci:02d}-page-{page:02d}','blockId':block,'text':raw};wc+=count
    if chunk:flush()
dump(out/'CLASSIC-DRAFT.json',{'title':'The Railway Children','editionId':'full-classic','readingMode':'paged-prose','chapters':rows})
dump(root/'VALIDATED-COMPARISON.json',comparisons);dump(root/'PARA-INDEX.json',para_index)
(root/'validated-narrative.txt').write_text('\n\n'.join(narrative),encoding='utf8')
# Exact narrative tokens, once and in order, from all Markdown chapter bodies.
out_tokens=words(' '.join(re.sub(r'<!-- block:[^>]+ -->','',(out/r['path']).read_text()) for r in rows).replace('*',''))
assert out_tokens==words(' '.join(narrative))
print('pages',len(rows),'blocks',len(para_index),'words',sum(len(t.split()) for t in narrative))
for c in comparisons:print(c['chapter'],c['validatedBlocks'],c['pgTokens'],c['wsTokens'],round(c['sequenceSimilarity'],6),len(c['differences']))
