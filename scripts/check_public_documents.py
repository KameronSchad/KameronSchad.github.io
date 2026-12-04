"""Anonymous access checks: no connector credentials, no changes to permissions."""
import re, json, requests
from pathlib import Path
from urllib.parse import urlsplit
links=set()
for p in [*Path('.').glob('*.html'),*Path('projects').glob('*.html')]:
    links.update(re.findall(r'href="(https://(?:drive|docs)\.google\.com/[^"]+)"',p.read_text()))
    links.update('https://kameronschad.github.io/'+x for x in re.findall(r'href="(?:\.\./)?(assets/[^"#?]+\.(?:pdf|csv|docx|xlsx|step))',p.read_text(),re.I))
results=[]
for url in sorted(links):
    try:
        match=re.search(r'/document/d/([^/]+)',url)
        sheet=re.search(r'/spreadsheets/d/([^/]+)',url)
        drive=re.search(r'/file/d/([^/]+)',url)
        target=('https://docs.google.com/document/d/'+match[1]+'/export?format=pdf' if match else 'https://docs.google.com/spreadsheets/d/'+sheet[1]+'/export?format=xlsx' if sheet else 'https://drive.google.com/uc?export=download&id='+drive[1] if drive else url)
        with requests.get(target,stream=True,timeout=12,headers={'User-Agent':'Mozilla/5.0'},allow_redirects=True) as r:
            content_type=r.headers.get('Content-Type','')
            result='download response' if r.ok and not ('text/html' in content_type or 'accounts.google.com' in r.url) else 'not verified (HTML/login/error)'
            results.append({'url':url,'status':r.status_code,'result':result})
    except requests.RequestException: results.append({'url':url,'result':'not verified (network error)'})
Path('document-access.json').write_text(json.dumps(results,indent=2))
print('Anonymous document checks:',len(results),'verified:',sum(x['result']=='download response' for x in results))
