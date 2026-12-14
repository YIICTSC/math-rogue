import type {Kit,Pace,Route} from './flight'

// x/y are cross-section coordinates in the ship's plane. z is distance
// ahead of the ship (zero at the pilot; one at the far end of the corridor).
// Legacy V2 snapshots lack z/vz: load them intact and lift on the first tick.
// The game advances at 60 fixed ticks per simulation second. Only a free flight
// has a clock; no advancing clock is held behind a problem or a menu.
export type Orb={
  id:number;kind:'drone'|'rock'|'star'|'bolt'|'pulse'|'boss'|'spark'
  x:number;y:number;rx:number;ry:number;hp:number;vx:number;vy:number;z?:number;vz?:number
}
export type Orbit={
  tick:number; total:number; next:number; rng:number; cooldown:number; shield:number
  stars:number; hits:number; down:number; breaks:number; signal?:true; picked?:true; objects:Orb[]
}
type Config={seed:number;step:number;pace:Pace;kit:Kit[];route:Route}
type Helm={x:number;y:number;held:boolean}
const sizes={
  drone:[.065,.06],rock:[.055,.055],star:[.036,.04],bolt:[.008,.03],
  pulse:[.02,.02],boss:[.15,.105],spark:[.045,.045]
}
const routes={calm:1331,storm:3911,vein:1789,ice:6121,mist:9091,flare:15307}
const loans:Record<Route,Kit>={calm:'shield',storm:'wing',vein:'magnet',ice:'frost',mist:'cool',flare:'prism'}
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
// and stays available until the leg ends. No timer or progress requirement.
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

function spawn(o:Orbit,kind:Orb['kind'],x:number,y:number,vx:number,vy:number,hp=1,z=1,vz=-.36){
  if(o.objects.length>=90)return
  const [rx,ry]=sizes[kind]
  o.objects.push({id:o.next++,kind,x,y,rx,ry,vx,vy,hp,z,vz})
}

