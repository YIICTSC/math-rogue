// Independent JS statement of the game rules, used to check every field of native and WASM.
const H=1,C=2,F=3,G=4,kind=[H,C,H,H,F,C,H,G,H,C,H,F],column=[2,4,1,3,0,4,2,1,4,0,3,2];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function reference(){
 let q,prev=0,short,deadline,changeLeft=0;
 const blank=()=>({type:0,lane:0,y:0}),beam=()=>({active:0,lane:0,y:0});
 let objects,rays;
 const emit=n=>{q.event=n;q.serial+=1;};
 function add(){const at=objects.findIndex(d=>d.type===0);if(at<0)return;const idx=q.spawned%12,rotation=Math.floor(q.spawned/12)+(short?0:q.room);
  let k=kind[idx];if(q.breeze&&changeLeft&&k===C){k=H;changeLeft=0;} objects[at]={type:k,lane:(column[idx]+rotation)%5,y:36};q.spawned++;}
 function begin(stage,isShort,external){
  short=!!isShort;deadline=short&&!external?720:0;const room=short?8:clamp(stage,0,7);
  q={phase:0,age:0,lane:2,row:3,points:0,hearts:0,clouds:0,shields:4,fuel:100,breeze:0,speed:short?1:1+Math.floor(room/2),event:0,serial:0,
   quota:short?3:16+room*2,needCloud:short?1:3+room,paused:0,spawned:0,hits:0,bad:0,collisions:0,fuels:0,boosts:0,cooldown:0,scroll:0,room};
  prev=0;changeLeft=0;objects=Array.from({length:12},blank);rays=Array.from({length:3},beam);add();
 }
 function tick(held){
  if(q.phase)return q.phase;
  const edge=held&~prev;prev=held;
  if(edge&32){q.paused=1-q.paused;emit(q.paused?12:13);}
  if(q.paused)return 0;
  q.age+=1;
  if(deadline&&q.age>=deadline){q.phase=3;emit(11);return 3;}
  q.lane=clamp(q.lane+((edge&1)?-1:(edge&2)?1:0),0,4);
  q.row=clamp(q.row+((edge&4)?-1:(edge&8)?1:0),0,3);
  if(q.cooldown)q.cooldown--;if(q.breeze&&!--q.breeze)changeLeft=0;
  const py=(28+q.row*8)*4;
  const unused=rays.findIndex(p=>!p.active);
  if((held&16)&&!q.cooldown&&unused>=0){rays[unused]={active:1,lane:q.lane,y:py-12};q.cooldown=11;emit(1);}
  q.speed=Math.min(6,(short?1:1+Math.floor(q.room/2))+Math.floor(q.hearts/5));
  const dy=q.speed+2;q.scroll=(q.scroll+dy)%256;
  if(q.age%24===0)q.fuel=Math.max(0,q.fuel-1);
  if(q.age%(short?24:Math.max(13,23-q.room))===0)add();
  objects.forEach(d=>{if(d.type)d.y+=dy});
  for(const r of rays.filter(p=>p.active)){
   const prevY=r.y;r.y-=20;
   const candidates=objects.filter(d=>d.type&&d.lane===r.lane&&d.y<prevY+4&&d.y>=r.y-5).sort((a,b)=>b.y-a.y);
   const d=candidates[0];
   if(d){r.active=0;if(d.type===C){q.points+=10;q.clouds++;q.hits++;emit(4);d.type=0;}
    else if(d.type===H){q.points=Math.max(0,q.points-10);q.bad++;emit(5);d.type=0;}else emit(14);}
   else if(r.y<32)r.active=0;
  }
  for(const d of objects.filter(d=>d.type)){
   if(d.lane===q.lane&&Math.abs(d.y-py)<=13){
    if(d.type===H){q.hearts++;q.points+=5;q.fuel=Math.min(100,q.fuel+10);emit(2);
     if(q.hearts%15===0){q.shields=Math.min(7,q.shields+1);q.fuel=Math.min(100,q.fuel+22);emit(6);}}
    else if(d.type===C){q.shields=Math.max(0,q.shields-1);q.fuel=Math.max(0,q.fuel-17);q.collisions++;emit(3);}
    else if(d.type===F){q.fuel=Math.min(100,q.fuel+32);q.fuels++;emit(7);}
    else{q.breeze=150;changeLeft=1;q.fuel=Math.min(100,q.fuel+12);q.boosts++;emit(8);}
    d.type=0;
   }else if(d.y>256)d.type=0;
  }
  if(q.fuel===0||q.shields===0){q.phase=2;emit(10);}
  else if(q.hearts>=q.quota&&q.clouds>=q.needCloud){q.phase=1;emit(9);}
  return q.phase;
 }
 function get(f){
  const ordered=['phase','age','lane','row','points','hearts','clouds','shields','fuel','breeze','speed','event','serial','left','quota','needCloud','paused','spawned','hits','bad','collisions','fuels','boosts','cooldown','scroll','room'];
  if(f<26)return f===13?(deadline?Math.max(0,deadline-q.age):-1):q[ordered[f]];
  if(f<62){const d=objects[Math.floor((f-26)/3)];return [d.type,d.lane,d.y][(f-26)%3];}
  if(f<71){const p=rays[Math.floor((f-62)/3)];return [p.active,p.lane,p.y][(f-62)%3];}
  return 0;
 }
 return {heart_begin:begin,heart_tick:tick,heart_get:get};
}
