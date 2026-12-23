// Fan Door Conservatory: independent Learning Rogue game, SPDX-License-Identifier: MIT.
using u32=unsigned;
#ifdef __wasm__
// Freestanding compiler-generated zero-fill; never crosses into JavaScript.
extern "C" void* memset(void* b,int v,unsigned long n){auto* p=static_cast<volatile unsigned char*>(b);for(unsigned long i=0;i<n;i++)p[i]=static_cast<unsigned char>(v);return b;}
#endif
static constexpr int W=15,H=9,N=W*H,TURN=4;
struct Point{int x,y;};
constexpr int p(int x,int y){return y*W+x;}
struct Course{int passage[2],above[2],pad[2],seed[2],shelf[2],start;int rock[9];};
static constexpr Course rooms[]={
 {{3,5},{1,0},{p(3,3),p(7,5)},{p(4,3),p(8,5)},{p(7,2),p(12,4)},p(2,3),{p(2,5),p(12,2),0}},
 {{2,6},{0,1},{p(3,2),p(7,6)},{p(4,2),p(10,6)},{p(12,3),p(6,3)},p(1,5),{p(2,3),p(3,4),p(7,4),p(11,5),p(12,5),0}},
 {{5,3},{1,1},{p(3,5),p(7,3)},{p(2,2),p(8,3)},{p(13,4),p(6,7)},p(4,6),{p(2,4),p(3,4),p(6,6),p(7,5),p(12,3),0}},
 {{6,2},{0,0},{p(3,6),p(7,2)},{p(4,6),p(6,4)},{p(8,7),p(13,6)},p(1,2),{p(2,3),p(2,4),p(2,5),p(7,5),p(11,3),p(11,4),0}},
 {{3,6},{0,1},{p(3,3),p(7,6)},{p(1,6),p(8,6)},{p(10,3),p(12,7)},p(4,2),{p(2,2),p(2,3),p(6,4),p(7,4),p(12,6),0}},
 {{5,2},{1,0},{p(3,5),p(7,2)},{p(6,5),p(3,2)},{p(13,3),p(8,6)},p(2,6),{p(3,4),p(3,3),p(7,3),p(11,4),p(12,4),0}},
 {{2,5},{1,0},{p(3,2),p(7,5)},{p(4,2),p(10,5)},{p(10,2),p(6,7)},p(2,4),{p(3,3),p(2,5),p(7,3),p(7,4),p(11,4),p(12,4),0}},
 {{6,4},{0,1},{p(3,6),p(7,4)},{p(8,4),p(1,2)},{p(12,6),p(10,2)},p(4,5),{p(3,4),p(3,3),p(7,2),p(6,5),p(11,5),p(12,5),0}},
 {{4,4},{1,0},{p(3,4),p(7,4)},{p(4,4),p(10,4)},{p(13,2),p(2,6)},p(2,5),{p(2,3),p(3,6),p(6,2),p(7,6),p(12,5),p(12,6),0}},
};
static constexpr int winding[4]={-W,1,W,-1};
struct State{int room,pos,held,planted,strain,time,active,ticks,which,phase,noise,square;
 int gate[2],finish,corner,footprint;};
