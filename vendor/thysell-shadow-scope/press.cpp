// All stencils, masks, states, positions and rules are new. Inspired only by the
// bounded plus-band flip idea in Jon Thysell's MIT GameEngine.cpp, see SOURCE.txt.
#include "press.hpp"
struct Layout{unsigned start,goal;int cap;};
static constexpr Layout layouts[]={
 {530106u,147136u,6},
 {473407u,162120u,6},
 {1021497u,343012u,7},
 {793907u,398318u,7},
 {933610u,209100u,8},
 {568912u,145862u,8},
 {840442u,277345u,9},
 {726491u,146084u,9},
 {629806u,146153u,4},
};
struct State{unsigned ink,goal;int stage,trial,phase,x,y,brush,left,moves,cap,sfx,serial,time,used,score,key,delay;};
static State s;
static constexpr unsigned BOARD=(1u<<20)-1;
static unsigned tile(int x,int y){return x>=0&&x<5&&y>=0&&y<4?(1u<<(x+5*y)):0;}
static unsigned stamp(int x,int y,int b){
 const unsigned nose=tile(x,y);
 if(b)return nose|tile(x-1,y-1)|tile(x+1,y-1)|tile(x-1,y+1)|tile(x+1,y+1);
 return nose|tile(x-1,y)|tile(x+1,y)|tile(x,y-1)|tile(x,y+1);
}
static int matches(){unsigned w=(s.ink^s.goal)&BOARD;int same=20;while(w){w&=w-1;--same;}return same;}
static void emit(int note){s.sfx=note;++s.serial;}
extern "C" void press_begin(int stage,int trial){
 auto* raw=reinterpret_cast<volatile unsigned char*>(&s);for(unsigned i=0;i<sizeof(State);++i)raw[i]=0;
 s.stage=stage<0?0:stage>7?7:stage;s.trial=!!trial;
 const auto a=layouts[s.trial?8:s.stage];s.ink=a.start;s.goal=a.goal;s.cap=a.cap;s.left=trial==1?750:0;
}
extern "C" int press_tick(int held,int edge){
 if(s.phase)return s.phase;
 ++s.time;
 if(s.left>0&&--s.left==0)return s.phase=3;
 if(edge&32){s.brush^=1;emit(1);return 0;}
 if((edge&16)&&!(held&32)){
  ++s.moves;s.used|=1<<s.brush;s.ink^=stamp(s.x,s.y,s.brush);emit(2);
  if(s.ink==s.goal){s.score=300+(s.cap-s.moves)*20+((s.used==3)?15:0);emit(3);return s.phase=1;}
  if(s.moves>=s.cap){emit(4);return s.phase=2;}
 }
 int k=(held&16)?0:held&15;
 k=(k&1)?1:(k&2)?2:(k&4)?4:(k&8)?8:0;
 if(!k){s.key=0;s.delay=0;return 0;}
 if(s.key!=k){s.key=k;s.delay=0;}
 if(s.delay<=0){
  if(k==1&&s.x>0)--s.x;if(k==2&&s.x<4)++s.x;
  if(k==4&&s.y>0)--s.y;if(k==8&&s.y<3)++s.y;
  s.delay=7;
 }
 --s.delay;return 0;
}
extern "C" int press_get(int i){
 switch(i){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.stage;case 3:return s.x;case 4:return s.y;
 case 5:return s.brush;case 6:return s.ink;case 7:return s.goal;case 8:return s.left;case 9:return s.moves;
 case 10:return s.cap;case 11:return matches();case 12:return s.sfx;case 13:return s.serial;case 14:return s.time;
 case 15:return stamp(s.x,s.y,s.brush);case 16:return s.used;case 17:return s.score;
 default:return -1;
 }
}
