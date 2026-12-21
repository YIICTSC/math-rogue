#include <stdint.h>

struct Gate { int x,y,tier; };
struct TideMap { int start, finish, vx, vy, hazards; Gate gates[4]; };
static constexpr TideMap route[]={
 {35,43,1,0,0,{{44,35,1},{86,46,2},{0,0,0},{0,0,0}}},
 {34,32,1,0,1,{{38,36,1},{78,44,2},{0,0,0},{0,0,0}}},
 {39,38,1,2,2,{{42,48,2},{81,31,2},{0,0,0},{0,0,0}}},
 {34,30,2,2,3,{{33,27,2},{62,45,1},{92,31,3},{0,0,0}}},
 {35,48,2,3,4,{{30,37,2},{61,24,2},{95,49,3},{0,0,0}}},
 {51,29,2,-2,5,{{41,46,2},{75,29,3},{97,42,2},{0,0,0}}},
 {35,49,3,3,6,{{29,24,3},{55,43,2},{83,26,3},{0,0,0}}},
 {28,24,3,-4,7,{{30,31,3},{58,48,2},{86,31,4},{0,0,0}}},
 {34,38,3,4,8,{{30,48,2},{54,24,3},{78,46,3},{100,38,4}}},
 {35,48,4,-4,9,{{29,25,3},{52,48,3},{77,28,4},{100,45,4}}},
};
struct TideRun {
 int phase, level, trial, tick, x,y,prev,hp,invuln,open;
 int charge, pulses, launches,lastTier, hits, misses, score, note,event, sonar;
 int waveX,waveY,waveTier,waveAge, qualified, pearls, rawMoves, canceled;
 bool charging;
};
static TideRun tide;
#include "charge-input.inc"
static const TideMap &map(){return route[tide.level];}
static int absn(int a){return a<0?-a:a;}
static int cap(int a,int min,int max){return a<min?min:a>max?max:a;}
static int toward(int tick,int n){const int cut=tick%(n*2);return cut>n?n*2-cut:cut;}
static int hazard(int n,int field) {
 if(n<0||n>2)return 0;
 if(n==0){ // A bottom urchin; smaller than an 8x8 sprite's outline.
  if(field==0)return 26+map().hazards%4*5;
  if(field==1)return 55-map().hazards%3;
  return 1;
 }
 if(n==1){
  if(field==0)return 50+toward(tide.tick+map().hazards*15,map().hazards?18:8);
  if(field==1)return map().hazards%2?21:18;
  return 1;
 }
 if(map().hazards<3)return 0;
 if(field==0)return 84+toward(tide.tick+3*map().hazards,14);
 if(field==1)return 47+toward(tide.tick/5,5);
 return 1;
}
static void event(int note){tide.note=note;++tide.event;}
static int enabled(int n){return n>=0&&n<4&&map().gates[n].tier>0;}
static bool gateCross(int x0,int x1){
 for(int i=0;i<4;++i)if(enabled(i)&&!(tide.open&(1<<i))){
  const int wall=map().gates[i].x*16;
  if((x0<wall&&x1>=wall)||(x0>wall&&x1<=wall))return true;
 }
 return false;
}
static bool near(int x,int y,int px,int py,int radius){
 const int dx=x-px,dy=y-py;
 return dx*dx+dy*dy<=radius*radius;
}
extern "C" {
 static bool untimedTrial;
 int si_begin(int level,int trial) {
  // Clear explicitly: deterministic, no host runtime/memory imports.
  tide.phase=tide.tick=tide.prev=tide.invuln=tide.open=tide.charge=tide.pulses=tide.launches=0;
  tide.lastTier=-1;tide.hits=tide.misses=tide.score=tide.note=tide.event=tide.sonar=tide.waveAge=0;
  tide.waveX=tide.waveY=tide.waveTier=tide.qualified=tide.pearls=tide.rawMoves=tide.canceled=0;
  tide.charging=false;tide.trial=trial?1:0;untimedTrial=trial==2;
  tide.level=tide.trial?0:1+cap(level,0,8);
  tide.x=12*16;tide.y=map().start*16;tide.hp=tide.trial?3:4;
  return tide.level;
 }
 int si_cancel() {
  if(tide.charging){++tide.canceled;tide.charge=0;tide.charging=false;}
  tide.prev=0;return tide.canceled;
 }
 int si_tick(int keys) {
  if(tide.phase!=0)return tide.phase;
  ++tide.tick;
  if(tide.invuln>0)--tide.invuln;
  if(tide.sonar>0)--tide.sonar;
  const bool brace=(keys&16)!=0;
  if(brace&&!(tide.prev&16)){tide.sonar=66;event(1);}
  const int dx=((keys&2)?1:0)-((keys&1)?1:0);
  const int dy=((keys&8)?1:0)-((keys&4)?1:0);
  const int currentX=brace?0:map().vx*(tide.tick%280<220?1:-1);
  const int currentY=brace?0:map().vy*(tide.tick%136<68?1:-1);
  const int speed=(keys&32)?12:brace?13:17;
  int nx=cap(tide.x+dx*speed+currentX,6*16,121*16);
  int ny=cap(tide.y+dy*speed+currentY,17*16,57*16);
  if(gateCross(tide.x,nx))nx=tide.x;
  if(dx||dy)++tide.rawMoves;
  tide.x=nx;tide.y=ny;
  const int x=tide.x/16,y=tide.y/16;
  // Simulate two original 60 Hz clock ticks per 30 Hz world step.
  const int previousTier=tide.charge;
  const int shot=advanceCharge((keys&32)!=0,(tide.tick*2)%30==0);
  if(tide.charge>previousTier){++tide.pulses;event(tide.charge==4?3:2);}
  if(shot>=0){
   tide.lastTier=shot; ++tide.launches;
   if(tide.waveAge)++tide.misses;
   tide.waveX=x+5;tide.waveY=y;tide.waveTier=shot;tide.waveAge=1;event(4);
  }
  if(tide.waveAge){
   const int wx=tide.waveX;tide.waveX+=3+tide.waveTier;
   ++tide.waveAge;
   for(int i=0;i<4;++i)if(enabled(i)&&!(tide.open&(1<<i))){
    const Gate &g=map().gates[i];
    if(wx-5>g.x||tide.waveX<g.x)continue;
    if(absn(tide.waveY-g.y)<=7&&tide.waveTier>=g.tier){
     tide.open|=1<<i;++tide.hits;tide.qualified=1;
     tide.score+=g.tier*20+25;event(5);
    }else {++tide.misses;event(6);}
    tide.waveAge=0;break;
   }
   if(tide.waveAge&&(tide.waveX>130||tide.waveAge>40)){++tide.misses;tide.waveAge=0;}
  }
  for(int i=0;i<3;++i){
   if(!hazard(i,2)||tide.invuln||!near(x,y,hazard(i,0),hazard(i,1),5))continue;
   --tide.hp;tide.invuln=42;event(7);
  }
  for(int i=0;i<3;++i){
   const int px=21+i*34,py=i==1?20:(i==0?26:52)-map().hazards%3*2;
   if(!(tide.pearls&(1<<i))&&near(x,y,px,py,4)){
    tide.pearls|=1<<i;tide.score+=10;event(8);
   }
  }
  int needed=0;for(int i=0;i<4;++i)if(enabled(i))needed|=1<<i;
  if(!tide.hp||(!untimedTrial&&tide.tick>=(tide.trial?540:1500))){
   tide.phase=2;tide.charging=false;tide.charge=0;event(10);
  }else if(tide.open==needed&&near(x,y,115,map().finish,7)){
   tide.phase=1;tide.charging=false;tide.charge=0;
   tide.score+=tide.hp*15+(untimedTrial?0:(tide.trial?540:1500)/30-tide.tick/30);
   event(9);
  }
  tide.prev=keys;
  return tide.phase;
 }
 int si_get(int k){switch(k){
  case 0:return tide.phase; case 1:return tide.tick; case 2:return tide.x/16; case 3:return tide.y/16;
  case 4:return tide.hp; case 5:return tide.open; case 6:return tide.charge; case 7:return tide.charging;
  case 8:return tide.launches; case 9:return tide.lastTier; case 10:return tide.hits; case 11:return tide.misses;
  case 12:return tide.score; case 13:return tide.note; case 14:return tide.event; case 15:return tide.sonar;
  case 16:return tide.waveX; case 17:return tide.waveY; case 18:return tide.waveTier; case 19:return tide.waveAge;
  case 20:return tide.qualified; case 21:return tide.pearls; case 22:return tide.rawMoves; case 23:return tide.canceled;
  case 24:return tide.invuln; case 25:return tide.level; case 26:return map().finish; case 27:return tide.trial;
  default:return 0;
 }}
 int si_gate(int n,int k){if(!enabled(n))return 0;const Gate&g=map().gates[n];return k==0?g.x:k==1?g.y:k==2?g.tier:0;}
 int si_hazard(int n,int k){return hazard(n,k);}
}
