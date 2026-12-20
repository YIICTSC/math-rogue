// Moon-Spring Hall. Original art, board plans, actors, timers and effects.
// Only the narrow credited MIT spring/contact and collection threshold extracts are reused.
#include <stdint.h>
#define API(n) extern "C" __attribute__((used,visibility("default"))) int n
using byte=uint8_t;
enum {Active,Ready,Cleared,Lost};
enum {Silent,Bounce,Rune,Sentry,KeyUp,Hurt,Pulse,Unlock,Blocked};
constexpr int F=8,L=1,R=2,A=16,B=32;
static byte pSprings[16];
static int pScroll,stage,trial,phase,ticks,px,py,vy,lives,cx,cy,kx,ky,ex,ey,defeated,bounces,event,signal,lastSpring,lastStrength,
 shots,hit,iframes,cool,score,wait,played,keyActive,enemyActive,seed,ring;
static struct {int qty,norma1,norma2;} coin;
static int boltX[3],boltY[3];
static void announce(int s){signal=s;++event;}
static int abs(int n){return n<0?-n:n;}
static int clamp(int v,int l,int h){return v<l?l:v>h?h:v;}
static uint32_t state;
static int random(int n){state^=state<<13;state^=state>>17;state^=state<<5;return int(state%uint32_t(n));}
static void initSpring(){
 // Deliberately unrelated to upstream pSprings/pSprings_1. Distinct rhythms by room.
 for(int i=0;i<16;++i){
  const int k=(i*3+stage*5+(stage&1?i/3:0))%(stage<4?9:11);
  pSprings[i]=(stage>1&&(k==0||k==1&&stage>=5))?0:(k%4?2+(k&1):1);
 }
 if(trial){pSprings[2]=0;pSprings[9]=0;pSprings[13]=0;pSprings[14]=0;pSprings[15]=0;}
}
static void solveLanding(float playerX,bool &is_miss){
 #include "spring-landing.inc"
 lastSpring=i<16?i:-1;lastStrength=i<16?pSprings[i]:0;
}
static void initKey(){keyActive=1;kx=trial?114:106+stage%3*4;ky=22+stage%3*4;announce(KeyUp);}
static void waitBall(){ring=35;}
static void enemyAppears(){announce(Sentry);}
static void activeEnemy(){enemyActive=defeated?0:1;ex=105;ey=16+stage%4*4;}
static void cueMilestone(){
 #include "stage-collect.inc"
}
static void spawnRune(){
 static constexpr int path[10]={42,66,86,60,33,59,81,105,77,47};
 const int p=coin.qty%10,shift=stage==0?0:((stage*7+p*3)%15)-7;
 cx=clamp(path[p]+shift,18,112);cy=19+((p*7+stage*3)%20);
 if(trial){cx=p==0?42:p==1?62:82;cy=p==0?25:p==1?33:25;}
}
static void player(){
 px=40;py=38;vy=2+stage/2;wait=0;cool=0;iframes=0;
 for(int i=0;i<3;++i){boltX[i]=-1;boltY[i]=0;}
}
static void lose(){
 --lives;announce(Hurt);iframes=0;
 if(lives<=0){phase=Lost;}
 else{phase=Ready;wait=28;}
}
static void fire(){
 if(cool)return;
 for(int i=0;i<3;++i){
  if(boltX[i]>=0)continue;
  boltX[i]=px/2+6;boltY[i]=py/2+3;cool=12;++shots;announce(Pulse);break;
 }
}
API(jb_begin)(int level,int miniature,int variant){
 trial=!!miniature;stage=trial?0:clamp(level,0,F-1);seed=trial?0:variant;
 state=0x21c4279eu^(uint32_t(stage+3)*0x7f4a7c15u)^uint32_t(seed);
 if(!state)state=0x474bu;
 phase=Active;ticks=shots=hit=score=event=signal=defeated=ring=bounces=played=0;
 lives=trial?1:3;coin.qty=0;
 int lvl=stage+1;
 #include "stage-targets.inc"
 coin.norma1=trial?2:n1;coin.norma2=trial?3:n2;
 pScroll=trial?112:112+(seed?random(5)-2:0);lastSpring=-1;lastStrength=keyActive=enemyActive=0;kx=ky=ex=ey=-1;
 initSpring();player();spawnRune();return phase;
}
API(jb_tick)(int mask){
 if(phase>=Cleared)return phase;
 ++ticks;
 if(phase==Ready){
  if(--wait<=0){player();initSpring();phase=Active;}
  return phase;
 }
 if(cool>0)--cool;
 if(iframes>0)--iframes;
 if(ring>0)--ring;
 pScroll-=trial?1:1+stage/2;if(pScroll<0)pScroll+=128;
 int before=px;
 if(mask&L)px-=3;else if(mask&R)px+=3;
 px=clamp(px,16,240);
 if(px!=before)played=1;
 if(mask&(A|B)){played=1;fire();}
 py+=vy;if(py<24){py=24;vy=abs(vy);}
 if(py>=96){
  py=96;vy=-abs(vy);bool miss=false;solveLanding(float(px)/2.0f,miss);
  if(miss){lose();return phase;}
  ++bounces;announce(Bounce);
 }
 if(cx>=0&&abs(px/2+3-cx)<=6&&abs(py/2+3-cy)<=6){
  ++coin.qty;score+=12;announce(Rune);cx=cy=-1;
  cueMilestone();
  if(coin.qty<coin.norma2)spawnRune();
 }
 if(enemyActive){
  // New sentry route and encounter effects, no old enemy tables, graphics or projectiles.
  const int wave=(ticks/2)%30;
  ex=100+(wave<15?wave:30-wave);
  ey=13+(stage%4)*3+((ticks/7)%3);
 }
 for(int i=0;i<3;++i){
  if(boltX[i]<0)continue;
  boltX[i]+=3;
  if(enemyActive&&abs(boltX[i]-ex)<=5&&abs(boltY[i]-ey)<=5){
   enemyActive=0;defeated=1;boltX[i]=-1;++hit;score+=14;announce(Blocked);
  }else if(boltX[i]>=128)boltX[i]=-1;
 }
 if(enemyActive&&!iframes&&abs(px/2+3-ex)<6&&abs(py/2+3-ey)<5){
  if(trial){enemyActive=0;iframes=36;announce(Blocked);}
  else{lose();return phase;}
 }
 if(keyActive&&abs(px/2+3-kx)<=6&&abs(py/2+3-ky)<=6){
  keyActive=0;score+=100+lives*15;phase=Cleared;announce(Unlock);
 }
 return phase;
}
API(jb_enabled)(int id){return id>=0&&id<16?pSprings[id]:-1;}
API(jb_bolt)(int id,int y){return id>=0&&id<3?(y?boltY[id]:boltX[id]):-1;}
API(jb_get)(int n){
 switch(n){case 0:return phase;case 1:return ticks;case 2:return px;case 3:return py;case 4:return vy;case 5:return pScroll;
 case 6:return lives;case 7:return coin.qty;case 8:return coin.norma1;case 9:return coin.norma2;case 10:return cx;case 11:return cy;
 case 12:return keyActive;case 13:return kx;case 14:return ky;case 15:return enemyActive;case 16:return ex;case 17:return ey;
 case 18:return bounces;case 19:return lastSpring;case 20:return lastStrength;case 21:return shots;case 22:return hit;case 23:return score;
 case 24:return event;case 25:return signal;case 26:return played;case 27:return stage;case 28:return ring;case 29:return defeated;
 default:return -1;}
}
