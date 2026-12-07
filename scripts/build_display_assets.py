#!/usr/bin/env python3
"""Generate display derivatives without changing original engineering assets.
Run in a clean checkout; full-resolution links remain untouched."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re, json, hashlib, collections, subprocess, posixpath
from PIL import Image, ImageOps
import cairosvg
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets'
OUT=ASSETS/'responsive'
OUT.mkdir(exist_ok=True)
pages=[*ROOT.glob('*.html'),*(ROOT/'projects').glob('*.html')]
cache={}
report={'responsive_sources':0,'variants':0,'variant_bytes':0,'photo_svg_previews':0,'cfd_svg_previews':0,'minified_files':0,'minified_bytes_saved':0,'duplicates':[]}
def resolve(page,url):
    u=urlsplit(url)
    if u.scheme or u.netloc or not u.path:return None
    p=(ROOT/unquote(u.path.lstrip('/')) if u.path.startswith('/') else page.parent/unquote(u.path)).resolve()
    return p if p.is_relative_to(ROOT) and p.is_file() else None
def rel(page,p):return posixpath.relpath(p,page.parent)
def variants(p):
    if p in cache:return cache[p]
    if p.suffix.lower() not in ('.jpg','.jpeg','.png','.webp','.svg'):return []
    is_svg=p.suffix.lower()=='.svg'
    if is_svg and not (p.name.startswith('claw-showcase-') or p.parent.name=='cfd'):return []
    if is_svg:
        import io
        # Derive raster display previews only; preserve original SVG in lightbox/download.
        raw=cairosvg.svg2png(url=str(p),output_width=1600)
        im=Image.open(io.BytesIO(raw)).convert('RGBA')
    else:
        with Image.open(p) as original:
            im=ImageOps.exif_transpose(original).copy()
        im=im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
    w,h=im.size
    if w<480 or (not is_svg and p.stat().st_size<25000):cache[p]=[];return []
    results=[]
    identity=hashlib.sha256(str(p.relative_to(ROOT)).encode()).hexdigest()[:8]
    # Small screens use 480/800 px; large and high-DPI displays can use 1200/1600.
    for target in sorted(set(min(w,v) for v in [480,800,1200,1600])):
        if target>=w and not is_svg:continue
        out=OUT/f'{p.stem}-{identity}-{target}.webp'
        resized=im.resize((target,max(1,round(h*target/w))),Image.Resampling.LANCZOS)
        # Retain more detail for technical charts than for photographs.
        resized.save(out,'WEBP',quality=92 if is_svg or 'cfd' in p.name else 88,method=6)
        if out.stat().st_size>=p.stat().st_size:out.unlink();continue
        results.append((out,target))
        report['variants']+=1;report['variant_bytes']+=out.stat().st_size
    if results:
        report['responsive_sources']+=1
        if is_svg:report['cfd_svg_previews' if p.parent.name=='cfd' else 'photo_svg_previews']+=1
    cache[p]=results
    return results
def img_replace(page,tag):
    src=re.search(r'\bsrc="([^"]+)"',tag)
    if not src or 'srcset=' in tag or 'id="rocket-static-image"' in tag or 'data-morph-fallback' in tag:return tag
    p=resolve(page,src.group(1))
    if not p or not p.is_relative_to(ASSETS):return tag
    v=variants(p)
    if not v:return tag
    width=re.search(r'\bwidth="(\d+)"',tag)
    declared=int(width.group(1)) if width else 1200
    # Layout-aware hints: directory cards, timeline and portrait slots are smaller.
    if page.name=='timeline.html':sizes='(max-width:760px) 280px, 160px'
    elif page.name=='projects.html':sizes='(max-width:760px) calc(100vw - 32px), 540px'
    elif 'fetchpriority="high"' in tag:sizes='(max-width:760px) calc(100vw - 32px), 520px'
    else:sizes=f'(max-width:760px) calc(100vw - 32px), {min(declared,1050)}px'
    candidates=[f'{rel(page,q)} {w}w' for q,w in v]
    if p.suffix.lower()!='.svg':
        with Image.open(p) as im: original_width=ImageOps.exif_transpose(im).width
        if original_width>v[-1][1]:candidates.append(f'{src.group(1)} {original_width}w')
    # Keep original as fallback; modern browsers choose a derivative.
    return tag[:-1]+' srcset="'+', '.join(candidates)+'" sizes="'+sizes+'">'
minified={}
def minify(page,url):
    p=resolve(page,url)
    if not p or p.parent!=ROOT or p.suffix not in ('.css','.js'):return url
    if '.min.' in p.name:
        source=p.with_name(p.name.removesuffix('.min'+p.suffix))
        if not source.is_file():return url
        p=source
    if p not in minified:
        q=p.with_name(p.name+'.min'+p.suffix)
        # Transform only, never bundle or rename public identifiers.
        subprocess.run(['npx','--no-install','esbuild',str(p),'--minify','--legal-comments=inline','--outfile='+str(q)],check=True)
        minified[p]=q;report['minified_files']+=1
        report['minified_bytes_saved']+=p.stat().st_size-q.stat().st_size
    return ('/'+minified[p].relative_to(ROOT).as_posix() if url.startswith('/') else rel(page,minified[p]))+'?v='+hashlib.sha256(minified[p].read_bytes()).hexdigest()[:12]
for page in pages:
    s=page.read_text()
    s=re.sub(r'<img\b[^>]*>',lambda m:img_replace(page,m.group(0)),s)
    s=re.sub(r'(<(?:link|script)\b[^>]*?\b(?:href|src)=")([^"]+)(?=")',lambda m:m.group(1)+minify(page,m.group(2)),s)
    page.write_text(s)
# Byte-identical originals remain intact; report duplicates rather than deleting public paths.
byhash=collections.defaultdict(list)
for p in ASSETS.rglob('*'):
    if p.is_file() and not p.is_relative_to(OUT):
        byhash[hashlib.sha256(p.read_bytes()).hexdigest()].append(str(p.relative_to(ROOT)))
report['duplicates']=[x for x in byhash.values() if len(x)>1]
Path('performance-report.json').write_text(json.dumps(report,indent=2))
print(json.dumps({k:v for k,v in report.items() if k!='duplicates'}))
