// LoveRush: Heart Courier — original Learning Rogue flight simulation.
enum {L=1,R=2,U=4,D=8,A=16,B=32,HEART=1,CLOUD=2,FUEL=3,BREEZE=4};
struct Drop {int type,lane,y;}; // y in quarter pixels
struct Pulse {int active,lane,y;};
static Drop drops[12]; static Pulse rays[3];
static int phase,age,lane,row,points,hearts,clouds,shields,fuel,breeze,speed,event,serial,limit,quota,needCloud,paused,spawned,hits,bad,collisions,fuels,boosts,cooldown,scroll,room,prev,quick,changeLeft;
static const int pattern[12]={HEART,CLOUD,HEART,HEART,FUEL,CLOUD,HEART,BREEZE,HEART,CLOUD,HEART,FUEL};
static const int lanes[12]={2,4,1,3,0,4,2,1,4,0,3,2};
static int mn(int a,int b){return a<b?a:b;}
static int mx(int a,int b){return a>b?a:b;}
static int ab(int x){return x<0?-x:x;}
static void signal(int e){event=e;++serial;}
static int posY(){return (28+row*8)*4;}
static void addFuel(int n){fuel=mn(100,fuel+n);}
static void score(int n){points=mx(0,points+n);}
static void spawn(){
 int i=spawned%12,cycle=spawned/12,l=(lanes[i]+(quick?cycle:room+cycle))%5,t=pattern[i];
 if(breeze&&changeLeft&&t==CLOUD){t=HEART;changeLeft=0;}
 for(Drop &d:drops)if(!d.type){d={t,l,36};++spawned;return;}
}
extern "C" void heart_begin(int stage,int isShort,int external){
 quick=!!isShort;room=quick?8:mn(7,mx(0,stage));
 phase=age=points=hearts=clouds=breeze=event=serial=paused=spawned=hits=bad=collisions=fuels=boosts=cooldown=scroll=prev=changeLeft=0;
 lane=2;row=3;shields=4;fuel=100;speed=quick?1:1+room/2;
 quota=quick?3:16+room*2;needCloud=quick?1:3+room;
 limit=quick&&!external?720:0;
 for(Drop &d:drops)d={0,0,0};
 for(Pulse &p:rays)p={0,0,0};
 spawn();
}
extern "C" int heart_tick(int held){
 if(phase)return phase;
 int edge=held&~prev;prev=held;
 if(edge&B){paused=!paused;signal(paused?12:13);}
 if(paused)return 0;
 if(++age>=limit&&limit){phase=3;signal(11);return phase;}
 if(edge&L)lane=mx(0,lane-1);
 else if(edge&R)lane=mn(4,lane+1);
 if(edge&U)row=mx(0,row-1);
 else if(edge&D)row=mn(3,row+1);
 if(cooldown)--cooldown;
 if(breeze&&!--breeze)changeLeft=0;
 // The magical light pulse is a short-range arcade effect, with no physical weapon model.
 if((held&A)&&!cooldown){
  for(Pulse &p:rays)if(!p.active){p={1,lane,posY()-12};cooldown=11;signal(1);break;}
 }
 speed=mn(6,(quick?1:1+room/2)+hearts/5);
 const int step=2+speed;scroll=(scroll+step)%256;
 if(age%24==0)fuel=mx(0,fuel-1);
 const int interval=quick?24:mx(13,23-room);
 if(age%interval==0)spawn();
 for(Drop &d:drops)if(d.type)d.y+=step;
 // Process nearest forward drop intersecting a pulse segment; never strike behind its previous tail.
 for(Pulse &p:rays)if(p.active){
  const int old=p.y; p.y-=20;
  int target=-1,closest=-1;
  for(int i=0;i<12;i++){const Drop &d=drops[i];if(d.type&&d.lane==p.lane&&d.y<old+4&&d.y>=p.y-5&&d.y>closest){target=i;closest=d.y;}}
  if(target>=0){
   Drop &d=drops[target];p.active=0;
   if(d.type==CLOUD){score(10);++clouds;++hits;signal(4);d.type=0;}
   else if(d.type==HEART){score(-10);++bad;signal(5);d.type=0;}
   else {signal(14);} // Supply pods deflect the pulse rather than rewarding fire.
  }else if(p.y<32)p.active=0;
 }
 for(Drop &d:drops)if(d.type){
  if(d.lane==lane&&ab(d.y-posY())<=13){
   if(d.type==HEART){++hearts;score(5);addFuel(10);signal(2);
    if(hearts%15==0){shields=mn(7,shields+1);addFuel(22);signal(6);}}
   else if(d.type==CLOUD){shields=mx(0,shields-1);fuel=mx(0,fuel-17);++collisions;signal(3);}
   else if(d.type==FUEL){addFuel(32);++fuels;signal(7);}
   else {breeze=150;changeLeft=1;addFuel(12);++boosts;signal(8);}
   d.type=0;
  }else if(d.y>256)d.type=0;
 }
 // Fuel and shields are resources, independent of the host's optional timer.
 if(!fuel||!shields){phase=2;signal(10);}
 else if(hearts>=quota&&clouds>=needCloud){phase=1;signal(9);}
 return phase;
}
extern "C" int heart_get(int f){
 switch(f){
 case 0:return phase;case 1:return age;case 2:return lane;case 3:return row;case 4:return points;case 5:return hearts;case 6:return clouds;
 case 7:return shields;case 8:return fuel;case 9:return breeze;case 10:return speed;case 11:return event;case 12:return serial;
 case 13:return limit?mx(0,limit-age):-1;case 14:return quota;case 15:return needCloud;case 16:return paused;case 17:return spawned;
 case 18:return hits;case 19:return bad;case 20:return collisions;case 21:return fuels;case 22:return boosts;case 23:return cooldown;
 case 24:return scroll;case 25:return room;
 default: break;}
 if(f>=26&&f<62){const Drop &d=drops[(f-26)/3];switch((f-26)%3){case 0:return d.type;case 1:return d.lane;default:return d.y;}}
 if(f>=62&&f<71){const Pulse &p=rays[(f-62)/3];switch((f-62)%3){case 0:return p.active;case 1:return p.lane;default:return p.y;}}
 return 0;
}
