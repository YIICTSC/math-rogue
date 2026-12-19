import assert from 'node:assert/strict';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import sharp from 'sharp';

const width=Number(process.env.PORTRAIT_W||390),height=Number(process.env.PORTRAIT_H||844);
const out=process.env.QA_OUTPUT||'tmp/lantern-portrait-cast',entry='.lantern-all-cast-'+process.pid+'.tsx';
let vite,browser;
try{
 await mkdir(out,{recursive:true});
 await writeFile(entry,`import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Portrait} from './src/mini-games/lantern-war/art';
import {StoryPortraitCast} from './src/mini-games/lantern-war/StoryPortraitCast';
import {HEROES} from './src/mini-games/lantern-war/roster';
import {ENDLESS_CAST,recruitLines} from './src/mini-games/lantern-war/endlessRoster';
import {CHAPTERS,SUPPORTS,supportLines} from './src/mini-games/lantern-war/story';
import {FIELD_QUESTS,fieldLines} from './src/mini-games/lantern-war/world';
import {BANTERS} from './src/mini-games/lantern-war/banter';
import {LanternVacation} from './src/mini-games/lantern-war/vacationArt';
import {selectStoryPortraitActors,storyPortraitMeasurement} from './src/mini-games/lantern-war/storyPortraitFraming';
import './src/styles.css';
import './src/mini-games/lantern-war/lantern-war.css';
const root=createRoot(document.getElementById('root'));
const ids=HEROES.map(h=>h.id),known=new Set(ids);
const contexts={main:[],support:[],side:[],voyage:[],banter:[]};
for(const ch of CHAPTERS)contexts.main.push({lines:ch.intro},{lines:ch.outro});
for(let i=0;i<SUPPORTS.length;i++)for(let rank=0;rank<3;rank++)contexts.support.push({lines:supportLines(i,rank),support:SUPPORTS[i]});
for(const q of FIELD_QUESTS)contexts.side.push({lines:fieldLines(q.id),guest:q.hero});
for(const h of HEROES)contexts.voyage.push({lines:recruitLines(h.id).map(l=>({...l,who:l.who==='end-vesper'&&h.id!=='end-vesper'?h.id:l.who}))});
for(const b of BANTERS)contexts.banter.push({lines:b.lines});
const checkContext=()=>{
 const report={};
 for(const [kind,scenes] of Object.entries(contexts)){
  const partners=new Set(),unknown=new Set();let count=0;
  for(const {lines,support,guest} of scenes)for(const line of lines)for(const hero of ['aster','lyra']){
   for(const candidate of [line.who,...line.cast||[],support?.a,support?.b,guest])if(candidate&&!['narrator','$hero'].includes(candidate)&&!known.has(candidate))unknown.add(candidate);
   const {left,right}=selectStoryPortraitActors({hero,line,lines,support,guest},known);
   if(!known.has(left)||!known.has(right)||left===right)throw Error(kind+' invalid pair '+left+' '+right);
   partners.add(left);partners.add(right);count++;
  }
  report[kind]={scenes:scenes.length,pairs:count,portraits:[...partners].sort(),unknown:[...unknown].sort()};
 }
 const line={who:'narrator',text:'テスト'};const fallback=selectStoryPortraitActors({hero:'aster',line,lines:[line]},known);
 if(fallback.right!=='high-school-warrior'||fallback.left!=='aster')throw Error('Narrator fallback');
 // Malformed or outdated input must not cause a missing portrait request.
 const invalid={who:'unknown-example',text:'テスト',cast:['unknown-left','unknown-right']};
 const safe=selectStoryPortraitActors({hero:'lyra',line:invalid,lines:[invalid]},known);
 if(!known.has(safe.left)||!known.has(safe.right))throw Error('Unknown cast fallback');
 return report;
};
function render(a,b,vacation,reply,side){
 const active=side==='left'?a:b;
 flushSync(()=>root.render(<LanternVacation.Provider value={vacation}><section className="lw-root" data-lantern-war><header className="lw-header"><button>‹ 保存して一覧へ</button><span>継界戦記</span><div>500 G · 薬草 6</div></header><div className="lw-screen"><div className="lw-story" style={{backgroundImage:'url(/sprites/lantern-war/story-camp.webp)'}}><header><small>CAMP · 支援会話</small><h2>焚き火の言葉</h2><span>2 / 3</span></header><StoryPortraitCast><figure className={side==='left'?'is-speaking':''}><Portrait story id={a} facing="right" reaction={side==='left'?reply:'neutral'}/></figure><figure className={side==='right'?'is-speaking':''}><Portrait story id={b} facing="left" reaction={side==='right'?reply:'neutral'}/></figure></StoryPortraitCast><div className="lw-story-script"><b>{HEROES.find(h=>h.id===active)?.name}</b><p>どの海から来た人にも、帰る岸辺を残そう。今日ここで結んだ約束は、きっとその先の灯になる。</p><div><button>前の台詞</button><button className="lw-primary">次の台詞 →</button></div></div></div></div></section></LanternVacation.Provider>));
}
const feelings=['neutral','joy','concern','resolve'],decoded=new Map();
async function preload(id,mode){
 render('aster',id,mode,'neutral','right');
 const assets=[...document.querySelectorAll('.lw-story-cast image')].map(i=>i.getAttribute('href'));
 for(const uri of assets){
  if(!decoded.has(uri)){const img=new Image();img.src=uri;await img.decode();
   if(img.naturalWidth<1700||img.naturalHeight<700)throw Error('Missing atlas '+uri);
   decoded.set(uri,[img.naturalWidth,img.naturalHeight]);}
 }
}
function checkPair(id,vacation,i,side){
 const hero=id==='aster'?'lyra':'aster';
 render(side==='left'?id:hero,side==='left'?hero:id,vacation,feelings[i],side);
 const figure=document.querySelector('.lw-story-cast .is-speaking');
 const node=figure.querySelector('svg.lw-dialogue-portrait');
 const b=node.getBoundingClientRect(), script=document.querySelector('.lw-story-script').getBoundingClientRect();
 const source=node.dataset.storySource, sample=storyPortraitMeasurement(source,id,i);
 if(node.dataset.storyPortrait!==id||node.dataset.reaction!==feelings[i]||!sample)throw Error('Wrong source/frame '+id+' '+i);
 const inner=node.querySelector('g>svg'),g=node.querySelector('g');
 const width=Number(inner.getAttribute('width'));
 const matrix=g.transform.baseVal.consolidate()?.matrix;
 const s=width/448,flip=getComputedStyle(node).transform!=='none';
 const inkX=(Number(inner.getAttribute('x'))||0)+sample[3]*s;
 const inkY=(Number(inner.getAttribute('y'))||0)+(sample[0]+42)*s;
 const rawX=matrix?matrix.a*inkX+matrix.e:inkX;
 const faceX=b.left+(flip?448-rawX:rawX)*b.width/448;
 const rawY=matrix?matrix.d*inkY+matrix.f:inkY;
 const faceY=b.top+rawY*b.width/448, faceW=sample[2]*s*(matrix?.a??1)*b.width/448;
 const inset=Math.min(faceX,innerWidth-faceX),center=figure.getBoundingClientRect();
 if(!Number.isFinite(faceX)||!Number.isFinite(faceY)||faceW<39||inset<20||faceY<45||faceY>script.top-8||script.bottom>innerHeight+1)
  throw Error(JSON.stringify({id,source,i,side,faceX,faceY,faceW,scriptTop:script.top,scriptBottom:script.bottom,inset}));
 if(faceX<center.left-10||faceX>center.right+10)throw Error('Head crossed into another panel '+id+' '+side);
 const layer=figure.parentElement,mask=getComputedStyle(layer);
 const allPortraits=[...layer.querySelectorAll('.lw-dialogue-portrait')];
 const paintTop=layer.getBoundingClientRect().top+parseFloat(mask.getPropertyValue('--lw-story-cast-fade-from'));
 if(!mask.maskImage.includes('gradient')||allPortraits.some(p=>getComputedStyle(p).maskImage!=='none')||paintTop<=faceY+14)
  throw Error(JSON.stringify({id,source,i,side,paintTop,faceY,mask:mask.maskImage}));
 if(node.getAttribute('aria-hidden')!=='true')throw Error('Decorative image exposes duplicate speaker');
 return {id,source,i,side,faceX,faceY,faceW,captionStart:script.top};
}
window.portraitFixture={ids,report:checkContext(),preload,checkPair,render};
`);
 vite=await createServer({configFile:false,logLevel:'error',cacheDir:'node_modules/.vite-all-dialogue',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'all-cast-fixture',configureServer(server){server.middlewares.use('/__all_cast',async(_req,res)=>{
 res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/__all_cast','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{margin:0;width:100%;height:100%;overflow:hidden}</style><div id="root"></div><script type="module" src="/'+entry+'"></script>'));
 });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__all_cast');
 const info=await page.evaluate(()=>({ids:window.portraitFixture.ids,contexts:window.portraitFixture.report}));
 assert.equal(info.ids.length,44);
 assert(info.contexts.banter.scenes>0&&info.contexts.voyage.scenes>0);
 assert.deepEqual(Object.values(info.contexts).flatMap(x=>x.unknown),[],'every voiced/named context resolves a known portrait');
 const results=[];
 for(const vacation of [false,true]){
  const thumbs=[];
  const mode=vacation?'voyage-outfits':'standard';
  // Warm the art cache and then measure all four expressions on both render sides.
  for(const id of info.ids){
   const actor=await page.evaluate(async({id,vacation})=>{
    const f=window.portraitFixture;
    await f.preload(id,vacation);
    const positions=[];
    for(let i=0;i<4;i++)for(const side of ['left','right'])positions.push(f.checkPair(id,vacation,i,side));
    const hero=id==='aster'?'lyra':'aster';
    f.render(hero,id,vacation,'neutral','right');return positions;
   },{id,vacation});
   results.push(...actor);
   const captured=await page.screenshot({animations:'disabled',type:'jpeg',quality:74});
   const thumbW=width<500?136:174,thumbH=Math.round(thumbW*height/width);
   const k=thumbs.length/2,cols=width<500?8:7,j=await sharp(captured).resize(thumbW,thumbH).jpeg().toBuffer();
   thumbs.push({input:j,left:(k%cols)*thumbW,top:Math.floor(k/cols)*(thumbH+19)});
   thumbs.push({input:Buffer.from('<svg width="'+thumbW+'" height="19"><text x="'+thumbW/2+'" y="14" fill="#fff" font-family="sans-serif" font-size="10" text-anchor="middle">'+id+'</text></svg>'),left:(k%cols)*thumbW,top:Math.floor(k/cols)*(thumbH+19)+thumbH});
  }
  const w=width<500?136:174, h=Math.round(w*height/width),cols=width<500?8:7;
  await sharp({create:{width:cols*w,height:Math.ceil(info.ids.length/cols)*(h+19),channels:4,background:'#12302c'}}).composite(thumbs).jpeg({quality:85}).toFile(join(out,mode+'-'+width+'x'+height+'.jpg'));
 }
 assert.deepEqual(errors,[]);
 assert.equal(results.length,44*2*4*2);
 await writeFile(join(out,'geometry-'+width+'x'+height+'.json'),JSON.stringify({viewport:[width,height],contexts:info.contexts,results},null,2));
 console.log('PASS all cast '+width+'x'+height+' '+results.length+' placements; '+JSON.stringify(Object.fromEntries(Object.entries(info.contexts).map(([k,v])=>[k,{scenes:v.scenes,pairs:v.pairs,actors:v.portraits.length}]))));
}finally{await browser?.close();await vite?.close();await rm(entry,{force:true});}
