from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import urllib.request,urllib.parse,hashlib,subprocess,json,re,sys
from html.parser import HTMLParser
SHA='756672dc6fdfa192be78a579d50ef64155e9b15e'
base=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']
public=Path('public'); receipts=[{"path":"public/sprites/card-club/tutorial/host-boy.webp","size":70066,"sha":"e03e52a2ac84f07e892fe696248573f17ee66007","sha256":"81b1ac5ba8cfa299b48efaf22091c3eaee0edc86cb61e190a4b550c4be06fe98"},{"path":"public/sprites/card-club/tutorial/host-delinquent.webp","size":72960,"sha":"72d8e926ed34f496fc990217fde4ec69822b32b3","sha256":"8432ea93e36e9735abe8c5550540970543f24f367b778bd2babff6f421decb6b"},{"path":"public/sprites/card-club/tutorial/host-geek.webp","size":100660,"sha":"1c12f900778f5156407eefde4e75baf19b2f9f6d","sha256":"d1bf93010facaed35540e9d1739b676435f44066376a6ebb36268efb52eb639f"},{"path":"public/sprites/card-club/tutorial/host-girl.webp","size":67888,"sha":"4427ac98b5726bfeefa40f6e4af2a919fe3ac05d","sha256":"8fc9b1762a2f377930a9f12a236cbb5aaa529bc038f70f2623d6e632f3678fa6"},{"path":"public/sprites/card-club/tutorial/host-gyaru.webp","size":90322,"sha":"210046bee48c31a413c83822f1d9671a65881188","sha256":"ca0359b5906f7bd7d1d8386b24fa1a450f0391b19c6226fcdff8aa2be560b21e"},{"path":"public/sprites/card-club/tutorial/host-office.webp","size":75590,"sha":"55290b314074312812a90ea52d79663efafbabeb","sha256":"c12207ec104c6d8f94c5a10383bb3f3bf05f48128887fd2523cf3b6ef2a11efc"},{"path":"public/sprites/card-club/tutorial/host-senior-man.webp","size":90228,"sha":"68e3fa06d6352794feabafe1ff5a8b247e390d55","sha256":"e689eb11330a67a9b012c374b7fc018c0d0bd49b957c51bfcaf470e8ec16e37b"},{"path":"public/sprites/card-club/tutorial/host-senior-woman.webp","size":119686,"sha":"3e05f56eeceefc2c4b18fd63eed2f6edfb81dfca","sha256":"c7b077fe3e75c37a366518dc8e0c3d11a6643b61b72f4835fa09d07566e6220e"},{"path":"public/sprites/card-club/tutorial/host-sporty.webp","size":101744,"sha":"c44a75b15f9de8c3c7567e0a2a3ff20180703361","sha256":"f5c2fc4047646076e50a926f1008e5e5e20c274812e79841045e68e30e4d5e75"},{"path":"public/sprites/card-club/tutorial/host-thoughtful.webp","size":59582,"sha":"ca8b046c664833f793d17fdb2951bc9fff4d7d32","sha256":"0996034fae3c7912161510ac5b6b5026bc9785c9d57813ef7291a5a9f3be7f2f"}];expectedAndroid=(public/'android-asset-pack-manifest.json').read_bytes()
data=Path('src/mini-games/card-club/tutorialContent.ts').read_text('utf8');stories=json.loads(re.search(r'export const tutorialStories:[^\n]+ = (\{[\s\S]+\});\s*$',data).group(1))
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
def gitrows(prefix):
 rows={}
 for line in git('ls-tree','-r',SHA,'public/'+prefix).splitlines():
  mode,typ,sha,path=line.replace('\t',' ',1).split(' ',3);rows[path[7:]]=sha
 return rows
