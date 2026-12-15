/** Original procedural effects. Requires Node 24 and FFmpeg; optional dev task. */
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {renderMonsterAttack} from '../src/mini-games/gakuro-monsters/monsterAttackSfx.ts'
const args=process.argv.slice(2).filter(x=>x!=='--preview')
const profiles=JSON.parse(fs.readFileSync(args[0],'utf8'))
const out=args[1]
const SR=24000, tau=2*Math.PI, sin=Math.sin
function seed(x){let h=2166136261;for(const c of x)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
function cry({id,family,color,hz,ms,cadence}){
 const n=Math.round(SR*ms/1000),pcm=new Float32Array(n)
 let rng=seed(id),lastPhase=0,filtered=0,prev=0,dc=0,peak=0
 const repeats=/triple|arpeggio/.test(cadence)?3:/double|pulse|roll/.test(cadence)?2:1
 const inflect=/up|rise|flick|chirp|sparkle/.test(cadence) ? .27:/down|grind|rumble|roar/.test(cadence)?-.22:.08
 const flavor=(seed(color)%81)/100
 for(let i=0;i<n;i++){
  const x=i/(n-1),t=i/SR,j=x*repeats,seg=j%1, pulse=repeats===1?1:Math.min(1,seg*8,(1-seg)*4)
  const envelope=Math.min(1,t/.012,(1-x)*8)*Math.pow(1-x,.73)*pulse*(1-.10*Math.floor(j))
  const slide=(1+inflect*x+.16*sin(Math.PI*x))*(1+.031*sin(tau*(/trill|wave/.test(cadence)?23:12)*t))
  lastPhase+=tau*hz*slide/SR
  const q=lastPhase
  rng=(Math.imul(1664525,rng)+1013904223)>>>0;const noise=rng/2147483648-1
  filtered+=.13*(noise-filtered)
  const air=(noise-filtered)
  let y=sin(q)
  switch(family){
   case 'bird': case 'air':
    y=.76*sin(q+.47*sin(q*2.03))+.24*sin(q*2.52)*Math.exp(-9*t)+.11*air
    if(/hoot|caw/.test(cadence))y=.79*sin(q)+.34*sin(q*2.02)+.20*filtered
    break
   case 'bell':case 'sonar':
    y=.82*sin(q)+(.22+.18*flavor)*sin(q*1.503)*Math.exp(-9*t)+.135*sin(q*2.13)*Math.exp(-8*t);break
   case 'reptile':case 'bark':case 'throat':
    y=.53*sin(q+.69*sin(q*.51))+.25*sin(q*1.96)+.24*filtered+.11*air
    if(/roar|bark|grunt/.test(cadence))y*=.62+.38*sin(tau*31*t)**2
    break
   case 'water':case 'breath':
    y=.62*sin(q+(1-x)*sin(q*.84))+.22*sin(q*1.485)+.30*filtered+.10*air
    y*=.65+.35*sin(tau*(22+flavor*12)*t)**2;break
   case 'insect':case 'beetle':
    y=(.69*sin(q)+.39*sin(q*2.02)+.14*air)*(.46+.54*sin(tau*(32+flavor*20)*t)**4);break
   case 'mineral':case 'shell':
    y=.50*sin(q)*Math.exp(-4*t)+.25*sin(q*(1.55+flavor*.24))*Math.exp(-14*t)+.32*filtered
    y+=(.09+.1*flavor)*air*Math.exp(-21*seg);break
   case 'leaf':case 'reed':
    y=.83*sin(q)+.15*sin(q*3.01)+.13*filtered+.11*air*(1-x);break
   case 'robot':case 'spark':
    y=.79*Math.tanh((1.8+.2*flavor)*sin(q))+.18*sin(q*1.51)+.17*air*sin(tau*38*t)**2;break
  }
  const v=envelope*y
  dc=v-prev+.994*dc;prev=v
  pcm[i]=dc*Math.min(1,(1-x)*16);peak=Math.max(peak,Math.abs(pcm[i]))
 }
 const level=.33/Math.max(.01,peak)
 for(let i=0;i<n;i++)pcm[i]*=level
 return pcm
}
function write(file,arr){
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const bytes=Buffer.allocUnsafe(arr.length*2)
 for(let i=0;i<arr.length;i++)bytes.writeInt16LE(Math.round(Math.max(-1,Math.min(1,arr[i]))*32767),i*2)
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','s16le','-ar',String(SR),'-ac','1','-i','pipe:0','-map_metadata','-1','-codec:a','libmp3lame','-b:a','40k','-write_xing','1',file],{input:bytes})
 return arr
}
const emitted={}
for(const profile of profiles)emitted['cry/'+profile.id]=write(path.join(out,'cry',profile.id+'.mp3'),cry(profile))
const elements={flame:'炎',tide:'水',leaf:'草',wing:'虫',light:'光',spore:'菌',stone:'岩',spark:'雷',frost:'氷',arcane:'魔',plain:undefined}
for(const [key,element] of Object.entries(elements))for(const category of ['normal','burst']){
 const data=renderMonsterAttack(element,category,SR,seed(key+category))
 emitted['hit/'+key+'-'+category]=write(path.join(out,'hit',key+'-'+category+'.mp3'),data)
}
const demo=['hit/flame-normal','hit/tide-normal','hit/spark-burst','hit/frost-normal','cry/ember','cry/aqua','cry/sonarwing','cry/skybeetle','cry/skysail','cry/wyrm']
const mix=new Float32Array(Math.round(SR*demo.length*.91))
demo.forEach((k,i)=>mix.set(emitted[k],Math.floor(SR*(i*.91+.10))))
if(process.argv.includes('--preview'))write(path.join(out,'学ロモンスターズ_攻撃音と鳴き声.mp3'),mix)
console.log(JSON.stringify({voices:profiles.length,hitSounds:Object.keys(elements).length*2,distinct:Object.keys(emitted).length,metrics:Object.entries(emitted).map(([id,arr])=>({id,sec:arr.length/SR,peak:Math.max(...arr.map(Math.abs))}))},null,2))
