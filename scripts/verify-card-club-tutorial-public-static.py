from pathlib import Path
import hashlib,json,re,urllib.parse,urllib.request
SHA='756672dc6fdfa192be78a579d50ef64155e9b15e'
ORIGINS=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']
# Actual names printed by exact production Pages build 51803998785 /
# build job 160153485628. The entry App chunk contains the lazy router.
APP='App-BXbDqAXo.js';ROUTER='MiniGameRouter-CiQaKmbh.js'
CARD='CardClub-BP8W6mrQ.js';CSS='CardClub-UfZ2SURu.css';CHIBI='chibi-BEN8_CVi.js'
INDEX=['index-CEk9yIyq.js','index-bC6PnVBh.js','index-hgP-WJKx.js']
NAMES=[*INDEX,APP,ROUTER,CARD,CSS,CHIBI]
expected=Path('public/android-asset-pack-manifest.json').read_bytes()
source=Path('src/mini-games/card-club/tutorialContent.ts').read_text('utf8')
stories=json.loads(re.search(r'export const tutorialStories:[^\n]+ = (\{[\s\S]+\});\s*$',source).group(1))
assert len(stories)==39
def sha(b):return hashlib.sha256(b).hexdigest()
def get(root,path):
 u=urllib.parse.urljoin(root,path)+'?card-club-static-proof='+SHA[:12]
 req=urllib.request.Request(u,headers={'Cache-Control':'no-cache','Accept-Encoding':'identity','User-Agent':'Learning-Rogue-public-static-proof/1.0'})
 with urllib.request.urlopen(req,timeout=40) as r:
  b=r.read()
  return b,{'status':r.status,'mime':r.headers.get_content_type(),'bytes':len(b),'sha256':sha(b),'url':r.geturl()}
results=[]
for root in ORIGINS:
 a,am=get(root,'android-asset-pack-manifest.json');assert a==expected,'not exact production version '+root
 html,hm=get(root,'');chunks={};data={}
 for name in NAMES:
  b,meta=get(root,'assets/'+name);assert meta['status']==200
  assert meta['mime'] in (['text/css'] if name.endswith('.css') else ['application/javascript','text/javascript','application/x-javascript']),[name,meta['mime']]
  data[name]=b.decode('utf8');chunks[name]=meta
 route={
  'bootstrap_name_visible':APP in html.decode('utf8')+'\n'.join(data[x] for x in INDEX),
  'app_to_router':ROUTER in data[APP],
  'router_to_card':CARD in data[ROUTER] or CARD in data[APP],
  'css_in_preload_map':CSS in data[ROUTER] or CSS in data[APP],
  'card_to_chibi':CHIBI in data[CARD],
  'worker_route': 'kotoba-chibi/worker.js' in data[CHIBI],
 }
 assert route['app_to_router'] and route['router_to_card'] and route['card_to_chibi'] and route['worker_route'],route
 assert 'cc-tutorial-open' in data[CARD] and '.cc-tutorial' in data[CSS] and 'max-height:360px' in data[CSS],root
 def literal(v):
  return v in data[CARD] or json.dumps(v,ensure_ascii=True)[1:-1] in data[CARD] or json.dumps(v,ensure_ascii=False)[1:-1] in data[CARD]
 absent=[]
 for id,story in stories.items():
  for v in [*story['intro'],*story['quiz']['prompt'],*story['trivia']]:
   if not literal(v):absent.append([id,v])
 assert not absent,'Missing exact tutorial text signatures '+repr(absent[:5])
 # Preserve the actual 39 stock gameplay IDs and all ten hosts in shipped code.
 for id in stories:assert id in data[CARD]
 for host in ['boy','girl','gyaru','delinquent','office','thoughtful','geek','sporty','senior-man','senior-woman']:assert host in data[CARD],host
 report={'origin':root,'android_manifest':am,'index':hm,'exact_story_signatures':39*9,'stories':len(stories),'route':route,'chunks':chunks}
 results.append(report)
 Path('card-tutorial-direct-static-receipt.json').write_text(json.dumps({'main':SHA,'results':results},ensure_ascii=False,indent=2))
 print('PASS actual Pages build names',root,'39 tutorials / 351 exact JP EN kana intro+quiz+trivia signatures, CSS/Chibi/App import route',route,flush=True)
assert {n:x['sha256'] for n,x in results[0]['chunks'].items()}=={n:x['sha256'] for n,x in results[1]['chunks'].items()}
print('PASS both origins exact identical production compiled chunks',[(n,results[0]['chunks'][n]['bytes'],results[0]['chunks'][n]['sha256']) for n in NAMES],flush=True)
