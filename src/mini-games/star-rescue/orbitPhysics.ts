import type {Kit,Pace,Route} from './flight'

// All positions and radii are relative to the visible sky, never screen pixels.
// The game advances at 60 fixed ticks per simulation second. Only a free flight
// has a clock; no advancing clock is held behind a problem or a menu.
export type Orb={
  id:number;kind:'drone'|'rock'|'star'|'bolt'|'pulse'|'boss'|'spark'
  x:number;y:number;rx:number;ry:number;hp:number;vx:number;vy:number
}
export type Orbit={
  tick:number; total:number; next:number; rng:number; cooldown:number; shield:number
  stars:number; hits:number; down:number; breaks:number; objects:Orb[]
}
type Config={seed:number;step:number;pace:Pace;kit:Kit[];route:Route}
type Helm={x:number;y:number;held:boolean}
const sizes={
  drone:[.065,.06],rock:[.055,.055],star:[.036,.04],bolt:[.008,.03],
  pulse:[.02,.02],boss:[.15,.105],spark:[.045,.045]
}
const routes={calm:1331,storm:3911,vein:1789,ice:6121}
const loans:Record<Route,Kit>={calm:'shield',storm:'wing',vein:'magnet',ice:'frost'}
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

function spawn(o:Orbit,kind:Orb['kind'],x:number,y:number,vx:number,vy:number,hp=1){
  if(o.objects.length>=90)return
  const [rx,ry]=sizes[kind]
  o.objects.push({id:o.next++,kind,x,y,rx,ry,vx,vy,hp})
}

export function startOrbit(c:Config):Orbit{
  const boss=c.step>=9
  const o:Orbit={tick:0,total:(c.pace==='calm'?6:9)*60+(boss?60:0),next:1,
    rng:(c.seed^Math.imul(c.step+1,routes[c.route]))>>>0,cooldown:0,
    shield:loadout(c.kit,c.route).active.has('shield')?180:0,stars:0,hits:0,down:0,breaks:0,objects:[]}
  spawn(o,boss?'boss':'drone',.5,.145,0,boss?0:.085,boss?12:1)
  if(c.route==='ice'){
    spawn(o,'star',.62,.18,0,.12)
    spawn(o,'rock',.8,.18,0,.12,2)
  }else{
    spawn(o,'star',c.route==='calm'?.5:.27,.28,0,.16)
    spawn(o,'rock',.78,.06,-.022,.17,2)
  }
  return o
}

function touches(a:{x:number;y:number;rx:number;ry:number},b:Orb){
  return ((a.x-b.x)/(a.rx+b.rx))**2+((a.y-b.y)/(a.ry+b.ry))**2<=1
}

