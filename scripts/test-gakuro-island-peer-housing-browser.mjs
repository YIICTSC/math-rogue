import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

// Deterministic local link fixture. Real browsers and IndexedDB, but the
// injected Peer signaling/data channel is not an Internet/WebRTC test.
const bundle=await build({stdin:{contents:`
 import {createIslandVisitPeerAdapter,islandVisitPeerCode} from './src/mini-games/gakuro-island/islandVisitPeerTransport';
 const listeners=()=>{const m=new Map();return {on:(n,f)=>{m.set(n,[...(m.get(n)||[]),f]);},fire:(n,...args)=>{for(const f of m.get(n)||[])f(...args);}}};
 const links=new Map(), peers=new Map();
 const init=(node,label,generation)=>{
  const register=(type,extra={})=>globalThis.toHarness({node,type,...extra});
  function link(id,other,metadata,host){
   const handlers=listeners();
   const l={...handlers,open:true,peer:other,metadata,dataChannel:{readyState:'open',bufferedAmount:0},
    send:raw=>register('packet',{id,raw,host}),close(){if(l.open){l.open=false;l.fire('close');void register('closed',{id,host});}}};
   links.set(id,l);return l;
  }
  function factory(peerId){
   const h=listeners();
   const id=peerId||'guest-'+node;
   const p={...h, id,connect(host,opts){
    const lid=id+'to'+host,l=link(lid,host,opts.metadata,false);
    void register('dial',{lid,host,metadata:opts.metadata,guest:id});
    return l;
   },destroy(){peers.delete(id);for(const l of links.values())l.close();}};
   peers.set(id,p);
   setTimeout(()=>{if(peers.has(id))p.fire('open',id)},0);
   if(peerId)void register('host',{id});
   return p;
  }
  const map={version:1,access:'view-only',width:7,height:7,terrain:Array(49).fill('grass')};
  const events=[];
  const adapter=createIslandVisitPeerAdapter({project:()=>map,factory,housing:{db:indexedDB,
   fullMap:()=>generation?{generation,site:(x,z)=>x>0&&z>0&&!(x===3&&z===3)}:null,
   changed:(view,status)=>events.push({view,status}),
  }});
  return {
   adapter,events,code:()=>islandVisitPeerCode(adapter.getSnapshot().code),state:()=>adapter.getSnapshot(),
   connected:(lid,host,guest,md)=>{const p=peers.get(host);if(p)p.fire('connection',link(lid,guest,md,true));},
   begin:id=>links.get(id)?.fire('open'),
   packet:(id,raw)=>{const l=links.get(id);if(l?.open)l.fire('data',raw);},
   end:id=>{const l=links.get(id);if(l?.open){l.open=false;l.fire('close');}},
  };
 };
 globalThis.islandTest={init};
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'browser',plugins:[
 {name:'only injected peer factory',setup(b){b.onResolve({filter:/^peerjs$/},()=>({path:'peer',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export default class Peer {constructor(){throw Error("Use the injected link factory")}}',loader:'js'}));}},
]});
const server=createServer((req,res)=>{
 if(req.url==='/test.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].text);}
 else res.end('<!doctype html><meta charset=utf-8><script type=module src=/test.js></script>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const names=['host','guest','other'], page=new Map(), hosts=new Map(), links=new Map(), packets=[], errors=[];
try{
 for(const node of names){
  const c=await browser.newContext(node==='guest'?{hasTouch:true,isMobile:true,viewport:{width:390,height:844}}:{});
  const p=await c.newPage();page.set(node,p);p.on('pageerror',e=>errors.push(e.message));
  await p.exposeFunction('toHarness',async m=>{
   try{
    if(m.node!==node)return;
    if(m.type==='host'){hosts.set(m.id,node);return;}
    if(m.type==='dial'){
     const h=hosts.get(m.host);if(!h)return;
     links.set(m.lid,{h,g:node});
     await page.get(h).evaluate(m=>fi.connected(m.lid,m.host,m.guest,m.metadata),m);
     await p.evaluate(id=>fi.begin(id),m.lid);return;
    }
    const hit=links.get(m.id);if(!hit||node!==(m.host?hit.h:hit.g))return;
    const target=page.get(m.host?hit.g:hit.h);
    if(m.type==='packet'){packets.push({from:node,m:JSON.parse(m.raw)});await target.evaluate(m=>fi.packet(m.id,m.raw),m);}
    if(m.type==='closed'){links.delete(m.id);await target.evaluate(id=>fi.end(id),m.id);}
   }catch(e){if(!/context|closed|navigation/i.test(String(e)))errors.push(String(e));}
  });
 }
 const setup=async(node,generation)=>{const p=page.get(node);await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>!!globalThis.islandTest);await p.evaluate(([n,g])=>{globalThis.fi=islandTest.init(n,n,g)},[node,generation]);};
 const run=(n,f,arg)=>page.get(n).evaluate(f,arg);
 const wait=(n,f,arg)=>page.get(n).waitForFunction(f,arg,{timeout:7000});
 const hostOpen=async()=>{
  await run('host',()=>fi.adapter.open({confirmed:true}));
  await wait('host',()=>fi.state().phase==='hosting');
  return run('host',()=>fi.code());
 };
 const connect=async(n,code)=>{
  await run(n,code=>fi.adapter.request(code),code);
  await wait(n,()=>fi.state().phase==='waiting');
  assert.equal(await run(n,()=>fi.adapter.housing.own()),null);
  assert.equal(await run(n,()=>fi.adapter.housing.edit({kind:'remove'})),false);
  await wait('host',()=>fi.state().guests?.some(g=>!g.approved));
  const seat=await run('host',()=>fi.state().guests.find(g=>!g.approved).seat);
  await run('host',seat=>fi.adapter.decide('approve',seat),seat);
  await wait(n,()=>fi.state().phase==='viewing'&&fi.adapter.housing.own()!==null);
  return seat;
 };
 const gen='a'.repeat(32),fresh='b'.repeat(32);
 await Promise.all([setup('host',gen),setup('guest'),setup('other')]);
 const code=await hostOpen();
 const seat=await connect('guest','H-'+code);
 await run('guest',()=>fi.adapter.housing.edit({kind:'place',x:3,z:3,style:'mint'}));
 await wait('guest',()=>fi.events.some(e=>e.status==='invalid-site'));
 assert.equal(await run('guest',()=>fi.adapter.housing.own().revision),0);
 await run('guest',()=>fi.adapter.housing.edit({kind:'place',x:2,z:2,style:'mint'}));
 await wait('guest',()=>fi.adapter.housing.own().revision===1);
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{x:2,z:2,style:'mint'});
 await connect('other','H-'+code);
 assert.equal(await run('other',()=>fi.adapter.housing.own().own),null);
 await run('other',()=>fi.adapter.housing.edit({kind:'place',x:2,z:2,style:'navy'}));
 await wait('other',()=>fi.events.some(e=>e.status==='invalid-site'));
 await run('other',()=>fi.adapter.housing.edit({kind:'remove'}));
 await wait('other',()=>fi.events.some(e=>e.status==='same'));
 const plot=await run('host',()=>fi.adapter.housing.hostPlots());
 assert.deepEqual(plot,[{x:2,z:2,style:'mint'}]);
 assert(!JSON.stringify(packets).includes(gen));
 for(const {from,m} of packets.filter(p=>p.from==='host'&&p.m.type==='housing-view')){
  assert.deepEqual(Object.keys(m.view).sort(),['own','plots','revision']);
  assert(m.view.plots.every(p=>Object.keys(p).sort().join(',')==='style,x,z'));
 }
 await run('host',seat=>fi.adapter.decide('revoke',seat),seat);
 await wait('guest',()=>['expired','ended','denied'].includes(fi.state().phase));
 assert.equal(await run('guest',()=>fi.adapter.housing.edit({kind:'remove'})),false);
 await run('host',()=>fi.adapter.clear());await run('other',()=>fi.adapter.clear());
 await Promise.all([setup('host',gen),setup('guest')]);
 const second=await hostOpen();assert.notEqual(code,second);
 await connect('guest','H-'+second);
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{x:2,z:2,style:'mint'});
 await run('host',()=>fi.adapter.clear());await run('guest',()=>fi.adapter.clear());
 await Promise.all([setup('host',fresh),setup('guest')]);
 await connect('guest','H-'+await hostOpen());
 assert.equal(await run('guest',()=>fi.adapter.housing.own().own),null);
 assert.deepEqual(errors,[]);
 console.log('PASS: hosted invite, approval, two distinct guests, denied terrain/overwrite, revocation, reload with new invite and new island isolation (injected data channel)');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
