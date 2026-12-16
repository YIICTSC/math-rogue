import './test-mahjong-irodori-manifest.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
// Candidate approved by listening to an MP3 encoded from this exact OGG.
const pon=await readFile(new URL('../public/sfx/mahjong/high-school-warrior/pon.ogg',import.meta.url));
assert.equal(pon.subarray(0,4).toString(),'OggS');
assert.equal(createHash('sha256').update(pon).digest('hex'),'0b6ba5b5c5f130c0cbd66f86dfe6f350238fa7e43662b32a92dffdd8c3116954');
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false,watch:null},publicDir:false,appType:'custom',logLevel:'error'});
try{
 const load=path=>server.ssrLoadModule('/src/'+path+'.ts');
 const [v,g,synth,rogue]=await Promise.all(['mini-games/mahjong/mahjongVoices','mini-games/mahjong/table','rpg/residentVoiceSynth','mini-games/mahjong/rogue'].map(load));
 const lines=Object.entries(v.MAHJONG_DECLARATIONS);
 assert.equal(v.MAHJONG_HEROES.length,26);
 assert.equal(new Set(v.MAHJONG_HEROES.map(h=>h.id)).size,26);
 assert.deepEqual(lines.map(([k])=>k),['pon','riichi','chi','kan','ron','tsumo']);
 assert.equal(v.readMahjongHero({getItem:key=>key==='traditional-table-hero'?'magic-akari':key===v.MAHJONG_HERO_KEY?'unknown':null}),'magic-akari');
 assert.equal(v.readMahjongHero({getItem:key=>key===v.MAHJONG_HERO_KEY?'magic-sakuya':'magic-akari'}),'magic-sakuya');
 assert.equal(v.readMahjongHero({getItem:()=>{throw new Error('Denied');}}),'high-school-warrior');
 const hashes=new Set();
 const render=(hero,word)=>synth.renderResidentVoice(synth.residentVoiceMoras(v.MAHJONG_DECLARATIONS[word]),v.mahjongVoiceProfile(hero));
 for(const {id} of v.MAHJONG_HEROES)for(const [word] of lines){
  const pcm=render(id,word),rms=Math.sqrt(pcm.reduce((sum,s)=>sum+s*s,0)/pcm.length);
  assert(pcm.length>3000&&pcm.length<17000&&rms>.012&&pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<=.85));
  hashes.add(createHash('sha256').update(Buffer.from(pcm.buffer)).digest('hex'));
 }
 assert.equal(hashes.size,156,'every hero/declaration pair has distinct deterministic PCM');
 let id=0,tiles=types=>types.map(type=>({id:'v'+id++,type}));
 const no=[0,2,4,6,8,9,11,13,15,17,27,29,31];
 const winning=[0,1,2,3,4,5,12,13,14,19,20,21,13,13];
 const base=(seat=0)=>{const t=g.createTable(); t.phase='discard';t.turn=seat;t.interrupted=true;t.players.forEach(p=>{p.hand=tiles(no);p.melds=[];p.river=[];}); return t;};
 const receive=(types,type,seat=3)=>{
  const t=base(seat);t.players[0].hand=tiles(types);const dropped=tiles([type])[0];t.players[seat].hand.push(dropped);
  return g.tableStep(t,{type:'discard',id:dropped.id});
 };
 const cue=(state,kind,serial=1)=>assert.deepEqual(state.lastDeclaration,{kind,serial});
 for(const [kind,num] of [['chi',2],['pon',31],['kan',31],['ron',21]]){
  const hands={chi:[0,1,5,6,9,11,14,16,18,20,23,25,30],pon:[31,31,0,2,5,7,10,12,14,16,18,20,23],kan:[31,31,31,0,2,5,7,10,12,14,16,18,20],ron:winning.filter((_,i)=>i!==11)};
  const state=receive(hands[kind],num);
  assert.equal(state.lastDeclaration,undefined,'pending calls are silent');
  const call=state.pending.calls.find(c=>c.kind===kind&&c.seat===0);assert(call,kind);
  assert.equal(g.tableStep(state,{type:'react',call:{...call,kind:'invalid'}}),state);
  const result=g.tableStep(state,{type:'react',call});cue(result,kind);
  assert.equal(g.tableStep(result,{type:'react',call}),result);
  if(kind==='ron')assert.notEqual(g.tableStep(result,{type:'next'}).lastDeclaration?.serial,2);
 }
 const t=base();t.players[0].hand=tiles(winning);t.drawn=t.players[0].hand[11].id;
 cue(g.tableStep(t,{type:'tsumo'}),'tsumo');
 const riichi=g.tableStep(t,{type:'discard',id:t.drawn,riichi:true});
 assert.equal(riichi.lastDeclaration,undefined);
 cue(g.cpuStep(riichi),'riichi');
 const cold=base();cold.players[0].hand=tiles([4,4,4,4,0,1,2,9,10,11,19,20,27,27]);cold.drawn=cold.players[0].hand[3].id;
 cue(g.tableStep(cold,{type:'kan',tileType:4}),'kan');
 const humanAddedKan=()=>{
  const t=base();t.players[0].melds=[{kind:'pon',open:true,tiles:tiles([13,13,13])}];
  t.players[0].hand=tiles([13,0,2,4,6,8,10,12,14,16,18]);t.drawn=t.players[0].hand[0].id;
  return t;
 };
 const safe=humanAddedKan(),tryKan=g.tableStep(safe,{type:'kan',tileType:13});
 assert.equal(tryKan.lastDeclaration,undefined);
 cue(g.cpuStep(tryKan),'kan');
 const robbed=humanAddedKan();
 robbed.players[1].hand=tiles([0,1,2,3,4,5,11,12,19,20,21,27,27]);
 const robbedPending=g.tableStep(robbed,{type:'kan',tileType:13});
 const resulting=g.cpuStep(robbedPending);
 assert.equal(resulting.result.winner,1);assert.equal(resulting.lastDeclaration,undefined);
 const rejectedRiichi=base();rejectedRiichi.players[0].hand=tiles([...winning.slice(0,13),13]);rejectedRiichi.drawn=rejectedRiichi.players[0].hand.at(-1).id;
 rejectedRiichi.players[1].hand=tiles([0,1,2,3,4,5,11,12,19,20,21,27,27]);rejectedRiichi.players[1].riichi=1;
 const denied=g.tableStep(rejectedRiichi,{type:'discard',id:rejectedRiichi.drawn,riichi:true});
 const settled=g.cpuStep(denied);assert.equal(settled.result.winner,1);assert.equal(settled.lastDeclaration,undefined);
 const cpu=base(1);cpu.players[1].hand=tiles(winning);cpu.drawn=cpu.players[1].hand[11].id;
 assert.equal(g.cpuStep(cpu).lastDeclaration,undefined);
 assert.equal(rogue.createRogue().lastDeclaration,undefined);
 if(process.env.MAHJONG_SAMPLE_WAV){
  // Exact production synthesis: no gain change, only fixed silence between clips.
  const samples=[['high-school-warrior','pon'],['high-school-warrior','riichi'],['magic-akari','pon'],['magic-akari','riichi']].map(([hero,word])=>render(hero,word));
  const sampleRate=22050,pause=Math.round(sampleRate*.42),lead=Math.round(sampleRate*.20);
  const total=samples.reduce((n,s)=>n+s.length,0)+pause*(samples.length-1)+lead*2;
  const wav=Buffer.alloc(44+total*2);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(1,22);wav.writeUInt32LE(sampleRate,24);wav.writeUInt32LE(sampleRate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
  wav.write('data',36);wav.writeUInt32LE(total*2,40);
  let cursor=lead, index=0;
  for(const pcm of samples){const from=cursor/sampleRate;for(const x of pcm)wav.writeInt16LE(Math.round(x*32767),44+2*cursor++);console.log('Sample '+(++index)+' '+from.toFixed(3)+'–'+(cursor/sampleRate).toFixed(3)+' s');cursor+=pause;}
  await writeFile(process.env.MAHJONG_SAMPLE_WAV,wav);
 }
 console.log('PASS: 156 distinct, bounded PCM declarations; all six committed human paths, no CPU/wrong/stale/robbed/rogue voices; inherited and invalid selections');
}finally{await server.close();}
