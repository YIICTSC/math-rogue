export const ports = [[-48,-28],[43,-44],[52,31],[0,42]];
export const winds = [[-23,10],[16,-26],[33,14],[-9,31]];
export function height(x:number,z:number){
  const hill=(a:number,b:number,r:number)=>Math.exp(-((x-a)**2+(z-b)**2)/(r*r));
  return 4 + 1.6*Math.sin(x*.14)*Math.cos(z*.17)+Math.sin((x+z)*.19)
    + 18*hill(0,42,16)+13*hill(-48,-28,13)+24*hill(43,-44,15)+11*hill(52,31,12)
    + 9*hill(-28,-52,10)-8*hill(4,1,15)-Math.max(0,Math.hypot(x,z)-68)*.78;
}
export const start = (mask=0)=>({x:-4,z:40,y:height(-4,40),vy:0,yaw:0,energy:100,mask,requests:0,found:0,dash:0,shield:0,clock:0,layer:0,anchor:0,post:0,festival:0,bests:[0,0,0,0,0],feathers:0,racing:false,elapsed:0,checkpoint:0,record:false,rig:1,boosted:false,bridge:0,bx:0,by:0,bz:0,hp:6,fruit:0,meals:0,ore:0,picked:0,seals:0,lights:[0,0,0],
  power:false,armor:false,cool:0,hurt:0,buff:0,notice:0,rescued:0,swim:false,
  enemies:nests.map(([x,z],i)=>({x,z,y:height(x,z),boss:i===6,hp:i===6?0:i>6?4:2,timer:0,hit:0})),
  air:false,fly:false,climb:false,wind:false,done:false});
export type Pilot = ReturnType<typeof start>;
export function nearest(p:Pilot){
  const distance=(i:number)=>Math.hypot(ports[i][0]-p.x,ports[i][1]-p.z);
  return p.mask===7 ? 3 : [0,1,2].filter(i=>!(p.mask & (1<<i))).sort((a,b)=>distance(a)-distance(b))[0];
}
export function step(p:Pilot,dx:number,dz:number,jump:boolean,hold:boolean,dt:number){
  if(p.done||dt<=0)return;
  if(p.layer)return crossing(p,dx,dz,jump,hold,dt);
  wild(p,dt);
  const mag=Math.max(1,Math.hypot(dx,dz)), c=Math.cos(p.yaw), s=Math.sin(p.yaw);
  const u=(dx*c+dz*s)/mag,v=(dx*s-dz*c)/mag;
  const rising=winds.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<4);
  const floor=height(p.x,p.z);
  if(!p.swim&&!p.air && (jump||rising)){p.air=true;p.vy=10;}
  p.wind=rising && p.y<floor+26;
  if(p.wind){p.vy=13;p.energy=100;}
  p.fly=hold && p.air && p.vy<=0 && p.energy>0;
  const speed=p.swim?5:p.dash>0?25:p.fly?14:p.requests&4?11:9;
  const x=p.x+(p.dash>0?s:u)*speed*dt,z=p.z+(p.dash>0?-c:v)*speed*dt;
  const slope=(height(x,z)-floor)/(speed*dt);
  p.climb=!p.swim&&!p.air&&slope>.63;
  if(!p.climb||p.energy>0){
    const scale=p.climb?.52:1;
    p.x+=(x-p.x)*scale;p.z+=(z-p.z)*scale;
  }
  const ground=height(p.x,p.z);
  if(p.air){
    p.vy=p.fly?-1.8:p.vy-23*dt;
    p.y+=p.vy*dt;
    if(p.y<=Math.max(0,ground)){p.air=false;p.vy=0;p.fly=false;}
  }
  if(!p.air)p.y=ground;
  p.energy=Math.max(0,Math.min(100,p.energy+dt*(p.swim?-9:p.fly?(p.requests&1?-5:-9):p.climb?(rain(p)?-24:-16):p.air?0:25)*(p.buff && (p.swim || p.fly || p.climb) ? 0.55 : 1)));
  p.swim=p.y<0;
  if(p.swim){p.air=false;p.vy=0;p.fly=false;
    if(p.energy>0&&Math.hypot(p.x,p.z)<85){p.y=-.48;return;}
    travel(p,3);p.rescued=3;return;
  }
  const i=nearest(p);
  if(!p.air && Math.hypot(p.x-ports[i][0],p.z-ports[i][1])<3.6){
    if(i===3)p.done=true;
    else {p.mask|=1<<i;p.energy=100;}
  }
}

