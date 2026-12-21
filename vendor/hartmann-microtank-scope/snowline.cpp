// Snowline Repair Cart is newly authored. Only abstract update ordering is adapted
// from MicroTank/MicroTank.ino at 1baad6c5, Copyright 2019 Thomas Hartmann.
// Licensed for that source under Apache-2.0. See the separate distribution NOTICE.
// No weapons, AI, source layouts, hardware routines, graphics, sounds or ROMs are used.
#include "snow-plans.inc"
#ifdef __wasm__
extern "C" void* memset(void* memory,int fill,__SIZE_TYPE__ size){
 auto *p=static_cast<volatile unsigned char*>(memory);
 for(__SIZE_TYPE__ i=0;i<size;i++)p[i]=static_cast<unsigned char>(fill);
 return memory;
}
#endif
namespace {
bool untimed;
constexpr int W=14,H=6,TRIAL_ROOM=8,TRIAL_TICKS=780;
enum Control{L=1,R=2,U=4,D=8,A=16,B=32};
struct Work{
 int room,trial,phase,ticks,yard,x,y,safeX,safeY,dir,cool,drift,
  gloves,heat,menu,sel,wants,mask,picked,warmMask,fixed,repairs,goals,moves,refs,
  contacts,protectedContacts,slips,partLoads,heaterLoads,waitRepair,panels,notes,event,score,prior,braked;
};
Work s{};
int bitCount(int m){return ((m&1)>0)+((m&2)>0)+((m&4)>0);}
int tileType(char c){
 switch(c){case 'g':case 'G':return 1;case 'r':case 'R':return 2;case 'f':case 'F':return 4;default:return 0;}
}
bool part(char c){return c=='g'||c=='r'||c=='f';}
bool bench(char c){return c=='G'||c=='R'||c=='F';}
bool slick(char c){return c=='~'||c=='w';}
int phaseFrost(){return (s.yard+rooms[s.room].offset)%72;}
bool freezing(){return phaseFrost()<31;}
char tile(int x,int y){return x>=0&&x<W&&y>=0&&y<H?rooms[s.room].tiles[x+W*y]:'#';}
int warmIndex(int index){
 int k=0;const char* t=rooms[s.room].tiles;
 for(int i=0;i<index;i++)if(t[i]=='w')++k;
 return k;
}
void signal(int k){s.event=k;++s.notes;}
void acceptDeliver(){
 const int bit=1<<s.sel;
 if(bit!=s.wants||!(s.mask&bit)){++s.refs;signal(5);return;}
 s.fixed|=bit;s.mask&=~bit;s.menu=0;s.wants=0;
 ++s.repairs;s.score+=180+20*s.gloves;signal(6);
 if(s.repairs>=s.goals){s.phase=1;signal(7);}
}
void takeParcel(char c,int at){
 const int bit=tileType(c);
 if(part(c)&&!(s.picked&bit)&&bitCount(s.mask)<2){
  s.picked|=bit;s.mask|=bit;++s.partLoads;signal(2);
 }
 if(c=='w'){
  const int token=1<<warmIndex(at);
  if(!(s.warmMask&token)){s.warmMask|=token;if(s.heat<2)++s.heat;++s.heaterLoads;signal(3);}
 }
}
void steer(int direction,bool brake){
 static constexpr int dx[]={-1,1,0,0},dy[]={0,0,-1,1};
 const int x=s.x+dx[direction],y=s.y+dy[direction];const char c=tile(x,y);
 s.dir=direction;s.cool=brake?7:4;
 if(c=='#'){s.drift=0;return;}
 s.x=x;s.y=y;++s.moves;
 // Only the collect-before-contact ordering (MicroTank.ino L85–90) is reused.
 takeParcel(c,x+W*y);
 if(slick(c)&&brake)++s.braked;
 if(slick(c)&&freezing()&&!brake){
  ++s.contacts;
  if(s.heat>0){--s.heat;++s.protectedContacts;signal(4);}
  else{
   --s.gloves;++s.slips;s.x=s.safeX;s.y=s.safeY;s.drift=0;s.cool=10;signal(8);
   if(s.gloves<=0){s.phase=2;signal(9);}return;
  }
 }
 if(!slick(c)){s.safeX=x;s.safeY=y;}
 s.drift=slick(c)&&!brake?direction+1:0;
}
int direction(int k){
 if((k&L)&&!(k&R))return 0;
 if((k&R)&&!(k&L))return 1;
 if((k&U)&&!(k&D))return 2;
 if((k&D)&&!(k&U))return 3;
 return -1;
}
}
extern "C"{
int rc_start(int stage,int trial){
 s={};s.trial=trial!=0;untimed=trial==2;s.room=s.trial?TRIAL_ROOM:stage>=0&&stage<TRIAL_ROOM?stage:0;
 s.gloves=s.trial?3:4;s.goals=rooms[s.room].goal;
 const char* p=rooms[s.room].tiles;
 for(int i=0;i<W*H;i++)if(p[i]=='S'){s.x=s.safeX=i%W;s.y=s.safeY=i/W;break;}
 return s.room;
}
int rc_cancel(){s.prior=0;s.drift=0;return s.phase;}
int rc_tick(int keys){
 if(s.phase)return s.phase;
 ++s.ticks;
 const int pressed=keys&~s.prior;s.prior=keys;
 // Only mutually exclusive activity vs. stationary workshop routing is
 // adapted from MicroTank.ino L119–123; all repair interactions are new.
 if(s.menu){
  ++s.waitRepair;
  if(pressed&B){s.menu=0;s.wants=0;signal(1);}
  else if(pressed&A)acceptDeliver();
  else if(pressed&(L|U)){s.sel=(s.sel+2)%3;signal(1);}
  else if(pressed&(R|D)){s.sel=(s.sel+1)%3;signal(1);}
 }else{
  ++s.yard;
  const char c=tile(s.x,s.y);
  if((pressed&A)&&bench(c)&&!(s.fixed&tileType(c))){
   s.menu=1;s.wants=tileType(c);s.sel=0;s.drift=0;++s.panels;signal(1);
  } else {
   if(s.cool>0)--s.cool;
   const bool brake=(keys&B)!=0;
   if(brake)s.drift=0;
   if(s.cool==0){
    const int next=s.drift?s.drift-1:direction(keys);
    if(next>=0)steer(next,brake);
   }
  }
 }
 // Trial safety clock is intentionally independent: leaving the repair panel
 // open cannot keep a live Rush room open. Full workshops are untimed.
 if(!s.phase&&s.trial&&!untimed&&s.ticks>=TRIAL_TICKS){s.phase=3;signal(9);}
 return s.phase;
}
int rc_get(int k){
 switch(k){
  case 0:return s.phase;case 1:return s.ticks;case 2:return s.yard;case 3:return s.x;case 4:return s.y;case 5:return s.dir;
  case 6:return s.cool;case 7:return s.drift;case 8:return s.gloves;case 9:return s.heat;case 10:return s.menu;case 11:return s.sel;
  case 12:return s.wants;case 13:return s.mask;case 14:return s.picked;case 15:return s.warmMask;case 16:return s.fixed;
  case 17:return s.repairs;case 18:return s.goals;case 19:return s.moves;case 20:return s.refs;case 21:return s.contacts;
  case 22:return s.protectedContacts;case 23:return s.slips;case 24:return s.partLoads;case 25:return s.heaterLoads;
  case 26:return s.waitRepair;case 27:return s.panels;case 28:return s.notes;case 29:return s.event;case 30:return s.score;
  case 31:return s.trial;case 32:return s.trial&&!untimed?TRIAL_TICKS:0;case 33:return s.trial?0:s.room+1;
  case 34:return phaseFrost();case 35:return s.braked;case 36:return s.safeX;case 37:return s.safeY;
  default:return 0;
 }
}
int rc_cell(int i){
 if(i<0||i>=W*H)return '#';
 const char c=rooms[s.room].tiles[i];
 if(part(c)&&(s.picked&tileType(c)))return '.';
 if(c=='w'&&(s.warmMask&(1<<warmIndex(i))))return '~';
 if(c=='S')return '.';
 return c;
}
}