voiceprefix=['sfx/table-declarations/','sfx/card-club-recommended-declarations/']
voiceTrees={p:gitrows(p) for p in voiceprefix}
assert [len(voiceTrees[p]) for p in voiceprefix]==[2314,2626]
assert git('rev-parse',SHA+':public/sfx/table-declarations')=='80df6635aeb9d9d273bcc2999a23b17a2ce19f49'
assert git('rev-parse',SHA+':public/sfx/card-club-recommended-declarations')=='6a055b0442f9274aa5b64fd8bb89678bca62f114'
assert git('rev-parse',SHA+':public/kotoba-chibi')=='1f5c5609f001443669bf6d4b715d84986e92ca3a'
def sha256(b):return hashlib.sha256(b).hexdigest()
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def get(root,path,query=True):
 url=urllib.parse.urljoin(root,urllib.parse.quote(path,safe='/-._~'))+('?tutorial-proof='+SHA[:12] if query else '')
 req=urllib.request.Request(url,headers={'User-Agent':'Learning-Rogue-release-asset-verification/1.0','Cache-Control':'no-cache','Accept-Encoding':'identity'})
 with urllib.request.urlopen(req,timeout=35) as r:
  b=r.read();return b,{'status':r.status,'mime':r.headers.get_content_type(),'size':len(b),'sha256':sha256(b),'gitsha':gitsha(b),'url':r.geturl()}
def manifestrows(manifest,prefix):
 return {x['path']:{'path':x['path'],'size':x['size'],'sha256':x.get('sha256',x.get('revision'))} for p in manifest['packs'].values() for x in p['files'] if x['path'].startswith(prefix)}
expectedAndroidData=json.loads(expectedAndroid)
newExpected=manifestrows(expectedAndroidData,voiceprefix[1])
assert len(newExpected)==2626 and set(newExpected)==set(voiceTrees[voiceprefix[1]])
portraitRows=[x for x in receipts if x['path'].startswith('public/sprites/card-club/tutorial/')]
assert len(portraitRows)==10
def verify_bundle(root):
 idx,idxr=get(root,''); h=idx.decode('utf8')
 class IndexParser(HTMLParser):
  def __init__(self):super().__init__();self.scripts=[];self.styles=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs);src=a.get('src','');href=a.get('href','')
   if tag=='script' and 'assets/' in src and urllib.parse.urlparse(src).path.endswith('.js'):self.scripts.append(src)
   if tag=='link' and 'assets/' in href and urllib.parse.urlparse(href).path.endswith('.css'):self.styles.append(href)
 parser=IndexParser();parser.feed(h)
 # Some production HTML contains inline script scheduling with all entry URLs,
 # not individual script src attributes. Inspect ALL actual entry imports.
 scripts=set(parser.scripts+re.findall(r'(?:[\w./-]*assets/)?index-[\w.-]+\.js',h))
 indexNames=sorted({urllib.parse.urlparse(x).path.split('/')[-1] for x in scripts})
 assert indexNames,idxr
 print('Actual index entry assets',root,indexNames,flush=True)
 chunks={}
 def fetch(names):
  fresh=sorted(set(names)-set(chunks))
  def run(n):
   body,meta=get(root,'assets/'+n);return n,(body,meta)
  with ThreadPoolExecutor(max_workers=5) as ex:
   chunks.update(ex.map(run,fresh))
 def js_text():
  return '\n'.join(b.decode('utf8') for n,(b,_) in chunks.items() if n.endswith('.js'))
 def refs(t):
  return set(re.findall(r'["\'](?:\./|(?:\./)?assets/|/math-rogue/assets/)?([\w.-]+\.(?:js|css))["\']',t))
 fetch(indexNames)
 indexText=js_text()
 print('Index chunk byte lengths',[(n,chunks[n][1]['size']) for n in indexNames],flush=True)
 names={n for n in refs(indexText)|set(re.findall(r'[\w.-]*CardClub[\w.-]*\.(?:js|css)',indexText)) if 'cardclub' in n.lower() or 'card-club' in n.lower()}
 fetch(names)
 # Follow shared/static entry imports if the route chunk has a generic name.
 # Stop immediately upon reaching the actual tutorial, rather than fetching
 # unrelated game resources or all minigame chunks.
 for _ in range(3):
  if 'cc-tutorial-open' in js_text():break
  nearby=refs(js_text())-set(chunks)
  interesting={n for n in nearby if n.endswith('.js') and re.search(r'card|club|mini|game|index|chunk|router',n,re.I)}
  if not interesting:break
  fetch(sorted(interesting)[:40])
 allJS=js_text()
 assert 'cc-tutorial-open' in allJS,'actual tutorial component not found through entry chunk imports: '+str(sorted(chunks))
 def includes(s):
  return s in allJS or json.dumps(s,ensure_ascii=True)[1:-1] in allJS or json.dumps(s,ensure_ascii=False)[1:-1] in allJS
 missing=[]
 for id,story in stories.items():
  for s in [*story['intro'],*story['quiz']['prompt'],*story['trivia']]:
   if not includes(s):missing.append([id,s])
 assert not missing,'tutorial text absent from current public chunks: '+str(missing[:3])
 assert len(stories)==39
 if 'kotoba-chibi/worker.js' not in allJS:
  deps={n for n in refs(allJS)|set(re.findall(r'[\w.-]*(?:chibi|KotobaLife)[\w.-]*\.js',allJS,re.I)) if re.search(r'chibi|kotoba',n,re.I) and n.endswith('.js')}
  fetch(deps)
  assert 'kotoba-chibi/worker.js' in js_text(),'compiled chibi route missing'
 for p in portraitRows: assert p['path'].split('/')[-1].split('.')[0].removeprefix('host-') in allJS
 cssNames={urllib.parse.urlparse(x).path.split('/')[-1] for x in parser.styles}|{n for n in refs(js_text()) if n.endswith('.css') and re.search('cardclub|card-club|index',n,re.I)}
 fetch(cssNames)
 allCSS='\n'.join(b.decode('utf8') for n,(b,_) in chunks.items() if n.endswith('.css'))
 assert '.cc-tutorial' in allCSS and 'max-height:360px' in allCSS, 'tutorial CSS not present'
 return {'index':idxr,'index_chunks':{n:chunks[n][1] for n in indexNames},'tutorial_chunks':{n:z for n,(_,z) in chunks.items()},'stories':len(stories),'exact_story_fields':39*9}
