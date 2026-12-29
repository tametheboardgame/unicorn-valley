#!/usr/bin/env python3
"""Prepare a Story House title from reviewed draft data; never push/merge/publish.

Phase manifests emits only existing WIF workflow inputs. Phase book validates
actual materialised WebPs and writes a preview bundle (not production). The
operator owns branch/stream/canonical catalogue integration and final approval.
"""
import argparse, hashlib, json, re, shutil, tempfile
from pathlib import Path

ID = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
MARKER = re.compile(r'<!--\s*block:([a-z0-9]+(?:-[a-z0-9]+)*)\s*-->')
SHA = re.compile(r'^[0-9a-f]{64}$')

def require(ok, reason):
    if not ok:
        raise ValueError(reason)

def safe_path(value):
    p = Path(value)
    require(bool(value) and not p.is_absolute() and '..' not in p.parts and '\\' not in value, f'unsafe path: {value}')
    return p

def load(p):
    return json.loads(p.read_text(encoding='utf-8'))

def dump(p, value):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

def validate(draft, ledger, source):
    story = draft['titleId']; require(ID.fullmatch(story), 'invalid title ID')
    require(ledger.get('titleId') == story, 'art ledger title differs')
    require(source.get('titleId') == story and source.get('rightsVerified') is True, 'source rights record not verified')
    require(draft['status'] == 'manuscript_ready', 'manuscript not ready')
    scenes = {scene['scene']: scene for scene in draft['sceneMap']}
    require(len(scenes) == len(draft['sceneMap']) and scenes, 'duplicate/empty scene map')
    assets = {asset['scene']: asset for asset in ledger['assets']}
    require(len(assets) == len(ledger['assets']) and set(assets) == set(scenes), 'missing/extra/duplicate art scenes')
    require(len({a['driveFileId'] for a in assets.values()}) == len(assets), 'duplicate Drive IDs')
    for sid, asset in assets.items():
        require(ID.fullmatch(sid), f'invalid scene {sid}')
        require(asset.get('review') == 'pass' and asset.get('stagingVerified') is True, f'{sid}: missing independent review or staging verification')
        require(SHA.fullmatch(asset['sha256']), f'{sid}: invalid source hash')
        require(asset.get('driveFileId') and safe_path(asset['sourceName']).name == asset['sourceName'], f'{sid}: missing stable source identity')
        require(len(asset['dimensions']) == 2 and all(isinstance(n,int) and 0 < n <= 1600 for n in asset['dimensions']), f'{sid}: out-of-budget dimensions')
    cover = ledger.get('coverScene'); require(cover in scenes, 'cover must reuse one reviewed reader scene')
    return story, scenes, assets

def write_manifests(out, story, scenes, assets):
    for sid in sorted(scenes):
        a = assets[sid]
        dump(out/'generated-assets/manifests'/f'story-{story}-{sid}.json', {'schemaVersion':1,'source':{'provider':'google-drive','fileId':a['driveFileId']},'expectedSourceName':a['sourceName'],'destination':f'public/stories/{story}/illustrations/generated/{story}-{sid}.webp','transform':{'maxWidth':1600,'maxHeight':1600,'quality':88},'revision':a.get('revision',1)})

def edition(source_dir, story_dir, story, spec, author, rights, scenes, assets, classic=False):
    rows=[]; seen=set(); attached=set()
    for ch in spec['chapters']:
        cid=ch['id']; require(ID.fullmatch(cid) and cid not in seen, f'invalid/duplicate chapter {cid}'); seen.add(cid)
        rel=safe_path(ch['path']); text=(source_dir/rel).read_text(encoding='utf-8'); blocks=MARKER.findall(text)
        require(blocks and len(blocks)==len(set(blocks)), f'{cid}: invalid stable blocks')
        refs=[]
        for sid, scene in scenes.items():
            target=scene.get('classicChapterId' if classic else 'chapterId')
            if target!=cid: continue
            block=scene.get('classicBlockId' if classic else 'blockId')
            require(block in blocks, f'{sid}: invalid block {block}')
            w,h=assets[sid]['dimensions']; require(scene.get('alt'), f'{sid}: missing alt')
            refs.append({'id':f'generated-{sid}','blockId':block,'path':f'illustrations/generated/{story}-{sid}.webp','alt':scene['alt'],'placement':'full-width','width':w,'height':h,'caption':'Generated for Everhorn Story House.'}); attached.add(sid)
        if spec['readingMode']=='paged-picture-book': require(len(blocks)==len(refs)==1, f'{cid}: picture page needs one block and image')
        dest=story_dir/rel; dest.parent.mkdir(parents=True,exist_ok=True); dest.write_text(text,encoding='utf-8')
        rows.append({**ch, **({'illustrations':refs} if refs else {})})
    expected={sid for sid,scene in scenes.items() if not classic or scene.get('classicChapterId')}
    require(attached==expected,'scene mapping incomplete')
    return {'id':spec.get('id',spec.get('editionId')),'label':spec.get('label','Full Classic'),'author':author,'readingMode':spec['readingMode'],'rights':rights,'chapters':rows}

