import {auxiliaries,salvage,validAux,validFlash,type Flash,type Aux} from './auxiliary'
import {survey} from './skyCourse'
import type {Kit,Pace,Route,Difficulty} from './flight'

// x/y are cross-section coordinates in the ship's plane. z is distance
// ahead of the ship (zero at the pilot; one at the far end of the corridor).
// Legacy V2 snapshots lack z/vz: load them intact and lift on the first tick.
// The game advances at 60 fixed ticks per simulation second. Only a free flight
// has a clock; no advancing clock is held behind a problem or a menu.
export const wings=['moth','shell','dart','turret','satellite','kite','diver','porter'] as const
export type Wing=typeof wings[number]
export type Orb={
  wing?:Wing; surface?:'basalt'|'ivory'|'beam'; style?:'gate'|'stack'|'spire'
  id:number;kind:'drone'|'rock'|'star'|'bolt'|'pulse'|'boss'|'spark'|'tower'|'relay'
  x:number;y:number;rx:number;ry:number;hp:number;vx:number;vy:number;z?:number;vz?:number
}
export type Orbit={
  aux?:Aux;fx?:Flash;slow?:number;drop?:number
  tick:number; total:number; next:number; rng:number; cooldown:number; shield:number
  surveyed?:true;salvo?:number; stars:number; hits:number; down:number; breaks:number; signal?:true; picked?:true; objects:Orb[]
}
type Config={aux?:Aux;voyage?:6;difficulty?:Difficulty;pool?:5;seed:number;step:number;pace:Pace;kit:Kit[];route:Route}
type Helm={x:number;y:number;held:boolean;sub?:boolean}
const sizes={
  tower:[.1,.2],relay:[.072,.072],drone:[.065,.06],rock:[.055,.055],star:[.036,.04],bolt:[.008,.03],
  pulse:[.02,.02],boss:[.15,.105],spark:[.045,.045]
}
const routes={calm:1331,storm:3911,vein:1789,ice:6121,mist:9091,flare:15307,garden:269,ruins:18713,rings:23457,forge:32999}
const loans:Record<Route,Kit>={calm:'shield',storm:'wing',vein:'magnet',ice:'frost',mist:'cool',flare:'prism',garden:'seeker',ruins:'drill',rings:'net',forge:'burst'}
export function loan(route:Route):Kit { return loans[route] }
export const pairs:[Kit,Kit][]=[
  ['wing','scout'], ['magnet','prism'], ['shield','frost'], ['cool','pierce']
]

// Loans expire on a route change and never enter the inventory or the draft.
function loadout(kit:Kit[],route:Route){
  const active=new Set([...kit,loan(route)])
  const linked=pairs.map(([a,b])=>active.has(a)&&active.has(b))
  return {active,linked}
}
export function activePairs(kit:Kit[],route:Route):number[]{
  return loadout(kit,route).linked.flatMap((enabled,i)=>enabled?[i]:[])
}

const depth=(o:Orb)=>o.z??(o.kind==='boss'?.5:o.kind==='bolt'||o.kind==='spark'?0:Math.max(0,.8-o.y))
const RETICLE_RISE=.2
const MUZZLE=.055

// The probe is not a shootable obstacle. It slows as it reaches the hero
// On survey flights it fades before the gate; relays also reveal the mist.
export function signalRing(tick:number,step:number){
  const x=step%2===0?.26:.74,y=.72,z=Math.max(0,.8-tick/165)
  const scale=1/(1+2.2*z)
  return {x,y,z,scale,cx:.5+(x-.5)*scale,cy:.31+(y-.31)*scale}
}
export function projectOrb(o:Orb){
  const z=depth(o),scale=1/(1+2.2*z)
  return {...o,z,scale,x:.5+(o.x-.5)*scale,y:.31+(o.y-.31)*scale,rx:o.rx*scale,ry:o.ry*scale}
}

export function projectAim(x:number,y:number,z=.72){
  const scale=1/(1+2.2*z)
  return {x:.5+(x-.5)*scale,y:.31+(y-MUZZLE-RETICLE_RISE*z-.31)*scale}
}