def verify_one(root):
 a,ar=get(root,'android-asset-pack-manifest.json');assert a==expectedAndroid, 'Android manifest not at exact expected version: '+str(ar)
 w,wr=get(root,'web-asset-manifest.json');wm=json.loads(w);am=json.loads(a)
 print('Exact Android version and Web manifest read',root,ar['sha256'],wr['sha256'],flush=True)
 webPortraits=manifestrows(wm,'sprites/card-club/tutorial/'); androidPortraits=manifestrows(am,'sprites/card-club/tutorial/')
 assert len(webPortraits)==len(androidPortraits)==10
 def image(row):
  p=row['path'][7:];b,z=get(root,p)
  assert z['status']==200 and z['mime']=='image/webp' and z['sha256']==row['sha256'] and z['size']==row['size'] and b[:4]==b'RIFF' and b[8:12]==b'WEBP',p
  if b[12:16]==b'VP8X':
   width=int.from_bytes(b[24:27],'little')+1;height=int.from_bytes(b[27:30],'little')+1;alpha=bool(b[20]&0x10)
  elif b[12:16]==b'VP8L' and b[20]==0x2f:
   bits=int.from_bytes(b[21:25],'little');width=(bits&0x3fff)+1;height=((bits>>14)&0x3fff)+1;alpha=bool((bits>>28)&1)
  else:raise AssertionError('transparent WebP container expected: '+p)
  assert (width,height,alpha)==(1024,1024,True),p
  for m in [webPortraits,androidPortraits]:assert {k:m[p][k] for k in ('path','sha256','size')}=={'path':p,'sha256':row['sha256'],'size':row['size']},p
  return {'path':p,**z}
 with ThreadPoolExecutor(max_workers=5) as ex: images=list(ex.map(image,portraitRows))
 voiceInfo={}
 for prefix in voiceprefix:
  webRows=manifestrows(wm,prefix); gitRows=voiceTrees[prefix]
  assert set(webRows)==set(gitRows),prefix+' manifest path-set mismatch'
  expectedCount=2314 if prefix==voiceprefix[0] else 2626
  expectedBytes=15758936 if prefix==voiceprefix[0] else 50495371
  assert len(webRows)==expectedCount and sum(a['size'] for a in webRows.values())==expectedBytes
  if prefix==voiceprefix[1]:
   for p,x in webRows.items():assert x['size']==newExpected[p]['size'] and x['sha256']==newExpected[p]['sha256']
  byHero={}
  for p in sorted(gitRows):byHero.setdefault(p[len(prefix):].split('/')[0],[]).append(p)
  assert len(byHero)==26
  picks=[xs[len(xs)//2] for xs in byHero.values()]
  def actualVoice(p):
   b,z=get(root,p);assert z['status']==200 and z['gitsha']==gitRows[p] and z['sha256']==webRows[p]['sha256'] and z['size']==webRows[p]['size'],p
   assert z['mime'] in (['audio/mpeg','audio/mp3'] if p.endswith('.mp3') else ['audio/ogg','application/ogg']),[p,z['mime']]
   return {'path':p,**z}
  with ThreadPoolExecutor(max_workers=5) as ex:reps=list(ex.map(actualVoice,picks))
  voiceInfo[prefix]={'manifest_count':len(webRows),'manifest_total_bytes':expectedBytes,'manifest_rows_sha256':sha256(json.dumps(sorted(webRows.values(),key=lambda x:x['path']),ensure_ascii=False,sort_keys=True).encode()),'actual_representative_assets':reps}
 worker,workerMeta=get(root,'kotoba-chibi/worker.js');assert workerMeta['gitsha']==git('rev-parse',SHA+':public/kotoba-chibi/worker.js')
 report={'origin':root,'web_manifest':wr,'android_manifest':ar,'web_content_version':wm.get('contentVersion'),'android_content_version':am.get('contentVersion'),'portraits':images,'declarations':voiceInfo,'worker':workerMeta}
 print('PASS actual HTTP assets',root,len(images),'exact transparent WebP images',sum(r['size'] for r in images),'bytes, 4940 declaration manifest paths, 52 actual voice clips all 26 heroes in old and new, exact worker',flush=True)
 try:
  report.update(verify_bundle(root))
  print('PASS compiled actual payload',root,report['stories'],'stories',report['exact_story_fields'],'exact story signatures and CSS',list(report['tutorial_chunks']),flush=True)
 except Exception as e:
  report['bundle_error']=str(e);print('BUNDLE CHECK ISSUE',root,str(e),flush=True)
 return report
reports=[]
for root in base:
 try:reports.append(verify_one(root))
 except Exception as e:
  reports.append({'origin':root,'asset_error':str(e)});print('ASSET CHECK ISSUE',root,str(e),flush=True)
 Path('card-tutorial-public-audit.json').write_text(json.dumps({'main':SHA,'origins':reports},ensure_ascii=False,indent=2))
assert len(reports)==2 and all('asset_error' not in r and 'bundle_error' not in r for r in reports), 'Incomplete public proof; see printed errors and partial receipt'
for key in ['index_chunks','tutorial_chunks']:
 assert {n:x['sha256'] for n,x in reports[0][key].items()}=={n:x['sha256'] for n,x in reports[1][key].items()},key
for k in ['web_manifest','android_manifest','worker']:assert reports[0][k]['sha256']==reports[1][k]['sha256'],k
for prefix in voiceprefix:assert reports[0]['declarations'][prefix]['manifest_rows_sha256']==reports[1]['declarations'][prefix]['manifest_rows_sha256']
print('PASS both origins exact compiled chunks, manifests, 20 portrait files and protected declaration routes.')
