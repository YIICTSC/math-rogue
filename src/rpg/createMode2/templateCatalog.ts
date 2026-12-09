import type { CreativeScenarioV1, ScenarioEdit, ScenarioPosition, ScenarioStartingItem } from '../creativeScenario';

type Point = ScenarioPosition;
type Text = { ja: string; en: string; hi: string };
type Block = NonNullable<ScenarioEdit['block']>;
type ObjectAnchor = { id: string; at: Point };
type Box = { min: Point; max: Point };
type Team = 'red' | 'blue';
export type CreateModeTemplateObject = ObjectAnchor & (
  | { kind: 'spawn' | 'checkpoint' | 'goal' | 'spectator' }
  | { kind: 'chest'; items: ScenarioStartingItem[] }
  | { kind: 'enemy-spawner'; enemy: 'slime' | 'wolf'; activation: 'night' | 'match-start'; intervalSeconds: number; maxAlive: number }
  | { kind: 'team-spawn' | 'flag' | 'deposit'; team: Team }
  | { kind: 'learning-gate'; height: number; unit: 'elementary-addition'; correctRequired: number }
  | { kind: 'key' }
  | { kind: 'locked-gate'; height: number; key: string }
  | { kind: 'build-zone'; slot: number; area: Box }
  | { kind: 'learning-reward'; unit: 'elementary-addition'; items: ScenarioStartingItem[] }
);
type Objective =
  | { kind: 'goal-order'; checkpoints: string[]; goal: string }
  | { kind: 'survive-duration'; durationSeconds: number }
  | { kind: 'last-standing' }
  | { kind: 'tournament'; duelistSpawns: [string,string]; resetHp: true; resetEquipment: true }
  | { kind: 'cooperative-escape'; goal: string; gates: string[] }
  | { kind: 'capture-the-flag'; teams: Record<Team,{spawn:string;flag:string;deposit:string}>; winningScore: number; friendlyFire: false; autoBalance: true }
  | { kind: 'build-and-vote'; zones: string[]; learningReward: string; buildSeconds: number; voteSeconds: number; selfVoting: false };
type Respawn =
  | { kind: 'checkpoint'; fallbackSpawn: string; fallBelow: number }
  | { kind: 'spectate'; at: string }
  | { kind: 'team-spawn'; delaySeconds: number };

export type CreateModeTemplateV1 = {
  version: 1;
  id: string;
  genre: 'parkour' | 'survival' | 'battle-royale' | 'tournament' | 'escape' | 'capture-the-flag' | 'building-contest';
  title: Text;
  summary: Text;
  bounds: Box;
  participants: { minimum: number; maximum: number; lateJoin: 'spectate' };
  environment: { daylight: 'fixed-day' | 'cycle'; startsAtHour: number };
  objective: Objective;
  respawn: Respawn;
  startingEquipment: { tool: 'pickaxe' | 'axe' | 'shovel'; tier: 'stone' | 'iron' | 'steel' | 'diamond' }[];
  objects: CreateModeTemplateObject[];
  /** Phase 1 terrain and rules. Objects and game flow stay separate until the shared engine consumes them. */
  scenario: CreativeScenarioV1;
};

const pos = (x: number, y: number, z: number): Point => ({ x,y,z });
const locale = (ja: string,en: string,hi: string): Text => ({ja,en,hi});
const anchor = (kind: 'spawn'|'checkpoint'|'goal'|'spectator',id: string,at: Point): CreateModeTemplateObject => ({kind,id,at});

function buildEdits(draw: (put: (x:number,y:number,z:number,block:Block)=>void, floor: (x:number,z:number,w:number,d:number,y:number,block:Block)=>void)=>void): ScenarioEdit[] {
  const edits = new Map<string, ScenarioEdit>();
  const put = (x:number,y:number,z:number,block:Block) => edits.set(`${x},${y},${z}`,{x,y,z,block});
  const floor = (x:number,z:number,w:number,d:number,y:number,block:Block) => {
    for(let dz=0;dz<d;dz++) for(let dx=0;dx<w;dx++) put(x+dx,y,z+dz,block);
  };
  draw(put,floor);
  return [...edits.values()].sort((a,b)=>a.x-b.x||a.y-b.y||a.z-b.z);
}