export const ruins=[[-32,22],[5,-53],[55,0]];
export const berries=[[-8,36],[-13,33],[-22,24],[-40,3],[-46,-17],[-16,-39],[15,-43],[35,-34],[45,-9],[48,14],[39,32],[15,41],[-50,27],[1,54]];
export const nests=[[-31,13],[-41,-17],[10,-45],[33,-31],[48,3],[40,25],[0,-25],[-51,17],[-18,-50],[28,49],[57,-20]];
export const puzzles=[[1,2,4],[3,6,4],[3,5,2]];
export const full=(p:Pilot)=>(p.armor?8:6)+(p.requests&2?2:0)+(p.festival===1?2:0);
export const night=(p:Pilot)=>p.clock%180>=120;
export const rain=(p:Pilot)=>p.clock%90>=67;
export const range=(p:Pilot,[x,z]:number[])=>Math.hypot(p.x-x,p.z-z);
export function travel(p:Pilot,i:number){
  if(i!==3&&!(p.mask&(1<<i)))return;
  const [x,z]=ports[i];
  Object.assign(p,{racing:false,layer:0,bridge:0,x:x-4,z:z-2,y:height(x-4,z-2),vy:0,air:false,fly:false,wind:false,swim:false,energy:100,dash:0});
}
export function pulse(p:Pilot){
  if(p.layer)return device(p);
  if(p.cool>0||p.energy<12||p.swim)return;
  p.energy-=12;p.cool=.55;
  for(const e of p.enemies){
    if(!e.hp||range(p,[e.x,e.z])> (p.power?10:7)||Math.abs(e.y-p.y)>5)continue;
    e.hp=Math.max(0,e.hp-((p.post&63)===63?3:p.power?2:1));
    e.hit=.24;
    if(!e.hp){p.ore+=e.boss?5:1;p.hp=Math.min(full(p),p.hp+1);}
  }
}
export function cook(p:Pilot){
  if(p.fruit<2)return;
  p.fruit-=2;p.meals++;
}
export function eat(p:Pilot){
  if(!p.meals)return;
  p.meals--;p.hp=Math.min(full(p),p.hp+4);p.energy=100;p.buff=35;
}
export function toggle(p:Pilot,i:number,n:number){
  if(p.seals&(1<<i)||range(p,ruins[i])>5)return;
  p.lights[i]^=puzzles[i][n];
  if(p.lights[i]===7){
    p.seals|=1<<i;p.ore+=2;
    if(p.seals===7)p.enemies[6].hp=12;
  }
}
function wild(p:Pilot,dt:number){
  p.clock+=dt;
  p.dash=Math.max(0,p.dash-dt);p.shield=Math.max(0,p.shield-dt);
  p.cool=Math.max(0,p.cool-dt);p.hurt=Math.max(0,p.hurt-dt);p.buff=Math.max(0,p.buff-dt);
  p.notice=Math.max(0,p.notice-dt);
  if(p.clock>=180){p.clock-=180;p.picked=0;}
  if(!p.air)berries.forEach((b,i)=>{
    if(!(p.picked&(1<<i))&&range(p,b)<2.6){p.picked|=1<<i;p.fruit++;p.notice=1.3;}
  });
  for(const [i,e] of p.enemies.entries()){
    if(!e.hp)continue;
    const [x,z]=nests[i],d=Math.hypot(p.x-e.x,p.z-e.z);
    e.hit=Math.max(0,e.hit-dt);
    const chase=range(p,nests[i])<(night(p)?19:14)&&!p.swim;
    if(e.timer>0){
      const before=e.timer;
      e.timer=Math.max(0,e.timer-dt);
      if(before>1&&e.timer<=1&&d<(e.boss?(e.hp<=6?9:6):3.8)&&Math.abs(p.y-e.y)<3.5&&!p.hurt&&!p.dash){
        if(p.shield)p.shield=0;else p.hp-=e.boss?2:1;p.hurt=1.2;
        if(p.hp<=0){travel(p,3);p.hp=full(p);p.hurt=0;p.rescued=3;}
      }
    }else if(chase&&d<(e.boss?(e.hp<=6?8:5):3)&&Math.abs(p.y-e.y)<3.5)e.timer=2;
    else{
      const tx=chase?p.x:x,tz=chase?p.z:z;
      const speed=e.hit?-6:e.boss&&e.hp<=6?6:night(p)?4:3;
      const scale=dt*speed/Math.max(1,Math.hypot(tx-e.x,tz-e.z));
      e.x+=(tx-e.x)*scale;e.z+=(tz-e.z)*scale;
    }
    e.y=height(e.x,e.z);
  }
  p.rescued=Math.max(0,p.rescued-dt);
}

