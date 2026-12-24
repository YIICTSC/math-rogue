// Learning Rogue original, narrow mechanical inspiration documented in SOURCE.txt.
// No upstream code, presentation or game data is linked into this core.
namespace {
constexpr int Q=256,FLOOR=55,L=1,R=2,A=16,B=32,T=0,DANGER=1,OPEN=2;
constexpr int clamp(int x,int a,int b){return x<a?a:x>b?b:x;}
constexpr int abs(int x){return x<0?-x:x;}
struct Config {int tell,attack,rest,repairs;};
// Each color is supplemental: the six timed patterns are also encoded by shape.
constexpr Config cfg[6]={{52,65,73,3},{50,75,78,3},{43,113,74,3},{55,108,78,4},{58,100,87,4},{48,139,71,5}};
struct Hazard{int x,y,vx,vy,w,h,ttl,kind;}; // Q coordinates except dimensions.
struct Pulse{int x,y,vx,ttl;};
struct Game{
 int stage,trial,host,x,h,vy,face,keys,phase,age,tick,damage,iframes,repaired,required,score,terminal,
     cycle,traced,latched,event,serial,px;
 Hazard hazards[10];Pulse shots[3];
} g{};
void sound(int e){g.event=e;++g.serial;}
int x(){return g.x/Q;}
int feet(){return FLOOR-g.h/Q;}
bool flips(){return g.stage==3||g.stage==5;}
int side(){return !flips()||!(g.cycle&1)?1:-1;}
int boss(){if(g.stage==3&&g.phase!=OPEN){const int d=g.phase==T?0:clamp(g.age*2,0,76);return side()==1?26+d:102-d;}
 return side()==1?102:26;}
int receiverY(){
 if(g.stage==1)return 34;
 if(g.stage==4)return g.cycle&1?32:46;
 if(g.stage==5)return g.cycle%3==2?32:46;
 return 46;
}
int toward(int a,int target){return a>target?-1:1;}
void dust(int xx,int yy,int vx,int vy,int w,int h,int ttl,int kind){
 for(auto& b:g.hazards)if(!b.ttl){b={xx*Q,yy*Q,vx,vy,w,h,ttl,kind};return;}
}
void rail(int y,int speed,int lag=0){
 const int dir=-side();const int start=side()==1?91+lag:37-lag;
 dust(start,y,dir*speed,0,9,5,65,0);
}
void column(int xx,int y,int wind){dust(xx,y,wind,166,7,7,115,1);}
void attacks(){
 if(g.phase!=DANGER)return;
 const int f=g.age;
 switch(g.stage){
  case 0: // The copier sends one marked low carriage per cycle.
   if(f==6)rail(51,540);
   break;
  case 1: // The lift trades a high sweep for a low second carriage.
   if(f==5)rail(36,550);
   if(f==34)rail(51,600);
   break;
  case 2: // Twin press: low, high, then delayed low.
   if(f==4||f==70)rail(51,600);
   if(f==42)rail(36,625);
   break;
  case 3: // The magnet visibly crosses; its next repair face changes sides.
   if(f==22||f==66)rail(50,680,7);
   if(f==43){const int xx=boss();dust(xx,32,toward(xx,g.traced)*225,135,7,7,68,1);}
   break;
  case 4: // The ceiling fan marks the learner's previous spot, never the new one.
   if(f==6){column(g.traced,10,0);column(clamp(g.traced+21,10,118),8,-25);}
   if(f==43){column(clamp(g.traced-19,10,118),12,110);rail(51,515);}
   break;
  case 5: // The control panel cycles three combinations and alternates sides.
   if(g.cycle%3==0){
    if(f==8)rail(51,675);if(f==51)rail(35,650);if(f==91)rail(51,680);
   }else if(g.cycle%3==1){
    if(f==9)column(g.traced,8,0);if(f==37)rail(51,650);if(f==78)column(clamp(g.traced+18,10,118),10,-65);
   }else{
    if(f==10||f==99)rail(37,610);if(f==51)rail(51,710);if(f==79)column(g.traced,10,90);
   }
   break;
 }
}
void touches(){
 for(auto& b:g.hazards)if(b.ttl){
  b.x+=b.vx;b.y+=b.vy;--b.ttl;
  const int xx=b.x/Q,yy=b.y/Q, f=feet(), p=x();
  if(xx<-12||xx>140||yy>57){b.ttl=0;continue;}
  if(!g.iframes&&abs(xx-p)*2<=b.w+6&&yy+b.h/2>f-11&&yy-b.h/2<f){
   b.ttl=0;g.damage++;g.iframes=67;sound(g.damage>=3?7:5);
   if(g.damage>=3)g.terminal=2;
  }
 }
}
void updatePulse(){
 for(auto& s:g.shots)if(s.ttl){
  s.x+=s.vx;--s.ttl;
  const int xx=s.x/Q,yy=s.y/Q;
  if(xx<0||xx>=128){s.ttl=0;continue;}
  if(abs(xx-boss())<=4&&abs(yy-receiverY())<=5){
   s.ttl=0;
   if(g.phase!=OPEN||g.latched){sound(4);continue;}
   g.latched=1;g.repaired++;g.score+=100+(g.damage?0:30);sound(3);
   if(g.repaired>=g.required){g.terminal=1;g.score+=30*(3-g.damage);sound(6);}
  }
 }
}
void phaseAdvance(){
 const auto p=cfg[g.stage]; const int limit=g.phase==T?p.tell:g.phase==DANGER?p.attack:p.rest;
 if(g.age<limit)return;
 g.age=0;
 if(g.phase==T){g.phase=DANGER;sound(8);return;}
 if(g.phase==DANGER){g.phase=OPEN;g.latched=0;sound(9);return;}
 g.phase=T;g.cycle++;g.traced=x();g.latched=0;sound(10);
}
}
extern "C" {
void gear_begin(int stage,int trial,int host){
 g={};g.stage=clamp(stage,0,5);g.trial=trial?1:0;g.host=host?1:0;g.x=23*Q;g.face=1;
 g.traced=23;g.required=g.trial?2:cfg[g.stage].repairs;
}
int gear_tick(int mask){
 if(g.terminal)return g.terminal;
 mask&=L|R|A|B;
 const int edge=mask&~g.keys;g.keys=mask;++g.age;++g.tick;
 if(g.iframes)--g.iframes;
 const int dir=(mask&R?1:0)-(mask&L?1:0);
 if(dir){g.face=dir;g.x=clamp(g.x+dir*430,6*Q,122*Q);}
 if((edge&B)&&g.h==0){g.vy=795;sound(1);}
 if(g.vy||g.h){g.h=clamp(g.h+g.vy,0,29*Q);g.vy-=51;if(!g.h&&g.vy<0)g.vy=0;}
 if(edge&A){
  for(auto& s:g.shots)if(!s.ttl){s={(x()+g.face*4)*Q,(feet()-9)*Q,g.face*971,31};sound(2);break;}
 }
 attacks();touches();if(!g.terminal)updatePulse();if(!g.terminal)phaseAdvance();
 if(!g.terminal&&g.trial&&!g.host&&g.tick>=16*60){g.terminal=3;sound(7);}
 return g.terminal;
}
int gear_get(int f){
 switch(f){
  case 0:return g.terminal;case 1:return g.stage;case 2:return x();case 3:return feet();
  case 4:return g.face;case 5:return boss();case 6:return receiverY();case 7:return g.phase;case 8:return g.age;
  case 9:return g.damage;case 10:return g.repaired;case 11:return g.required;case 12:return g.score;
  case 13:return g.serial;case 14:return g.event;case 15:return g.cycle;case 16:return g.traced;
  case 17:return g.latched;case 18:return g.tick;case 19:return g.trial&&!g.host?clamp(16*60-g.tick,0,16*60):-1;
  case 20:return g.iframes;
 }
 if(f>=32&&f<92){
  const auto b=g.hazards[(f-32)/6];
  switch((f-32)%6){case 0:return b.ttl;case 1:return b.x/Q;case 2:return b.y/Q;case 3:return b.w;case 4:return b.h;default:return b.kind;}
 }
 if(f>=92&&f<101){
  const auto p=g.shots[(f-92)/3];switch((f-92)%3){case 0:return p.ttl;case 1:return p.x/Q;default:return p.y/Q;}
 }
 return 0;
}
}

#if defined(__wasm__)
extern "C" void* memset(void* out,int byte,__SIZE_TYPE__ count){
 auto p=static_cast<volatile unsigned char*>(out);
 for(__SIZE_TYPE__ i=0;i<count;i++)p[i]=static_cast<unsigned char>(byte);
 return out;
}
#endif
