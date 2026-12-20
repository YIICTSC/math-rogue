// DownDraft — scoped action rules adapted from Tony's MIT-licensed downdraft.ino.
// Copyright (c) 2026 Tony. See COPYING.txt. Original Learning Rogue sector design below.
#include <stdint.h>
namespace {
constexpr int U=1000, Cap=3*U, Width=128, Feet=8*U, TrialSeconds=28;
constexpr int Many=28, Sectors=8;
enum {Title,Play,Win,Lose,Time,Finish};
enum {Solid,Soft,Exit,Bar,Charge};
enum {Left=1,Right=2,Up=4,Down=8,A=16,B=32};
enum {Nothing,Hop,Dive,Smash,Land,LostLife,Clear,Refill};
struct Pad {int16_t x,y,w,kind;bool on;};
struct Route {int16_t start,n;int8_t lane[22];uint32_t soft,charge,bar;};
// New mine shafts. Lane centers/layout rhythms are not from the original game.
constexpr Route routes[Sectors]={
 {56,11,{0,1,0,-1,0,1,2,1,0,-1,1},0b00100100110,0b00001000000,0},
 {54,13,{-1,-1,0,1,2,1,0,1,2,1,0,-1,-1},0b0001001001010,0b0000000100000,0b0000100000000},
 {57,14,{1,0,-1,0,1,2,2,1,0,-1,-2,-1,0,1},0b00100101001010,0b00000000100000,0b00010000000000},
 {55,15,{-1,-2,-1,0,1,2,1,0,-1,0,1,1,0,1,2},0b010100100100010,0b000010000000000,0b001000000001000},
 {58,16,{0,1,2,1,0,-1,-2,-1,0,1,0,-1,-2,-1,0,1},0b0010010001001010,0b0000000010000000,0b0001000000010000},
 {55,17,{-1,-2,-1,0,-1,-2,-1,0,1,2,1,2,1,0,-1,0,1},0b00100100101010010,0b00000100000000000,0b00010000010000000},
 {56,18,{0,-1,-2,-2,-1,0,1,2,2,1,0,-1,-2,-1,0,-1,0,1},0b010010000101001010,0b000000100000000000,0b000001001000000100},
 {58,20,{1,2,2,1,0,-1,-1,-2,-1,0,1,2,2,1,0,-1,-2,-1,0,2},0b00100100100100101010,0b00000001000000000000,0b00010001000100000000},
};
struct Motion{int energy,x,velocity;bool dive;};
Pad pads[Many]; Motion move;
int phase,stage,unlocked,trial,pace,goal,n;
int depth,y,acc,frames,elapsed,lives,breaks,points,keys,edges,landed,events,event;
int travel,landings,spawned,buoy,dir,flash,stagedEntry;
bool qualified,hopSeen;
int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
int absI(int x){return x<0?-x:x;}
int scroll(){
 const int regular=trial?525:470+stage*30;
 return pace?regular*4/5:regular;
}
void note(int x){event=x;events++;flash=18;}
void jumpRules(Motion& m,int held,int pressed){
 m.energy=clamp(m.energy+15,0,Cap);
 if((held&Left)&&m.x>6*U)m.x-=1500;
 if((held&Right)&&m.x<120*U)m.x+=1500;
 if((pressed&A)&&m.energy>=U){m.energy-=U;m.velocity=-2500;}
 if((pressed&B)&&m.energy>=U&&!m.dive){m.energy-=U;m.dive=true;}
 if((held&B)&&m.dive)m.velocity=3500;
 else m.dive=false;
 if(!m.dive)m.velocity=clamp(m.velocity+150,-5000,2000);
}
void makePad(int x,int w,int at,int kind){
 if(n<Many)pads[n++]={(int16_t)clamp(x,6,Width-w-3),(int16_t)at,(int16_t)w,(int16_t)kind,true};
}
void route(){
 n=0;
 if(trial){
  makePad(30,62,28,Solid);
  makePad(43,40,54,Soft);
  makePad(42,42,78,Soft);
  makePad(37,48,102,Solid);
  makePad(40,35,132,Charge);
  makePad(48,42,160,Soft);
  makePad(51,40,183,Solid);
  makePad(61,39,207,Soft);
  makePad(58,52,228,Solid);
  makePad(76,42,257,Exit);
  goal=2;
 }else{
  const Route& r=routes[stage];
  const int w=stage<3?56:stage<6?50:46;
  makePad(r.start-30,60,28,Solid);
  int at=55;
  for(int i=0;i<r.n;i++){
   const int cen=r.start+r.lane[i]*12;
   const uint32_t bit=1u<<i;
   const int type=i==r.n-1?Exit:(r.soft&bit)?Soft:(r.charge&bit)?Charge:Solid;
   const int width=type==Exit?w+5:w;
   makePad(cen-width/2,width,at,type);
   if((r.bar&bit)&&type!=Exit){
    const int bx=(cen>=62)?9:102;
    makePad(bx,17,at+8,Bar);
   }
   at+=22+(i%3)*3+stage/2;
  }
  goal=2+stage/3;
 }
}
void climbIn(){
 move={Cap,(trial?57:routes[stage].start)*U,0,false};
 y=20*U;depth=0;
 acc=frames=elapsed=breaks=points=travel=landings=spawned=flash=buoy=0;
 dir=1;lives=trial?2:3;landed=0;qualified=hopSeen=false;stagedEntry=0;edges=0;keys=0;
 route();phase=Play;note(Nothing);
}
void hurt(){
 if(--lives<=0){phase=Lose;note(LostLife);return;}
 int chosen=-1;
 for(int i=0;i<n;i++){
  int onScreen=pads[i].y*U-depth;
  if(pads[i].on&&pads[i].kind!=Bar&&onScreen>=17*U&&onScreen<=51*U){chosen=i;break;}
 }
 if(chosen<0){
  for(int i=0;i<n;i++){
   if(pads[i].on&&pads[i].kind!=Bar&&pads[i].y*U>=depth+16*U){chosen=i;break;}
  }
 }
 if(chosen<0){phase=Lose;note(LostLife);return;}
 const auto& p=pads[chosen];
 const int screen=p.y*U-depth;
 if(screen>51*U)depth=p.y*U-29*U;
 y=p.y*U-depth-Feet;
 move={(Cap+U)/2,(p.x+p.w/2-4)*U,0,false};
 landed=chosen;spawned=42;buoy=0;hopSeen=false;stagedEntry=chosen;edges=0;
 note(LostLife);
}
void tick(){
 if(phase!=Play)return;
 frames++;elapsed=(frames*1000)/60;
 if(trial&&frames>=TrialSeconds*60){phase=Time;return;}
 if(flash)flash--;
 if(spawned)spawned--;
 int oldX=move.x,oldY=y,stepScroll=scroll(),p=edges,held=(keys|(edges&B));edges=0;
 const bool willJump=(p&A)&&move.energy+15>=U;
 const bool wasDive=move.dive;
 jumpRules(move,held,p);
 if(willJump){hopSeen=true;note(Hop);}
 if(move.dive&&!wasDive)note(Dive);
 travel+=absI(move.x-oldX);
 if(move.x!=oldX)dir=move.x>oldX?1:-1;
 depth+=stepScroll;y+=move.velocity;landed=-1;
 for(int i=0;i<n;i++){
  auto& pad=pads[i];if(!pad.on)continue;
  const int py=pad.y*U-depth;
  const bool within=move.x+6*U>pad.x*U&&move.x+2*U<(pad.x+pad.w)*U;
  if(!within||py>72*U||py<-12*U)continue;
  if(pad.kind==Bar){
   if(!spawned&&y+7*U>py&&y<py+5*U){hurt();return;}
   continue;
  }
  if(move.velocity<0||oldY+Feet>py+2*U||y+Feet<py)continue;
  if(move.dive&&pad.kind==Soft){
   pad.on=false;breaks++;points+=100;qualified=true;note(Smash);continue;
  }
  y=py-Feet-stepScroll;
  move.velocity=0;landed=i;
  if(stagedEntry!=i){
   stagedEntry=i;landings++;points+=12;
   if((travel>=30*U&&landings>=2)||(hopSeen&&i>0))qualified=true;
   if(event!=Smash||!flash)note(Land);
   hopSeen=false;
   if(pad.kind==Charge){move.energy=Cap;buoy=1;note(Refill);}
  }
  if(pad.kind==Exit&&breaks>=goal&&qualified){
   points+=200+lives*45+clamp((30*1000-elapsed)/120,0,180);
   phase=Win;if(!trial&&stage+1>unlocked)unlocked=stage+1;note(Clear);
  }
  break;
 }
 if(phase!=Play)return;
 if(y>56*U&&buoy){
  buoy=0;move.velocity=-4650;move.dive=false;note(Refill);
 }else if((y<-8*U&&landed>=0)||y<-135*U||y>64*U)hurt();
}
}
extern "C" void dd_reset(int saved,int easy,int isTrial){
 trial=isTrial?1:0;pace=easy?1:0;unlocked=trial?0:clamp(saved,0,Sectors);stage=0;
 event=events=elapsed=frames=depth=breaks=points=dir=flash=buoy=spawned=landed=0;
 move={Cap,57*U,0,false};y=20*U;n=0;keys=edges=acc=0;lives=trial?2:3;
 qualified=false;goal=2;phase=Title;if(trial)climbIn();
}
extern "C" void dd_clock(int ms){
 if(phase!=Play)return;
 acc+=clamp(ms,0,250)*60;
 while(phase==Play&&acc>=1000){acc-=1000;tick();}
}
extern "C" void dd_input(int mask){
 const int rising=(mask&63)&~keys;keys=mask&63;
 if(phase==Play){edges|=rising;return;}
 if(trial||phase==Finish){if(!trial&&phase==Finish&&(rising&(A|B))){phase=Title;keys=mask&63;}return;}
 if(phase==Title){
  if(rising&Left)stage=clamp(stage-1,0,Sectors-1);
  if(rising&Right)stage=clamp(stage+1,0,clamp(unlocked,0,Sectors-1));
  if(rising&(Up|Down))pace=1-pace;
  if(rising&A){climbIn();keys=mask&63;}
 }else if(rising&B){phase=Title;}
 else if(rising&A){
  if(phase==Win&&stage==Sectors-1){phase=Finish;return;}
  if(phase==Win)stage++;
  climbIn();keys=mask&63;
 }
}
extern "C" void dd_clear(){keys=edges=0;move.dive=false;acc=0;}
extern "C" void dd_set_pace(int slow){if(phase==Title)pace=slow?1:0;}
extern "C" int dd_read(int f){
 switch(f){
 case 0:return phase;case 1:return stage;case 2:return unlocked;case 3:return pace;
 case 4:return depth;case 5:return move.x;case 6:return y;case 7:return move.velocity;case 8:return move.energy;case 9:return move.dive;
 case 10:return elapsed;case 11:return lives;case 12:return breaks;case 13:return goal;case 14:return points;
 case 15:return qualified;case 16:return landed;case 17:return events;case 18:return event;case 19:return dir;
 case 20:return n;case 21:return spawned;case 22:return flash;case 23:return trial;case 24:return buoy;case 25:return scroll();
 default:return 0;
 }
}
extern "C" int dd_pad(int i,int f){
 if(i<0||i>=n)return 0;
 const auto& p=pads[i];switch(f){case 0:return p.x;case 1:return p.y;case 2:return p.w;case 3:return p.kind;case 4:return p.on;default:return 0;}
}
extern "C" int dd_rule(int x,int v,int e,int plunging,int held,int pressed,int field){
 Motion m={clamp(e,0,Cap),x,v,plunging!=0};jumpRules(m,held,pressed);
 switch(field){case 0:return m.x;case 1:return m.velocity;case 2:return m.energy;case 3:return m.dive;default:return 0;}
}
