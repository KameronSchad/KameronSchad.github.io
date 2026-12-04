#!/usr/bin/env python3
"""Create lightweight previews; inspect public asset metadata without logging its contents."""
import re, json, subprocess, io, os, zipfile, collections, posixpath
from pathlib import Path
from urllib.parse import urlsplit, unquote
from PIL import Image, ImageOps
import pikepdf, cairosvg
ROOT=Path('.').resolve()
assets=ROOT/'assets'
counts=collections.Counter()
flags=[]
def flag(p, reason):
    flags.append({'file':str(p.relative_to(ROOT)), 'category':reason})
def safe_name(p):
    return p.name
# Preserve originals and their visual orientation. Remove descriptive image metadata,
# retaining color profiles and orientation where required for faithful display.
for p in sorted(assets.rglob('*')):
    if not p.is_file(): continue
    ext=p.suffix.lower()
    if ext in ('.jpg','.jpeg','.png','.webp'):
        counts['raster_files']+=1
        try:
            tags=json.loads(subprocess.check_output(['exiftool','-j','-G1','-EXIF:all','-XMP:all','-IPTC:all','-GPS:all','-Comment',str(p)],stderr=subprocess.DEVNULL))[0]
            sensitive=[k for k in tags if k!='SourceFile' and not k.endswith(':Orientation')]
            if sensitive:
                counts['raster_with_descriptive_metadata']+=1
                # ExifTool preserves compressed image samples. Keep orientation and ICC.
                result=subprocess.run(['exiftool','-overwrite_original','-all=','-tagsfromfile','@','-Orientation','-ICC_Profile',str(p)],capture_output=True)
                if result.returncode: flag(p,'image metadata cleanup needs review')
                else: counts['raster_cleaned']+=1
        except Exception: flag(p,'image metadata read failed')
    elif ext=='.pdf':
        counts['pdf_files']+=1
        try:
            with pikepdf.open(p) as pdf:
                if len(pdf.docinfo) or '/Metadata' in pdf.Root or any('/Metadata' in obj for obj in pdf.objects if isinstance(obj,(pikepdf.Dictionary,pikepdf.Stream))):
                    counts['pdf_with_embedded_metadata']+=1
                    for k in list(pdf.docinfo.keys()): del pdf.docinfo[k]
                    for obj in pdf.objects:
                        if isinstance(obj,(pikepdf.Dictionary,pikepdf.Stream)) and '/Metadata' in obj: del obj['/Metadata']
                    tmp=p.with_suffix('.tmp.pdf')
                    pdf.save(tmp)
                    with pikepdf.open(tmp) as q: assert len(q.pages)==len(pdf.pages)
                    os.replace(tmp,p)
                    counts['pdf_cleaned']+=1
                if '/EmbeddedFiles' in pdf.Root.get('/Names',{}): flag(p,'PDF embedded files require human review')
        except Exception: flag(p,'PDF metadata read/cleanup failed')
    elif ext in ('.docx','.xlsx','.pptx'):
        counts['office_files']+=1
        try:
            with zipfile.ZipFile(p) as z:
                import xml.etree.ElementTree as ET
                for n in z.namelist():
                    if n.startswith('docProps/') and n.endswith('.xml'):
                        root=ET.fromstring(z.read(n))
                        if any((e.text or '').strip() for e in root.iter() if e is not root): flag(p,'nonempty office document properties')
                    if re.search(r'(comments|people|customXml|externalLinks)/',n,re.I): flag(p,'office comments, custom data or external links require review')
        except Exception: flag(p,'office metadata read failed')
    elif ext in ('.step','.stp'):
        counts['step_files']+=1
        try:
            # Do not alter geometry or intended authorship; headers require review.
            header=p.read_text(errors='replace').split('ENDSEC;',1)[0]
            if 'FILE_NAME' in header: flag(p,'STEP file header requires manual provenance review')
        except Exception: flag(p,'STEP read failed')
    elif ext in ('.mp4','.mov','.glb','.gltf','.svg'):
        counts['other_media_files']+=1
        if ext in ('.mp4','.mov'):
            try:
                obj=json.loads(subprocess.check_output(['ffprobe','-v','quiet','-print_format','json','-show_format',str(p)]))
                if any(re.search(r'location|gps|creation_time|artist|author|comment',k,re.I) for k in obj.get('format',{}).get('tags',{})): flag(p,'video container metadata needs review')
            except Exception: flag(p,'video metadata read failed')
        if ext=='.svg' and re.search(r'<(?:[A-Za-z]+:)?metadata\b',p.read_text(errors='replace'),re.I): flag(p,'SVG metadata requires review')