export function startOrbit(c:Config):Orbit{
  const boss=c.step>=9
  const o:Orbit={tick:0,total:(c.pace==='calm'?6:9)*60+(boss?60:0),next:1,
    rng:(c.seed^Math.imul(c.step+1,routes[c.route]))>>>0,cooldown:0,
    shield:loadout(c.kit,c.route).active.has('shield')?180:0,stars:0,hits:0,down:0,breaks:0,objects:[]}
  spawn(o,boss?'boss':'drone',.5,boss?.605:.58,0,0,boss?12:1,boss?.5:.8,boss?0:-.24)
  if(c.route==='mist'){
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
  return ((a.x-b.x)/(a.rx+b.rx))**2+((a.y-b.y)/(a.ry+b.ry))**2<=1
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
  if(ring.z<=.084&&Math.hypot(player.x-ring.x,player.y-ring.y)<=.12)s.signal=true
  // Storm pairs cross the sky. The other routes keep more space between drones.
  if(c.route==='storm'){
    if(t%76===38){
      const left=.15+.1*random()
      const drift=speed*(.15+.04*random())
      const y=.36+.25*random()
      spawn(s,'drone',left,y,drift,.034,1,1,-.36*speed)
      spawn(s,'drone',1-left,y+.1,-drift,-.034,1,1,-.36*speed)
    }
  }else if(t%(c.route==='vein'?104:117)===0){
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
  }else{
    if(t%(c.route==='calm'?162:96)===0)
      spawn(s,'rock',.12+.76*random(),.25+.52*random(),(random()-.5)*.12,0,2,1,-speed*(.33+.1*random()))
    if(c.route==='vein'){
      if(t%40===0)spawn(s,'star',.5+.31*Math.sin(t*.019),.54+.2*Math.sin(t*.033),0,0,1,1,-.4)
    }else if(t%93===0)spawn(s,'star',c.route==='calm'?.44+.12*random():.14+.72*random(),c.route==='calm'?.76:.28+.45*random(),0,0,1,1,-.4)
  }
  if(s.shield>0)s.shield--
  if(s.cooldown>0)s.cooldown--
  if(player.held&&!s.cooldown){
    const power=boost?3:active.has('pierce')?2:1
    const vz=boost?2.55:1.95
    const fire=(x:number,bend:number)=>spawn(s,'bolt',x,player.y-MUZZLE,bend,-vz*RETICLE_RISE,power,0,vz)
    fire(player.x,0)
    if(active.has('wing')){fire(player.x,-.42);fire(player.x,.42)}
    if(active.has('scout'))fire(player.x+.083,0)
    if(escorts)fire(player.x-.083,0)
    s.cooldown=active.has('cool')?7:14
  }
  const ship={x:player.x,y:player.y,rx:.042,ry:.04}
  const enemies=s.objects.filter(a=>a.kind==='drone'||a.kind==='boss'||a.kind==='rock')
  for(const a of [...s.objects]){
    if(a.kind==='boss'){
      const sweep=c.route==='calm'?.16:c.route==='storm'?.32:.275
      a.x=.5+sweep*Math.sin(t*(hard?.027:.019)*(active.has('frost')?.74:1))
    }
    if(a.kind==='spark'){a.hp--;continue}
    if(a.kind==='boss'&&t%(hard?54:83)===0){
      const directions=c.route==='calm'?[0]:c.route==='ice'?[-1,1]:[-1,0,1]
      for(const direction of directions)spawn(s,'pulse',a.x,a.y,direction*.22,.19*speed,1,depth(a),-1.16*speed)
    }
    if(a.kind==='drone'&&(hard||c.route==='storm')&&t%103===0&&depth(a)>.32)
      spawn(s,'pulse',a.x,a.y,(player.x-a.x)*.5,(player.y-a.y)*.5,1,depth(a),-.75*speed)
    if(a.kind==='star'&&active.has('magnet')&&depth(a)<.38&&Math.hypot(a.x-player.x,a.y-player.y)<.34){
      a.x+=(player.x-a.x)*.085
      a.y+=(player.y-a.y)*.085
    }
    a.x+=a.vx/60;a.y+=a.vy/60;a.z=depth(a)+(a.vz??0)/60
    if(a.kind==='drone'&&(a.x<.075||a.x>.925))a.vx=a.x<.075?Math.abs(a.vx):-Math.abs(a.vx)
  }
  for(const bolt of s.objects.filter(i=>i.kind==='bolt')){
    const target=enemies.filter(i=>i.hp>0&&touches(bolt,i)).sort((a,b)=>depth(a)-depth(b))[0]
    if(!target)continue
    target.hp-=bolt.hp;bolt.hp=0
    if(target.hp>0)continue
    s.down++
    s.stars+=(target.kind==='boss'?6:1)*(active.has('prism')?2:1)
    spawn(s,'spark',target.x,target.y,0,0,15,depth(target),0)
    spawn(s,'star',target.x,target.y,0,0,1,depth(target),-.5)
  }
  for(const a of s.objects){
    if(a.hp<=0||a.kind==='spark'||a.kind==='bolt'||a.kind==='boss'||!touches(ship,a))continue
    if(a.kind==='star'){a.hp=0;s.picked=true;s.stars+=bonus?2:1;continue}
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
    s.hits++;s.shield=active.has('shield')?145:66
    if(hard)s.cooldown=Math.max(s.cooldown,23)
  }
  s.objects=s.objects.filter(a=>a.hp>0&&depth(a)>-.09&&depth(a)<1.08&&a.y>-.1&&a.y<1.1&&a.x>-.12&&a.x<1.12)
  return s
}

const hpMax={drone:1,star:1,rock:2,spark:15,bolt:3,boss:12,pulse:1}
const valid=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
export function validOrbit(o:Orbit):boolean{
  if(!o||[o.picked,o.signal].some(v=>v!==undefined&&v!==true)||![360,420,540,600].includes(o.total)||!valid(o.tick,0,o.total-1)||
    !valid(o.next,1,1500)||!valid(o.rng,0,0xffffffff)||!valid(o.cooldown,0,23)||
    !valid(o.shield,0,180)||![o.hits,o.down,o.breaks,o.stars].every(n=>valid(n,0,300))||
    (o.signal&&o.tick<119)||(o.picked&&!o.stars)||o.down>o.stars||o.down+o.hits+o.breaks>=o.next||
    !Array.isArray(o.objects)||o.objects.length>90)return false
  const ids=new Set<number>()
  return o.objects.every(a=>{
    if(!a||typeof a.kind!=='string'||!Object.prototype.hasOwnProperty.call(sizes,a.kind)||!valid(a.id,1,o.next-1)||ids.has(a.id))return false
    ids.add(a.id)
    const [rx,ry]=sizes[a.kind]
    const lane=a.z===undefined&&a.vz===undefined||
      Number.isFinite(a.z)&&a.z!>-.09&&a.z!<1.08&&Number.isFinite(a.vz)&&Math.abs(a.vz!)<=2.6
    return lane&&a.rx===rx&&a.ry===ry&&valid(a.hp,1,hpMax[a.kind])&&
      [a.x,a.y,a.vx,a.vy].every(n=>Number.isFinite(n)&&Math.abs(n)<=2)
  })
}
