/*
 * Lagunita (Renato Grottesi and Guus Sliepen) event-state rule,
 * adapted from lagunita/Events.cpp at 7bf33ef64a18b0ae783819e2a4e498b5ab442bdd.
 * The copied condition/state is marked below. See the adjacent complete MIT notice.
 * All routes, workshop rules, placement/economy, labels, art and sound are new.
 */
#include <stdint.h>

namespace {
constexpr int FPS = 32, SHORT = 26 * FPS, COURSES = 8, MAX = 32;
enum Phase {Title, Select, Play, Clear, TimeUp, Finish};
enum Tile {Soil, Home, Patch, Studio, Hall, Lantern, Pier, Reclaim, Stone, Grove, Water};
enum Gate {Unseen, Just, Seen};
enum Key {L=1, R=2, U=4, D=8, A=16, B=32};
struct Plot { uint8_t tile=0, work=0; };
struct Course {
 uint8_t width, start, funds, goal, needed, second;
 uint32_t stone, grove, water;
};
constexpr uint32_t bit(unsigned n){ return uint32_t(1) << n; }
constexpr Course routes[COURSES+1]{
 // Footbridge shore: reach the reading hall and learn the population loop.
 {20,5,18,8,Hall,1,bit(0)|bit(19),bit(3)|bit(13),bit(10)|bit(11)|bit(17)},
 // Crescent shore: protect the grove, build a workshop among scattered rocks.
 {22,7,19,9,Studio,2,bit(2)|bit(10)|bit(15),bit(0)|bit(14)|bit(19),bit(4)|bit(5)|bit(20)},
 // Cattails: the reading house introduces the pier at the water edge.
 {24,11,21,10,Pier,1,bit(5)|bit(13)|bit(21),bit(0)|bit(8)|bit(17),bit(1)|bit(2)|bit(16)|bit(23)},
 // Mirror meadow: night lighting needs the earned workshop.
 {25,6,22,11,Lantern,2,bit(2)|bit(9)|bit(18)|bit(23),bit(4)|bit(11)|bit(17),bit(0)|bit(14)|bit(15)|bit(24)},
 // Four inlets: build enough to staff a second pier.
 {27,12,25,12,Pier,2,bit(2)|bit(10)|bit(16)|bit(24),bit(1)|bit(8)|bit(18)|bit(22),bit(4)|bit(5)|bit(14)|bit(20)|bit(26)},
 // Paper birch: an orchard-rich settlement and two reading halls.
 {29,9,26,13,Hall,2,bit(0)|bit(5)|bit(13)|bit(25),bit(2)|bit(3)|bit(15)|bit(20)|bit(26),bit(8)|bit(18)|bit(24)|bit(28)},
 // Wind shelf: keep a connected shore and furnish two lanterns.
 {30,3,28,14,Lantern,2,bit(1)|bit(12)|bit(20)|bit(28),bit(7)|bit(10)|bit(18)|bit(27),bit(4)|bit(5)|bit(14)|bit(23)|bit(29)},
 // Lantern harbor: a working town of fifteen residents, with two piers.
 {32,8,31,15,Pier,2,bit(5)|bit(11)|bit(17)|bit(27),bit(1)|bit(6)|bit(13)|bit(20)|bit(26),bit(0)|bit(9)|bit(10)|bit(19)|bit(24)|bit(31)},
 // Independent Rush parcel, not a cropped world/campaign layout.
 {18,5,15,6,Hall,1,bit(0)|bit(15),bit(10)|bit(14),bit(11)|bit(12)|bit(17)}
};
constexpr uint8_t camps[8]={0,4,4,6,7,6,8,0};
constexpr uint8_t buildFrames[8]={0,18,20,22,24,20,26,0};
constexpr uint8_t goals[5]={3,4,5,8,8};
constexpr uint8_t prerequisites[5]={Home,Patch,Patch,Studio,Hall};
constexpr uint8_t sees[5]={Patch,Studio,Hall,Lantern,Pier};
constexpr uint8_t categories[8]={0,0,1,1,2,2,2,3};

Plot land[MAX]{};
uint8_t built[8]{}, unlocked[8]{}, gates[5]{};
int phase, conf, selected, x, menu, chosen, save, trial, practice, overlay, notice;
int cash, population, houses, food, frame, days, width, played, elapsed, score;
int prior, panWait, lastTap, lastTapAt, pulse, tone, finishAt;
bool previousMove;
int limit(int x,int a,int b){return x<a?a:x>b?b:x;}
int wrap(int n){return (n+width)%width;}
const Course& map(){return routes[conf];}
int cap(){return houses*4;}
int target(){return map().goal;}
bool adjacentLake(int pos){return land[wrap(pos-1)].tile==Water||land[wrap(pos+1)].tile==Water;}
void chirp(int cue){tone=cue;++pulse;}
void recalc(){
 for(int i=0;i<8;i++)built[i]=0;
 for(int i=0;i<width;i++){
  const Plot& p=land[i];
  if(p.tile>Soil&&p.tile<Reclaim&&!p.work)++built[p.tile];
 }
 houses=built[Home];food=3+built[Patch]*5+built[Pier]*2;
}
/* Ported only the shape of the transition in lagunita/Events.cpp:240–259.
 * Flash lookups and statuses are adapted to inputs; all thresholds and IDs are ours.
 * The original returns JustTriggered only once for an untriggered event.
 */
Gate lagunitaUnlock(Gate status, int residents, int minimum, int completed){
 switch(status){
  case Unseen:
   if(residents>=minimum&&completed>0)return Just;
   return Unseen;
  default:
   break;
 }
 return Seen;
}
void raiseProject(){
 if(overlay)return;
 for(int i=0;i<5;i++){
  gates[i]=lagunitaUnlock(static_cast<Gate>(gates[i]),population,goals[i],built[prerequisites[i]]);
  if(gates[i]==Just){ const int id=sees[i];unlocked[id]=1;overlay=1;notice=id;chirp(4);break; }
 }
}
int canBuild(){
 if(selected==Reclaim)return land[x].tile>=Home&&land[x].tile<=Pier?0:1;
 if(land[x].tile!=Soil)return 1;
 if(selected==Pier&&!adjacentLake(x))return 3;
 if(camps[selected]>cash)return 2;
 return 0;
}
void startCourse(int id,bool sandbox){
 conf=id;practice=sandbox?1:0;width=map().width;x=map().start;
 for(int i=0;i<MAX;i++){
  land[i].tile=map().stone&bit(i)?Stone:map().grove&bit(i)?Grove:map().water&bit(i)?Water:Soil;
  land[i].work=0;
 }
 for(int i=0;i<8;i++)unlocked[i]=0;
 for(int i=0;i<5;i++)gates[i]=Unseen;
 unlocked[Home]=1;unlocked[Reclaim]=1;selected=Home;
 overlay=notice=played=elapsed=score=frame=days=finishAt=0;
 cash=map().funds;population=2;panWait=0;previousMove=false;lastTap=0;lastTapAt=-100;
 recalc();phase=Play;chirp(1);
}
void markOut(int scene){
 phase=scene;finishAt=0;elapsed=frame;
 if(scene==Clear){
  score=(conf+1)*200+population*30+cash+limit(640-days*10,0,640);
  if(!trial&&!practice&&save<=conf)save=conf+1;
  chirp(5);
 }else{chirp(7);}
}
void doBuild(){
 int bad=canBuild();
 if(bad){notice=8+bad;overlay=1;chirp(6);return;}
 if(selected==Reclaim){
  if(land[x].work)cash=limit(cash+camps[land[x].tile]/2,0,200);
  land[x]={};
 }else{
  land[x].tile=uint8_t(selected);
  land[x].work=buildFrames[selected];
  cash-=camps[selected];
  played=1;
 }
 recalc();chirp(2);
}
int stepChoice(int from,int dir){return 1+(from-1+dir+7)%7;}
bool isSecondPress(int tap){return lastTap==tap&&frame-lastTapAt<12;}
void choose(int dir,int key){
 int at=selected;
 if(isSecondPress(key)){
  // Second press moves to the next visible category rather than replaying same item.
  const int now=categories[stepChoice(selected,-dir)];
  for(int j=0;j<7;j++){
   at=stepChoice(at,dir);
   if(unlocked[at]&&categories[at]!=now){selected=at;lastTap=0;return;}
  }
 }
 do{at=stepChoice(at,dir);}while(!unlocked[at]);
 selected=at;lastTap=key;lastTapAt=frame;
}
void navigate(int mask,int pressed){
 if((mask&(L|R))==(L|R)){x=map().start;panWait=0;previousMove=false;return;}
 if(!(mask&(L|R))){previousMove=false;panWait=0;return;}
 int key=mask&L?L:R,dir=key==L?-1:1;
 if(pressed&key){
  if(isSecondPress(key)){
   for(int j=1;j<width;j++){
    const int at=wrap(x+dir*j);
    if(land[at].tile==Soil){x=at;break;}
   }
   lastTap=0;panWait=8;previousMove=true;return;
  }
  lastTap=key;lastTapAt=frame;
 }
 if(!previousMove||(pressed&key)){x=wrap(x+dir);panWait=8;previousMove=true;}
 else if(--panWait<=0){x=wrap(x+dir);panWait=4;}
}
bool untimedTrial;
void tickTown(int mask,int pressed){
 ++frame;
 if(trial&&!untimedTrial&&frame>SHORT){markOut(TimeUp);return;}
 if(pressed&B){
  if(overlay==1){overlay=notice=0;}else if(overlay==2)overlay=3;else if(overlay==3)overlay=0;else overlay=2;
  previousMove=false;panWait=0;
 }else if(!overlay){
  navigate(mask,pressed);
  if(pressed&U)choose(-1,U);else if(pressed&D)choose(1,D);
  if(pressed&A)doBuild();
 }
 bool finished=false;
 for(int i=0;i<width;i++)if(land[i].work&&--land[i].work==0)finished=true;
 if(finished){recalc();chirp(3);}
 if(frame%30==0){
  ++days;
  cash=limit(cash+2+population/3+built[Studio]*2,0,200);
  const int sustain=limit(cap()<food?cap():food,1,40);
  if(population<sustain)population++;else if(population>sustain)population--;
 }
 raiseProject();
 if(population>=target()&&built[map().needed]>=map().second){markOut(Clear);return;}
 if(trial&&!untimedTrial&&frame>=SHORT)markOut(TimeUp);
}
}
extern "C" void lag_reset(int progress,int shortGame){
 prior=pulse=tone=0;trial=shortGame?1:0;untimedTrial=shortGame==2;practice=0;save=limit(progress,0,COURSES);
 menu=chosen=overlay=notice=played=frame=days=elapsed=score=cash=population=x=finishAt=0;
 conf=0;width=routes[0].width;selected=Home;for(auto& p:land)p={};
 for(int i=0;i<8;i++){unlocked[i]=0;built[i]=0;}
 houses=food=0;
 if(trial)startCourse(COURSES,false);else phase=Title;
}
extern "C" void lag_clear_input(){prior=0;panWait=0;previousMove=false;lastTap=0;}
extern "C" void lag_tick(int raw){
 int mask=raw&63,pressed=mask&~prior;prior=mask;
 if(phase==Title){
  if(pressed&(U|D))menu=1-menu;
  if(pressed&A){ if(menu==0)startCourse(save>=COURSES?0:save,false);else {chosen=0;phase=Select;} }
  return;
 }
 if(phase==Select){
  if(pressed&U)chosen=(chosen+COURSES-1)%COURSES;
  if(pressed&D)chosen=(chosen+1)%COURSES;
  if(pressed&B)phase=Title;else if(pressed&A)startCourse(chosen,true);
  return;
 }
 if(phase==Play){tickTown(mask,pressed);return;}
 if(trial)return;
 if(phase==Clear){
  ++finishAt;
  if(!(pressed&A)&&finishAt<70)return;
  if(practice){chosen=conf;phase=Select;}
  else if(conf+1<COURSES)startCourse(conf+1,false);
  else phase=Finish;
  return;
 }
 if(phase==Finish&&pressed&(A|B))phase=Title;
}
extern "C" int lag_read(int k){
 switch(k){
  case 0:return phase;case 1:return conf;case 2:return save;case 3:return width;case 4:return x;case 5:return selected;
  case 6:return cash;case 7:return population;case 8:return cap();case 9:return food;case 10:return overlay;case 11:return notice;
  case 12:return frame;case 13:return days;case 14:return trial&&!untimedTrial?limit(SHORT-frame,0,SHORT):0;case 15:return played;
  case 16:return score;case 17:return elapsed;case 18:return tone;case 19:return pulse;case 20:return menu;case 21:return chosen;
  case 22:return target();case 23:return map().needed;case 24:return map().second;case 25:{
   int flags=0;for(int i=0;i<8;i++)if(unlocked[i])flags|=int(bit(i));return flags;}
  case 26:return canBuild();case 27:return trial;case 28:return practice;case 29:return COURSES;case 30:return camps[selected];
  default:return 0;
 }
}
extern "C" int lag_plot(int i){return i<0||i>=width?0:int(land[i].tile)|(int(land[i].work)<<8);}
extern "C" int lag_built(int i){return (i<0||i>=8)?0:built[i];}
extern "C" int lag_scope_oracle(int s,int residents,int minimum,int builtCount){return lagunitaUnlock(static_cast<Gate>(s),residents,minimum,builtCount);}