const sky: CreateModeTemplateV1 = {
  version:1,id:'sky-athletics',genre:'parkour',
  title:locale('天空アスレチック大会','Sky Athletics Cup','てんくう アスレチック たいかい'),
  summary:locale('雲の上の足場をわたり、順にチェックポイントを通ってゴールへ。','Cross the floating platforms and clear the checkpoints in order.','くもの うえの あしばを わたり、じゅんばんに チェックポイントを とおって ゴールへ。'),
  bounds:{min:pos(43,72,27),max:pos(77,103,43)},
  participants:{minimum:1,maximum:8,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:12},
  objective:{kind:'goal-order',checkpoints:['blue-pad','yellow-pad'],goal:'finish'},
  respawn:{kind:'checkpoint',fallbackSpawn:'start',fallBelow:80},
  startingEquipment:[],
  objects:[
    anchor('spawn','start',pos(46.5,89,35.5)),
    anchor('checkpoint','blue-pad',pos(54.5,90,35.5)),
    anchor('checkpoint','yellow-pad',pos(64.5,91,36.5)),
    anchor('goal','finish',pos(73.5,92,36.5)),
  ],
  scenario:{
    version:1,world:{seed:376,start:pos(46.5,89,35.5),edits:buildEdits((put,floor)=>{
      // One open cell per jump. Altitude gains are on broad connected landings.
      floor(44,32,5,7,88,'skyshale'); floor(50,34,2,3,88,'skyshale');
      floor(53,33,4,6,89,'bluewool'); floor(58,35,3,3,89,'skyshale');
      floor(62,34,5,6,90,'yellowwool'); floor(68,35,3,3,90,'skyshale');
      floor(72,33,5,7,91,'whiteconcrete');
      for(const z of [33,39]){put(75,92,z,'polishedstone');put(75,93,z,'yellowwool');}
      for(let z=34;z<=38;z++)put(75,94,z,'yellowwool');
    })},
    rules:{materials:'gather',allowBuild:false,allowBreak:false,allowFlight:false,combat:'off',goal:{position:pos(73.5,92,36.5),mode:'all'}},
  },
};

const island: CreateModeTemplateV1 = {
  version:1,id:'castaway-island',genre:'survival',
  title:locale('無人島サバイバル','Castaway Island Survival','むじんとう サバイバル'),
  summary:locale('浜で木や石を集め、道具と拠点を作り、夜の襲撃をしのごう。','Gather wood and stone, craft a shelter, and endure the night raids.','はまで きや いしを あつめ、どうぐと きょてんを つくり、よるの おそいを しのごう。'),
  bounds:{min:pos(83,-2,62),max:pos(109,17,87)},
  participants:{minimum:1,maximum:8,lateJoin:'spectate'},
  environment:{daylight:'cycle',startsAtHour:16},
  objective:{kind:'survive-duration',durationSeconds:360},
  respawn:{kind:'spectate',at:'overlook'},
  startingEquipment:[],
  objects:[
    anchor('spawn','beach-start',pos(96.5,3,75.5)),
    anchor('spectator','overlook',pos(99.5,5,72.5)),
    {kind:'enemy-spawner',id:'night-shore-west',at:pos(91.5,3,75.5),enemy:'slime',activation:'night',intervalSeconds:24,maxAlive:3},
    {kind:'enemy-spawner',id:'night-shore-east',at:pos(101.5,3,76.5),enemy:'wolf',activation:'night',intervalSeconds:42,maxAlive:2},
  ],
  scenario:{
    version:1,world:{seed:376,start:pos(96.5,3,75.5),edits:buildEdits((put,floor)=>{
      for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++){
        const r=dx*dx+dz*dz;
        if(r<=100)put(96+dx,0,75+dz,'sandstone');
        if(r<=85)put(96+dx,1,75+dz,'sand');
        if(r<=49)put(96+dx,2,75+dz,'dirt');
      }
      // Harvestable raw materials, never pre-stocked gear or prefabricated base.
      for(const [x,z] of [[92,71],[94,80],[100,79],[102,74],[97,69]]){
        for(let y=3;y<=5;y++)put(x,y,z,'wood');
        floor(x-1,z-1,3,3,6,'leaves'); put(x,7,z,'leaves');
      }
      for(const [x,z] of [[92,77],[91,78],[93,78],[92,79],[100,70],[101,70],[102,71],[101,72]]){
        put(x,3,z,'stone');
      }
      for(const [x,z] of [[94,74],[98,76],[93,72],[100,77]])put(x,3,z,'herb');
      floor(98,71,3,3,3,'sandstone'); floor(98,71,3,3,4,'sandstone');
    })},
    rules:{materials:'gather',allowBuild:true,allowBreak:true,allowFlight:false,combat:'off',goal:null},
  },
};

