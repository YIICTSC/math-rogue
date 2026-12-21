// Original controls and countdown excerpts from MIT Stellar Impact by Athene Allen.
// Everything in the flight routes and audiovisual presentation is independently authored.
using byte=unsigned char;
static constexpr int WIDTH=128,HEIGHT=64,Y_MIN=8, X_MAX=WIDTH-16,Y_MAX=HEIGHT-8;
static constexpr int LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32,PAUSE_BUTTON=64;
static constexpr int Shots=17,Caps=12,Hazards=18,Levels=4;
enum Phase{Flight,Paused,Clear,Lost};
enum Kind{Relay=0,Kite=1,Spinner=2,Warden=3};
struct MiniPanel{int mask;bool pressed(int bit)const{return (mask&bit)!=0;}};
static MiniPanel arduboy;
static int player_x,player_y,bx[Shots],by[Shots],shot_count,countdown,bomb_countdown,bomb_rad,bomb_x,bomb_y,bomb_num;
static bool timeGo;
struct Mob{int x,y,baseY,kind,hp,age,live;}; // fixed quarter pixels in X
struct Spark{int x,y,dy,live;};            // fixed quarter pixels
struct Cue{int at,kind,y,hp;};
static Mob objects[Caps];
static Spark clouds[Hazards];
static bool untimedTrial;
static int phase,sector,trial,ticks,world,prev,freezeUses,frozenHits,hull,invulnerable,relays,shots,event,signal,score,cursor,bossKilled;
static constexpr Cue routes[Levels][11]={
 {{12,Relay,33,1},{30,Kite,44,2},{79,Relay,20,1},{110,Spinner,49,2},{175,Relay,38,1},{245,Kite,20,2},{320,Spinner,34,2},{500,Warden,34,5},{-1,0,0,0}},
 {{9,Spinner,30,2},{46,Relay,46,1},{110,Kite,20,2},{161,Relay,29,1},{202,Spinner,49,2},{285,Spinner,21,2},{359,Relay,39,1},{561,Warden,42,7},{-1,0,0,0}},
 {{16,Relay,21,1},{34,Spinner,25,2},{76,Kite,44,2},{121,Kite,16,2},{169,Relay,41,1},{237,Spinner,29,3},{323,Relay,28,1},{390,Kite,46,2},{615,Warden,29,8},{-1,0,0,0}},
 {{8,Kite,44,2},{35,Relay,23,1},{65,Spinner,31,2},{127,Spinner,49,2},{165,Relay,39,1},{225,Kite,18,3},{331,Relay,28,1},{397,Spinner,44,3},{489,Kite,22,3},{665,Warden,36,9},{-1,0,0,0}}
};
static int clamp(int v,int a,int b){return v<a?a:v>b?b:v;}
static int absI(int x){return x<0?-x:x;}
static void notify(int v){signal=v;++event;}
static bool addMob(int kind,int x,int y,int hp){
 for(int i=0;i<Caps;i++)if(!objects[i].live){objects[i]={x*4,y,y,kind,hp,0,1};return true;}
 return false;
}
static void spark(int x,int y,int dy){
 for(int i=0;i<Hazards;i++)if(!clouds[i].live){clouds[i]={x*4,y*4,dy,1};return;}
}
static void initialize(int s,bool shortMode){
 sector=shortMode?0:s;trial=shortMode;player_x=0;player_y=32;shot_count=0;countdown=30;
 bomb_countdown=bomb_rad=bomb_x=bomb_y=0;bomb_num=shortMode?2:3;timeGo=true;
 phase=Flight;ticks=world=prev=freezeUses=frozenHits=relays=shots=event=signal=score=cursor=bossKilled=invulnerable=0;
 hull=3;
 for(int i=0;i<Shots;i++)bx[i]=by[i]=0;
 for(int i=0;i<Caps;i++)objects[i].live=0;
 for(int i=0;i<Hazards;i++)clouds[i].live=0;
 if(shortMode){addMob(Relay,103,33,1);addMob(Relay,119,17,1);addMob(Spinner,122,47,2);}
}
static void checkPlayer(int mask){
 arduboy.mask=mask;
#include "movement.inc"
 if(arduboy.pressed(B_BUTTON)&&countdown<=0){
#include "shot-register.inc"
   ++shots;notify(1);
 }
#include "shot-timer.inc"
 if(arduboy.pressed(A_BUTTON)&&bomb_num!=0&&bomb_countdown==0){
   ++freezeUses;notify(2);
#include "stasis-start.inc"
#include "stasis-timer.inc"
 if(!timeGo&&bomb_rad<140)++bomb_rad;
}
static void changed(){
 if(invulnerable)return;
 --hull;invulnerable=60;notify(4);
 if(hull<=0){phase=Lost;notify(7);}
}
static void award(Mob& n){
 n.live=0;
 if(n.kind==Relay){++relays;score+=120;notify(3);}
 else if(n.kind==Warden){++bossKilled;score+=800+100*hull;}
 else{score+=80;notify(3);}
}
static int radius(const Mob& m){return m.kind==Warden?9:m.kind==Relay?4:5;}
static void worldStep(){
 ++world;
 if(!trial){
  while(routes[sector][cursor].at>=0&&world>=routes[sector][cursor].at){
   const Cue& c=routes[sector][cursor];if(!addMob(c.kind,126,c.y,c.hp))break;
   if(c.kind==Warden)notify(6);++cursor;
  }
 }else if(world%110==83&&relays<2){
  int n=0;for(int i=0;i<Caps;i++)if(objects[i].live&&objects[i].kind==Relay)++n;
  if(n+relays<2)addMob(Relay,124,relays?17:33,1);
 }
 for(int i=0;i<Caps;i++){
  auto& m=objects[i];if(!m.live)continue;
  ++m.age;
  if(m.kind==Warden){
   if(m.x>384)m.x-=2;
   const int q=(m.age/10)%38;
   m.y=clamp(m.baseY+(q<=19?q:38-q)-9,16,48);
   if(m.x<440&&m.age%(50-sector*5)==13){spark(m.x/4-8,m.y,-1);spark(m.x/4-8,m.y,1);}
  }else{
   m.x-=(m.kind==Relay?2:m.kind==Kite?3:4);
   if(m.kind==Spinner){
    const int q=(m.age/6)%24;m.y=clamp(m.baseY+(q<=12?q:24-q)-6,13,54);
   }
   if(m.kind!=Relay&&m.x>108&&m.x<472&&m.age%76==54)spark(m.x/4-5,m.y,m.kind==Spinner?-1:0);
   if(m.x< -30)m.live=0;
  }
  const int mx=m.x/4;
  if(m.live&&mx<=player_x+14&&mx>=player_x-3&&m.y>=player_y-2&&m.y<=player_y+9){
   if(m.kind==Relay)award(m); else changed();
  }
 }
 for(int i=0;i<Hazards;i++){
  auto& n=clouds[i];if(!n.live)continue;
  n.x-=5+sector;n.y+=n.dy;
  int x=n.x/4,y=n.y/4;
  if(x<0||y<8||y>=64)n.live=0;
  if(n.live&&x>=player_x+1&&x<player_x+15&&y>=player_y&&y<player_y+7){n.live=0;changed();}
 }
}
static void movePlayerPulses(){
 for(int j=0;j<Shots;++j){
  if(!bx[j])continue;
  ++bx[j];if(bx[j]>=125){bx[j]=by[j]=0;continue;}
  for(int i=0;i<Caps;++i){
   auto& m=objects[i];if(!m.live)continue;
   int mx=m.x/4,r=radius(m);
   if(bx[j]+2<mx-r||bx[j]>mx+r||absI(by[j]-m.y)>r)continue;
   bx[j]=by[j]=0;
   if(!timeGo)++frozenHits;
   if(--m.hp<=0)award(m);
   break;
  }
 }
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(st_start)(int s,int isTrial){
 if(s<0||s>=Levels)return 0;
 initialize(s,isTrial!=0);untimedTrial=isTrial==2;return 1;
}
API(st_release)(){prev=0;return 1;}
API(st_tick)(int mask){
 if(phase>=Clear)return phase;
 const int edge=mask&~prev;prev=mask;
 const bool pause=(edge&PAUSE_BUTTON)||((mask&15)==15&&(edge&15));
 if(pause&&!trial){phase=phase==Paused?Flight:Paused;return phase;}
 if(phase==Paused)return phase;
 ++ticks;if(invulnerable)--invulnerable;
 checkPlayer(mask);
 if(timeGo)worldStep();
 if(phase==Lost)return phase;
 movePlayerPulses();
 if((trial&&relays>=2&&freezeUses>0)||(!trial&&bossKilled)){
  phase=Clear;notify(5);
 }else if(trial&&!untimedTrial&&ticks>=840){phase=Lost;notify(7);}
 return phase;
}
API(st_get)(int n){switch(n){
 case 0:return sector;case 1:return trial;case 2:return phase;case 3:return ticks;case 4:return world;
 case 5:return player_x;case 6:return player_y;case 7:return hull;case 8:return bomb_num;case 9:return countdown;
 case 10:return !timeGo;case 11:return bomb_countdown;case 12:return relays;case 13:return shots;case 14:return freezeUses;
 case 15:return frozenHits;case 16:return event;case 17:return signal;case 18:return Levels;case 19:return score;
 case 20:return invulnerable;case 21:return bomb_x;case 22:return bomb_y;case 23:return bomb_rad;default:return -1;
 }}
API(st_mob)(int i,int n){
 if(i<0||i>=Caps||!objects[i].live)return -1;
 const auto& o=objects[i];
 switch(n){case 0:return o.kind;case 1:return o.x/4;case 2:return o.y;case 3:return o.hp;default:return -1;}
}
API(st_pulse)(int side,int i,int n){
 if(side==0){if(i<0||i>=Shots||!bx[i])return -1;return n?by[i]:bx[i];}
 if(i<0||i>=Hazards||!clouds[i].live)return -1;
 return n?clouds[i].y/4:clouds[i].x/4;
}
