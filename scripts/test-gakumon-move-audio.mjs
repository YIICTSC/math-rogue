import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
const out=process.env.QA_OUTPUT||'/tmp/gakumon-move-audio'
try{
 const {MONSTER_AUDIO_RATE:rate,monsterMoveRecipe:recipe,renderMonsterMove:render,weaknessImpact}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monsterMoveRecipe.ts')
 const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
 const base={name:'火の粉',element:'炎',kind:'normal',outcome:{damage:7,ratio:1,poison:2,damaging:true}},strong={...base,outcome:{...base.outcome,ratio:1.5}}
 const aRecipe=recipe(base),bRecipe=recipe(strong)
 const a=render(aRecipe),b=render(bRecipe)
 assert(!aRecipe.critical&&bRecipe.critical)
 assert.equal(bRecipe.voices.length-aRecipe.voices.length,4)
 assert.equal(bRecipe.voices[0].hz,aRecipe.voices[0].hz)
 assert.equal(weaknessImpact({damage:0,ratio:1.8,effective:true}),false)
 assert.equal(weaknessImpact({block:8,ratio:1.8}),false)
 assert.equal(weaknessImpact({heal:8,ratio:1.8}),false)
 assert.equal(weaknessImpact({cleanse:2,ratio:1.8}),false)
 assert.equal(weaknessImpact({damage:4,ratio:1,effective:true}),false)
 assert.equal(weaknessImpact({damage:5,ratio:Infinity,effective:false}),false)
 assert.equal(weaknessImpact({damage:5,ratio:1.001}),true)
 assert.deepEqual(render(recipe(base)),a,'same move/outcome yields same waveform')
 assert.notDeepEqual(a,b,'not volume-scaled due to distinct critical timing and frequencies')
 assert.notDeepEqual(render(recipe({...base,element:'氷'})),a)
 assert.notDeepEqual(render(recipe({...base,outcome:{damage:0,ratio:1,heal:4}})),a)
 const names=new Set()
 for(const id of bio.ids){
  const friend=bio.friend(id)
  for(const m of bio.catalog(friend))if(m?.name)names.add(m.name)
 }
 assert(names.size>=270)
 const fingerprints=new Set()
 for(const name of names){
  const x=render(recipe({...base,name}))
  assert(x.length>1500&&x.length<12000)
  assert(x.every(i=>Number.isFinite(i)&&Math.abs(i)<.78))
  const hash=createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
  assert(!fingerprints.has(hash),name+' duplicate waveform')
  fingerprints.add(hash)
 }
 const rms=x=>Math.sqrt(x.reduce((acc,v)=>acc+v*v,0)/x.length)
 const sampleLength=Math.round(.42*rate)
 const level=x=>{const result=new Float32Array(sampleLength);result.set(x.slice(0,sampleLength));const gain=.055/rms(result);return result.map(v=>v*gain)}
 const normal=level(a),critical=level(b)
 assert(Math.abs(rms(normal)-rms(critical))<.0001)
 assert([...normal,...critical].every(v=>Math.abs(v)<.79))
 const joined=new Float32Array(rate*2)
 joined.set(normal,Math.round(rate*.16));joined.set(critical,Math.round(rate*1.19))
 const wav=Buffer.alloc(44+joined.length*2)
 wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(joined.length*2,40)
 for(let i=0;i<joined.length;i++)wav.writeInt16LE(Math.trunc(joined[i]*32767),44+2*i)
 await mkdir(out,{recursive:true})
 await writeFile(out+'/move-normal-vs-weakness.wav',wav)
 console.log('PASS '+fingerprints.size+' named move waveforms; exact weakness gate and 4 layers; RMS-matched A/B normal 0.16s weakness 1.19s')
}finally{await server.close()}