function spawn(o:Orbit,kind:Orb['kind'],x:number,y:number,vx:number,vy:number,hp=1,z=1,vz=-.36,wing?:Wing){
  if(o.objects.length>=90)return
  const [rx,ry]=sizes[kind]
  o.objects.push({id:o.next++,kind,x,y,rx,ry,vx,vy,hp,z,vz,...(wing?{wing}:{})})
}

export function startOrbit(c:Config):Orbit{
  const boss=c.voyage===6?c.step%6>=3:c.pool!==5&&c.step>=9
  const o:Orbit={tick:0,total:c.voyage===6?1200:(c.pace==='calm'?6:9)*60+(boss?60:0),next:1,
    rng:(c.seed^Math.imul(c.step+1,routes[c.route]))>>>0,cooldown:0,
    shield:loadout(c.kit,c.route).active.has('shield')?180:0,stars:0,hits:0,down:0,breaks:0,objects:[]}
  if(c.voyage===6&&c.aux)o.aux=c.aux
  spawn(o,boss?'boss':'drone',.5,boss?.605:.58,0,0,boss?12:1,boss?.5:.8,boss?0:-.24)
  if(c.route==='garden'){
    for(const side of [-1,1]){
      spawn(o,'drone',.5+side*.29,.37,0,0,1,.84,-.31,'moth')
      spawn(o,'star',.5+side*.22,.61,-side*.04,.018,1,.55,-.23)
    }
  }else if(c.route==='ruins'){
    spawn(o,'drone',.26,.48,.02,0,3,.85,-.19,'shell')
    spawn(o,'rock',.77,.48,0,0,2,.7,-.25)
    spawn(o,'star',.5,.76,0,0,1,.57,-.32)
  }else if(c.route==='rings'){
    spawn(o,'drone',.74,.51,0,0,1,.88,-.27,'satellite')
    for(const side of [-1,1])spawn(o,'star',.5+side*.18,.72,0,0,1,.55,-.33)
  }else if(c.route==='forge'){
    spawn(o,'drone',.72,.17,0,.12,1,.88,-.29,'diver')
    spawn(o,'rock',.24,.24,0,.19,2,.66,-.26)
  }else if(c.route==='mist'){
    spawn(o,'star',.35,.63,.03,.012,1,.53,-.23)
    spawn(o,'star',.65,.63,-.03,.012,1,.53,-.23)
  }else if(c.route==='flare'){
    spawn(o,'rock',.15,.52,.105,-.02,2,.66,-.33)
    spawn(o,'rock',.85,.52,-.105,-.02,2,.66,-.33)
  }else if(c.route==='ice'){
    spawn(o,'star',.62,.42,0,0,1,.64,-.28)
    spawn(o,'rock',.8,.42,0,0,2,.64,-.28)
  }else{
    spawn(o,'star',c.route==='calm'?.5:.27,.28,0,0,1,.046,-.2)
    spawn(o,'rock',.78,.68,-.022,0,2,.86,-.28)
  }
  return o
}

// Test contact in 3D, not the projected silhouette. At maximum speed
// travel per tick is smaller than the smallest collision-depth band.
function touches(a:{x:number;y:number;rx:number;ry:number;z?:number},b:Orb){
  const tolerance=b.kind==='boss'?.145:b.kind==='star'?.084:.068
  if(Math.abs((a.z??0)-depth(b))>tolerance)return false
  if(b.kind==='tower')return Math.abs(a.x-b.x)<=a.rx+b.rx&&Math.abs(a.y-b.y)<=a.ry+b.ry
  return ((a.x-b.x)/(a.rx+b.rx))**2+((a.y-b.y)/(a.ry+b.ry))**2<=1
}

