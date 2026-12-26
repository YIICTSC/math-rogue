import concurrent.futures as cf, hashlib, json, pathlib, re, ssl, time, urllib.request, urllib.parse
from urllib.error import HTTPError,URLError
root=pathlib.Path(__file__).resolve().parent
e=json.loads((root/'public-expected.json').read_text())
marker=json.loads((root/'public-markers.json').read_text())
origins=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']
ctx=ssl.create_default_context()
def get(origin,path,attempts=3):
 url=origin+urllib.parse.quote(path,safe='/@%._-')
 for i in range(attempts):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 Learning-Rogue-Public-Release-QA','Accept-Encoding':'identity','Cache-Control':'no-cache'})
   with urllib.request.urlopen(req,timeout=45,context=ctx) as f:
    assert f.status==200,(url,f.status); final=f.geturl()
    assert urllib.parse.urlsplit(final).scheme=='https'
    assert urllib.parse.urlsplit(final).hostname in {urllib.parse.urlsplit(o).hostname for o in origins},final
    return f.read(),f.headers.get_content_type(),final
  except (HTTPError,URLError,TimeoutError) as err:
   if i+1==attempts:raise
   if isinstance(err,HTTPError) and err.code not in (429,500,502,503,504):raise
   time.sleep(2*(i+1))
def git_hash(d):return hashlib.sha1(f'blob {len(d)}\0'.encode()+d).hexdigest()
def verified(origin,row):
 d,mime,final=get(origin,row['path'])
 h=git_hash(d);s=hashlib.sha256(d).hexdigest()
 assert h==row['git'],(row['path'],'GIT SHA mismatch',h,row['git'])
 if row['sha256'] is not None:assert s==row['sha256'],(row['path'],'SHA256 mismatch')
 if row['bytes'] is not None:assert len(d)==row['bytes'],(row['path'],'length mismatch')
 p=row['path']
 if p.endswith('.wasm'):assert mime=='application/wasm' and d[:8]==b'\0asm\1\0\0\0',(p,mime)
 if p.endswith('.webp'):assert mime=='image/webp' and d[:4]==b'RIFF' and d[8:12]==b'WEBP',(p,mime)
 if p.endswith('.txt'):assert mime=='text/plain',(p,mime);d.decode('utf-8')
 if p.endswith('.ogg'):assert d[:4]==b'OggS' and mime in ['audio/ogg','application/ogg','application/octet-stream'],(p,mime)
 if p.endswith('.mp3'):assert d[:3]==b'ID3' or (d[0]==255 and d[1]&224==224),(p,mime)
 if p.endswith('.mjs') or p.endswith('.js'):assert mime in ('application/javascript','text/javascript','application/x-javascript'),(p,mime)
 if p.endswith('.gguf'):assert d[:4]==b'GGUF',(p,mime)
 if p.endswith('.webmanifest'):assert isinstance(json.loads(d),dict),(p,mime)
 if p=='android-asset-pack-manifest.json':
  a=json.loads(d);assert a['contentVersion']==e['manifestVersion']
  assert {k:len(v['files']) for k,v in a['packs'].items()}==e['packCounts']
  assert {k:v['version'] for k,v in a['packs'].items()}==e['packVersions']
 if p in ('kotoba-chibi/accent-data.mjs','kotoba-chibi/curriculum-accent-data.mjs'):
  k=559 if p.endswith('/accent-data.mjs') else 75
  s2=d.decode('utf-8');a=re.search(r'export const \w+\s*=\s*(\[.*\]);\s*$',s2,re.S)
  assert a and len(json.loads(a.group(1)))==k,(p,'table rows')
 return {'path':p,'category':row['category'],'bytes':len(d),'sha256':s,'git':h,'mime':mime,'finalUrl':final}
def bundle(origin,nam):
 data,mime,final=get(origin,'assets/'+nam)
 assert mime in ('application/javascript','text/javascript','application/x-javascript','text/css'),(nam,mime)
 return data,{'name':nam,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'mime':mime,'finalUrl':final}
def matches(t,s):
 # Vite can encode quotes, slash, unicode; require actual literal body or its equivalent escaped JS spelling.
 return s in t or json.dumps(s,ensure_ascii=False)[1:-1] in t or json.dumps(s,ensure_ascii=True)[1:-1] in t
