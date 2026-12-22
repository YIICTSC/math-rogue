#include <stdint.h>

// Independently authored geothermal route puzzle. A sealed diagonally adjacent cell is
// useful to a count, but only a continuous orthogonal survey actually carries a beacon.
namespace {
constexpr int W=7,H=5,N=W*H,ROUNDS=8;
struct Survey { const char *cells; };
constexpr Survey trial={"......T" "..V..V." "So.V..." "...V..." ".....VT"};
constexpr Survey boards[ROUNDS]={
 {"....V.T" "..V...." "So.V.V." ".##...." "....V.T"},
 {"...#..T" "..V#V.." "So....." ".#V..#." ".#....T"},
 {"..V...T" ".#...V." "SoV#..." "....V.." "..V...T"},
 {".....VT" "..#V..." "So...#." "..V#..." "....V.T"},
 {"....#.T" "..V...V" "So.V#.." ".#...V." "..V...T"},
 {"..#...T" "..V.V.." "So..#.." ".V#...." "..V.V.T"},
 {"..V.V.T" ".#..#.." "SoV...." ".#..V#." "...V..T"},
 {"...V..T" ".#...#." "SoV.V.." "..#..V." "....V.T"},
};
constexpr uint8_t Left=1,Right=2,Up=4,Down=8,A=16,B=32;
constexpr uint64_t bit(int n){return uint64_t(1)<<n;}
const char* map;
uint64_t open,flags,hot,route;
int x,y,phase,room,heat,calibrated,targets,opened,connected,actions,serial,event,score;
uint8_t last;
bool isVent(int i){return map[i]=='V';}
bool isWall(int i){return map[i]=='#';}
int pos(int tx,int ty){return ty*W+tx;}
bool inside(int tx,int ty){return tx>=0&&tx<W&&ty>=0&&ty<H;}
void emit(int k){event=k;++serial;}
int clue(int px,int py){
 int n=0;
 for(int dy=-1;dy<=1;++dy)for(int dx=-1;dx<=1;++dx)
  if((dx||dy)&&inside(px+dx,py+dy)&&isVent(pos(px+dx,py+dy)))++n;
 return n;
}
static int pop(unsigned long long n){int k=0;while(n){n&=n-1;++k;}return k;}
void rebuild(){
 constexpr int dx[]={1,-1,0,0},dy[]={0,0,1,-1};
 route=bit(pos(0,2));int q[N],used=1;q[0]=pos(0,2);targets=0;
 for(int i=0;i<used;++i){
  const int p=q[i],cx=p%W,cy=p/W;
  if(map[p]=='T')++targets;
  for(int d=0;d<4;++d){
   const int ax=cx+dx[d],ay=cy+dy[d];if(!inside(ax,ay))continue;
   const int n=pos(ax,ay);const uint64_t mask=bit(n);
   if((open&mask)&&!(route&mask)){route|=mask;q[used++]=n;}
  }
 }
 connected=used;opened=pop(open);
 if(phase==0&&targets==2&&calibrated>0){
  phase=1;score=140+connected*3+calibrated*6-heat*18;emit(8);
 }
}
int scanOne(int i){
 const auto b=bit(i);
 if((open|flags|hot)&b||isWall(i))return 0;
 if(isVent(i)){
  hot|=b;++heat;emit(heat>=2?9:6);if(heat>=2)phase=2;
  return -1;
 }
 open|=b;return 1;
}
void probe(){
 const int p=pos(x,y);const auto at=bit(p);
 if((flags|hot)&at||isWall(p)){emit(7);return;}
 if(!(open&at)){
  const int s=scanOne(p);
  if(s>0)emit(map[p]=='T'?5:1);
  rebuild();return;
 }
 const int n=clue(x,y);int m=0;int sweep[8],count=0;
 for(int dy=-1;dy<=1;++dy)for(int dx=-1;dx<=1;++dx){
  if(!(dx||dy)||!inside(x+dx,y+dy))continue;
  const int z=pos(x+dx,y+dy);const auto b=bit(z);
  if((flags|hot)&b)++m;
  else if(!(open&b)&&!isWall(z))sweep[count++]=z;
 }
 if(m!=n||!count){emit(7);return;}
 // Wrong flag placement can still send the probe into a vent. Detect that before
 // handing out a calibrated mark or any safe sweep credit. A hot tile is recorded once.
 for(int i=0;i<count;++i)if(isVent(sweep[i])){scanOne(sweep[i]);rebuild();return;}
 for(int i=0;i<count;++i)scanOne(sweep[i]);
 if(n>0)++calibrated;
 emit(n>0?4:1);rebuild();
}
}

extern "C" void thermal_begin(int stage,int shortMode){
 room=shortMode?-1:(stage>=0&&stage<ROUNDS?stage:0);
 map=room<0?trial.cells:boards[room].cells;
 x=1;y=2;phase=heat=calibrated=targets=opened=connected=actions=serial=event=score=0;last=0;
 open=flags=hot=route=0;
 for(int i=0;i<N;++i)if(map[i]=='o'||map[i]=='S')open|=bit(i);
 rebuild();
}
extern "C" int thermal_tick(int key){
 if(phase)return 0;
 const bool pulse=(key&128)!=0;
 const auto m=uint8_t(key&63);
 const auto k=pulse?m:uint8_t(m&~last);last=pulse?0:m;
 if(!k)return 0;
 if(k&A){++actions;probe();}
 else if(k&B){
  ++actions;const int p=pos(x,y);const auto b=bit(p);
  if(!(open&b)&&!(hot&b)&&!isWall(p)){flags^=b;emit((flags&b)?2:3);}else emit(7);
 }else{
  const int nx=x+((k&Right)?1:(k&Left)?-1:0);
  const int ny=y+((k&(Right|Left))?0:(k&Down)?1:(k&Up)?-1:0);
  if(inside(nx,ny)){x=nx;y=ny;}
 }
 return phase;
}
extern "C" int thermal_get(int i){
 switch(i){
  case 0:return phase;case 1:return room;case 2:return pos(x,y);case 3:return heat;
  case 4:return calibrated;case 5:return targets;case 6:return opened;case 7:return connected;
  case 8:return actions;case 9:return serial;case 10:return event;case 11:return score;
  case 12:return pop(flags);default:break;
 }
 if(i<16||i>=16+N)return -1;
 const int p=i-16;const auto b=bit(p);
 return ((open&b)?(1|(clue(p%W,p/W)<<8)):0)|((flags&b)?2:0)|(isWall(p)?4:0)
  |(map[p]=='T'?8:0)|(map[p]=='S'?16:0)|((route&b)?32:0)|((hot&b)?64:0);
}