// Each lane is an authored encounter. Timings come from simulation ticks;
// turns, patrols and supply drops can all resume without wall-clock timers.
function formations(s:Orbit,c:Config,speed:number,random:()=>number){
  const t=s.tick
  const from=(Math.floor(t/80)+c.step)%2?1:-1
  const foe=(wing:Wing,x:number,y:number,vx:number,vy:number,vz:number)=>
    spawn(s,'drone',x,y,vx*speed,vy*speed,wing==='shell'?3:1,1,vz*speed,wing)
  switch(c.route){
    case 'garden':
      if(t%92===34){
        foe('moth',.24,.39,.04,0,-.35)
        foe('moth',.76,.47,-.04,0,-.35)
      }
      if(t%144===86)foe('porter',.5+from*.3,.44,-from*.18,.05,-.24)
      if(t%60===15)spawn(s,'star',.5+.24*Math.cos(t*.03),.6,0,0,1,.8,-.33)
      break
    case 'ruins':
      if(t%112===43){
        const gap=.5+.21*from
        foe('shell',1-gap,.5,.03*from,0,-.22)
        for(const y of [.25,.71])spawn(s,'rock',1-gap,y,0,0,2,.92,-.33*speed)
        spawn(s,'star',gap,.55,0,0,1,.92,-.33*speed)
      }
      if(t%135===83)foe('turret',.22+.56*random(),.36,0,0,-.29)
      break
    case 'rings':
      if(t%130===35)for(const sign of [-1,1])foe('satellite',.5+.28*sign,.56,0,0,-.23)
      if(t%104===78)foe('kite',.5+from*.35,.4,-from*.32,0,-.39)
      if(t%25===8){
        const angle=t*.029
        spawn(s,'star',.5+.27*Math.cos(angle),.52+.22*Math.sin(angle),0,0,1,.86,-.33)
      }
      break
    case 'forge':
      if(t%76===20)foe('diver',.18+.64*random(),.14,0,.18,-.37)
      if(t%90===73)foe('dart',.5+.32*from,.59,-.36*from,0,-.38)
      if(t%87===46){
        spawn(s,'rock',.5+from*.22,.18,0,.22,2,1,-.39*speed)
        spawn(s,'star',.5-from*.22,.68,0,0,1,.86,-.36)
      }
      break
    default:
      // Keep earlier expeditions exactly as saved; enrich new flights only.
      if(c.pool===5&&t%170===112){
        const role:Wing=c.route==='calm'?'porter':c.route==='storm'?'dart':c.route==='ice'?'shell':
          c.route==='mist'?'moth':c.route==='flare'?'diver':'kite'
        foe(role,.5+from*.29,role==='diver'?.15:.43,-from*.15,.06,-.29)
      }
  }
}

function steer(a:Orb,s:Orbit,speed:number,player:Helm,touring:boolean) {
  const z=depth(a),t=s.tick
  switch(a.wing){
    case 'moth': // A broad floating figure eight
      a.vx=.36*Math.sin(9*z)*speed;a.vy=.26*Math.cos(16*z)*speed;break
    case 'shell': // Slow armored escort
      a.vx*=.985;a.vy=.03*speed;break
    case 'dart': // Change direction twice before reaching the pilot
      a.vx=(a.id%2?1:-1)*(z>.72||z<.31?1:-1)*.44*speed;break
    case 'turret': // Stop at a distance, send out pairs, then drift away
      if(z<.62&&z>.6&&a.vz!<0){a.vz=-.055*speed;a.z=.6}
      if(z<.49)a.vz=-.45*speed
      if(z<=.6&&z>.49&&t%56===0)
        for(const side of [-1,1])spawn(s,'pulse',a.x,a.y,.12*side,.19,1,z,-.72*speed)
      break
    case 'satellite': {
      const angle=10*(1-z)+(a.id%2?Math.PI:0)
      a.x=.5+.285*Math.cos(angle);a.y=.52+.24*Math.sin(angle)
      break
    }
    case 'kite':
      a.vy=z>.56?.21*speed:-.21*speed
      if(!touring&&z<.51&&z+Math.abs(a.vz!)/60>=.51)
        spawn(s,'pulse',a.x,a.y,0,.05,1,z,-.8*speed)
      break
    case 'diver':
      a.vx=Math.max(-.16,Math.min(.16,player.x-a.x))*speed
      a.vy=(z>.65?.09:z>.24?.44:-.07)*speed;break
    case 'porter':
      if(!touring&&z<=.59&&z+Math.abs(a.vz!)/60>.59)
        for(const sign of [-1,1])spawn(s,'star',a.x,a.y,.08*sign,.1,1,z,-.37)
      break
  }
}

