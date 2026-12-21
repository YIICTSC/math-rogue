#include <stdint.h>

struct Point{int x,y;};
struct Gallery{int facing,ink,x0,y0,ex,ey,n;Point lamp[4];char cells[101];};
static constexpr Gallery levels[]={
#include "gallery.inc"
};
static constexpr int cosine[128]={256,256,255,253,251,248,245,241,237,231,226,220,213,206,198,190,181,172,162,152,142,132,121,109,98,86,74,62,50,38,25,13,0,-13,-25,-38,-50,-62,-74,-86,-98,-109,-121,-132,-142,-152,-162,-172,-181,-190,-198,-206,-213,-220,-226,-231,-237,-241,-245,-248,-251,-253,-255,-256,-256,-256,-255,-253,-251,-248,-245,-241,-237,-231,-226,-220,-213,-206,-198,-190,-181,-172,-162,-152,-142,-132,-121,-109,-98,-86,-74,-62,-50,-38,-25,-13,0,13,25,38,50,62,74,86,98,109,121,132,142,152,162,172,181,190,198,206,213,220,226,231,237,241,245,248,251,253,255,256};
struct State{
 int mode,zone,trial,tick,x,y,angle,vx,vy,previous,seen,lit,pulses,misses,turns,steps,bumps,last,event,fx,points,focus,cancel;
};
static State run;
static bool untimedTrial;
static const Gallery& map(){return levels[run.zone];}
static int absn(int a){return a<0?-a:a;}
static int cap(int a,int l,int h){return a<l?l:a>h?h:a;}
static bool wall(int x,int y){return x<0||y<0||x>=10||y>=10||map().cells[y*10+x]!='0';}
static bool at(int x,int y){return !wall(x/256,y/256);}
static bool clearAt(int x,int y){
 constexpr int r=35;
 return at(x-r,y-r)&&at(x+r,y-r)&&at(x-r,y+r)&&at(x+r,y+r);
}
static bool line(int x,int y,int dx,int dy){
 for(int k=1;k<=8;k++)if(!at(x+dx*k/8,y+dy*k/8))return false;
 return true;
}
#include "travel.inc"
static int nearest(){
 const int ux=cosine[run.angle],uy=cosine[(run.angle+96)&127];
 int best=-1,far=385*385;
 for(int i=0;i<map().n;i++){
  if(run.seen&(1<<i))continue;
  const int dx=map().lamp[i].x*256+128-run.x,dy=map().lamp[i].y*256+128-run.y;
  const int along=ux*dx+uy*dy,side=absn(uy*dx-ux*dy);
  const int dist=dx*dx+dy*dy;
  if(dist>=far||along<=36*256||side*2>along||!line(run.x,run.y,dx,dy))continue;
  far=dist;best=i;
 }
 return best;
}
static void effect(int note){run.last=note;++run.event;run.fx=note==3?13:7;}
static int limit(){return run.trial?660:2100;}
extern "C"{
 int rv_begin(int level,int trial){
  run.mode=run.tick=run.vx=run.vy=run.previous=run.seen=run.lit=run.pulses=run.misses=0;
  run.turns=run.steps=run.bumps=run.last=run.event=run.fx=run.points=run.cancel=0;
  run.trial=trial?1:0;untimedTrial=trial==2;run.zone=run.trial?0:1+cap(level,0,7);
  run.x=map().x0*256+128;run.y=map().y0*256+128;run.angle=map().facing;run.focus=nearest();return run.zone;
 }
 int rv_cancel(){run.previous=0;run.vx=run.vy=0;return ++run.cancel;}
 int rv_tick(int keys){
  if(run.mode!=0)return run.mode;
  ++run.tick;if(run.fx>0)--run.fx;
  travel(keys);
  run.focus=nearest();
  if((keys&16)&&!(run.previous&16)){
   ++run.pulses;
   if(run.focus>=0){
    run.seen|=1<<run.focus;++run.lit;
    run.points+=45;effect(3);
   }else{++run.misses;effect(2);}
   run.focus=nearest();
  }
  const int ex=map().ex*256+128-run.x,ey=map().ey*256+128-run.y;
  if(run.lit==map().n&&ex*ex+ey*ey<68*68){
   run.mode=1;if(!untimedTrial)run.points+=(limit()-run.tick)/9;effect(4);
  }else if(!untimedTrial&&run.tick>=limit()){run.mode=2;effect(5);}
  run.previous=keys;
  return run.mode;
 }
 int rv_get(int k){switch(k){
  case 0:return run.mode;case 1:return run.tick;case 2:return run.x;case 3:return run.y;case 4:return run.angle;
  case 5:return run.vx;case 6:return run.vy;case 7:return run.seen;case 8:return run.lit;case 9:return run.pulses;
  case 10:return run.misses;case 11:return run.turns;case 12:return run.steps;case 13:return run.bumps;
  case 14:return run.last;case 15:return run.event;case 16:return run.fx;case 17:return run.points;
  case 18:return run.focus;case 19:return run.zone;case 20:return run.trial;case 21:return untimedTrial?0:limit();case 22:return map().n;
  case 23:return map().ex;case 24:return map().ey;case 25:return map().ink;case 26:return run.cancel;
  default:return 0;
 }}
 int rv_cell(int x,int y){return wall(x,y)?1:0;}
 int rv_lamp(int i,int v){if(i<0||i>=map().n)return -1;return v?map().lamp[i].y:map().lamp[i].x;}
}
