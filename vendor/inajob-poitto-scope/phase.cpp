// New rail workshop: school scenery, switches, dual downward bridges, motion, and outcome.
// Poitto limited concept only: flip one group's solidity and use it for group collision (Game.cpp 50–54).
enum{ROOMS=8,LIMIT=720,S=8};
struct Room{const char* name;int a,b,c,d,y0,y1,y2,s0,s1;};
static constexpr Room rooms[]={
#include "rails.inc"
};
static int untimed;
static int level,trial,x,y,dy,ground,flags,crossed,tick,phase,lives,falls,jumps,toggles,denied,blocks,score,event,note,prev,lock;
static const Room& r(){return rooms[trial?0:level+1];}
static void emit(int n){++event;note=n;}
static int segment(int px){
 const auto&m=r();
 if(px<m.a)return 1;
 if(px<m.b)return (flags&1)?2:0;
 if(px<m.c)return 3;
 if(px<m.d)return (flags&2)?4:0;
 return 5;
}
static int heightFor(int seg){const auto&m=r();return seg<=2?m.y0:seg<=4?m.y1:m.y2;}
static int nearSwitch(){
 if(!ground)return -1;
 const int px=x/S,d0=px-r().s0,d1=px-r().s1;
 if(d0>=-3&&d0<=3&&segment(px)==1)return 0;
 if(d1>=-3&&d1<=3&&segment(px)==3)return 1;
 return -1;
}
static void spawn(){x=4*S;y=r().y0*S;dy=0;ground=1;flags=0;lock=1;}
extern "C" {
int pc_start(int stage,int fast){
 trial=fast!=0;untimed=fast==2;level=stage<0?0:stage>=ROOMS?ROOMS-1:stage;
 tick=phase=crossed=falls=jumps=toggles=denied=blocks=score=event=note=prev=0;lives=3;spawn();lock=0;return 0;
}
// The wrapper flushes held keys/pointers and blocks mechanical pad carry on focus loss.
// A respawn alone requires release in the core; an initial cabin accepts its first fresh input immediately.
int pc_cancel(){prev=0;return phase;}
int pc_tick(int v){
 if(phase)return phase;
 ++tick;if(trial&&!untimed&&tick>=LIMIT){phase=3;emit(6);return phase;}
 if(lock){if((v&63)==0)lock=0;return phase;}
 const auto&m=r();const int edge=v&~prev;prev=v;
 if(edge&32){
  const int a=nearSwitch();
  if(a>=0){flags^=1<<a;++toggles;emit(1);}
  else{++denied;emit(5);}
 }
 if((edge&16)&&ground){ground=0;dy=-19;++jumps;emit(2);}
 const int h=(v&3)==1?-6:(v&3)==2?6:0;
 const int nx=x+h;
 const int xs=nx<2*S?2*S:nx>124*S?124*S:nx;
 const int old=segment(x/S),next=segment(xs/S);
 // A taller surface blocks entry until the actual airborne character clears its lip.
 if(next&&next!=old&&y>heightFor(next)*S+2){++blocks;}
 else x=xs;
 const int under=segment(x/S);
 if(ground&&(!under || y<heightFor(under)*S)){ground=0;dy=0;}
 if(!ground){
  dy+=2;if(dy>20)dy=20;
  const int ny=y+dy;
  if(under&&dy>=0&&y<=heightFor(under)*S&&ny>=heightFor(under)*S){y=heightFor(under)*S;ground=1;dy=0;}
  else y=ny;
 }
 const int p=x/S;
 if(ground){
  if(under==2&&p>=m.a+7&&!(crossed&1)){crossed|=1;score+=25;emit(3);}
  if(under==4&&p>=m.c+7&&!(crossed&2)){crossed|=2;score+=25;emit(3);}
  if(p>=122&&crossed==3){phase=1;score+=45+15*lives;emit(4);}
 }
 if(y>=64*S){++falls;--lives;emit(7);if(!lives)phase=2;else spawn();}
 return phase;
}
int pc_get(int k){
 const auto&m=r();
 switch(k){case 0:return phase;case 1:return tick;case 2:return x;case 3:return y;
 case 4:return flags;case 5:return crossed;case 6:return lives;case 7:return falls;
 case 8:return jumps;case 9:return toggles;case 10:return denied;case 11:return blocks;
 case 12:return score;case 13:return event;case 14:return note;case 15:return trial;case 16:return trial&&!untimed?LIMIT:0;
 case 17:return m.a;case 18:return m.b;case 19:return m.c;case 20:return m.d;
 case 21:return m.y0;case 22:return m.y1;case 23:return m.y2;case 24:return m.s0;case 25:return m.s1;
 case 26:return ground;case 27:return segment(x/S);case 28:return nearSwitch();case 29:return lock;case 30:return level+1;
 default:return 0;}
}
}