export function fly(o:Orbit,c:Config,player:Helm):Orbit{
  if(o.tick>=o.total)return o
  const s={...o,tick:o.tick+1,objects:o.objects.map((i):Orb=>{
    if(i.z!==undefined)return {...i}
    // Lift only old checkpoints, never re-roll or re-award a leg.
    return {...i,z:depth(i),vz:i.kind==='bolt'?1.8:i.kind==='boss'||i.kind==='spark'?0:-.35,
      vy:i.kind==='bolt'?-1.8*RETICLE_RISE:0}
  })}
  const hard=c.pace==='cruise'
  const {active,linked:[escorts,bonus,frozen,boost]}=loadout(c.kit,c.route)
  const speed=(hard?1.32:1)*(active.has('frost')?.74:1)
  const random=()=>{
    s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
    return s.rng/4294967296
  }
  const t=s.tick
  const ring=signalRing(t,c.step)
  if((c.voyage!==6||t<270)&&!s.signal&&ring.z<=.084&&Math.hypot(player.x-ring.x,player.y-ring.y)<=(active.has('beacon')?.3:.12)){
    s.signal=true
    if(active.has('beacon'))s.stars+=3
  }
  // Let the last group drift past before the lesson boundary. Never prolong
  // this phase for a missed foe. No manual skip.
  const settling=c.pool===5&&s.total-t<=84
  const touring=c.voyage===6
  if(touring)survey(s,c.route,c.step)
  // Leave a clear approach and an open skyline at the end of the sector.
  const passage=touring&&((t>=230&&t<490)||(t>=535&&t<737)||t>=846)
  if(!settling&&!passage){
    formations(s,c,speed,random)
    // These warning arcs originate at a distance and never track after launch.
    if(c.difficulty==='extreme'||c.difficulty==='hard'){
      const intense=c.difficulty==='extreme'
      if(t%(intense?56:86)===15){
        const source=.5+.27*Math.sin(t*.04)
        const travel=intense?.8:1.05
        for(const offset of intense?[-.13,0,.13]:[0]){
          spawn(s,'pulse',source,.26,(player.x-source+offset)/travel,(player.y-.26)/travel,1,.8,-.8/travel)
        }
      }
    }
    const expedition=['garden','ruins','rings','forge'].includes(c.route)
    // Storm pairs cross the sky. The other routes keep more space between drones.
    if(c.route==='storm'){
      if(t%76===38){
        const left=.15+.1*random()
        const drift=speed*(.15+.04*random())
        const y=.36+.25*random()
        spawn(s,'drone',left,y,drift,.034,1,1,-.36*speed)
        spawn(s,'drone',1-left,y+.1,-drift,-.034,1,1,-.36*speed)
      }
    }else if(!expedition&&t%(c.route==='vein'?104:117)===0){
      spawn(s,'drone',.14+.72*random(),.3+.42*random(),(random()-.5)*.23,0,1,1,-speed*(.32+random()*.1))
    }
    if(c.route==='mist'){
      // Paths of drifting pollen: stars curve in pairs around a rising rock.
      if(t%64===0){
        const y=.49+.15*Math.sin(t*.03)
        for(const side of [-1,1])spawn(s,'star',.5+side*.29,y,-side*.08,.025,1,1,-.38)
      }
      if(t%142===68)spawn(s,'rock',.24+.52*random(),.78,0,-.14,2,1,-.36*speed)
    }else if(c.route==='flare'){
      // Counter-rotating solar jets cross at different heights.
      if(t%112===0){
        const h=.46+.15*random()
        for(const side of [-1,1])spawn(s,'rock',.5+side*.37,h+side*.11,-side*.16*speed,0,2,1,-.4*speed)
        spawn(s,'star',.5,h,0,0,1,.9,-.36*speed)
      }
    }else if(c.route==='ice'){
      // The star drifts beside its crystal, rather than dropping onto it.
      if(t%72===0){
        const side=t%144===0?1:-1
        const x=.5+side*(.1+.22*random())
        const vz=-speed*(.37+.05*random()),y=.29+.42*random()
        spawn(s,'rock',x,y,0,0,2,1,vz)
        spawn(s,'star',x-side*.18,y,0,0,1,1,vz)
      }
    }else if(!expedition){
      if(t%(c.route==='calm'?162:96)===0)
        spawn(s,'rock',.12+.76*random(),.25+.52*random(),(random()-.5)*.12,0,2,1,-speed*(.33+.1*random()))
      if(c.route==='vein'){
        if(t%40===0)spawn(s,'star',.5+.31*Math.sin(t*.019),.54+.2*Math.sin(t*.033),0,0,1,1,-.4)
      }else if(t%93===0)spawn(s,'star',c.route==='calm'?.44+.12*random():.14+.72*random(),c.route==='calm'?.76:.28+.45*random(),0,0,1,1,-.4)
    }
  }
  if(s.shield>0)s.shield--
  if(s.cooldown>0)s.cooldown--
  const repeat=s.salvo===1||s.salvo===4
  if(s.salvo){if(s.salvo===1)delete s.salvo;else s.salvo--}
  if(repeat||(player.held&&!s.cooldown)){
    const power=boost?3:active.has('pierce')?2:1
    const vz=active.has('turbo')?2.6:boost?2.55:1.95
    const fire=(x:number,bend:number)=>spawn(s,'bolt',x,player.y-MUZZLE,bend,-vz*RETICLE_RISE,power,0,vz)
    fire(player.x,0)
    if(active.has('wing')){fire(player.x,-.42);fire(player.x,.42)}
    if(active.has('scout'))fire(player.x+.083,0)
    if(escorts)fire(player.x-.083,0)
    if(active.has('twin')){fire(player.x-.047,0);fire(player.x+.047,0)}
    if(active.has('ricochet')){fire(player.x,-1.6);fire(player.x,1.6)}
    if(!repeat){
      if(active.has('burst'))s.salvo=6
      s.cooldown=active.has('cool')?7:14
    }
  }
  const ship={x:player.x,y:player.y,rx:.042,ry:.04}
  const enemies=s.objects.filter(a=>a.kind==='drone'||a.kind==='boss'||a.kind==='rock')
  for(const a of [...s.objects]){
    if(a.wing&&!settling&&!passage)steer(a,s,speed,player,touring)
    if(a.kind==='bolt'&&active.has('seeker')){
      const nearest=enemies.filter(b=>depth(b)>depth(a)&&Math.hypot(b.x-a.x,b.y-a.y)<.32)
        .sort((b,d)=>depth(b)-depth(d))[0]
      if(nearest){
        a.vx=Math.max(-1.3,Math.min(1.3,(nearest.x-a.x)*5))
        a.vy=Math.max(-1.3,Math.min(1.3,(nearest.y-a.y)*5))
      }
    }
    if(a.kind==='boss'){
      const sweep=c.route==='calm'?.16:c.route==='storm'?.32:.275
      a.x=.5+sweep*Math.sin(t*(hard?.027:.019)*(active.has('frost')?.74:1))
    }
    if(a.kind==='spark'){a.hp--;continue}
    if(!passage&&!settling&&a.kind==='boss'&&t%(hard?54:83)===0){
      const directions=c.route==='calm'?[0]:c.route==='ice'?[-1,1]:[-1,0,1]
      for(const direction of directions)spawn(s,'pulse',a.x,a.y,direction*.22,.19*speed,1,depth(a),-1.16*speed)
    }
    if(!settling&&!passage&&a.kind==='drone'&&!a.wing&&(hard||c.route==='storm')&&t%103===0&&depth(a)>.32)
      spawn(s,'pulse',a.x,a.y,(player.x-a.x)*.5,(player.y-a.y)*.5,1,depth(a),-.75*speed)
    if(a.kind==='star'&&active.has('magnet')&&depth(a)<.38&&Math.hypot(a.x-player.x,a.y-player.y)<.34){
      a.x+=(player.x-a.x)*.085
      a.y+=(player.y-a.y)*.085
    }
    if(passage&&(a.kind==='drone'||a.kind==='pulse'||a.kind==='rock'))a.vz=Math.min(a.vz??0,-.82)
    if(settling&&a.kind!=='bolt'&&a.kind!=='star')a.vz=Math.min(a.vz??0,-.92)
    const oldZ=depth(a)
    const dt=s.slow&&(a.kind==='drone'||a.kind==='pulse')&&!settling&&!passage?.3/60:1/60
    if(dt<1/60){a.x+=a.vx*dt;a.y+=a.vy*dt;a.z=depth(a)+(a.vz??0)*dt}
    else {a.x+=a.vx/60;a.y+=a.vy/60;a.z=depth(a)+(a.vz??0)/60}
    // Use the actual swept interval. A speed change at either edge of the
    // slow field must not award cargo (or launch a pulse) more than once.
    if(touring&&!settling&&!passage){
      if(a.wing==='porter'&&oldZ>.59&&a.z<=.59)
        for(const sign of [-1,1])spawn(s,'star',a.x,a.y,.08*sign,.1,1,a.z,-.37)
      if(a.wing==='kite'&&oldZ>=.51&&a.z<.51)spawn(s,'pulse',a.x,a.y,0,.05,1,a.z,-.8*speed)
    }
    if(a.kind==='bolt'&&active.has('ricochet')&&(a.x<=.035||a.x>=.965)){
      a.vx=a.x<.5?Math.abs(a.vx):-Math.abs(a.vx)
    }
    if(a.kind==='drone'&&(a.x<.075||a.x>.925))a.vx=a.x<.075?Math.abs(a.vx):-Math.abs(a.vx)
  }
  function damage(target:Orb,n:number){
    if(target.hp<=0)return
    // A boss flight can break its outer guard. The core and the clear
    // belong exclusively to the third correctly answered boss problem.
    if(touring&&target.kind==='boss'&&target.hp<=n){
      target.hp=0
      spawn(s,'spark',target.x,target.y,0,0,15,depth(target),0)
      return
    }
    target.hp-=n
    if(target.hp>0)return
    s.down++
    s.stars+=(target.kind==='boss'?6:1)*(active.has('prism')?2:1)
    spawn(s,'spark',target.x,target.y,0,0,15,depth(target),0)
    spawn(s,'star',target.x,target.y,0,0,1,depth(target),-.5)
  }
  if(touring)auxiliaries(s,c.step,player,enemies,damage,projectOrb)
  for(const bolt of s.objects.filter(i=>i.kind==='bolt')){
    const hit=active.has('orb')?{...bolt,rx:.045,ry:.045}:bolt
    const target=enemies.filter(i=>i.hp>0&&touches(hit,i)).sort((a,b)=>depth(a)-depth(b))[0]
    if(!target)continue
    damage(target,target.kind==='rock'&&active.has('drill')?2:bolt.hp)
    bolt.hp=0
    if(active.has('nova')){
      for(const other of enemies)if(other!==target&&Math.hypot(other.x-target.x,other.y-target.y,depth(other)-depth(target))<.24)damage(other,1)
    }
  }
  for(const a of s.objects){
    if(a.hp<=0||a.kind==='spark'||a.kind==='bolt'||a.kind==='boss')continue
    if(a.kind==='pulse'&&active.has('veil')&&Math.hypot(a.x-player.x,a.y-player.y,depth(a))<.2){
      a.hp=0;s.breaks++;continue
    }
    const contact=a.kind==='star'&&active.has('net')?{...ship,rx:.19,ry:.19}:ship
    if(!touches(contact,a))continue
    if(a.kind==='relay'){
      a.hp=0;s.surveyed=true;s.signal=true
      continue
    }
    if(a.kind==='star'){a.hp=0;s.picked=true;s.stars+=bonus?2:1
      if(active.has('medic'))s.shield=Math.max(s.shield,88)
      continue}
    a.hp=0
    // A bump is feedback, not a lost life or an academic penalty. The
    // shield cancels the brief extra cooldown. No star is ever deducted.
    if(s.shield>0){
      s.breaks++
      if(frozen&&a.kind==='pulse'){
        // Reuse the blocked pulse's ID. The pickup is visible and scores once,
        // only when collected, even after a save between these two events.
        a.kind='star';a.hp=1;[a.rx,a.ry]=sizes.star
        a.x=ship.x;a.y=ship.y-.136;a.vx=0;a.vy=.3;a.z=.16;a.vz=-.44
      }
      continue
    }
    s.hits++;s.shield=touring&&c.difficulty==='safe'?(active.has('shield')?330:264):active.has('shield')?145:c.difficulty==='extreme'?45:66
    if(hard)s.cooldown=Math.max(s.cooldown,23)
  }
  if(touring&&(s.down>o.down||s.stars>o.stars||(s.signal&&!o.signal)||(s.surveyed&&!o.surveyed))){
    const count=s.aux?.owned.length??0
    s.aux=salvage(s.aux,c.seed,c.step)
    if(s.aux&&s.aux.owned.length>count)s.drop=s.tick
  }
  s.objects=s.objects.filter(a=>a.hp>0&&depth(a)>-.09&&depth(a)<1.08&&a.y>-.1&&a.y<1.1&&a.x>-.12&&a.x<1.12)
  return s
}