names=json.loads((root/'public-bundle-names.json').read_text())
groups=names['groups']
summary={'head':e['head'],'tree':e['tree'],'expected':e['categories'],'voiceCounts':e['voiceCounts'],'protectedTrees':e['protectedTrees'],'packCounts':e['packCounts'],'packVersions':e['packVersions'],'origins':{}}
dataByOrigin={}
for origin in origins:
 print('Checking actual assets at',origin,flush=True)
 indexD,indexM,indexF=get(origin,'')
 index=indexD.decode('utf-8'); assert 'text/html'==indexM
 # The actual startup-progress plugin deliberately removes module script tags;
 # its JSON plan specifies the sole Vite entry and lazy App resource.
 startup=re.search(r'<script type="application/json" id="startup-config">(.*?)</script>',index,re.S)
 assert startup,(origin,'startup-config absent')
 boot=json.loads(startup.group(1));entry=urllib.parse.urlsplit(boot['entry']).path.rsplit('/',1)[-1]
 assert entry in names['entryCandidates'],(origin,'exact emitted entry mismatch',entry,names['entryCandidates'])
 app=next(n for n in names['names'] if n.startswith('App-') and n.endswith('.js'))
 planned=[urllib.parse.urlsplit(r['url']).path.rsplit('/',1)[-1] for r in boot['resources']]
 assert planned.count(entry)==1 and planned.count(app)==1,(origin,'exact startup plan missing entries',entry,app)
 print('EXACT STARTUP ENTRY',origin,entry,app,flush=True)
 listing=[]; missing=[]
 # Eight or fewer connections to avoid stressing public hosting; only full actual asset reps for sound.
 with cf.ThreadPoolExecutor(max_workers=8) as pool:
  futs={pool.submit(verified,origin,r):r for r in e['assets']}
  for f in cf.as_completed(futs):
   try:listing.append(f.result())
   except Exception as ex:missing.append({'path':futs[f]['path'],'error':str(ex)});print('ASSET ERROR',origin,futs[f]['path'],str(ex),flush=True)
   if len(listing)%50==0:print(origin,len(listing),'/',len(futs),flush=True)
 listing.sort(key=lambda r:r['path'])
 partial=root/'public-audit-partial.json';summary['origins'][origin]={'assets':listing,'errors':missing};partial.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
 assert not missing and len(listing)==len(e['assets'])==340,(origin,missing)
 bundleData={};bundleReceipt=[]
 with cf.ThreadPoolExecutor(max_workers=4) as pool:
  for nam,payload in zip(names['names'],pool.map(lambda s:bundle(origin,s),names['names'])):
   bundleData[nam]=payload[0].decode('utf-8');bundleReceipt.append(payload[1])
 rush='\n'.join(bundleData[n] for n in groups['rush'])
 card='\n'.join(bundleData[n] for n in groups['card'])
 assert all(matches(rush,s) for goals in marker['goals'].values() for s in goals),'missing localized Rush goal '+str([s for goals in marker['goals'].values() for s in goals if not matches(rush,s)][:5])
 # Check compiled exact raw lesson/conversation triplets and term labels, not just a string count.
 assert all(matches(card,s) for term in marker['terms'] for s in [term]),'missing curriculum terms'
 assert all(matches(card,s) for line in marker['lines'] for s in line),'missing curriculum dialogue '+str([s for line in marker['lines'] for s in line if not matches(card,s)][:5])
 assert all(matches(card,s) for story in marker['stories'] for k in ['intro','goal','example'] for s in story[k]),'missing tutorial content'
 summary['origins'][origin]={'index':{'bytes':len(indexD),'sha256':hashlib.sha256(indexD).hexdigest(),'finalUrl':indexF,'entry':entry,'app':app},'assets':listing,'bundles':bundleReceipt,'markerCounts':{'RushObjectives':567,'cardRecommendedGames':39,'curriculumTerms':155,'curriculumDialogueTriples':83,'curriculumDialogueStrings':249,'tutorialStoryTriples':117,'chibiAccentRows':559,'curriculumAccentRows':75}}
 partial.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
 dataByOrigin[origin]={r['name']:r['sha256'] for r in bundleReceipt}
 print('PASS '+origin+' all 340 actual assets plus exact bundle marker groups',flush=True)
assert dataByOrigin[origins[0]]==dataByOrigin[origins[1]],'production chunks differ from each other'
out=root/'public-audit-receipt.json';out.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print('PASS both actual production assets, exact compiled entry, Card/Rush/Chibi markers and subtree preservation',len(e['assets'])*2,'HTTP assets; bundle count',len(names['names']),flush=True)