const arena: CreateModeTemplateV1 = {
  version:1,id:'gakuro-arena',genre:'battle-royale',
  title:locale('学ロバトルアリーナ','Gakuro Battle Arena','がくロ バトルアリーナ'),
  summary:locale('対称の石造アリーナで宝箱を探し、最後の一人を目指す。','Find supplies in a symmetric stone arena and be the last player standing.','たいしょうの いしの アリーナで たからばこを さがし、さいごの ひとりを めざそう。'),
  bounds:{min:pos(152,50,35),max:pos(174,66,57)},
  participants:{minimum:2,maximum:8,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:10},
  objective:{kind:'last-standing'},
  respawn:{kind:'spectate',at:'spectator-ring'},
  startingEquipment:[{tool:'axe',tier:'stone'}],
  objects:[
    anchor('spawn','north',pos(163.5,55,38.5)),
    anchor('spawn','east',pos(171.5,55,46.5)),
    anchor('spawn','south',pos(163.5,55,54.5)),
    anchor('spawn','west',pos(155.5,55,46.5)),
    anchor('spectator','spectator-ring',pos(163.5,59,46.5)),
    ...[[159,42],[167,42],[159,50],[167,50]].map(([x,z],i):CreateModeTemplateObject=>({
      kind:'chest',id:'arena-supply-'+(i+1),at:pos(x+.5,55,z+.5),items:[{item:'heal_draught',quantity:1}],
    })),
  ],
  scenario:{
    version:1,world:{seed:376,start:pos(163.5,55,38.5),edits:buildEdits((put,floor)=>{
      floor(153,36,21,21,54,'stonebrick');
      for(let i=0;i<21;i++)for(let y=55;y<=56;y++) {
        put(153+i,y,36,'obsidian'); put(153+i,y,56,'obsidian');
        put(153,y,36+i,'obsidian'); put(173,y,36+i,'obsidian');
      }
      for(const [x,z] of [[157,40],[169,40],[157,52],[169,52]]) {
        floor(x-1,z,3,1,55,'stonebrick'); floor(x,z-1,1,3,55,'stonebrick');
        put(x,56,z,'lantern');
      }
      for(const [x,z] of [[159,42],[167,42],[159,50],[167,50]])put(x,55,z,'chest');
      floor(161,44,5,5,58,'blueglass');
    })},
    rules:{materials:'starter',startingItems:[{item:'herb',quantity:1}],
      allowBuild:false,allowBreak:false,allowFlight:false,combat:'last-standing',goal:null},
  },
};

const tournament: CreateModeTemplateV1 = {
  version:1,id:'gakuro-tournament',genre:'tournament',
  title:locale('学ロ勝ち抜きトーナメント','Gakuro Knockout Tournament','がくロ かちぬき トーナメント'),
  summary:locale('対称のコートで1対1。勝者が次の試合へ進み、敗者は観戦席へ。','Duel on a symmetric court. Winners advance and eliminated players spectate.','たいしょうの コートで ひとりずつ たいせん。かった ひとは つぎへ、まけた ひとは かんせんせきへ。'),
  bounds:{min:pos(124,67,12),max:pos(145,86,34)},
  participants:{minimum:2,maximum:8,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:14},
  objective:{kind:'tournament',duelistSpawns:['duelist-west','duelist-east'],resetHp:true,resetEquipment:true},
  respawn:{kind:'spectate',at:'stands'},
  startingEquipment:[{tool:'axe',tier:'stone'}],
  objects:[
    anchor('spawn','duelist-west',pos(128.5,74,23.5)),anchor('spawn','duelist-east',pos(141.5,74,23.5)),
    anchor('spectator','stands',pos(134.5,77,16.5)),
  ],
  scenario:{version:1,world:{seed:376,start:pos(128.5,74,23.5),edits:buildEdits((put,floor)=>{
    floor(126,18,18,11,73,'polishedstone');
    floor(127,20,4,7,73,'redwool');floor(139,20,4,7,73,'bluewool');
    floor(131,22,8,3,73,'whiteconcrete');
    floor(129,14,12,4,76,'birchplank');
    for(let x=126;x<=143;x++){put(x,74,18,'stonewall');put(x,74,28,'stonewall');}
    for(let z=19;z<=27;z++){put(126,74,z,'stonewall');put(143,74,z,'stonewall');}
    for(let x=129;x<=140;x++)put(x,77,17,'glasspane');
  })},rules:{materials:'starter',startingItems:[{item:'herb',quantity:1}],allowBuild:false,allowBreak:false,allowFlight:false,combat:'pvp',goal:null}},
};

