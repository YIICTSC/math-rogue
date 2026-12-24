// Independent original game for Learning Rogue. The narrow conceptual reference
// is OBS's simultaneous movement reversal + available pulse slot. No upstream
// source statements, sprites, level data, weapons, sound, values, or ROM copied.
struct Event {int at,y,kind,drift;};
struct Course {const Event* events;int count,goal,speed;};
constexpr int R=1,M=2,MAXOBJ=12,NSLOT=2,PX=14,YLO=13,YHI=51;
static const Event trial[]={{0,21,R,0},{12,13,M,0},{22,40,M,0},{37,13,M,0},{44,42,R,0},{62,13,M,0},{70,21,M,0},{92,16,R,0},{142,36,R,0}};
static const Event morning[]={{0,21,R,0},{16,42,M,0},{48,43,R,0},{77,21,M,0},{98,16,R,0},{128,37,R,0},{164,22,M,0},{195,45,R,0}};
static const Event window[]={{0,46,R,0},{18,18,M,0},{39,16,R,0},{65,43,M,0},{85,41,R,0},{113,30,M,0},{137,20,R,0},{180,47,R,0},{205,15,M,0}};
static const Event prism[]={{0,16,R,0},{14,16,M,0},{45,35,R,0},{63,48,M,0},{82,46,R,0},{105,22,M,0},{134,21,R,0},{155,35,M,0},{184,35,R,0},{226,13,R,0}};
static const Event gallery[]={{0,32,R,0},{22,47,M,0},{37,18,R,0},{48,18,M,0},{85,48,R,0},{110,29,M,0},{128,29,R,0},{159,14,M,0},{176,17,R,0},{214,39,R,0},{238,39,M,0}};
static const Event dusk[]={{0,24,R,1},{15,40,M,0},{46,40,R,-1},{65,16,M,0},{90,16,R,1},{118,45,M,-1},{141,45,R,-1},{169,24,M,0},{188,22,R,1},{230,42,R,-1}};
static const Event aurora[]={{0,15,R,1},{18,39,M,-1},{39,40,R,-1},{54,22,M,1},{78,24,R,1},{102,45,M,-1},{128,45,R,-1},{155,16,M,1},{172,16,R,1},{214,39,R,-1},{232,24,M,0}};
static const Event storm[]={{0,31,R,1},{12,47,M,-1},{35,46,R,-1},{58,15,M,1},{80,17,R,1},{95,34,M,-1},{116,36,R,-1},{145,48,M,-1},{168,46,R,-1},{184,16,M,1},{209,18,R,1},{248,39,R,-1}};
static const Event night[]={{0,21,R,1},{12,44,M,-1},{36,46,R,-1},{48,19,M,1},{78,18,R,1},{101,39,M,-1},{121,41,R,-1},{144,27,M,1},{166,28,R,1},{190,47,M,-1},{205,46,R,-1},{246,16,R,1},{268,39,M,0},{290,39,R,-1}};
#define COURSE(a,g,s) {a,int(sizeof(a)/sizeof(a[0])),g,s}
static const Course courses[]={COURSE(morning,3,2),COURSE(window,3,2),COURSE(prism,4,2),COURSE(gallery,4,1),COURSE(dusk,4,2),COURSE(aurora,4,1),COURSE(storm,5,1),COURSE(night,5,1)};
static const Course trialCourse=COURSE(trial,2,2);
struct Pulse {int live,x,y;};
struct Object {int live,x,y,kind,drift;};
struct World {int phase,stage,shortMode,age,y,dir,delivered,goal,hp,score,accepted,rejected,eventAt,total,misses,blocked,reason,flash,seed,lastY,damageFlash;Pulse pulses[NSLOT];Object obj[MAXOBJ];};
static World w;
static const Course* map;
static int absolute(int a){return a<0?-a:a;}
static int limit(int v,int lo,int hi){return v<lo?lo:v>hi?hi:v;}
static int active(){int n=0;for(int i=0;i<NSLOT;i++)n+=w.pulses[i].live;return n;}
static void stop(int phase,int why){w.phase=phase;w.reason=why;}
static void spawn(const Event&e){
 for(int i=0;i<MAXOBJ;i++)if(!w.obj[i].live){
  int mirror=w.shortMode&&(w.seed&1);
  w.obj[i]={1,123,mirror?(64-e.y):e.y,e.kind,mirror?-e.drift:e.drift};return;
 }
 // Authored event spacing keeps the pool bounded in every course.
 if(e.kind==R)w.misses++;
}
extern "C" void pulse_begin(int stage,int seed,int shortMode){
 w={};w.stage=limit(stage,0,7);w.shortMode=shortMode?1:0;w.seed=seed&1;w.y=32;w.dir=w.shortMode&&w.seed?1:-1;w.hp=3;
 map=w.shortMode?&trialCourse:&courses[w.stage];w.goal=map->goal;w.lastY=-1;
 for(int i=0;i<map->count;i++)if(map->events[i].kind==R)w.total++;
}
extern "C" int pulse_step(int input){
 if(w.phase||!map)return w.phase;
 while(w.eventAt<map->count&&map->events[w.eventAt].at<=w.age){spawn(map->events[w.eventAt]);w.eventAt++;}
 if(w.flash)w.flash--;
 if(w.damageFlash)w.damageFlash--;
 if(input&16){
  int slot=-1;for(int i=0;i<NSLOT;i++)if(!w.pulses[i].live){slot=i;break;}
  if(slot<0){w.rejected++;}
  else{
   w.pulses[slot]={1,PX+6,w.y};w.lastY=w.y;w.accepted++;
   w.dir=w.dir?-w.dir:(w.y<=YLO?1:-1);w.flash=4;
  }
 }
 // The two coupled actions are atomic. A full optical pulse pool never changes
 // direction; ordinary automatic movement continues until a rail end.
 if(w.age%2==0){w.y=limit(w.y+w.dir,YLO,YHI);if(w.y==YLO||w.y==YHI)w.dir=0;}
 for(int j=0;j<MAXOBJ;j++){Object&o=w.obj[j];if(!o.live)continue;
  if(w.age%map->speed==0)o.x--;
  if(o.drift&&w.age%5==0){o.y+=o.drift;if(o.y<=YLO||o.y>=YHI){o.y=limit(o.y,YLO,YHI);o.drift=-o.drift;}}
 }
 // Pulses are harmless calibration signals; a mist panel absorbs light, a
 // receiver confirms the measurement. No projectile damage or weapon logic.
 for(int i=0;i<NSLOT;i++){Pulse&p=w.pulses[i];if(!p.live)continue;
  int before=p.x;p.x+=5;int nearest=-1;
  for(int j=0;j<MAXOBJ;j++){Object&o=w.obj[j];if(!o.live)continue;
   if(o.x>=before-3&&o.x<=p.x+3&&absolute(o.y-p.y)<=(o.kind==R?4:5)){
    if(nearest<0||o.x<w.obj[nearest].x||(o.x==w.obj[nearest].x&&o.kind==M))nearest=j;
   }
  }
  if(nearest>=0){
   Object&o=w.obj[nearest];p.live=0;
   if(o.kind==R){o.live=0;w.delivered++;w.score+=100+5*w.hp;}
   else w.blocked++;
  }else if(p.x>125)p.live=0;
 }
 for(int j=0;j<MAXOBJ;j++){Object&o=w.obj[j];if(!o.live)continue;
  if(o.kind==M&&o.x>=PX-2&&o.x<=PX+2&&absolute(o.y-w.y)<=5){
   o.live=0;w.hp--;w.damageFlash=12;
  }else if(o.x<6){if(o.kind==R)w.misses++;o.live=0;}
 }
 w.age++;
 if(w.hp<=0){stop(2,1);}
 else if(w.delivered>=w.goal){w.score+=w.hp*20;stop(1,0);}
 else if(w.total-w.misses<w.goal){stop(2,2);}
 return w.phase;
}
extern "C" void pulse_end(){if(!w.phase)stop(3,3);}
extern "C" int pulse_get(int index){
 switch(index){
 case 0:return w.phase;case 1:return w.stage;case 2:return w.shortMode;case 3:return w.age;case 4:return w.y;case 5:return w.dir;case 6:return w.delivered;case 7:return w.goal;case 8:return w.hp;
 case 9:return w.score;case 10:return w.accepted;case 11:return w.rejected;case 12:return active();case 13:return w.eventAt;case 14:return w.total-w.delivered-w.misses;case 15:return w.misses;case 16:return w.blocked;
 case 17:return w.reason;case 18:return w.flash;case 19:return w.seed;case 20:return w.lastY;case 21:return w.damageFlash;case 22:return w.total;
 }
 if(index>=24&&index<30){int i=(index-24)/3,j=(index-24)%3;const Pulse&p=w.pulses[i];return j==0?p.live:j==1?p.x:p.y;}
 if(index>=32&&index<92){int i=(index-32)/5,j=(index-32)%5;const Object&o=w.obj[i];return j==0?o.live:j==1?o.x:j==2?o.y:j==3?o.kind:o.drift;}
 return 0;
}

#if defined(__wasm__)
extern "C" void* memset(void* dst,int value,decltype(sizeof(0)) n){auto p=static_cast<unsigned char*>(dst);for(decltype(sizeof(0)) i=0;i<n;i++)p[i]=static_cast<unsigned char>(value);return dst;}
extern "C" void* memcpy(void* dst,const void* src,decltype(sizeof(0)) n){auto d=static_cast<unsigned char*>(dst);auto s=static_cast<const unsigned char*>(src);for(decltype(sizeof(0)) i=0;i<n;i++)d[i]=s[i];return dst;}
#endif