// The three relay houses trade local supplies for permanent courier perks.
export const relays=[[-16,32],[-28,-52],[32,32]];
export const caches=[[-54,32],[-12,-24],[26,-54],[50,16],[8,59],[-61,-6]];
export function assist(p:Pilot,i:number){
  if(p.air||p.swim||range(p,relays[i])>5||p.requests&(1<<i))return;
  if(i===0&&p.fruit>=2)p.fruit-=2;
  else if(i===1&&p.meals>=1){p.meals--;p.hp+=2;}
  else if(i===2&&p.ore>=3)p.ore-=3;
  else return;
  p.requests|=1<<i;
}
export function uncover(p:Pilot,i:number){
  if(p.air||p.swim||range(p,caches[i])>4||p.found&(1<<i))return;
  p.found|=1<<i;p.ore++;p.fruit+=2;
}
export function rush(p:Pilot){
  if(p.energy<28||p.swim||p.dash)return;
  p.dash=p.festival===2?.38:.26;p.energy-=28;
}
export function brew(p:Pilot){
  if(!p.fruit||!p.ore||p.shield)return;
  p.fruit--;p.ore--;p.shield=60;
}

// Each post is [east, south, altitude, radius]. Branches rejoin at the sorting office.
export const routes = [
  [[0,30,0,6],[-4,18,1,5],[-16,11,2,5],[7,9,2,5],[0,-4,3,6],
    [12,-12,4,5],[-11,-15,4,5],[0,-27,5,6],[0,-42,6,5]],
  [[0,30,0,6],[6,18,-1,5],[17,13,-2,4],[-6,13,0,5],[-14,3,-1,5],
    [-23,-6,-2,5],[-10,-11,0,5],[3,-15,1,5],[14,-23,2,5],[2,-32,3,6]],
  [[0,30,0,6],[-12,23,1,5],[-24,15,1,5],[-13,4,2,5],[1,2,3,6],
    [12,13,2,5],[23,4,1,5],[13,-9,2,5],[0,-16,2,5],[-13,-24,3,5],
    [-3,-35,4,6],[10,-29,3,5]],
  [[0,30,0,6],[11,21,1,5],[21,10,2,5],[9,2,3,5],[-4,9,3,5],
    [-17,17,2,5],[-23,3,3,5],[-12,-8,4,5],[1,-15,5,5],[15,-13,5,5],
    [22,-26,6,5],[9,-34,6,5],[-5,-39,7,6]],
  [[0,30,0,6],[-12,21,1,5],[-22,10,3,5],[-11,0,4,5],[1,8,5,5],
    [14,15,6,5],[24,4,5,5],[15,-7,4,5],[3,-15,5,6],[-11,-13,6,5],
    [-23,-22,7,5],[-10,-31,8,5],[4,-39,9,6],[17,-29,8,5]]
];
export const stamps=[[2,5,8],[2,5,9],[2,6,10],[2,6,12],[]];
export const stampCount=(bits:number)=>bits.toString(2).replace(/0/g,'').length;
export function depart(p:Pilot,layer:number){
  if(!Number.isInteger(layer)||layer<1||layer>routes.length)return;
  Object.assign(p,{racing:false,layer,x:0,z:30,y:0,yaw:0,vy:0,air:false,swim:false,wind:false,
    fly:false,climb:false,energy:100,anchor:0,dash:0,bridge:0,done:false,boosted:false});
}
export function surface(p:Pilot){
  const pads=routes[p.layer-1];
  return pads.findIndex(([x,z,,r])=>Math.hypot(x-p.x,z-p.z)<=r);
}
export function device(p:Pilot){
  if(!p.layer||p.energy<25)return;
  if(p.rig===1&&p.air&&!p.boosted){
    p.vy=10;p.fly=false;p.boosted=true;
  }else if(p.rig===2&&p.air&&p.y>-6&&!p.bridge){
    p.bx=p.x;p.bz=p.z;p.by=p.y;p.bridge=p.feathers===31?7:4;p.air=false;p.vy=0;p.fly=false;
  }else return;
  p.energy-=25;
}
function crossing(p:Pilot,dx:number,dz:number,jump:boolean,hold:boolean,dt:number){
  const pads=routes[p.layer-1],a=p.yaw;
  if(p.racing)p.elapsed+=dt;
  p.dash=Math.max(0,p.dash-dt);p.bridge=Math.max(0,p.bridge-dt);
  p.rescued=Math.max(0,p.rescued-dt);
  if(!p.air&&jump){
    const spring=isSpring(p.layer,surface(p));
    p.air=true;p.vy=spring?16:11;
    if(spring)p.energy=100;
  }
  const speed=(p.dash?23:10)*dt/Math.max(1,Math.hypot(dx,dz));
  if(p.dash){dx=0;dz=1;}
  p.x+=(dx*Math.cos(a)+dz*Math.sin(a))*speed;
  p.z+=(dx*Math.sin(a)-dz*Math.cos(a))*speed;
  const i=surface(p);
  const raft=p.bridge>0&&Math.hypot(p.x-p.bx,p.z-p.bz)<3;
  const ground=i>=0?pads[i][2]:raft?p.by:-Infinity;
  const before=p.y;
  p.fly=p.air&&hold&&p.vy<=0&&p.energy>0;
  p.vy=p.fly?-2:p.vy-24*dt;
  p.y+=p.vy*dt;
  p.air=true;
  if(before>=ground&&p.y<=ground){
    p.y=ground;p.air=false;p.vy=0;p.fly=false;p.boosted=false;
    if(i>=0){
      p.anchor=i;
      const course=p.layer-1;
      if(i===detours[course]&&range(p,pads[i])<2&&!(p.feathers&(1<<course))){
        p.feathers|=1<<course;p.ore+=3;
      }
      if(p.racing){
        if(i===gates[course][p.checkpoint]&&range(p,pads[i])<2.6){
          p.energy=100;p.checkpoint++;
          if(p.checkpoint===gates[course].length){
            const old=p.bests[course];
            p.record=!old||p.elapsed<old;
            if(p.record)p.bests[course]=p.elapsed;
            if(!old)p.ore+=5;
            p.racing=false;
          }
        }
        return;
      }
      const n=stamps[course].indexOf(i);
      if(n>=0&&range(p,pads[i])<2){
        const bit=1<<(n+3*(p.layer-1));
        if(!(p.post&bit)){p.post|=bit;p.ore+=2;p.energy=100;}
      }
    }
  }
  p.energy=Math.max(0,Math.min(100,p.energy+dt*(p.fly?-10:p.air?0:28)));
  if(p.y< -10){
    if(p.racing)p.elapsed+=3;
    [p.x,p.z,p.y]=pads[p.anchor];p.air=false;p.vy=0;p.fly=false;
    p.energy=100;p.rescued=2;p.dash=0;p.boosted=false;
  }
}

export const isSpring=(layer:number,i:number)=>layer===3?[1,4,8].includes(i):layer===4&&[3,7,10].includes(i);
export const readyForFestival=(p:Pilot)=>!!(p.post&7)&&!!(p.post&56)&&(p.post&4032)===4032;
export function celebrate(p:Pilot,choice:1|2){
  if(!readyForFestival(p)||p.festival||p.layer||p.air||range(p,ports[3])>8)return;
  p.festival=choice;p.hp=full(p);p.ore+=5;
}

export const gates=[[1,3,4,6,7,8],[1,3,4,6,7,8,9],[1,3,4,7,8,9,10],[1,3,4,7,8,9,11,12],[1,2,3,4,5,6,7,8,9,11,12]];
export const detours=[6,8,11,5,10];
export const parTimes=[17,19,21,24,29];
export function startRace(p:Pilot,course:number){
  if(!Number.isInteger(course)||!gates[course]||(course===4&&!p.bests.slice(0,4).every(Boolean)))return;
  depart(p,course+1);
  Object.assign(p,{racing:true,elapsed:0,checkpoint:0,record:false});
}