const escape: CreateModeTemplateV1 = {
  version:1,id:'math-dungeon-escape',genre:'escape',
  title:locale('算数ダンジョン脱出','Math Dungeon Escape','さんすう ダンジョン だっしゅつ'),
  summary:locale('計算で扉を開け、仲間と敵をしのいで鍵を取り、全員で出口へ。','Solve a math gate, retrieve the key past the enemies, and escape together.','けいさんで とびらを あけ、なかまと てきを しのいで かぎを とり、みんなで でぐちへ。'),
  bounds:{min:pos(15,63,52),max:pos(45,81,62)},
  participants:{minimum:1,maximum:6,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:19},
  objective:{kind:'cooperative-escape',goal:'exit',gates:['sum-gate','key-door']},
  respawn:{kind:'spectate',at:'gallery'},
  startingEquipment:[{tool:'axe',tier:'stone'}],
  objects:[
    anchor('spawn','entrance',pos(17.5,70,57.5)),anchor('goal','exit',pos(43.5,70,57.5)),
    anchor('spectator','gallery',pos(24.5,76,54.5)),
    {kind:'learning-gate',id:'sum-gate',at:pos(24.5,70,57.5),height:2,unit:'elementary-addition',correctRequired:1},
    {kind:'enemy-spawner',id:'vault-guard',at:pos(29.5,70,59.5),enemy:'slime',activation:'match-start',intervalSeconds:45,maxAlive:2},
    {kind:'key',id:'vault-key',at:pos(32.5,70,55.5)},
    {kind:'locked-gate',id:'key-door',at:pos(36.5,70,57.5),height:2,key:'vault-key'},
  ],
  scenario:{version:1,world:{seed:376,start:pos(17.5,70,57.5),edits:buildEdits((put,floor)=>{
    floor(16,53,29,9,69,'deepslate');floor(22,54,5,2,75,'blueglass');
    for(let x=16;x<=44;x++)for(let y=70;y<=72;y++){put(x,y,53,'stonebrick');put(x,y,61,'stonebrick');}
    for(const x of [16,44])for(let z=54;z<=60;z++)for(let y=70;y<=72;y++)put(x,y,z,'stonebrick');
    for(const x of [24,36]){
      for(let z=54;z<=60;z++)for(let y=70;y<=72;y++)if(z!==57||y===72)put(x,y,z,'mossybrick');
      put(x,70,57,'steel');put(x,71,57,'steel');
    }
    for(const x of [19,27,33,40])put(x,72,54,'lantern');
    floor(41,56,3,3,69,'yellowwool');
  })},rules:{materials:'starter',startingItems:[{item:'heal_draught',quantity:1}],allowBuild:false,allowBreak:false,allowFlight:false,combat:'off',goal:{position:pos(43.5,70,57.5),mode:'all'}}},
};

