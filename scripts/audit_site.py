#!/usr/bin/env python3
"""Offline regression checks for local links, anchors, IDs, headings and image alt attributes."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import sys
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self,p):
        super().__init__(); self.ids=set(); self.errors=[]; self.links=[]; self.h1=0
        self.feed(p.read_text(encoding="utf-8"))
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="h1": self.h1+=1
        if "id" in a:
            if a["id"] in self.ids: self.errors.append("duplicate id "+a["id"])
            self.ids.add(a["id"])
        if tag=="img" and "alt" not in a: self.errors.append("missing alt")
        if tag=="img" and a.get("srcset"):
            self.links.extend(candidate.strip().split()[0] for candidate in a["srcset"].split(",") if candidate.strip())
        if tag in ("a","img","link","script","source","video","object","iframe"):
            for key in ("href","src","poster","data","data-deferred-pdf","data-catalog-src"):
                if a.get(key): self.links.append(a[key])
pages={p.resolve():Page(p) for p in [*ROOT.glob("*.html"),*(ROOT/"projects").glob("*.html")]}
errors=[]; count=0
for p,page in pages.items():
    errors.extend(f"{p.name}: {e}" for e in page.errors)
    if page.h1!=1: errors.append(f"{p.name}: expected one h1")
    for link in page.links:
        u=urlsplit(link)
        if u.scheme or u.netloc: continue
        path=unquote(u.path)
        target=((ROOT/path.lstrip("/")) if path.startswith("/") else (p.parent/path if path else p)).resolve()
        if target.is_dir(): target=target/"index.html"
        count+=1
        if not target.is_file(): errors.append(f"{p.name}: missing {link}"); continue
        if target in pages and u.fragment and unquote(u.fragment) not in pages[target].ids:
            if target.name=="projects.html" and (u.fragment.startswith("role-") or u.fragment in ("design","analysis","fabrication")): continue
            errors.append(f"{p.name}: broken anchor {link}")
print(f"Checked {len(pages)} pages and {count} local references")
for e in errors: print(e)
sys.exit(bool(errors))
