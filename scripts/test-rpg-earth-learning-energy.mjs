import assert from 'node:assert/strict';
import {createServer} from 'vite';

const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error'});
try {
 const load=name=>loader.ssrLoadModule('/src/rpg/'+name+'.ts');
 const E=await load('engine'), C=await load('creative'), L=await load('earthWorld/localWorld');
 const V=await load('voxel'), S=await load('worldSave'), A=await load('earthWorld/atlas'), W=await load('earthWorld/atlasWorld');
 const {generateEarthChunk}=await load('earthWorld/atlasChunk'), {attachEarthChunks}=await load('earthWorld/atlasRuntime');
 const {EarthStream}=await load('earthWorld/atlasStream');
 const now=100000, setup={visualTheme:'magic',mode:'ADDITION',answerMode:'CHOICE',difficultyLevel:1};
 const player={id:'WARRIOR',maxHp:75,currentHp:75,gold:17,deck:[],relics:[]};
 const profile={hp:75,maxHp:75,gold:17,character:player.id,image:'',deckSize:0,deck:[],visualTheme:setup.visualTheme};
 const n=E.WIDTH*E.HEIGHT, terrain={version:1,lat:35.7,lon:140.3,source:'standard',baseElevation:10,heights:Array(n).fill(4),features:Array(n).fill(0),buildingHeights:Array(n).fill(0)};
 function regular(creative){
  const w=E.createWorld(230023,setup,0,now);
  E.addPlayer(w,'local','Builder');
  if(creative)C.openCreativeWorld(w,w.players.local);
  w.hostId='local';E.applyAction(w,'local',{type:'rpg-start'},now);
  return w;
 }
 const local=L.prepareLocalEarthSave({terrain},player,profile,'New local hero',setup,now);
 assert.equal(local.world.setup.mode,setup.mode);
 assert.equal(local.world.players.local.profile.character,player.id);
 assert.equal(local.world.players.local.gold,17);
 assert.ok(S.validateWorldSave(local));
 const project=A.makeEarthProject('Learning test',{lat:35.7,lon:140.3});
 const flat={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 const stream=new EarthStream(project,async(cx,cz)=>generateEarthChunk(project,cx,cz,flat,[],'ready',async()=>42),()=>{},()=>0,60,3);
 {
  const atlas=W.createEarthWorld(project,setup,now);
  attachEarthChunks(atlas,stream.chunks);
  await stream.preload(0,0,1);
  assert.ok(W.addEarthPlayer(atlas,'local','Builder'));
  atlas.hostId='local';E.applyAction(atlas,'local',{type:'rpg-start'},now);
  const atlasAdventure=W.createEarthWorld({...project,mode:'adventure'},setup,now);
  attachEarthChunks(atlasAdventure,stream.chunks);
  assert.ok(W.addEarthPlayer(atlasAdventure,'local','Explorer'));
  atlasAdventure.hostId='local';E.applyAction(atlasAdventure,'local',{type:'rpg-start'},now);
  for(const [label,w] of [['normal',regular(false)],['workshop',regular(true)],['local Earth',local.world],['creative Earth atlas',atlas],['adventure Earth atlas',atlasAdventure]]){
   const p=w.players.local,id=p.id;
   assert.equal(w.setup.mode,'ADDITION',label);
   assert.equal(p.life.energy,6,label);
   if(!w.earthTerrain&&!w.earthProject){
    p.x=20;p.y=20;p.position3D=undefined;
    w.sites=[];w.tiles[20*E.WIDTH+20]='grass';w.tiles[20*E.WIDTH+21]='grass';w.caverns=[];
   }
   const x=p.x+(w.earthTerrain?2:1),z=p.y,y=V.playerHeight(w,p);
   p.life.bag.wood=16;
   const act=(action,ms)=>E.applyAction(w,id,action,now+ms);
   const edit={type:'voxel-place',x,z,y,block:'wood'};
   assert.ok(act(edit,1000),label);
   assert.equal(V.blockAt(w,x,y,z),'wood',label);
   assert.equal(p.life.energy,5.9,label);
   if(w.creative) assert.ok(p.life.bag.wood>=512,'unlimited material stock remains');
   assert.ok(act({type:'voxel-break',x,y,z},1400),label);
   assert.notEqual(V.blockAt(w,x,y,z),'wood',label);
   assert.ok(p.life.energy<5.9,label);
   p.life.energy=0;
   act(edit,1800);
   assert.notEqual(V.blockAt(w,x,y,z),'wood','no edit at exhaustion: '+label);
   assert.equal(p.life.energy,0,label);
   act({type:'native-learning',correctAnswers:0},2200);
   assert.equal(p.life.energy,0,label);
   assert.ok(act({type:'native-learning',correctAnswers:1},2600),label);
   assert.equal(p.life.energy,2,label);
   act({type:'native-learning',correctAnswers:1},2700);
   assert.equal(p.life.energy,2,label);
   assert.ok(act(edit,3000),label);
   assert.equal(p.life.energy,1.9,label);
   E.advanceWorld(w,now+20000);
   assert.equal(p.life.energy,1.9,label);
   const saved={...local,world:w};
   assert.equal(S.restoreWorldSave(saved,now+90000).players.local.life.energy,1.9,label);
  }
  const lesson=regular(true);lesson.codeLabPractice=true;
  const p=lesson.players.local;p.life.energy=2;
  E.applyAction(lesson,p.id,{type:'native-learning',correctAnswers:1},now+1000);
  assert.equal(p.life.energy,6,'dedicated Code Lab practice retains replenishment');
 }
 console.log('PASS normal RPG, Workshop, local Earth, Atlas creative/adventure: placing, breaking, exhaustion, +2 per new correct answer, no passive refill, save/restore; class practice remains free');
}finally{await loader.close();}