export function fly(o:Orbit,c:Config,player:Helm):Orbit{
  if(o.tick>=o.total)return o
  const s={...o,tick:o.tick+1,objects:o.objects.map(i=>({...i}))}
  const hard=c.pace==='cruise'
  const {active,linked:[escorts,bonus,frozen,boost]}=loadout(c.kit,c.route)
  const speed=(hard?1.32:1)*(active.has('frost')?.74:1)
  const random=()=>{
    s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
    return s.rng/4294967296
  }
  const t=s.tick
  // Storm pairs cross the sky. The other routes keep more space between drones.
  if(c.route==='storm'){
    if(t%76===38){
      const left=.15+.1*random()
      const drift=speed*(.15+.04*random())
      spawn(s,'drone',left,0,drift,.18*speed)
      spawn(s,'drone',1-left,0,-drift,.18*speed)
    }
  }else if(t%(c.route==='vein'?104:117)===0){
    spawn(s,'drone',.14+.72*random(),0,(random()-.5)*.23,speed*(.15+random()*.08))
  }
  if(c.route==='ice'){
    // The star drifts beside its crystal, rather than dropping onto it.
    if(t%72===0){
      const side=t%144===0?1:-1
      const x=.5+side*(.1+.22*random())
      const vy=speed*(.2+.04*random())
      spawn(s,'rock',x,0,0,vy,2)
      spawn(s,'star',x-side*.18,0,0,vy)
    }
  }else{
    if(t%(c.route==='calm'?162:96)===0)
      spawn(s,'rock',.12+.76*random(),0,(random()-.5)*.12,speed*(.16+.09*random()),2)
    if(c.route==='vein'){
      if(t%40===0)spawn(s,'star',.5+.31*Math.sin(t*.019),0,0,.23)
    }else if(t%93===0)spawn(s,'star',c.route==='calm'?.44+.12*random():.14+.72*random(),0,0,.23)
  }
  if(s.shield>0)s.shield--
  if(s.cooldown>0)s.cooldown--
  if(player.held&&!s.cooldown){
    const power=boost?3:active.has('pierce')?2:1
    const fire=(x:number,bend:number)=>spawn(s,'bolt',x,player.y-.055,bend,boost?-1.62:-1.22,power)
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
      for(const direction of directions)spawn(s,'pulse',a.x,a.y+.08,direction*.135,.275*speed)
    }
    if(a.kind==='drone'&&(hard||c.route==='storm')&&t%103===0&&a.y<.56)
      spawn(s,'pulse',a.x,a.y+.03,0,.31*speed)
    if(a.kind==='star'&&active.has('magnet')&&Math.hypot(a.x-player.x,a.y-player.y)<.34){
      a.x+=(player.x-a.x)*.085
      a.y+=(player.y-a.y)*.085
    }
    a.x+=a.vx/60;a.y+=a.vy/60
    if(a.kind==='drone'&&(a.x<.075||a.x>.925))a.vx=a.x<.075?Math.abs(a.vx):-Math.abs(a.vx)
  }
  for(const bolt of s.objects.filter(i=>i.kind==='bolt')){
    const target=enemies.filter(i=>i.hp>0&&touches(bolt,i)).sort((a,b)=>b.y-a.y)[0]
    if(!target)continue
    target.hp-=bolt.hp;bolt.hp=0
    if(target.hp>0)continue
    s.down++
    s.stars+=(target.kind==='boss'?6:1)*(active.has('prism')?2:1)
    spawn(s,'spark',target.x,target.y,0,0,15)
    spawn(s,'star',target.x,target.y,0,.23)
  }
  for(const a of s.objects){
    if(a.hp<=0||a.kind==='spark'||a.kind==='bolt'||a.kind==='boss'||!touches(ship,a))continue
    if(a.kind==='star'){a.hp=0;s.stars+=bonus?2:1;continue}
    a.hp=0
    // A bump is feedback, not a lost life or an academic penalty. The
    // shield cancels the brief extra cooldown. No star is ever deducted.
    if(s.shield>0){
      s.breaks++
      if(frozen&&a.kind==='pulse'){
        // Reuse the blocked pulse's ID. The pickup is visible and scores once,
        // only when collected, even after a save between these two events.
        a.kind='star';a.hp=1;[a.rx,a.ry]=sizes.star
        a.x=ship.x;a.y=ship.y-.136;a.vx=0;a.vy=.23
      }
      continue
    }
    s.hits++;s.shield=active.has('shield')?145:66
    if(hard)s.cooldown=Math.max(s.cooldown,23)
  }
  s.objects=s.objects.filter(a=>a.hp>0&&a.y>-.1&&a.y<1.1&&a.x>-.12&&a.x<1.12)
  return s
}

const hpMax={drone:1,star:1,rock:2,spark:15,bolt:3,boss:12,pulse:1}
const valid=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
export function validOrbit(o:Orbit):boolean{
  if(!o||![360,420,540,600].includes(o.total)||!valid(o.tick,0,o.total-1)||
    !valid(o.next,1,1500)||!valid(o.rng,0,0xffffffff)||!valid(o.cooldown,0,23)||
    !valid(o.shield,0,180)||![o.hits,o.down,o.breaks,o.stars].every(n=>valid(n,0,300))||
    o.down>o.stars||o.down+o.hits+o.breaks>=o.next||
    !Array.isArray(o.objects)||o.objects.length>90)return false
  const ids=new Set<number>()
  return o.objects.every(a=>{
    if(!a||typeof a.kind!=='string'||!Object.prototype.hasOwnProperty.call(sizes,a.kind)||!valid(a.id,1,o.next-1)||ids.has(a.id))return false
    ids.add(a.id)
    const [rx,ry]=sizes[a.kind]
    return a.rx===rx&&a.ry===ry&&valid(a.hp,1,hpMax[a.kind])&&
      [a.x,a.y,a.vx,a.vy].every(n=>Number.isFinite(n)&&Math.abs(n)<=2)
  })
}
