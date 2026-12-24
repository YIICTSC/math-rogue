/** The old move recipe is not changed; this test checks level adjustment,
 * exact existing fallback names and transient actual battle receipts. */
import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const {monsterMoveRecipe,renderMonsterMove}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monsterMoveRecipe.ts')
const {levelMonsterMove,monsterMoveBackup}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monsterMoveAudio.ts')
const stats=s=>{let peak=0,power=0;for(const x of s){peak=Math.max(peak,Math.abs(x));power+=x*x}return {peak,rms:Math.sqrt(power/s.length)}}
test('existing technique levels recover the original output without distortion or new recipes',()=>{
 const regular=monsterMoveRecipe({name:'火の粉',element:'炎',kind:'normal',outcome:{damage:7,ratio:1}})
 const critical=monsterMoveRecipe({name:'火の粉',element:'炎',kind:'normal',outcome:{damage:8,ratio:1.25}})
 assert.equal(regular.critical,false);assert.equal(critical.critical,true)
 assert(critical.voices.length>regular.voices.length,'existing weakness timbre remains distinct')
 for(const recipe of [regular,critical]){
  const pcm=renderMonsterMove(recipe),leveled=levelMonsterMove(pcm),old=stats(pcm),now=stats(leveled)
  assert.equal(pcm.length,leveled.length);assert(old.rms*.4*.91<.025,'reproduces old heavily masked output')
  assert(now.peak<=.850001&&now.rms*.4*.91>.022,'headroom and audible recovered level')
  const factor=Math.min(4,.85/old.peak)
  assert(leveled.every((x,i)=>Math.abs(x-pcm[i]*factor)<1e-6),'only linear playback level adjustment')
  assert(now.rms>old.rms*2)
 }
 assert.equal(monsterMoveBackup({name:'火の粉',element:'炎',kind:'normal'},false),'gakuro-monsters/hit/flame-normal')
 assert.equal(monsterMoveBackup({name:'樹冠の角',element:'草',kind:'burst'},false),'gakuro-monsters/hit/leaf-burst')
 assert.equal(monsterMoveBackup({name:'火の粉',element:'炎'},true),'attack-effects/critical')
 assert.equal(monsterMoveBackup({name:'回復薬',element:'草',kind:'heal'},false),'status-effects/heal')
})
test('actual enemy KO move receipt survives automatic switch clearing its presentation',()=>{
 const s=bio.start('ember');s.roster.push(bio.friend('leaf'));s.squad.push(1);s.caught.push('leaf');s.seen.push('leaf');assert(bio.valid(s))
 const b=bio.encounter(s,'silk');b.allies[0].hp=1;b.foe.hand=[0]
 const serial=b.serial,move=bio.endTurn(s,b)
 assert.equal(b.active,1);assert.equal(b.cardName,'');assert.equal(b.actualDeltas,undefined)
 assert(move&&move.serial===serial+1&&move.fieldMove.side==='foe'&&move.actualDeltas.damage>0&&move.cardName)
 assert.equal(b.outcome,null)
})
test('actual ally counter-KO receipt, no stale invalid/status-only audio',()=>{
 const s=bio.start('ember');s.roster.push(bio.friend('leaf'));s.squad.push(1);s.caught.push('leaf');s.seen.push('leaf')
 const b=bio.encounter(s,'silk');b.allies[0].hp=1;b.allies[0].hand=[0];b.foe.counter=30
 const move=bio.playCard(s,b,0)
 assert.equal(b.active,1);assert.equal(b.cardName,'');assert(move&&move.fieldMove.side==='ally'&&move.actualDeltas.damage>0)
 assert.equal(bio.playCard(s,b,99),undefined)
 const status=bio.encounter(s,'silk');status.foe.hp=1;status.foe.venom=1
 assert.equal(bio.endTurn(s,status),undefined);assert.equal(status.outcome,'victory')
})
test('switch action consumes the turn and returns exactly one opponent receipt',()=>{
 const s=bio.start('ember');s.roster.push(bio.friend('leaf'));s.squad.push(1);s.caught.push('leaf');s.seen.push('leaf')
 const b=bio.encounter(s,'silk');b.foe.hand=[0];const seen=[]
 assert(bio.swapAndEndTurn(s,b,1,r=>seen.push(r)));assert.equal(seen.length,1);assert.equal(b.turn,2);assert.equal(seen[0].fieldMove.side,'foe')
})
