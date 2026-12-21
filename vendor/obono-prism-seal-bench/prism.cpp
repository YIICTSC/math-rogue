// 狭いルール参照: OBONO, Psi Colo, MIT, game.cpp L503–509 (roll changes orientation).
// Original three-face calculation, boards, seal rules and timing. See SOURCE.txt.
#include <stdint.h>
namespace {
constexpr int W=6,H=4,N=W*H,FULL=8,TRIAL=8,SHORT_TICKS=660;
constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
struct Trip {int top,north,east;};
struct Pad {int square,top,north;};
struct Layout {uint32_t blocked; int start; Trip face; int budget,count; Pad pads[3];};
constexpr Layout boards[]={
 {262148u,6, {1,2,3}, 13,2,{{8,6,2},{16,5,1}}},
 {1081344u,12, {5,1,3}, 15,2,{{8,2,4},{10,2,3}}},
 {65537u,19, {3,2,6}, 18,3,{{8,1,5},{4,6,3},{14,1,3}}},
 {524290u,17, {1,3,5}, 19,3,{{9,3,1},{14,2,4},{6,5,6}}},
 {0u,1, {4,1,2}, 19,3,{{14,5,6},{10,2,4},{23,6,3}}},
 {139264u,22, {2,6,4}, 20,3,{{8,6,4},{1,2,6},{12,3,1}}},
 {524417u,18, {6,5,3}, 20,3,{{14,5,6},{3,3,1},{16,4,2}}},
 {1048833u,5, {4,5,6}, 21,3,{{22,1,4},{14,6,2},{2,6,5}}},
 {8521729u,7, {2,3,1}, 12,2,{{9,5,3},{16,1,2}}}
};
struct Pos {int square;Trip face;};
struct State {int layout,trial,phase,tick,time,used,sealed,note,event,depth,score; Pos pos,hist[24];};
State s;
const Layout& board(){return boards[s.layout];}
bool matching(){const Pad& p=board().pads[s.sealed];return s.pos.square==p.square&&s.pos.face.top==p.top&&s.pos.face.north==p.north;}
void ring(int tone){s.note=tone;++s.event;}
void lose(int phase){s.phase=phase;ring(4);}
int apply(int key){
 if(s.phase)return s.phase;
 ++s.tick;
 if(s.time>0&&--s.time==0){s.time=0;lose(2);return s.phase;}
 if(key&A){
  if(matching()){++s.sealed;s.depth=0;s.score=s.sealed*100+(board().budget-s.used)*5; ring(2);
    if(s.sealed==board().count){s.phase=1;ring(3);} }
  else ring(5);
 }else if(key&B){
  if(s.depth){s.pos=s.hist[--s.depth];ring(5);}
 }else{
  int dir=key&15; if(dir!=LEFT&&dir!=RIGHT&&dir!=UP&&dir!=DOWN)return s.phase;
  const int x=s.pos.square%W,y=s.pos.square/W;
  const int xx=x+(dir==RIGHT)-(dir==LEFT), yy=y+(dir==DOWN)-(dir==UP);
  if(xx<0||xx>=W||yy<0||yy>=H){ring(5);return s.phase;}
  const int dest=yy*W+xx;
  if(board().blocked&(1u<<dest)){ring(5);return s.phase;}
  if(s.used==board().budget){lose(3);return s.phase;}
  s.hist[s.depth++]=s.pos;++s.used;
  const Trip old=s.pos.face; s.pos.square=dest;
  if(dir==LEFT)s.pos.face={old.east,old.north,7-old.top};
  if(dir==RIGHT)s.pos.face={7-old.east,old.north,old.top};
  if(dir==UP)s.pos.face={7-old.north,old.top,old.east};
  if(dir==DOWN)s.pos.face={old.north,7-old.top,old.east};
  ring(1);
 }
 return s.phase;
}
}
extern "C" {
int prism_begin(int stage,int trial){
 s.layout=trial?TRIAL:(stage>=0&&stage<FULL?stage:0);s.trial=trial?1:0;s.phase=s.tick=s.used=s.sealed=s.note=s.event=s.depth=s.score=0;
 s.time=trial==1?SHORT_TICKS:0;s.pos={board().start,board().face};return s.layout;
}
int prism_tick(int fresh){return apply(fresh&63);}
int prism_get(int k){const auto& b=board();const Pad& pad=b.pads[s.sealed<b.count?s.sealed:b.count-1];switch(k){
 case 0:return s.phase;case 1:return s.tick;case 2:return s.time;case 3:return s.pos.square;case 4:return s.pos.face.top;
 case 5:return s.pos.face.north;case 6:return s.pos.face.east;case 7:return pad.square;case 8:return pad.top;case 9:return pad.north;
 case 10:return s.sealed;case 11:return b.count;case 12:return s.used;case 13:return b.budget;case 14:return static_cast<int>(b.blocked);
 case 15:return s.event;case 16:return s.note;case 17:return s.score;case 18:return s.depth;default:return 0;}
}
}