def write_book(out, base, source_dir, story, draft, ledger, source, scenes, assets):
    from PIL import Image, ImageChops, ImageStat
    require(base is not None,'--materialised-root required for book phase')
    story_dir=out/'public/stories'/story
    for sid,a in assets.items():
        rel=Path('illustrations/generated')/f'{story}-{sid}.webp'; p=base/'public/stories'/story/rel
        require(p.is_file() and 0<p.stat().st_size<=2097152, f'{sid}: missing/oversized materialised asset')
        with Image.open(p) as im:
            require(im.format=='WEBP' and list(im.size)==a['dimensions'],f'{sid}: materialised decode/dimensions not as reviewed'); im.verify()
        # Identity check against the actual independently reviewed and staged original.
        # This is an additional guard, not a substitute for actual visual review.
        source_path=source_dir/safe_path(a['localSourcePath'])
        require(hashlib.sha256(source_path.read_bytes()).hexdigest()==a['sha256'], f'{sid}: reviewed source hash mismatch')
        with Image.open(source_path) as src, Image.open(p) as im:
            require(list(src.size)==a['dimensions'],f'{sid}: reviewed source dimensions changed')
            diff=ImageChops.difference(src.convert('RGB').resize((128,128)), im.convert('RGB').resize((128,128)))
            mean=sum(ImageStat.Stat(diff).mean)/3
            require(mean < 3.0,f'{sid}: materialised output does not match reviewed source (mean colour error {mean:.2f})')
            print(f'{sid}: decoded asset matches reviewed source ({mean:.3f} mean colour error)')
        dst=story_dir/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(p,dst)
    rights=source['modernRights']; require(rights['text']['status']=='original','modern wording must be original')
    editions=[edition(source_dir,story_dir,story,draft['modern'],draft['modernByline'],rights,scenes,assets)]
    if source.get('includeClassic'):
        cr=source['classicRights']; require(cr['text']['status']=='public-domain','classic text not cleared')
        editions.append(edition(source_dir,story_dir,story,load(source_dir/'CLASSIC-DRAFT.json'),source['classicByline'],cr,scenes,assets,True))
    cover_scene=ledger['coverScene']; cover={'path':f'illustrations/generated/{story}-{cover_scene}.webp','alt':scenes[cover_scene]['alt']}
    book={'schemaVersion':2,'id':story,'title':draft['title'],'description':draft['description'],'catalogueBlurb':draft['catalogueBlurb'],'cover':cover,'coverSets':[{'id':'modern','label':'Modern Covers','cover':cover,'rights':rights['illustrations']}],'series':draft.get('series'),'tags':draft['tags'],'discovery':draft['discovery'],'publication':{'status':'published'},'defaultEditionId':editions[0]['id'],'editions':editions}
    require(len(book['catalogueBlurb'])<=80,'catalogue blurb exceeds 80 characters')
    dump(story_dir/'book.json',book)
    print(f'{story}: {len(editions)} editions, {sum(len(e["chapters"]) for e in editions)} pages/chapters, {len(assets)} verified assets; candidate bundle only')

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('phase',choices=['manifests','book']);p.add_argument('--draft-dir',type=Path,required=True);p.add_argument('--out-dir',type=Path,required=True);p.add_argument('--materialised-root',type=Path);a=p.parse_args()
    require(not a.out_dir.exists(), 'refusing to overwrite an existing output directory')
    draft=load(a.draft_dir/'TITLE-DRAFT.json'); ledger=load(a.draft_dir/'ART-LEDGER.json');source=load(a.draft_dir/'RIGHTS-DRAFT.json');story,scenes,assets=validate(draft,ledger,source)
    # Write to a disposable sibling first. Failed validation cannot leave a
    # misleading partially assembled output directory for integration.
    a.out_dir.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=a.out_dir.parent,prefix='.story-title-') as work:
        candidate=Path(work)/'bundle'
        if a.phase=='manifests': write_manifests(candidate,story,scenes,assets)
        else: write_book(candidate,a.materialised_root,a.draft_dir,story,draft,ledger,source,scenes,assets)
        require(not a.out_dir.exists(),'output created concurrently; refusing to overwrite')
        candidate.rename(a.out_dir)
if __name__=='__main__': main()
