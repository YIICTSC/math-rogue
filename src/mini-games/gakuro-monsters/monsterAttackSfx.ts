/** Original short monophonic game cues. No samples, IO, or audio context. */
export type MonsterAttackCategory='burst'|'heal'|'absorb'|'guard'|'normal'
type Tone=readonly [duration:number,from:number,to:number,body:number,noise:number,shape:number]
const palette:Readonly<Record<string,Tone>>=Object.freeze({
 '炎':[.32,193,68,.47,.77,1], '水':[.35,340,685,.64,.27,2],
 '草':[.22,750,370,.29,.57,3], '虫':[.20,890,1510,.49,.22,4],
 '光':[.30,510,1010,.65,.02,5], '菌':[.30,260,124,.61,.13,6],
 '岩':[.29,114,47,.83,.40,7], '雷':[.26,448,136,.50,.61,8],
 '氷':[.34,1190,570,.58,.12,9], '魔':[.39,323,533,.60,.19,10],
})
const neutral:Tone=[.19,254,84,.63,.39,0]
const tau=2*Math.PI
export function renderMonsterAttack(element:string|undefined,category:MonsterAttackCategory,sampleRate:number,seed=0):Float32Array{
 if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>96000)throw new RangeError('sampleRate')
 const [duration,from,to,body,grit,shape]=element&&Object.hasOwn(palette,element)?palette[element]:neutral
 const d=duration*(category==='burst'?1.21:category==='guard'?.78:1)
 const pcm=new Float32Array(Math.round(d*sampleRate))
 let rng=(seed^0x9e3779b9^shape*0x45d9f3b)>>>0, smooth=0, phase=0, prev=0, dc=0
 let peak=0
 for(let i=0;i<pcm.length;i++){
  const t=i/sampleRate, p=i/(pcm.length-1)
  rng=(Math.imul(rng,1664525)+1013904223)>>>0
  const n=rng/2147483648-1
  smooth+=.14*(n-smooth)
  const env=Math.min(1,t/.009)*(1-p)**1.6
  const sweep=(from*(to/from)**p)*(1+.04*Math.sin(tau*(shape===2?16:23)*t))
  const f=category==='guard'?sweep*.59:category==='heal'?380+360*p:category==='absorb'?sweep*(1.3-.45*p):sweep
  phase+=tau*f/sampleRate
  let voice=Math.sin(phase)
  let air=(n-smooth)*.46
  switch(shape){
   case 1:air=(n*.27+smooth*.66)*(.72+.28*Math.sin(tau*35*t));break
   case 2:voice=Math.sin(phase+.51*Math.sin(phase*2.43));air*=.45;break
   case 3:air*=.47+.53*Math.sin(tau*26*t)**4;break
   case 4:voice*=.32+.68*Math.sin(tau*42*t)**6;break
   case 5:voice=.65*voice+.24*Math.sin(phase*1.5)+.11*Math.sin(phase*2);break
   case 6:voice=Math.sin(phase+Math.sin(phase*.53)*1.4);break
   case 7:voice=.65*voice+.31*Math.sin(phase*1.67);air=smooth;break
   case 8:voice=Math.tanh(2.7*voice)*(.47+.53*Math.sin(tau*61*t)**4);break
   case 9:voice=.56*voice+.28*Math.sin(phase*1.67)+.16*Math.sin(phase*2.09);break
   case 10:voice=.7*Math.sin(phase+.8*Math.sin(phase*.67))+.3*Math.sin(phase*1.26);break
  }
  const harmonic=category==='heal'?.18*Math.sin(phase*1.5):category==='burst'?.19*Math.sin(phase*.52):0
  const raw=env*(body*voice+harmonic+grit*air*(category==='heal'?.16:1))
  dc=raw-prev+.995*dc;prev=raw;pcm[i]=dc*Math.min(1,(1-p)*32)
  peak=Math.max(peak,Math.abs(pcm[i]))
 }
 const gain=Math.min(1,.56/Math.max(.01,peak))
 for(let i=0;i<pcm.length;i++)pcm[i]*=gain
 return pcm
}
