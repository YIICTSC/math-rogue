import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
// Run the local PeerServer described in docs/rpg-online-development.md first.
const server = await createServer({
  cacheDir: "node_modules/.vite-rpg-network",
  optimizeDeps: { entries: ["src/rpg/network.ts"] },
  define: {
    "import.meta.env.VITE_ONLINE_SERVER_URL": '""',
    "import.meta.env.VITE_RPG_PEER_HOST": '"127.0.0.1"',
    "import.meta.env.VITE_RPG_PEER_PORT": '"9000"',
    "import.meta.env.VITE_RPG_PEER_PATH": '"/rpg"',
    "import.meta.env.VITE_RPG_PEER_SECURE": '"false"',
  },
  server: { host: "127.0.0.1", port: 5197, strictPort: true, hmr:false, ws:false, watch:{ignored:["**/public/**"]} },
  plugins: [
    {
      name: "network-fixture",
      configureServer(s) {
        s.middlewares.use("/__network", (req, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<html><body><script type="module">import{RpgRoom}from"/src/rpg/network.ts";import{recordMachineEdit}from"/src/rpg/machinery.ts";import{LAB_LESSONS}from"/src/rpg/codeLab/lessons.ts";window.RpgRoom=RpgRoom;window.recordMachineEdit=recordMachineEdit;window.firstLabLesson=LAB_LESSONS[0].solution;</script></body></html>',
          );
        });
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({ headless: true, executablePath:process.env.RPG_QA_BROWSER });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("requestfailed", (request) =>
    errors.push(`${request.url()}: ${request.failure()?.errorText}`),
  );
  await page.goto("http://127.0.0.1:5197/__network", { waitUntil: "commit" });
  await page.waitForFunction(
    () => !!window.RpgRoom,
    null,
    { timeout: 120_000, polling: 250 },
  ).catch((error) => {
    throw new Error(`${error.message}\n${errors.join("\n")}`);
  });
  await page.evaluate(async () => {
    window.snapshots = {};
    window.rooms = [];
    window.errors = [];
    const setup = {
      visualTheme: "elementary",
      mode: "MULTIPLICATION",
      modePool: ["MULTIPLICATION"],
      answerMode: "CHOICE",
      difficultyLevel: 2,
      assignment: {
        id: "network-assignment",
        title: "ネットワーク課題",
        units: [],
        customProblems: [
          { id: "custom-1", question: "1+1", answer: "2", options: ["1", "2"] },
        ],
        dueAt: "2099-01-01T00:00:00.000Z",
        gameMode: "FREE",
        answerMode: "CHOICE",
        createdAt: "2098-01-01T00:00:00.000Z",
      },
    };
    const host = new window.RpgRoom(
      (w) => (window.snapshots.host = w),
      (m) => window.errors.push(m),
    );
    window.rooms.push(host);
    window.host = host;
    await host.create("Host", setup);
    const inviteHost = new window.RpgRoom(() => {}, (m) => window.errors.push(m));
    const inviteGuest = new window.RpgRoom(() => {}, (m) => window.errors.push(m));
    window.inviteHost = inviteHost;
    window.inviteGuest = inviteGuest;
    await inviteHost.create("Invite Host", {
      ...setup,
      visualTheme: "ELEMENTARY",
      modePool: ["MULTIPLICATION", null, 2],
      answerMode: "choice",
      difficultyLevel: "2",
    });
    await inviteGuest.prepareInviteJoin(inviteHost.code, "Invite Guest", (s) => {
      window.inviteReceivedSetup = { ...s, visualTheme: "magic" };
    });
    window.inviteWasUnregistered = !inviteHost.world.players[inviteGuest.selfId];
    inviteGuest.enterWorld({
      hp: 80,
      maxHp: 80,
      gold: 100,
      deckSize: 10,
      character: "WARRIOR",
      image: "",
    });
    await new Promise((resolve, reject) => {
      const started = Date.now();
      const timer = window.setInterval(() => {
        if (
          window.inviteHost.world.players[inviteGuest.selfId]?.profile?.character ===
          "WARRIOR"
        ) {
          window.clearInterval(timer);
          resolve();
        } else if (Date.now() - started > 5000) {
          window.clearInterval(timer);
          reject(new Error("invitee was not admitted after entering the world"));
        }
      }, 25);
    });
    window.inviteJoinedPlayer = inviteHost.world.players[inviteGuest.selfId];
    inviteGuest.close();
    inviteHost.close();
    for (let batch = 0; batch < 13; batch++)
      await Promise.all(
        Array.from({ length: 3 }, async (_, j) => {
          const i = batch * 3 + j;
          const r = new window.RpgRoom(
            (w) => (window.snapshots[i] = w),
            (m) => window.errors.push(m),
          );
          window.rooms.push(r);
          await r.join(host.code, `Player ${i + 1}`);
        }),
      );
  });
  await page.waitForFunction(
    () => Object.keys(window.snapshots[38]?.players || {}).length === 40,
  );
  await page.evaluate(() => {
    const guest = window.rooms[1];
    guest.send({ type: "move", dx: 1, dy: 0 });
    guest.send({ type: "rpg-start" });
  });
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.host.world.started), false, "guests cannot move or start while players are gathering");
  await page.evaluate(() => window.host.send({ type: "rpg-start" }));
  await page.waitForFunction(() => window.host.world.started && window.rooms[1].world.started);
  assert.deepEqual(await page.evaluate(() => window.inviteReceivedSetup), {
    visualTheme: "magic",
    mode: "MULTIPLICATION",
    modePool: ["MULTIPLICATION"],
    answerMode: "CHOICE",
    difficultyLevel: 2,
    assignment: {
      id: "network-assignment",
      title: "ネットワーク課題",
      units: [],
      customProblems: [
        { id: "custom-1", question: "1+1", answer: "2", options: ["1", "2"] },
      ],
      dueAt: "2099-01-01T00:00:00.000Z",
      gameMode: "FREE",
      answerMode: "CHOICE",
      createdAt: "2098-01-01T00:00:00.000Z",
    },
  });
  assert.equal(
    await page.evaluate(() => window.inviteWasUnregistered),
    true,
    "an invitee is not registered before choosing a protagonist",
  );
  assert.deepEqual(
    await page.evaluate(() => ({
      name: window.inviteJoinedPlayer.name,
      character: window.inviteJoinedPlayer.profile.character,
    })),
    { name: "Invite Guest", character: "WARRIOR" },
    "the invitee name and selected protagonist are admitted together",
  );
  assert.deepEqual(
    await page.evaluate(() => window.snapshots[38].setup),
    {
      visualTheme: "elementary",
      mode: "MULTIPLICATION",
      modePool: ["MULTIPLICATION"],
      answerMode: "CHOICE",
      difficultyLevel: 2,
      assignment: {
        id: "network-assignment",
        title: "ネットワーク課題",
        units: [],
        customProblems: [
          { id: "custom-1", question: "1+1", answer: "2", options: ["1", "2"] },
        ],
        dueAt: "2099-01-01T00:00:00.000Z",
        gameMode: "FREE",
        answerMode: "CHOICE",
        createdAt: "2098-01-01T00:00:00.000Z",
      },
    },
    "host adventure setup is included in the participant world",
  );
  const ids = await page.evaluate(() => {
    const host = window.host,
      client = window.rooms[1],
      site = host.world.sites.find((s) => s.kind === "guardian");
    const p = host.world.players[client.selfId];
    p.x = site.x;
    p.y = site.y;
    client.send({ type: "native-enter", siteId: site.id });
    return { player: client.selfId, site: site.id };
  });
  await page.waitForFunction(
    (id) => !!window.rooms[1].world.players[id].nativeScene,
    ids.player,
  );
  await page.evaluate(() => {
    const c = window.rooms[1],
      token = c.world.players[c.selfId].nativeScene.token;
    c.send({ type: "native-ready", token, maxHp: 400 });
  });
  await page.waitForFunction(
    (id) => window.snapshots[38].sites.find((s) => s.id === id).maxHp === 400,
    ids.site,
  );
  await page.evaluate(() => {
    const c = window.rooms[1],
      token = c.world.players[c.selfId].nativeScene.token;
    c.send({ type: "native-damage", token, total: 120, sequence: 1 });
    c.send({ type: "native-damage", token, total: 120, sequence: 1 });
  });
  await page.waitForFunction(
    (id) => window.snapshots[38].sites.find((s) => s.id === id).hp === 280,
    ids.site,
  );
  await page.evaluate(() => {
    const c = window.rooms[1],
      token = c.world.players[c.selfId].nativeScene.token;
    c.send({ type: "native-damage", token, total: 400, sequence: 2 });
    c.send({
      type: "native-finish",
      token,
      outcome: "victory",
      profile: {
        hp: 65,
        maxHp: 80,
        gold: 120,
        deckSize: 11,
        character: "WARRIOR",
        image: "",
      },
    });
  });
  await page.waitForFunction(
    (id) => window.snapshots[38].players[id].completedBattles === 1,
    ids.player,
  );
  assert.equal(
    await page.evaluate(
      (id) => window.snapshots[38].sites.find((s) => s.id === id).cleared,
      ids.site,
    ),
    true,
  );
  const rejected = await page.evaluate(async () => {
    const r = new window.RpgRoom(
      () => {},
      () => {},
    );
    try {
      await r.join(window.host.code, "Overflow");
      return false;
    } catch {
      return true;
    } finally {
      r.close();
    }
  });
  assert(rejected);
  await page.evaluate(() => window.rooms[1].close());
  await page.waitForFunction(
    () => Object.keys(window.host.world.players).length === 39,
  );
  assert.deepEqual(await page.evaluate(() => window.errors), []);
  await page.evaluate(() => window.rooms.forEach((r) => r.close()));
  assert.deepEqual(errors, []);
  console.log(
    "Invite setup normalization and delayed admission passed; 40 real WebRTC clients: native scene tokens, shared damage and replay protection, rewards/profile sync, capacity and disconnect passed.",
  );
  const migration=await page.evaluate(async()=>{
    const rooms=Array.from({length:4},()=>new window.RpgRoom(()=>{},()=>{}));
    const [host,explorer,watcher,observer]=rooms;
    await host.create('First host',undefined,0);
    await explorer.join(host.code,'Realm explorer');
    await watcher.join(host.code,'Surface explorer');
    await observer.join(host.code,'Observer');
    window.migration={rooms,code:host.code};
    host.send({type:'rpg-start'});
    const w=host.world;
    w.sites=w.sites.filter(site=>Math.abs(site.x-20)+Math.abs(site.y-20)>9);
    w.voxels={revision:1,edits:{},placedBy:{},terrainVersion:2,legacyFlat:['20,20','20,19','20,21','21,21','23,21','23,20','23,19','23,18']};
    for(const [key,block,owner] of [['20,0,20','waygate',host],['20,0,19','crystal_lever',host],
      ['23,0,19','crystal_controller',watcher],['23,0,18','crystal_lamp',watcher]]){
      w.voxels.edits[key]=block;w.voxels.placedBy[key]=owner.selfId;
      window.recordMachineEdit(w,...key.split(',').map(Number),null,block);
    }
    for(const [member,x] of [[host,20],[explorer,21],[watcher,23]]){
      const p=w.players[member.selfId];p.x=x;p.y=21;p.position3D={x:x+.5,y:0,z:21.5,surface2D:true,layered2D:true};
    }
    w.players[host.selfId].life.bag.crystal_powder=6;
    w.players[explorer.selfId].life.bag.wood=3;
    host.send({type:'voxel-device',command:'waygate-realm',value:'geode',x:20,y:0,z:20});
    return {former:host.selfId,traveler:explorer.selfId,watcher:watcher.selfId,observer:observer.selfId};
  });
  await page.waitForFunction(()=>window.migration.rooms[1].world.voxels?.machinery?.devices['20,0,20']?.realm==='geode');
  await page.waitForFunction(()=>{
    const host=window.migration.rooms[0];
    return Date.now()-host.world.players[host.selfId].voxelDeviceAt>190;
  });
  await page.evaluate(()=>window.migration.rooms[0].send({type:'voxel-device',command:'use',x:20,y:0,z:19}));
  await page.waitForFunction(()=>window.migration.rooms[2].world.voxels.machinery.devices['20,0,20'].signal===15);
  await page.evaluate(()=>window.migration.rooms[1].send({type:'voxel-dimension',command:'enter',x:20,y:0,z:20}));
  await page.waitForFunction(id=>window.migration.rooms[2].world.players[id]?.realm?.id==='geode',migration.traveler);
  await page.evaluate(()=>window.migration.rooms[1].send({type:'voxel-place',block:'wood',x:32,y:2,z:51}));
  await page.waitForFunction(()=>window.migration.rooms[2].world.realms?.geode?.voxels.edits['32,2,51']==='wood');
  await page.evaluate(()=>window.migration.rooms[1].connections.get('host').close());
  await page.waitForFunction(id=>{
    const [host,guest]=window.migration.rooms;
    return guest.connections.get('host')?.open&&host.world.players[id]?.realm?.id==='geode';
  },migration.traveler);
  await page.evaluate(()=>{
    const [host,traveler,watcher,observer]=window.migration.rooms;
    window.labReports={};
    window.labCopies={traveler:[],watcher:[],observer:[]};
    for(const [label,room] of [['host',host],['traveler',traveler],['watcher',watcher],['observer',observer]]){
      room.watchCodeLab(report=>window.labReports[label]=report);
      room.connections.get('host')?.on('data',packet=>{if(packet?.type==='code-lab-copy')window.labCopies[label].push(packet);});
    }
    const now=Date.now();
    host.send({type:'code-lab',command:'room-rules',rules:{paused:false,substitute:traveler.selfId,
      areas:{[watcher.selfId]:{left:20,right:25,front:17,back:23}},
      assignment:{id:'peer-class',lesson:'lab-001',title:'First step',description:'Reach the marker.',opensAt:now,closesAt:now+60_000}}});
  });
  await page.waitForFunction(()=>window.migration.rooms.slice(1).every(room=>room.world.codeLabClass?.assignment?.id==='peer-class'));
  await page.evaluate(()=>{
    const watcher=window.migration.rooms[2];
    const command=(id,name,args=[])=>({kind:'do',id,expr:{kind:'op',name,args:args.map(value=>({kind:'value',value}))}});
    const cell={x:23,y:0,z:19};
    watcher.send({type:'code-lab',command:'controller-install',cell,name:'Test lantern',program:{version:1,functions:[],handlers:[{event:'run',body:[
      command('summon','summon'),command('output','portOut',[cell,0,11]),command('wait','wait',[30]),
      command('message','message',['The private controller completed.']),
    ]}]}});
    watcher.send({type:'code-lab',command:'submit',assignment:'peer-class',program:window.firstLabLesson,reflection:'Private classroom reflection.'});
  });
  await page.waitForFunction(()=>window.labCopies.watcher.some(packet=>packet.controller)&&
    window.labCopies.traveler.some(packet=>packet.submission?.state==='passed'));
  assert(await page.evaluate(()=>window.labCopies.observer.length===0&&
    window.labCopies.traveler.every(packet=>!packet.controller)&&window.labCopies.watcher.every(packet=>!packet.submission)&&
    !JSON.stringify(window.migration.rooms[3].world).includes('Private classroom reflection.')));
  await page.waitForTimeout(500);
  await page.evaluate(()=>{
    const watcher=window.migration.rooms[2], cell={x:23,y:0,z:19};
    window.registeredId=watcher.world.voxels.machinery.devices['23,0,19'].labRegistration.id;
    watcher.send({type:'code-lab',command:'controller-start',cell,id:window.registeredId});
  });
  await page.waitForFunction(id=>window.labReports?.watcher?.status==='waiting'&&
    window.migration.rooms[0].world.players[id].codeLabAgent&&
    window.migration.rooms[3].world.voxels.machinery.devices['23,0,18'].signal===11,migration.watcher);
  assert(await page.evaluate(()=>!window.labReports.observer&&window.labReports.traveler?.status==='idle'));
  await page.evaluate(()=>{
    const [host]=window.migration.rooms;
    const op=(name,...args)=>({kind:'do',id:name,expr:{kind:'op',name,args:args.map(value=>({kind:'value',value}))}});
    host.send({type:'code-lab',command:'run',program:{version:1,functions:[],handlers:[{event:'run',body:[
      op('gameStart',45),op('checkpoint',{x:23,y:0,z:20},'Peer checkpoint'),
    ]}]}});
  });
  await page.waitForFunction(()=>window.labReports.host?.game?.targets.length===1);
  await page.evaluate(()=>window.migration.rooms[0].send({type:'code-lab',command:'course-publish',title:'Peer course',mode:'coop'}));
  await page.waitForFunction(()=>window.migration.rooms[2].world.codeLabCourse?.phase==='lobby').catch(async error=>{
    const published=await page.evaluate(()=>!!window.migration.rooms[0].world.codeLabCourse);
    throw new Error(`Peer course did not reach the guest (published: ${published}). ${errors.join(' ')}`,{cause:error});
  });
  await page.evaluate(()=>{
    const watcher=window.migration.rooms[2];
    watcher.send({type:'code-lab',command:'course-join',course:watcher.world.codeLabCourse.id});
  });
  await page.waitForFunction(id=>!!window.migration.rooms[0].world.codeLabCourse?.players[id],migration.watcher);
  await page.evaluate(()=>{
    const [host]=window.migration.rooms;
    host.send({type:'code-lab',command:'course-start',course:host.world.codeLabCourse.id});
  });
  await page.waitForFunction(()=>window.migration.rooms[3].world.codeLabCourse?.phase==='running');
  await page.evaluate(()=>window.migration.rooms[0].close(false));
  await page.waitForFunction(({former,traveler})=>{
    const peers=window.migration.rooms.slice(1);
    return peers.filter(room=>room.host).length===1&&peers.every(room=>room.world?.hostId!==former&&!room.world?.codeLabCourse&&
      room.world?.players[traveler]?.realm?.id==='geode'&&room.world.realms.geode.voxels.edits['32,2,51']==='wood');
  },migration,{timeout:45_000}).catch(async error=>{
    const states=await page.evaluate(()=>window.migration.rooms.slice(1).map(room=>({host:room.host,
      reconnected:room.connections.get('host')?.open,hasTeacher:!!room.world?.codeLabClass?.instructor,
      hasGeode:!!room.world?.realms?.geode})));
    throw new Error(`Peer recovery did not finish: ${JSON.stringify(states)}`,{cause:error});
  });
  await page.waitForFunction(id=>window.migration.rooms.slice(1).every(room=>room.world.players[id]?.codeLabAgent?.pose==='sleep'&&
    (room.world.voxels.machinery.devices['23,0,19'].labOutputs?.[0]??0)===0&&
    room.world.voxels.machinery.devices['23,0,18'].signal===0),migration.watcher);
  assert(await page.evaluate(()=>window.migration.rooms[1].host));
  await page.waitForFunction(id=>window.labReports.traveler?.classProgress?.some(row=>row.id===id&&row.state==='passed'),migration.watcher);
  await page.evaluate(id=>window.migration.rooms[1].send({type:'code-lab',command:'review',target:id}),migration.watcher);
  await page.waitForFunction(()=>window.labReports.traveler?.review?.reflection==='Private classroom reflection.');
  assert(await page.evaluate(()=>!window.labReports.observer?.review));
  await page.evaluate(()=>window.migration.rooms[2].send({type:'code-lab',command:'controller-start',cell:{x:23,y:0,z:19},id:window.registeredId}));
  await page.waitForFunction(()=>window.labReports.watcher?.status==='waiting'&&
    window.migration.rooms[3].world.voxels.machinery.devices['23,0,18'].signal===11);
  await page.evaluate(()=>window.migration.rooms[2].send({type:'code-lab',command:'stop'}));
  await page.waitForFunction(()=>window.migration.rooms[3].world.voxels.machinery.devices['23,0,18'].signal===0);
  await page.evaluate(()=>window.migration.rooms[1].send({type:'native-learning',correctAnswers:1}));
  await page.waitForFunction(id=>window.migration.rooms[2].world.players[id]?.correctAnswers===1,migration.traveler);
  await page.evaluate(async()=>{
    const late=new window.RpgRoom(()=>{},()=>{});
    await late.join(window.migration.code,'Late explorer');
    window.migration.rooms.push(late);
  });
  await page.waitForFunction(()=>window.migration.rooms[4].world?.realms?.geode?.voxels.edits['32,2,51']==='wood');
  await page.evaluate(()=>window.migration.rooms.forEach(room=>room.close(false)));
  assert.deepEqual(errors, []);
  console.log('PASS real WebRTC reconnect, private Code Lab handoff, stopped outputs, explicit controller restart, teacher review, and original invitation.');
} finally {
  await browser.close();
  await server.close();
}