static State s;
static const Course& room(){return rooms[s.room];}
static constexpr int gx(int i){return i==0?5:9;}
static int pivot(int i){const auto& c=room();return p(gx(i),c.passage[i]+(c.above[i]?-1:1));}
static int panel(int i){return pivot(i)+winding[s.gate[i]];}
static bool floor(int at){
 if(at<0||at>=N)return false;
 const int x=at%W,y=at/W;
 if(!x||x==W-1||!y||y==H-1)return false;
 if(x==5||x==9)return y==room().passage[x==5?0:1];
 for(int f:room().rock){if(!f)break;if(at==f)return false;}
 return true;
}
static bool trayAt(int at){
 for(int i=0;i<2;i++)if(s.held!=i+1){
  if((s.planted&(1<<i)?room().shelf[i]:room().seed[i])==at)return true;
 }
 return false;
}
static int gateAtPad(){for(int i=0;i<2;i++)if(s.pos==room().pad[i])return i;return -1;}
static void effect(int n,int square=-1){s.noise=n;s.square=square;}
static void spin(int i,int step){
 if(s.active>=0){effect(9,s.pos);return;}
 const int pivotAt=pivot(i), start=s.gate[i], end=(start+step+4)&3;
 const int target=pivotAt+winding[end], corner=pivotAt+winding[start]+winding[end];
 const auto hit=[&](int q){return !floor(q)||trayAt(q)||q==s.pos||q==panel(i^1);};
 const bool hitCorner=hit(corner), hitTarget=hit(target);
 if(hitCorner||hitTarget){
  s.strain++;
  if(s.strain==3){s.phase=2;effect(7,hitCorner?corner:target);}
  else effect(4,hitCorner?corner:target);
  return;
 }
 s.active=i;s.which=step;s.finish=end;s.corner=corner;s.footprint=target;s.ticks=TURN;
 effect(2,pivotAt);
}
static bool passageFree(int at){
 if(!floor(at)||at==panel(0)||at==panel(1))return false;
 if(s.active>=0&&(at==s.corner||at==s.footprint))return false;
 return true;
}
#ifdef __wasm__
#define EXPORT(n) __attribute__((export_name(n)))
#else
#define EXPORT(n)
#endif
extern "C" EXPORT("fd_begin") void fd_begin(int course,int seconds){
 if(course<0||course>8)course=0;
 s={};s.room=course;s.pos=room().start;s.active=s.square=-1;
 s.time=seconds>=1&&seconds<=120?seconds*10:0;
 for(int i=0;i<2;i++)s.gate[i]=room().above[i]?2:0;
}
extern "C" EXPORT("fd_step") void fd_step(int key){
 if(s.phase)return;
 effect(0);
 if(key==7){s.phase=3;effect(8);return;}
 if(key==0){
  if(s.ticks&&--s.ticks==0){s.gate[s.active]=s.finish;s.active=-1;effect(3);}
  if(s.time>0&&--s.time==0){s.phase=3;effect(8);}
  return;
 }
 if(key<1||key>6)return;
 if(key<=4){
  const int delta[4]={-1,1,-W,W}, q=s.pos+delta[key-1];
  if(passageFree(q)){s.pos=q;effect(1,q);}else effect(9,q);
  return;
 }
 if(const int i=gateAtPad();i>=0){spin(i,key==5?1:-1);return;}
 if(key!=6){effect(9,s.pos);return;}
 for(int i=0;i<2;i++){
  if(s.held==0&&!(s.planted&(1<<i))&&room().seed[i]==s.pos){s.held=i+1;effect(5,s.pos);return;}
  if(s.held==i+1&&room().shelf[i]==s.pos){
   s.held=0;s.planted|=1<<i;if(s.planted==3){s.phase=1;effect(6,s.pos);}else effect(5,s.pos);
   return;
  }
 }
 effect(9,s.pos);
}
extern "C" EXPORT("fd_cell") int fd_cell(int at){return floor(at)?1:0;}
extern "C" EXPORT("fd_marker") int fd_marker(int index){return index>=0&&index<4?(index<2?room().seed[index]:room().shelf[index-2]):-1;}
extern "C" EXPORT("fd_gate") int fd_gate(int i,int k){
 if(i<0||i>1)return -1;
 switch(k){case 0:return pivot(i);case 1:return room().pad[i];case 2:return s.gate[i];case 3:return s.active==i?s.finish:s.gate[i];case 4:return s.active==i?s.which:0;case 5:return s.active==i?s.corner:-1;default:return -1;}
}
extern "C" EXPORT("fd_get") int fd_get(int k){
 switch(k){case 0:return s.phase;case 1:return s.pos;case 2:return s.held;case 3:return s.planted;case 4:return s.strain;case 5:return s.time;
 case 6:return s.active;case 7:return s.ticks;case 8:return s.noise;case 9:return s.square;case 10:return s.room;default:return -1;}
}
extern "C" EXPORT("fd_score") int fd_score(){return s.phase==1?300+20*s.room-40*s.strain:0;}