const flags: CreateModeTemplateV1 = {
  version:1,id:'red-blue-flag-capture',genre:'capture-the-flag',
  title:locale('赤青チーム旗取り合戦','Red vs. Blue Flag Capture','あかあお チーム はたとり がっせん'),
  summary:locale('相手の旗を奪い、自陣に持ち帰ろう。味方同士の攻撃は無効。','Steal the opposing flag and bring it home. Friendly fire is off.','あいての はたを うばい、じぶんの じんちへ。みかたへの こうげきは できないよ。'),
  bounds:{min:pos(108,64,64),max:pos(140,83,83)},
  participants:{minimum:2,maximum:12,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:12},
  objective:{kind:'capture-the-flag',teams:{red:{spawn:'red-spawn',flag:'red-flag',deposit:'red-depot'},blue:{spawn:'blue-spawn',flag:'blue-flag',deposit:'blue-depot'}},winningScore:3,friendlyFire:false,autoBalance:true},
  respawn:{kind:'team-spawn',delaySeconds:5},
  startingEquipment:[{tool:'axe',tier:'stone'}],
  objects:[
    anchor('spawn','entry',pos(124.5,76,73.5)),
    {kind:'team-spawn',id:'red-spawn',team:'red',at:pos(112.5,76,74.5)},
    {kind:'flag',id:'red-flag',team:'red',at:pos(111.5,76,71.5)},
    {kind:'deposit',id:'red-depot',team:'red',at:pos(114.5,76,73.5)},
    {kind:'team-spawn',id:'blue-spawn',team:'blue',at:pos(136.5,76,74.5)},
    {kind:'flag',id:'blue-flag',team:'blue',at:pos(137.5,76,71.5)},
    {kind:'deposit',id:'blue-depot',team:'blue',at:pos(134.5,76,73.5)},
  ],
  scenario:{version:1,world:{seed:376,start:pos(124.5,76,73.5),edits:buildEdits((put,floor)=>{
    floor(109,66,31,15,75,'stonebrick');
    floor(109,67,7,13,75,'redwool'); floor(133,67,7,13,75,'bluewool');
    floor(116,69,17,3,75,'birchplank');floor(116,76,17,3,75,'birchplank');
    for(const x of [118,130])for(let z=72;z<=75;z++)for(let y=76;y<=77;y++)put(x,y,z,'cobble');
    for(let x=110;x<=138;x++){put(x,76,66,'stonewall');put(x,76,80,'stonewall');}
    for(let z=67;z<=79;z++){put(109,76,z,'stonewall');put(139,76,z,'stonewall');}
    for(const x of [110,138])for(const z of [69,77])put(x,76,z,'lantern');
  })},rules:{materials:'starter',startingItems:[{item:'herb',quantity:1}],allowBuild:false,allowBreak:false,allowFlight:false,combat:'pvp',goal:null}},
};

const buildingContest: CreateModeTemplateV1 = {
  version:1,id:'learning-build-grand-prix',genre:'building-contest',
  title:locale('学習建築グランプリ','Learning Build Grand Prix','がくしゅう けんちく グランプリ'),
  summary:locale('計算で素材を集め、自分の区画に建築。完成後は、ほかの作品に投票しよう。','Earn blocks with math, build on your own plot, then vote for another entry.','けいさんで そざいを あつめ、じぶんの ばしょに けんちく。かんせいしたら ほかの さくひんに とうひょうしよう。'),
  bounds:{min:pos(47,65,65),max:pos(80,86,87)},
  participants:{minimum:2,maximum:4,lateJoin:'spectate'},
  environment:{daylight:'fixed-day',startsAtHour:11},
  objective:{kind:'build-and-vote',zones:['plot-a','plot-b','plot-c','plot-d'],learningReward:'workshop-math',buildSeconds:480,voteSeconds:90,selfVoting:false},
  respawn:{kind:'spectate',at:'viewing-deck'},
  startingEquipment:[],
  objects:[
    anchor('spawn','entrance',pos(63.5,71,75.5)),anchor('spectator','viewing-deck',pos(63.5,75,66.5)),
    {kind:'learning-reward',id:'workshop-math',at:pos(63.5,71,77.5),unit:'elementary-addition',items:[{item:'birchplank',quantity:6},{item:'bluewool',quantity:3}]},
    ...[[49,67],[68,67],[49,78],[68,78]].map(([x,z],slot):CreateModeTemplateObject=>({
      kind:'build-zone',id:'plot-'+String.fromCharCode(97+slot),slot,at:pos(x+4.5,71,z+3.5),
      area:{min:pos(x,71,z),max:pos(x+8,79,z+7)},
    })),
  ],
  scenario:{version:1,world:{seed:376,start:pos(63.5,71,75.5),edits:buildEdits((put,floor)=>{
    floor(48,66,31,21,70,'polishedstone');floor(60,66,7,2,74,'blueglass');
    const positions=[[49,67],[68,67],[49,78],[68,78]];
    const colors=['whiteconcrete','blueconcrete','greenconcrete','yellowwool'] as const;
    positions.forEach(([x,z],i)=>{
      floor(x,z,9,8,70,colors[i]);put(x-1,71,z,'lantern');put(x+9,71,z+7,'lantern');
    });
    floor(61,70,5,13,70,'birchplank');
  })},rules:{materials:'gather',allowBuild:true,allowBreak:true,allowFlight:false,combat:'off',goal:null}},
};

const catalog = new Map([sky,island,arena,tournament,escape,flags,buildingContest].map(template=>[template.id,template]));
export const CREATE_MODE_TEMPLATE_IDS: readonly string[] = Object.freeze([...catalog.keys()]);

