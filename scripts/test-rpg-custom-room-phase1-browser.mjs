import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from 'playwright';

// This runs real browser WebRTC using local peer signaling. In a network
// sandbox, supply RPG_EARTH_TURN_URL=turn:127.0.0.1:<port> (test credentials below).
const work = await mkdtemp(join(tmpdir(),'rpg-custom-room-phase1-'));
const peer = spawn(process.execPath,['--input-type=module','-e',
  "import {PeerServer} from 'peer'; PeerServer({host:'127.0.0.1',port:0,path:'/rpg-phase1'}, server=>process.send(server.address().port));",
],{stdio:['ignore','ignore','inherit','ipc']});
let vite, browser;
try {
  const port = await new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('Peer signaling did not start')),10_000);
    peer.once('error',error => { clearTimeout(timer); reject(error); });
    peer.once('exit',code => { clearTimeout(timer); reject(new Error('Peer signaling exited '+code)); });
    peer.once('message',value => { clearTimeout(timer); resolve(value); });
  });
  const turn = process.env.RPG_EARTH_TURN_URL;
  const env = {
    VITE_RPG_PEER_HOST:'127.0.0.1',
    VITE_RPG_PEER_PORT:String(port),
    VITE_RPG_PEER_PATH:'/rpg-phase1',
    VITE_RPG_PEER_SECURE:'false',
    VITE_ONLINE_SERVER_URL:'',
    VITE_RPG_ICE_SERVERS:JSON.stringify(turn ? [{urls:turn,username:'earth-test',credential:'earth-test-password'}] : []),
  };
  vite = await createServer({
    appType:'custom', logLevel:'error', cacheDir:join(work,'vite'),
    define:Object.fromEntries(Object.entries(env).map(([key,value])=>['import.meta.env.'+key,JSON.stringify(value)])),
    optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs','lucide-react']},
    server:{host:'127.0.0.1',port:0,watch:null,hmr:false},
    plugins:[{name:'test-rpg-phase1',configureServer(server){
      server.middlewares.use('/test-custom-room',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await server.transformIndexHtml(req.originalUrl,'<!doctype html><title>Custom room phase 1 test</title><script type="module" src="/scripts/fixtures/rpg-custom-room-phase1.ts"></script>'));
      });
    }}],
  });
  await vite.listen();
  const url = new URL('/test-custom-room','http://127.0.0.1:'+vite.httpServer.address().port).href;
  browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection'],
  });
  const errors = [];
  const open = async () => {
    const page = await browser.newPage({viewport:{width:900,height:640}});
    page.setDefaultTimeout(45_000);
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(()=>window.customRoomQa);
    return page;
  };
  const host = await open(), guest = await open(), late = await open();
  const call = (page, method, ...args) => page.evaluate(([key,input])=>window.customRoomQa[key](...input), [method,args]);
  const snap = page => call(page,'inspect');
  const action = (page,type,payload={}) => call(page,'send',{type,...payload});
  const ready = (page,name) => page.waitForFunction(n=>window.customRoomQa.inspect().players[n],name);
  const started = page => page.waitForFunction(()=>window.customRoomQa.inspect().started);
  const source = await call(host,'seedSave');
  const original = await call(host,'source');
  const noPrivateSource = async () => {
    assert.equal(await call(host,'source'),original,'original IndexedDB save must be untouched');
    assert.equal(await call(guest,'receivedPrivateSource'),false,'offline owner identifiers must not appear in the shared world');
  };
  const opts = extras=>({materials:'gather',allowBuild:true,allowBreak:true,allowFlight:false,goal:null,combat:'off',...extras});
  const openScenario = async (rules) => {
    // Close any prior guest connection before replacing its host.
    await Promise.all([call(guest,'close'),call(late,'close')]);
    const code = await call(host,'createScenario',rules);
    assert.match(code,/^[0-4][0-9]{5}$/);
    await call(guest,'join',code,'参加者');
    await ready(host,'参加者');
    assert.deepEqual((await snap(guest)).start,source.start);
    assert.deepEqual((await snap(guest)).rules,(await snap(host)).rules);
    assert.equal((await snap(host)).edits[source.mineKey],'stone');
    assert.equal((await snap(guest)).rotations[source.mineKey],1);
    assert.equal((await snap(guest)).started,false);
    // An acknowledged learning update proves rejected guest actions reached the
    // host in order; no wall-clock sleeps are needed to assume delivery.
    await action(guest,'rpg-start');
    await call(guest,'confirmAdmission');
    await host.waitForFunction(()=>window.customRoomQa.inspect().players['参加者'].gold===7);
    assert.equal((await snap(host)).started,false,'guest cannot start the host session');
    await action(host,'rpg-start');
    await started(guest);
    for(const who of [host,guest]) {
      const state = await snap(who);
      for (const p of Object.values(state.players))
        assert.deepEqual({x:p.x,y:p.y,z:p.z},source.start);
    }
    return code;
  };
  const barrier = async (answers) => {
    await action(guest,'native-learning',{correctAnswers:answers});
    await host.waitForFunction(n=>window.customRoomQa.inspect().players['参加者'].answers===n,answers);
  };
  try {
    const restrictedCode = await openScenario(opts({materials:'starter',allowBuild:false,allowBreak:false,startingItems:[{item:'stone',quantity:3}]}));
    for (const who of [host,guest]) {
      const state = await snap(who);
      assert.deepEqual(state.players['ホスト'].bag,{stone:3});
      assert.deepEqual(state.players['参加者'].bag,{stone:3});
      assert.notEqual(state.players['ホスト'].gold,777);
    }
    // Client sends the raw requested actions through RpgRoom. Disabled UI alone
    // must not bypass authority; test both host and participant paths.
    for (const who of [host,guest]) {
      await action(who,'voxel-place',{...source.build,block:'stone'});
      await action(who,'voxel-break',source.mine);
      await action(who,'voxel-creative-flight');
    }
    await barrier(2);
    const restricted = await snap(host);
    assert.equal(restricted.edits[source.mineKey],'stone');
    assert(!Object.hasOwn(restricted.edits,source.buildKey));
    assert.equal(restricted.players['ホスト'].flight,false);
    assert.equal(restricted.players['参加者'].flight,false);
    assert.deepEqual(restricted.players['参加者'].bag,{stone:3});
    assert.deepEqual(restricted.players['ホスト'].bag,{stone:3});
    assert.equal(restricted.code,restrictedCode);
    await noPrivateSource();
    console.log('PASS: starter stock, per-user inventory, private-source isolation, host-only start, build/break/flight enforcement');

    const gatherCode = await openScenario(opts({allowFlight:true}));
    assert.deepEqual((await snap(host)).players['ホスト'].bag,{});
    assert.deepEqual((await snap(guest)).players['参加者'].bag,{});
    await action(guest,'voxel-break',source.mine);
    await host.waitForFunction(k=>window.customRoomQa.inspect().edits[k]===null,source.mineKey);
    await guest.waitForFunction(()=>window.customRoomQa.inspect().players['参加者'].bag.stone===1);
    assert.deepEqual((await snap(host)).players['ホスト'].bag,{});
    await action(host,'voxel-creative-flight');
    assert.equal((await snap(host)).players['ホスト'].flight,true);
    await call(late,'join',gatherCode,'途中参加者');
    await started(late);
    assert.equal((await snap(late)).edits[source.mineKey],null,'late join receives current, not original, terrain');
    assert.deepEqual((await snap(late)).players['途中参加者'].bag,{});
    await noPrivateSource();
    console.log('PASS: local gathering, per-player stock, opt-in flight and live late join');

    await openScenario(opts({materials:'infinite',allowFlight:true}));
    assert((await snap(host)).players['参加者'].bag.stone>=512);
    await action(guest,'voxel-place',{...source.build,block:'stone'});
    await host.waitForFunction(k=>window.customRoomQa.inspect().edits[k]==='stone',source.buildKey);
    await guest.waitForFunction(k=>window.customRoomQa.inspect().edits[k]==='stone',source.buildKey);
    assert((await snap(guest)).players['参加者'].bag.stone>=512);
    await noPrivateSource();
    console.log('PASS: infinite stock and valid guest building stay available');

    for (const creative of [false,true]) {
      await Promise.all([call(guest,'close'),call(late,'close')]);
      const code = await call(host,'createLegacy',creative);
      await call(guest,'join',code,'参加者');
      assert.equal((await snap(guest)).rules,null);
      assert.equal((await snap(guest)).creative,creative);
      await action(host,'rpg-start');
      await started(guest);
      if(creative) assert((await snap(guest)).players['参加者'].bag.stone>=512);
    }
    assert.equal(await call(host,'source'),original);
    assert.deepEqual(errors,[]);
    console.log('PASS: ordinary RPG and legacy Create rooms still work');
  } catch (error) {
    for (const [label,page] of [['host',host],['guest',guest],['late',late]]) {
      console.error(label,await call(page,'statuses').catch(()=>[]),await snap(page).catch(()=>null));
    }
    throw error;
  }
} finally {
  await browser?.close();
  await vite?.close();
  peer.kill();
}
