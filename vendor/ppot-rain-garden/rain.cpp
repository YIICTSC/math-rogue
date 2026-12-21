/*
 * Original Rain Garden Relay implementation for Learning Rogue.
 * Abstract bounded capture/position-and-receive rule portions adapted from
 * Press Play On Tape's Arduboy implementation, copyright (c) 2020 Simon Holmes.
 * BSD-3-Clause notice in COPYING.txt. Study scope/pins in UPSTREAM.json.
 * No Arduino dependencies, uploads, trademarks, artwork or stage data.
 */
enum Input { Left=1, Right=2, A=16, B=32 };
enum Event { NoEvent=0, Catch=1, Deliver=2, Dry=3, Spill=4, Clear=5, Lose=6 };
struct Stage { int cap, west, east, period, span, westOffset, eastOffset, interval, fall, duration, spills; int motif[8]; };
static const Stage trialStage={4,1,1,88,53,0,44,77,32,750,0,{2,3,2,4,1,3,2,4}};
static const Stage stages[]={
 {4,2,2,96,57,0,48,80,37,1320,7,{2,3,2,4,1,3,2,4}},
 {4,3,2,104,51,16,67,72,37,1440,7,{1,4,2,3,2,4,3,1}},
 {5,2,4,108,47,7,66,70,34,1500,7,{4,2,1,3,1,4,3,2}},
 {4,4,3,100,43,53,0,62,33,1560,8,{3,2,4,1,1,4,2,3}},
 {5,3,5,113,48,44,5,64,31,1620,8,{2,2,4,3,1,4,1,3}},
 {6,5,4,105,44,18,63,58,33,1680,8,{3,1,3,4,2,2,4,1}},
 {5,5,5,118,41,75,20,54,37,1770,9,{4,1,2,4,1,3,2,3}},
 {6,6,6,112,43,27,73,51,42,1920,10,{1,3,2,4,4,2,1,3}},
};
static constexpr int stageCount=sizeof(stages)/sizeof(stages[0]);
struct Drop {int lane, born, active;};
static const Stage *route;
static Drop drops[3];
static bool untimedTrial;
static int tick, player, tank, west, east, harvested, handed, score, spill, event, tag, status, prior, next, feed, stageId, trial, lastSide;
static int min(int a,int b){return a<b?a:b;}
static int windowLeft(int side){
 const int phase=(tick+(side==0?route->westOffset:route->eastOffset))%route->period;
 return phase<route->span?route->span-phase:-(route->period-phase);
}
static void sound(Event e){++event;tag=e;}
static void finish(bool win){status=win?1:2;sound(win?Clear:Lose);}
static void transfer(int side){
 const int need=(side==0?route->west-west:route->east-east);
 if(tank==0||need<=0||windowLeft(side)<=0){sound(Dry);return;}
 const int amount=min(need,tank);
 if(side==0)west+=amount;else east+=amount;
 tank-=amount;
 handed+=amount;score+=amount*8;lastSide=side;
 if(west==route->west&&east==route->east){score+=12;finish(true);}else sound(Deliver);
}
static void move(int dir) {
 // At an outer gate an additional outward nudge operates the handoff; A works on either gate.
 if(player==0&&dir<0){transfer(0);return;}
 if(player==5&&dir>0){transfer(1);return;}
 player+=dir;
}
extern "C" int rain_begin(int selected,int shortRun){
 trial=shortRun?1:0;untimedTrial=shortRun==2;stageId=selected<0?0:(selected>=stageCount?stageCount-1:selected);
 route=trial?&trialStage:&stages[stageId];
 tick=tank=west=east=harvested=handed=score=spill=event=tag=status=prior=feed=0;
 next=16;lastSide=-1;player=1;
 for(auto &d:drops)d={0,0,0};
 return stageCount;
}
extern "C" int rain_cancel(){prior=0;return status;}
extern "C" int rain_tick(int mask){
 if(status)return status;
 ++tick;
 const int fresh=mask&~prior;prior=mask;
 const bool left=(fresh&Left)!=0,right=(fresh&(Right|B))!=0;
 if(left!=right)move(left?-1:1);
 else if(!left&&(fresh&A)){if(player==0)transfer(0);else if(player==5)transfer(1);}
 if(status)return status;
 if(tick>=next){
  for(auto &d:drops)if(!d.active){d={route->motif[feed%8],tick,1};break;}
  ++feed;next+=route->interval;
 }
 for(auto &d:drops){
  if(!d.active)continue;
  const int age=tick-d.born;
  // A drop may be taken only in its visible contact band; capacity never wraps.
  if(age>=route->fall&&age<route->fall+12&&d.lane==player&&tank<route->cap){
   ++tank;++harvested;d.active=0;sound(Catch);
  }else if(age>=route->fall+12){
   ++spill;d.active=0;sound(Spill);
  }
 }
 if((!untimedTrial&&tick>=route->duration)||(!trial&&spill>=route->spills))finish(false);
 return status;
}
extern "C" int rain_get(int field){
 if(!route)return 0;
 switch(field){
  case 0:return status;case 1:return tick;case 2:return player;case 3:return tank;
  case 4:return route->cap;case 5:return west;case 6:return east;case 7:return route->west;
  case 8:return route->east;case 9:return windowLeft(0);case 10:return windowLeft(1);
  case 11:return harvested;case 12:return handed;case 13:return score;case 14:return spill;
  case 15:return event;case 16:return tag;case 17:return untimedTrial?0:route->duration;case 18:return trial;
  case 19:return stageId;case 20:return route->fall;case 21:return route->spills;case 22:return lastSide;
  case 23:return route->span;case 24:return route->period;
  default:return 0;
 }
}
extern "C" int rain_drop(int i,int field){
 if(i<0||i>2||!drops[i].active)return -1;
 if(field==0)return drops[i].lane;
 if(field==1)return tick-drops[i].born;
 return 0;
}