/** Editors receive an independent copy rather than the shipped template or a play session. */
export function createModeTemplate(id:string): CreateModeTemplateV1 | null {
  const template = catalog.get(id);
  return template ? structuredClone(template) : null;
}

/** Structural/relational checks for this catalog's authored extension data.
 * The authoritative v1 world/rule parser and physical spawn checks remain separate.
 * No sample ID is used to determine how gameplay is checked or executed.
 */
export function validateCreateModeTemplate(template: CreateModeTemplateV1): string[] {
  const errors = new Set<string>();
  if(template.version!==1 || !/^[a-z][a-z0-9-]{1,63}$/.test(template.id)) errors.add('template-identity');
  if(![template.title,template.summary].every(text=>[text.ja,text.en,text.hi].every(v=>typeof v==='string'&&v.trim().length>0))) errors.add('missing-copy');
  const { min,max }=template.bounds;
  const axes=['x','y','z'] as const;
  if(!axes.every(axis=>Number.isFinite(min[axis])&&Number.isFinite(max[axis])&&min[axis]<max[axis])) errors.add('bounds');
  const contains=(p:Point)=>axes.every(axis=>Number.isFinite(p[axis])&&min[axis]<=p[axis]&&p[axis]<=max[axis]);
  const {minimum,maximum,lateJoin}=template.participants;
  if(!Number.isInteger(minimum)||!Number.isInteger(maximum)||minimum<1||minimum>maximum||maximum>24||lateJoin!=='spectate') errors.add('participants');
  const {daylight,startsAtHour}=template.environment;
  if(!['fixed-day','cycle'].includes(daylight)||!Number.isFinite(startsAtHour)||startsAtHour<0||startsAtHour>=24) errors.add('environment');
  const byId=new Map<string,CreateModeTemplateObject>();
  for(const object of template.objects){
    if(!/^[a-z][a-z0-9-]{1,63}$/.test(object.id)||byId.has(object.id)) errors.add('object-id');
    byId.set(object.id,object);
    if(!contains(object.at)) errors.add('out-of-bounds');
    if((object.kind==='chest'||object.kind==='learning-reward')&&(!object.items.length||object.items.some(i=>!i.item||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>512)||
      new Set(object.items.map(i=>i.item)).size!==object.items.length)) errors.add('inventory-items');
    if(object.kind==='enemy-spawner'&&(!Number.isInteger(object.intervalSeconds)||object.intervalSeconds<1||object.intervalSeconds>3600||
      !Number.isInteger(object.maxAlive)||object.maxAlive<1||object.maxAlive>24||(!['night','match-start'].includes(object.activation)||object.activation==='night'&&daylight!=='cycle')||
      !['slime','wolf'].includes(object.enemy))) errors.add('enemy-spawner');
  }
  for(const object of template.objects){
    if(object.kind==='locked-gate'&&byId.get(object.key)?.kind!=='key') errors.add('key-reference');
    if((object.kind==='locked-gate'||object.kind==='learning-gate')&&
      (!Number.isInteger(object.height)||object.height<2||object.height>6||
      !Number.isInteger(object.at.y)||object.at.y+object.height-1>max.y)) errors.add('gate-extent');
    if(object.kind==='learning-gate'&&(!Number.isInteger(object.correctRequired)||object.correctRequired<1||object.correctRequired>99)) errors.add('learning-gate');
    if(object.kind==='build-zone'&&(!contains(object.area.min)||!contains(object.area.max)||
      !axes.every(axis=>object.area.min[axis]<=object.at[axis]&&object.at[axis]<=object.area.max[axis])||
      !Number.isInteger(object.slot)||object.slot<0||object.slot>=maximum)) errors.add('build-zone');
  }
  const same=(a:Point,b:Point)=>axes.every(axis=>a[axis]===b[axis]);
  const { world, rules }=template.scenario;
  if((template.startingEquipment.length&&rules.materials!=='starter')||
    new Set(template.startingEquipment.map(item=>item.tool)).size!==template.startingEquipment.length||
    template.startingEquipment.some(item=>!['pickaxe','axe','shovel'].includes(item.tool)||!['stone','iron','steel','diamond'].includes(item.tier))) errors.add('starting-equipment');
  if(!contains(world.start)||!template.objects.some(o=>o.kind==='spawn'&&same(o.at,world.start))) errors.add('start');
  if(world.edits.some(edit=>!contains(edit))) errors.add('edit-out-of-bounds');
  const objective=template.objective,respawn=template.respawn;
  if(objective.kind==='goal-order'||objective.kind==='cooperative-escape'){
    const goal=byId.get(objective.goal);
    if(objective.kind==='goal-order'&&(!objective.checkpoints.length||new Set(objective.checkpoints).size!==objective.checkpoints.length||
      objective.checkpoints.some(id=>byId.get(id)?.kind!=='checkpoint'))) errors.add('checkpoint-reference');
    if(objective.kind==='cooperative-escape'&&(!objective.gates.length||new Set(objective.gates).size!==objective.gates.length||
      objective.gates.some(id=>!['learning-gate','locked-gate'].includes(byId.get(id)?.kind??''))||rules.combat!=='off')) errors.add('escape-gates');
    if(goal?.kind!=='goal'||!rules.goal||rules.goal.mode!=='all'||!same(goal.at,rules.goal.position)) errors.add('goal-reference');
  } else if(rules.goal!==null) errors.add('unexpected-goal');
  if(objective.kind==='survive-duration'&&(!Number.isInteger(objective.durationSeconds)||
    objective.durationSeconds<1||objective.durationSeconds>86400)) errors.add('survival-duration');
  if((objective.kind==='last-standing')!==(rules.combat==='last-standing')||
    (objective.kind==='last-standing'&&(minimum<2||respawn.kind!=='spectate'||template.objects.filter(o=>o.kind==='spawn').length<minimum))) errors.add('last-standing');
  if(respawn.kind==='checkpoint'&&(objective.kind!=='goal-order'||byId.get(respawn.fallbackSpawn)?.kind!=='spawn'||
    !Number.isFinite(respawn.fallBelow)||respawn.fallBelow<min.y||template.objects.some(o=>(o.kind==='spawn'||o.kind==='checkpoint')&&o.at.y<=respawn.fallBelow))) errors.add('checkpoint-respawn');
  if(respawn.kind==='spectate'&&byId.get(respawn.at)?.kind!=='spectator') errors.add('spectator-reference');
  if(objective.kind==='tournament'&&(minimum<2||rules.combat!=='pvp'||respawn.kind!=='spectate'||
    objective.duelistSpawns.length!==2||new Set(objective.duelistSpawns).size!==2||objective.duelistSpawns.some(id=>byId.get(id)?.kind!=='spawn')||
    objective.resetHp!==true||objective.resetEquipment!==true)) errors.add('tournament');
  if(objective.kind==='capture-the-flag'){
    if(minimum<2||rules.combat!=='pvp'||objective.friendlyFire!==false||objective.autoBalance!==true||
      !Number.isInteger(objective.winningScore)||objective.winningScore<1||objective.winningScore>99||
      respawn.kind!=='team-spawn'||!Number.isInteger(respawn.delaySeconds)||respawn.delaySeconds<1||respawn.delaySeconds>60) errors.add('team-rules');
    for(const team of ['red','blue'] as const){
      const base=objective.teams[team];
      const spawn=byId.get(base?.spawn),flag=byId.get(base?.flag),deposit=byId.get(base?.deposit);
      if(spawn?.kind!=='team-spawn'||spawn.team!==team||flag?.kind!=='flag'||flag.team!==team||deposit?.kind!=='deposit'||deposit.team!==team) errors.add('team-reference');
    }
  }else if(respawn.kind==='team-spawn') errors.add('team-respawn');
  if(objective.kind==='build-and-vote'){
    const zones=objective.zones.map(id=>byId.get(id));
    const validZones=zones.filter(zone=>zone?.kind==='build-zone');
    if(zones.length!==maximum||validZones.length!==zones.length||new Set(validZones.map(zone=>zone.slot)).size!==maximum||
      validZones.some((a,i)=>validZones.slice(i+1).some(b=>axes.every(axis=>a.area.min[axis]<=b.area.max[axis]&&b.area.min[axis]<=a.area.max[axis])))) errors.add('contest-zones');
    if(minimum<2||byId.get(objective.learningReward)?.kind!=='learning-reward'||objective.selfVoting!==false||
      rules.materials==='infinite'||rules.allowBuild!==true||rules.combat!=='off'||
      ![objective.buildSeconds,objective.voteSeconds].every(n=>Number.isInteger(n)&&n>0&&n<=3600)) errors.add('contest-rules');
  }
  return [...errors];
}
