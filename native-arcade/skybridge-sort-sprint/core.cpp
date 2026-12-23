// Original Learning Rogue Skybridge Sort Sprint. Concept provenance is in SOURCE.txt.
using U=unsigned;
enum :U {L=1,R=2,UP=4,DOWN=8,A=16,B=32,RUN=0,CLEAR=1,OUT=2,TIME=3,DECKS=3,LANES=3};
struct Gate { U z,deck,lane,lo,hi; };
struct Cart { U z,deck,lane; };
struct Route { U finish,quota,n,m; Gate g[3]; Cart b[7]; };
static constexpr Route routes[]={
 {359,104,3,4,{{83,1,2,2,4},{168,2,0,3,5},{276,1,1,2,3}},{{49,0,1},{104,1,1},{203,2,2},{305,0,1}}},
 {378,108,3,5,{{80,2,2,3,5},{184,0,0,2,3},{275,2,1,3,4}},{{41,0,2},{110,2,1},{203,1,0},{242,0,2},{318,2,2}}},
 {396,114,3,5,{{101,0,2,2,4},{198,2,1,4,5},{327,1,0,2,3}},{{46,0,0},{147,1,1},{226,2,0},{262,2,2},{351,1,2}}},
 {410,120,3,6,{{112,2,0,3,5},{214,1,2,2,3},{334,2,1,4,5}},{{45,0,1},{75,1,1},{145,2,2},{188,1,0},{245,1,1},{368,2,0}}},
 {424,122,3,6,{{116,1,0,2,4},{223,2,2,4,5},{344,0,1,2,3}},{{41,0,1},{88,0,2},{152,1,1},{258,2,1},{304,1,2},{376,0,2}}},
 {437,125,3,6,{{117,2,1,4,5},{237,0,2,2,3},{355,2,0,3,5}},{{47,0,0},{84,1,0},{160,2,2},{204,1,1},{282,0,0},{377,2,1}}},
 {456,129,3,7,{{121,0,0,2,3},{237,2,2,4,5},{362,1,1,3,4}},{{48,0,2},{82,1,0},{157,0,1},{206,1,2},{264,2,1},{301,2,0},{405,1,0}}},
 {470,136,3,7,{{132,2,2,4,5},{249,1,0,2,3},{382,2,1,4,5}},{{52,0,1},{94,1,1},{176,2,0},{220,1,2},{286,1,1},{342,2,0},{424,2,2}}},
 {270,76,2,6,{{90,1,0,2,4},{180,2,2,3,4}},{{49,0,1},{112,1,2},{141,0,1},{148,2,0},{215,0,1},{230,1,1}}},
};
static constexpr bool sane(const Route& t){
 if(t.n<2||t.n>3||t.m<3||t.m>7||t.finish>500||t.quota<60)return false;
 for(U i=0;i<t.n;++i){const auto& g=t.g[i];if(g.z>=t.finish||g.z<50||g.deck>=DECKS||g.lane>=LANES||!g.lo||g.lo>g.hi||g.hi>5||(i&&g.z<=t.g[i-1].z))return false;}
 for(U i=0;i<t.m;++i){const auto& c=t.b[i];if(c.z>=t.finish||c.deck>=DECKS||c.lane>=LANES||(i&&c.z<=t.b[i-1].z))return false;}
 return true;
}
static_assert(sane(routes[0])&&sane(routes[1])&&sane(routes[2])&&sane(routes[3])&&sane(routes[4])&&sane(routes[5])&&sane(routes[6])&&sane(routes[7])&&sane(routes[8]));
static const Route* now=&routes[8]; 
static U phase,deck,lane,speed,z,stamps,shields,event,serial,age,held,gCursor,bCursor,started,tapClock;
static int score,left;
static void emit(U x){event=x;++serial;}
static void credit(int x){score+=x;if(score<0)score=0;if(score>600)score=600;}
static void input(U key){
 if(key==A&&speed<5){++speed;started=1;emit(1);}
 else if(key==B&&speed){--speed;emit(2);}
 else if(key==L&&lane){--lane;emit(3);}
 else if(key==R&&lane+1<LANES){++lane;emit(3);}
 else if(key==UP&&speed&&deck+1<DECKS){++deck;emit(4);}
 else if(key==DOWN&&speed&&deck){--deck;emit(4);}
}
static void cross(){
 if(!speed)return;
 const U next=z+speed;
 while(bCursor<now->m&&now->b[bCursor].z<=next){
  const Cart& c=now->b[bCursor++];
  if(c.deck==deck&&c.lane==lane){
   if(shields)--shields;
   credit(-18);if(speed)--speed;emit(7);
   if(!shields){phase=OUT;z=c.z;emit(9);return;}
  }
 }
 while(gCursor<now->n&&now->g[gCursor].z<=next){
  const Gate& g=now->g[gCursor++];
  if(g.deck==deck&&g.lane==lane&&g.lo<=speed&&speed<=g.hi){++stamps;credit(static_cast<int>(20+g.deck*3));emit(5);}
  else emit(6);
 }
 z=next<now->finish?next:now->finish;
 if(z==now->finish){
  phase=stamps==now->n&&score>=static_cast<int>(now->quota)?CLEAR:OUT;
  emit(phase==CLEAR?8:9);
 }
}
extern "C" {
void sprint_begin(U stage,U shortMode,U ownsTimer){
 now=&routes[shortMode?8:stage<8?stage:0];
 phase=deck=speed=z=stamps=event=serial=age=held=gCursor=bCursor=started=tapClock=0;
 lane=1;shields=3;score=24;left=shortMode&&!ownsTimer?480:-1;
}
U sprint_tick(U heldNow){
 heldNow&=63;const U edge=heldNow&~held;held=heldNow;
 if(phase)return phase;
 ++age;
 if(edge&&!(edge&(edge-1)))input(edge);
 if(started&&++tapClock>=24){
  tapClock=0;
  if(!speed)credit(-3);
  else if(!deck&&speed<2)credit(-5);
  else credit(static_cast<int>(1+speed*(deck+1)+(speed>=4?2:0)));
 }
 cross();
 if(!phase&&left>0&&!--left){phase=TIME;emit(10);}
 return phase;
}
int sprint_get(U k){
 switch(k){case 0:return phase;case 1:return deck;case 2:return lane;case 3:return speed;case 4:return z;case 5:return score;
 case 6:return stamps;case 7:return shields;case 8:return event;case 9:return serial;case 10:return age;case 11:return left;
 case 12:return now->quota;case 13:return now->finish;case 14:return now->n;case 15:return started;
 case 16:return gCursor;case 17:return now->m;case 18:return tapClock;}
 if(k>=20&&k<35){const U i=(k-20)/5;if(i>=now->n)return -1;const auto& a=now->g[i];
  switch((k-20)%5){case 0:return a.z;case 1:return a.deck;case 2:return a.lane;case 3:return a.lo;default:return a.hi;}}
 if(k>=40&&k<61){const U i=(k-40)/3;if(i>=now->m)return -1;const auto& a=now->b[i];
  switch((k-40)%3){case 0:return a.z;case 1:return a.deck;default:return a.lane;}}
 return -1;
}
}
