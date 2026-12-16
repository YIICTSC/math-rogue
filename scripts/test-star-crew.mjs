// Run from the repository root: node scripts/test-star-crew.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
const entry=await build({stdin:{contents:`
export * from './battleCalls'
export * from './crewRelay'
export * from './starSounds'
export * from '../../data/paperPlaneBridge'
export * from '../../data/paperPlaneBridgeText'`,resolveDir:'src/mini-games/star-rescue'},
  platform:'node',format:'esm',bundle:true,write:false})
const {battleCalls,crewFor,rescueTranscript,makeStarSounds,flightSounds,PAPER_DEPUTY_NAMES,PAPER_BRIDGE_LINES,PAPER_VOICE_MS,PAPER_BRIDGE_TEXT}=
  await import('data:text/javascript;base64,'+Buffer.from(entry.outputFiles[0].contents).toString('base64'))
const names=Object.keys(PAPER_DEPUTY_NAMES)
const pilots=Object.keys(PAPER_BRIDGE_LINES).filter(id=>/^(high-school|magic)-/.test(id))
assert.equal(names.length,26)
assert.equal(pilots.length,26)
const roster=readFileSync('src/components/PaperPlaneBattle.tsx','utf8')
for(const name of names)assert(roster.includes("'"+name+"'"),name)
const clips=new Set(), examples=new Map()
for(let seed=1;seed<=512;seed++){
  const lineup=[0,3,6,9].map(n=>crewFor(seed,n))
  assert.equal(new Set(lineup).size,4)
  for(let i=0;i<=12;i++)assert.equal(crewFor(seed,i),lineup[Math.min(3,Math.floor(i/3))])
  assert(names.includes(lineup[0]))
  if(!examples.has(lineup[0]))examples.set(lineup[0],seed)
}
assert.equal(examples.size,names.length)
let pairs=0
for(const seed of examples.values())for(const pilot of pilots)for(const [evt,step] of [['intro',0],['wave',3],['wave',6],['boss',9],['danger',4],['down',5],['clear',12]]){
  const lines=rescueTranscript(pilot,evt,'JAPANESE',seed,step)
  assert.deepEqual(lines.map(line=>line.speaker),[pilot,crewFor(seed,step)])
  assert.deepEqual(rescueTranscript(pilot,evt,'JAPANESE',seed,step),lines)
  const en=rescueTranscript(pilot,evt,'ENGLISH',seed,step)
  for(const [i,line] of lines.entries()){
    assert(line.url.startsWith('sfx/paper-plane-voices/'+line.speaker+'/'))
    const key=line.url.slice('sfx/paper-plane-voices/'.length,-4)
    assert.equal(line.duration,PAPER_VOICE_MS[key])
    assert(line.duration>0)
    assert(line.text.endsWith(PAPER_BRIDGE_TEXT[key].hira))
    assert(en[i].text.endsWith(PAPER_BRIDGE_TEXT[key].en))
    assert.equal(en[i].url,line.url)
    clips.add(key)
  }
  pairs++
}
assert.deepEqual(rescueTranscript('not-a-pilot','intro'),[])
assert.deepEqual(rescueTranscript('not-a-pilot','result'),[])
for(const id of pilots)for(const step of [3,6,9,12])for(const seed of [41,42]){
  const lines=rescueTranscript(id,'result','JAPANESE',seed,step)
  assert.equal(lines.length,1)
  const [line]=lines
  assert.equal(line.speaker,id)
  assert(line.url.startsWith('sfx/paper-plane-voices/'+id+'/win'))
  const key=line.url.slice('sfx/paper-plane-voices/'.length,-4)
  assert(PAPER_VOICE_MS[key]>0)
  assert.equal(line.duration,Math.max(4000,PAPER_VOICE_MS[key]))
  assert(line.text.endsWith(PAPER_BRIDGE_TEXT[key].hira))
  assert(rescueTranscript(id,'result','ENGLISH',seed,step)[0].text.endsWith(PAPER_BRIDGE_TEXT[key].en))
  if(step!==12)assert(!line.text.includes('かえろう'))
}
assert.deepEqual(Object.keys(battleCalls).sort(),[...pilots].sort())
const assets=new Set()
for(const [id,lines] of Object.entries(battleCalls)){
  for(const event of ['fire','damage']){
    const choices=lines.filter(x=>x.event===event)
    assert.equal(choices.length,2)
    for(const [i,line] of choices.entries()){
      assets.add(line.url)
      assert.ok(!line.url.startsWith('sfx/paper-plane-voices/'))
      for(const [language,key] of [['JAPANESE','ja'],['HIRAGANA','hira'],['ENGLISH','en']]){
        const [picked]=rescueTranscript(id,event,language,7,2,i)
        assert.equal(picked.speaker,id)
        assert.equal(picked.url,line.url)
        assert.ok(picked.text.endsWith(line[key])&&line[key].length)
        assert.ok(picked.duration===line.duration&&line.duration>0&&line.duration<=3000)
        assert.equal(rescueTranscript(id,event,language,7,2,i+choices.length)[0].url,line.url)
      }
    }
  }
  assert.equal(rescueTranscript(id,'answer','JAPANESE',7,2)[0].url,'sfx/dungeons-chronicles/'+id+'/shoot.ogg')
}
assert.equal(assets.size,104)
assert.equal(rescueTranscript('high-school-warrior','fire','JAPANESE')[0].text,'きちょう：ぶち抜く！')
assert.deepEqual(rescueTranscript('bad-id','damage'),[])
const zero={tick:2,objects:[],next:3,hits:0,down:0}
assert.equal(flightSounds(zero,zero),undefined)
assert.equal(flightSounds(zero,{...zero,tick:3,objects:[{kind:'bolt',id:2}]}),undefined)
assert(flightSounds(zero,{...zero,tick:3,next:5,objects:[{kind:'bolt',id:3},{kind:'bolt',id:4}]}).shot)
assert(flightSounds(zero,{...zero,tick:3,hits:1}).danger)
assert(!flightSounds(zero,{...zero,tick:3,down:1}).boss)
assert(flightSounds({...zero,objects:[{kind:'boss'}]},{...zero,tick:3,down:1}).boss)
const voices=new Set()
const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
const c={state:'running',currentTime:1,createGain:()=>({gain:param,connect(){},disconnect(){}}),
  createOscillator:()=>({frequency:param,connect(out){return out},disconnect(){},start(){voices.add(this)},stop(end){if(!end)voices.delete(this)}})}
const s=makeStarSounds()
s.play(c,'launch',0);assert.equal(voices.size,0)
for(let i=0;i<100;i++)s.play(c,'launch',1)
assert.equal(voices.size,2)
s.play(c,'pop',1);assert.equal(voices.size,4)
s.play(c,'finish',1);assert.equal(voices.size,7)
for(let i=0;i<100;i++){c.currentTime+=.16;s.play(c,'launch',1);assert(voices.size<=8)}
s.stop();assert.equal(voices.size,0)
console.log('Rescue crew:',pairs,'paired calls,',clips.size,'indexed clips; 26x26 crew; 8-oscillator ceiling OK.')