const hpMax={tower:1,relay:1,drone:1,star:1,rock:2,spark:15,bolt:3,boss:12,pulse:1}
const valid=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
export function validOrbit(o:Orbit):boolean{
  if(!o||(o.salvo!==undefined&&!valid(o.salvo,1,6))||[o.picked,o.signal,o.surveyed].some(v=>v!==undefined&&v!==true)||![360,420,540,600,1200].includes(o.total)||!valid(o.tick,0,o.total-1)||
    !valid(o.next,1,o.total===1200?6000:2400)||!valid(o.rng,0,0xffffffff)||!valid(o.cooldown,0,23)||
    !valid(o.shield,0,o.total===1200?330:180)||![o.hits,o.down,o.breaks,o.stars].every(n=>valid(n,0,300))||
    (o.signal&&o.tick<119)||(o.picked&&!o.stars)||o.down>o.stars||o.down+o.hits+o.breaks>=o.next||
    !Array.isArray(o.objects)||o.objects.length>150)return false
  if((o.aux!==undefined&&(o.total!==1200||!validAux(o.aux)))||
    (o.drop!==undefined&&(!o.aux||!valid(o.drop,1,o.tick)))||
    (o.fx!==undefined&&!validFlash(o.fx,o.aux))||
    (o.slow!==undefined&&(!o.aux?.owned.includes('stasis')||!valid(o.slow,1,300))))return false
  const ids=new Set<number>()
  return o.objects.every(a=>{
    if(!a||typeof a.kind!=='string'||!Object.prototype.hasOwnProperty.call(sizes,a.kind)||!valid(a.id,1,o.next-1)||ids.has(a.id))return false
    if(a.kind==='tower'&&(!a.style||!['gate','stack','spire'].includes(a.style)))return false
    if((a.kind==='tower'||a.kind==='relay')&&(o.total!==1200||a.z===undefined||a.vx!==0||a.vy!==0||a.vz!==-.28))return false
    if(a.wing!==undefined&&(a.kind!=='drone'||!wings.includes(a.wing)||a.z===undefined))return false
    ids.add(a.id)
    let [rx,ry]=sizes[a.kind]
    // Older flights have no surface tag. Do not silently grow a saved tower.
    if(a.surface!==undefined){
      if(a.kind!=='tower')return false
      if(a.surface==='beam'){
        if(a.y!==.14||a.style!=='stack')return false
        rx=.347;ry=.08
      }else{
        if(a.surface!=='ivory'&&a.surface!=='basalt')return false
        if(a.y!==1-a.ry||a.ry<.2||a.ry>.47)return false
        ry=a.ry
      }
    }
    const lane=a.z===undefined&&a.vz===undefined||
      Number.isFinite(a.z)&&a.z!>-.09&&a.z!<1.08&&Number.isFinite(a.vz)&&Math.abs(a.vz!)<=2.6
    return lane&&a.rx===rx&&a.ry===ry&&valid(a.hp,1,a.wing==='shell'?3:hpMax[a.kind])&&
      [a.x,a.y,a.vx,a.vy].every(n=>Number.isFinite(n)&&Math.abs(n)<=2)
  })
}
