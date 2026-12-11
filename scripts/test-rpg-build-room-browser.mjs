import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';

const output=process.env.RPG_BUILD_ROOM_QA||await mkdtemp(join(tmpdir(),'rpg-build-room-'));
await mkdir(output,{recursive:true});
const signals=spawn(process.execPath,['--input-type=module','-e',
 "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0,path:'/rpg-build-test'},server=>process.send(server.address().port));"
],{stdio:['ignore','ignore','inherit','ipc']});
const port=await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{signals.kill();reject(new Error('Peer signaling did not start'));},10000);
 signals.once('message',port=>{clearTimeout(timer);resolve(port);});
});
const elevation=await sharp({create:{width:256,height:256,channels:3,background:{r:0,g:15,b:160}}}).png().toBuffer();
let browser,vite;
try {
 const turn=process.env.RPG_EARTH_TURN_URL;
 const ice=JSON.stringify(turn?[{urls:turn,username:'earth-test',credential:'earth-test-password'}]:[]);
 const peerEnv={VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/rpg-build-test',VITE_RPG_PEER_SECURE:'false',VITE_RPG_ICE_SERVERS:ice,VITE_ONLINE_SERVER_URL:''};
 vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
   optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs','lucide-react']},
   define:Object.fromEntries(Object.entries(peerEnv).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
   server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
   plugins:[{name:'test-rpg-build-room',configureServer(v){v.middlewares.use('/build-room-test',async(req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await v.transformIndexHtml(req.originalUrl,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-build-room-entry.tsx"></script>'));
   });}}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/build-room-test';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection']});
 for(const mode of ['creative','earth']){
  const earth=mode==='earth', errors=[];
  const make=async(touch)=>{
   const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,permissions:['clipboard-read','clipboard-write']});
   await context.route(/^https:\/\//,r=>r.fulfill(/gsi\.go\.jp\/xyz\/|tile\.openstreetmap\.org\//.test(r.request().url())?{contentType:'image/png',body:elevation,headers:{'access-control-allow-origin':'*'}}:{status:404,body:''}));
   await context.route('**/earth-world/**',r=>r.fulfill({status:404}));
   await context.addInitScript(()=>{localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));localStorage.setItem('home-dash-guide-v1','seen');});
   const page=await context.newPage();page.setDefaultTimeout(45000);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
   return {page,context,act:loc=>touch?loc.tap():loc.click(),b:name=>page.getByRole('button',{name,exact:true}),label:name=>page.getByLabel(name,{exact:true})};
  };
  const host=await make(false),guest=await make(true),late=await make(false);
  const {page:h,act,b,label}=host, g=guest.page;
  const launch=client=>client.page.locator('.online-waiting-dash-launch');
  const dash=client=>client.page.getByRole('dialog',{name:'帰宅ダッシュ一発アウト',exact:true});
  const back=client=>dash(client).getByRole('button',{name:'待合室に戻る',exact:true});
  const ensureFits=async(client)=> {
   const viewport=client.page.viewportSize();
   const r=await dash(client).locator('.online-waiting-dash-frame').boundingBox();
   const b=await back(client).boundingBox();
   assert(r&&r.width>=viewport.width-4&&r.height>=viewport.height-70,'Dash must fill the viewport: '+JSON.stringify({r,viewport}));
   assert(b&&b.height>=44&&b.x>=0&&b.x+b.width<=viewport.width&&b.y>=0&&b.y+b.height<=viewport.height,'Back must fit: '+JSON.stringify({b,viewport}));
  };
  const beginRun=async(client)=>{
   await client.act(launch(client));
   await ensureFits(client);
   await client.act(dash(client).getByRole('button',{name:/^主人公を選ぶ/}));
   await client.act(dash(client).getByRole('button',{name:/^START DASH/}));
   await dash(client).locator('[data-gamepad-go-home-live=true]').waitFor();
   assert.equal(await dash(client).locator('.go-home-hud-left .gap-1 svg').count(),1);
  };
  const title=earth?'地球ワールド 2.0 β':'クリエイトモード';
  const create='オンラインの部屋を作る';
  try{
   await h.goto(url);
   await act(b(title));
   await b('招待に参加する').waitFor();
   if(earth)await h.locator('.earth-atlas-controls').getByRole('heading',{name:'保存したワールド'}).waitFor();
   await h.screenshot({path:join(output,mode+'-menu.png')});
   await act(b(create));
   const form=h.locator('.rpg-entry-form');
   await form.getByRole('heading',{name:create}).waitFor();
   await label('冒険者の名前').fill('ホスト');
   await act(form.getByRole('button',{name:create}));
   const waiting=h.locator('.rpg-waiting-lobby');
   const code=await waiting.locator('.rpg-room-code').innerText();
   assert.match(code,/^[0-4][0-9]{5}$/);
   const snapshot=p=>p.evaluate(()=>{
    const r=window.testBuildRoom,w=r.world,self=w.players[r.selfId];
    return {earth:!!w.earthProject,creative:!!w.creative,started:w.started,time:w.timeLimitMinutes,
     host:r.host,name:self.name,stock:self.life.bag.crystal_wire,energy:self.life.energy,
     names:Object.values(w.players).map(q=>q.name)};
   });
   for(const [field,value] of Object.entries({earth,creative:true,started:false,time:0,host:true,energy:6}))assert.equal((await snapshot(h))[field],value,field);
   await g.goto(url);
   await guest.act(guest.b(title));
   await guest.act(guest.b('招待に参加する'));
   await guest.label('参加名').fill('ゲスト');
   assert.equal(await guest.b('参加する').isEnabled(),false);
   await guest.label('招待コード').fill(code);
   await guest.act(guest.b('参加する'));
   await g.locator('.rpg-waiting-lobby').getByText('ホストの開始を待っています。',{exact:true}).waitFor();
   assert.equal((await snapshot(g)).earth,earth);
   assert.equal((await snapshot(g)).host,false);
   assert((await snapshot(g)).stock>=512);assert.equal((await snapshot(g)).energy,6);
   await waiting.getByText('ゲスト',{exact:true}).waitFor();
   await h.screenshot({path:join(output,mode+'-connected.png')});
   const beforeHost=await snapshot(h),beforeGuest=await snapshot(g);
   await beginRun(host);
   await h.keyboard.press('Space');
   await h.keyboard.press('Shift');
   await dash(host).getByRole('button',{name:/次のエリアで復活/}).waitFor();
   await h.screenshot({path:join(output,mode+'-dash-desktop.png')});
   await h.keyboard.press('Escape');
   await dash(host).waitFor({state:'detached'});
   assert(await launch(host).evaluate(el=>document.activeElement===el));
   assert.equal(await waiting.locator('.rpg-room-code').innerText(),code);
   assert.deepEqual(await snapshot(h),beforeHost);
   await beginRun(guest);
   await guest.act(dash(guest).locator('.dash-jump'));
   await guest.act(dash(guest).locator('.dash-boost'));
   await dash(guest).getByRole('button',{name:/次のエリアで復活/}).waitFor();
   await g.screenshot({path:join(output,mode+'-dash-phone-portrait.png')});
   await g.setViewportSize({width:844,height:390});
   await ensureFits(guest);
   await g.screenshot({path:join(output,mode+'-dash-phone-landscape.png')});
   await guest.act(back(guest));
   await dash(guest).waitFor({state:'detached'});
   assert.equal(await g.locator('.rpg-room-code').innerText(),code);
   assert.deepEqual(await snapshot(g),beforeGuest);
   // A host can also start while a guest is still in the minigame.
   await guest.act(launch(guest));
   await dash(guest).getByRole('heading',{name:'帰宅ダッシュ！',exact:true}).waitFor();
   await ensureFits(guest);
   await act(b('招待URLをコピー'));
   const invite=await h.evaluate(()=>navigator.clipboard.readText());
   assert.equal(new URL(invite).searchParams.get('rpgRoom'),code);
   await act(b('ゲーム開始'));
   await g.waitForFunction(()=>window.testBuildRoom.world.started);
   await dash(guest).waitFor({state:'detached'});
   await g.setViewportSize({width:390,height:844});
   await g.locator('[data-rpg-build-energy]').waitFor();
   const edit=await h.evaluate(async()=>{
    const {playerHeight,floorAt}=await import('/src/rpg/voxel.ts');
    const r=window.testBuildRoom,w=r.world,p=w.players[r.selfId],feet=playerHeight(w,p);
    const atX=Math.floor(p.position3D?.x??p.x),atZ=Math.floor(p.position3D?.z??p.y);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1]]){
     const x=atX+dx,z=atZ+dz,y=floorAt(w,x,z,feet+2,feet-2),key=[x,y,z].join(',');
     if(!Number.isInteger(y))continue;
     r.send({type:'voxel-place',x,y,z,block:'brick'});
     if(w.voxels?.edits[key]==='brick')return key;
    }
    throw Error('Could not find a placeable cell near the host');
   });
   await g.waitForFunction(key=>window.testBuildRoom.world.voxels?.edits[key]==='brick',edit);
   assert((await snapshot(h)).energy<6);
   await late.page.goto(invite);
   await late.label('参加名').fill('途中参加');
   await late.act(late.b('参加する'));
   await late.page.locator('[data-rpg-build-energy]').waitFor();
   assert.equal((await snapshot(late.page)).started,true);
   assert((await snapshot(late.page)).names.includes('ゲスト'));
   await late.page.waitForFunction(key=>window.testBuildRoom.world.voxels?.edits[key]==='brick',edit);
   assert.deepEqual(errors,[]);
   console.log('PASS '+mode+' real host, separate guest by code, shared start, late guest by URL, finite energy and full stock; full-size HP 1 Dash, Escape/button, keyboard/touch, unchanged room and host-start cleanup');
  }catch(error){
   for(const [name,page] of [['host',h],['guest',g],['late',late.page]]){
    console.error(mode,name,(await page.locator('body').innerText({timeout:1500}).catch(()=>'' )).slice(0,1000));
    await page.screenshot({path:join(output,mode+'-'+name+'-failure.png'),timeout:3000}).catch(()=>{});
   }
   throw error;
  }finally{await Promise.all([host,guest,late].map(a=>a.context.close()));}
 }
}finally{
 await browser?.close();await vite?.close();signals.kill();
}
