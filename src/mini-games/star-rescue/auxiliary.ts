import type {Orb,Orbit} from './orbitPhysics'
import type {Flight} from './flight'

export const subs=['novaBomb','waveRay','seekers','pulse','chain','stasis'] as const
export type Sub=typeof subs[number]
export type Aux={
  active:Sub; owned:Sub[]; legs:number[]; bombStage:number
  wait:Partial<Record<Sub,number>>
}
type Point={x:number;y:number}
export type Flash=Point & {kind:Sub;age:number;ids:number[];points:Point[]}
export const seconds:Record<Sub,number>={novaBomb:0,waveRay:8,seekers:6,pulse:9,chain:7,stasis:12}
export const charge=(a:Aux,step:number)=>a.active==='novaBomb'?
  (a.bombStage===Math.floor(step/6)?-1:0):a.wait[a.active]??0
export function setSub(r:Flight,k:Sub):Flight{
  const a=r.orbit?.aux??r.aux
  if(!a||!a.owned.includes(k)||a.active===k)return r
  const aux={...a,active:k}
  return r.orbit?{...r,orbit:{...r.orbit,aux}}:{...r,aux}
}
// Rewards use a separate deterministic permutation, not the enemy, math or
// regular upgrade RNG. Retry markers survive a stage rewind, not a fresh run.
export function salvage(a:Aux|undefined,seed:number,step:number):Aux|undefined{
  const count=a?.owned.length??0
  if(count===subs.length||a?.legs.includes(step))return a
  const k=subs[((seed%6)+count*(seed&8?5:1))%6]
  return {active:a?.active??k,owned:[...(a?.owned??[]),k],legs:[...(a?.legs??[]),step],
    bombStage:a?.bombStage??-1,wait:a?.wait??{}}
}
const int=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
export function validAux(a:Aux,seed?:number){
  return !!a&&Array.isArray(a.owned)&&a.owned.length>0&&a.owned.length<=6&&
    a.owned.every((k,i)=>subs.includes(k)&&(seed===undefined||k===subs[(seed%6+i*(seed&8?5:1))%6]))&&
    new Set(a.owned).size===a.owned.length&&a.owned.includes(a.active)&&Array.isArray(a.legs)&&
    a.legs.length===a.owned.length&&new Set(a.legs).size===a.legs.length&&a.legs.every(i=>int(i,0,23))&&
    int(a.bombStage,-1,3)&&(a.bombStage===-1||a.owned.includes('novaBomb'))&&
    !!a.wait&&typeof a.wait==='object'&&!Array.isArray(a.wait)&&
    Object.entries(a.wait).every(([k,n])=>a.owned.includes(k as Sub)&&int(n,1,60*seconds[k as Sub]))
}
const point=(p:Point)=>p&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1&&Number.isFinite(p.y)&&p.y>=0&&p.y<=1
export function validFlash(f:Flash,a?:Aux){
  return !!f&&point(f)&&int(f.age,0,59)&&!!a?.owned.includes(f.kind)&&
    Array.isArray(f.points)&&f.points.length<=8&&f.points.every(point)&&
    Array.isArray(f.ids)&&f.ids.length<=f.points.length&&f.ids.length<=3&&new Set(f.ids).size===f.ids.length&&f.ids.every(i=>int(i,1,6000))
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export function auxiliaries(o:Orbit,step:number,p:Point&{sub?:boolean},targets:Orb[],
  damage:(o:Orb,n:number)=>void,project:(a:Orb)=>Point){
  const a=o.aux
  if(!a)return
  if(o.slow){
    o.slow--
    if(!o.slow)delete o.slow
  }
  const at=(i:Orb)=>{const v=project(i);return {x:clamp(v.x),y:clamp(v.y)}}
  if(o.fx){
    const f=o.fx={...o.fx,age:o.fx.age+1}
    if(f.kind==='seekers'&&f.age<=26){
      const locked=f.ids.map(id=>targets.find(q=>q.id===id))
      f.points=locked.map((q,i)=>q?at(q):f.points[i])
      if(f.age===26)for(const q of locked)if(q)damage(q,3)
    }
    if(f.age>=60)delete o.fx
  }
  if(Object.keys(a.wait).length){
    const wait={...a.wait}
    for(const k of a.owned){
      const left=wait[k]
      if(left===1)delete wait[k]
      else if(left)wait[k]=left-1
    }
    o.aux={...a,wait}
  }
  if(!p.sub||charge(a,step)!==0||o.fx)return
  const kind=a.active
  o.aux=kind==='novaBomb'?{...o.aux!,bombStage:Math.floor(step/6)}:
    {...o.aux!,wait:{...o.aux!.wait,[kind]:seconds[kind]*60}}
  const visible=targets.filter(i=>i.hp>0&&(i.z??0)>=0&&(i.z??0)<=1)
  const distance=(q:Orb,b:Point&{z?:number})=>Math.hypot(q.x-b.x,q.y-b.y,((q.z??0)-(b.z??0))*.45)
  const sorted=visible.sort((u,v)=>distance(u,p)-distance(v,p))
  const fx:Flash={kind,x:p.x,y:p.y,age:0,points:[],ids:[]}
  o.fx=fx
  switch(kind){
    case 'novaBomb':
      for(const q of visible)damage(q,12)
      for(const q of o.objects)if(q.kind==='pulse')q.hp=0
      break
    case 'waveRay': {
      const beam=sorted.filter(q=>Math.abs(q.x-p.x)<.12+q.rx)
      fx.points=beam.slice(0,8).map(at)
      for(const q of beam)damage(q,6)
      break
    }
    case 'seekers':
      fx.ids=sorted.slice(0,3).map(q=>q.id)
      fx.points=sorted.slice(0,3).map(at)
      break
    case 'pulse':
      o.shield=Math.max(o.shield,180)
      for(const q of o.objects)if(q.kind==='pulse'&&distance(q,p)<.48)q.hp=0
      break
    case 'chain': {
      let from:Point&{z?:number}=p
      while(sorted.length&&fx.points.length<5){
        const q=sorted.sort((u,v)=>distance(u,from)-distance(v,from)).shift()!
        if(from!==p&&distance(q,from)>.52)break
        fx.points.push(at(q));damage(q,2);from=q
      }
      break
    }
    case 'stasis':o.slow=300;break
  }
}