# Only replace inline image sources. Existing full-resolution links remain unchanged.
def size(p):
    if p.suffix.lower()=='.svg':
        raw=p.read_text(errors='replace')[:12000]
        v=re.search(r'\bviewBox\s*=\s*["\x27]([\d.\s,-]+)["\x27]',raw)
        if v:
            a=[float(x) for x in re.split(r'[\s,]+',v.group(1).strip())]
            if len(a)==4 and a[2]>0 and a[3]>0: return round(a[2]),round(a[3])
        return None
    with Image.open(p) as im: return ImageOps.exif_transpose(im).size
def resolve(page, url):
    u=urlsplit(url)
    if u.scheme or u.netloc or not u.path: return None
    p=(ROOT/unquote(u.path.lstrip('/')) if u.path.startswith('/') else page.parent/unquote(u.path)).resolve()
    return p if p.is_relative_to(assets) and p.is_file() else None
def preview(p):
    target=assets/'previews'/(p.stem+'-'+p.suffix[1:].lower()+'.webp')
    target.parent.mkdir(exist_ok=True)
    with Image.open(p) as original:
        im=ImageOps.exif_transpose(original).convert('RGB')
        im.thumbnail((1600,1600),Image.Resampling.LANCZOS)
        im.save(target,'WEBP',quality=86,method=6)
    if target.stat().st_size>=p.stat().st_size:
        target.unlink(); return p
    return target
previews={}
pages=[*ROOT.glob('*.html'),*(ROOT/'projects').glob('*.html')]
for page in pages:
    s=page.read_text()
    def img(m):
        tag=m.group(0); src=re.search(r'\bsrc="([^"]+)"',tag)
        if not src: return tag
        p=resolve(page,src.group(1))
        if not p: return tag
        counts['local_static_images']+=1
        try:
            if p.suffix.lower() in ('.jpg','.jpeg','.png') and p.stat().st_size>600000:
                if p not in previews: previews[p]=preview(p)
                q=previews[p]
                if q!=p:
                    url=posixpath.relpath(q,page.parent)
                    tag=tag.replace(src.group(0),'src="'+url+'"')
                    counts['large_preview_references_replaced']+=1
                    p=q
            wh=size(p)
            if wh and not re.search(r'\bwidth=',tag) and not re.search(r'\bheight=',tag):
                tag=tag[:-1]+f' width="{wh[0]}" height="{wh[1]}">'
                counts['dimension_pairs_added']+=1
            if re.search(r'\bwidth=',tag) and re.search(r'\bheight=',tag): counts['dimensioned_static_images']+=1
        except Exception: flag(p,'image dimension/preview check failed')
        return tag
    s=re.sub(r'<img\b[^>]*>',img,s)
    if page.name not in ('404.html','settings.html'):
        canonical=re.search(r'<link rel="canonical" href="([^"]+)"',s)
        title=re.search(r'<title>(.*?)</title>',s)
        if canonical and 'property="og:url"' not in s: s=s.replace('</head>',f'<meta property="og:url" content="{canonical.group(1)}"></head>')
        og=re.search(r'<meta property="og:image" content="([^"]+)"',s)
        if og:
            url=og.group(1)
            if url.endswith('.svg'):
                src=ROOT/urlsplit(url).path.lstrip('/')
                dst=src.with_name(src.stem+'-social.png')
                cairosvg.svg2png(url=str(src),write_to=str(dst),output_width=1200,output_height=667)
                s=s.replace(url,url[:-4]+'-social.png')
            if 'property="og:image:alt"' not in s and title: s=s.replace('</head>',f'<meta property="og:image:alt" content="{title.group(1)}"></head>')
        if 'name="twitter:card"' not in s: s=s.replace('</head>','<meta name="twitter:card" content="summary_large_image"></head>')
    page.write_text(s)
counts['unique_optimized_previews']=sum(p!=q for p,q in previews.items())
counts['preview_bytes_saved']=sum(p.stat().st_size-q.stat().st_size for p,q in previews.items() if p!=q)
# Reports contain only filenames/categories and aggregate counts, never metadata values.
Path('maintenance-report.json').write_text(json.dumps({'counts':dict(counts),'review_flags':flags},indent=2))
print(json.dumps(dict(counts)))
