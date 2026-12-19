// Independent Learning Rogue handheld route and host adapter; only the included
// rule body derives from Pocketchi, per the full MIT notice alongside this file.
#include <stddef.h>
#include <stdint.h>
#include "adapter.h"
namespace {
constexpr size_t MAX_LIFE=7,MAX_LEVEL=999,MAX_BATTLE_POINTS=14;
constexpr size_t min(size_t a,size_t b){return a<b?a:b;}
static uint32_t rng=0x273f84b6u;
static uint32_t pcg(){
 rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;
}
#define rand pcg
#include "stats_rules.h"
#undef rand
enum Phase:unsigned {Title,Home,Meal,Approach,Aim,Feedback,Clash,Report,Rest,Journey,Confirm};
enum Result:unsigned {Nothing,Miss,Hit,Won,Lost,Grew,Fed};
Stats pet{};
Phase phase=Title;
Result result=Nothing;
uint32_t tick=0,stamp=0,wins=0;
unsigned frames=0,held=0,info=0;
bool medicine=false,finish=false,hasSave=false;
void go(Phase p,unsigned hold=0){phase=p;frames=hold;}
void home(){medicine=false;info=0;go(Home);}
void fresh(){
 pet.init();wins=0;result=Nothing;finish=false;hasSave=false;stamp++;
}
void resolve(){
 if(result==Hit)pet.decHPEnemy(1);
 else if(pet.getCurrentEnemyID()!=1)pet.decHP(pet.getDistance()==1?2:1);
 if(pet.getHP()==0){
   result=Lost;medicine=false;go(Rest,40);return;
 }
 if(pet.getHPEnemy()==0){
   const auto level=pet.getLevel();pet.redDistance(1);wins+=1;stamp++;
   result=pet.getLevel()>level?Grew:Won;
   finish=level<8&&pet.getLevel()>=8;
   go(Report,40);return;
 }
 pet.refresh();go(Aim);
}
}
void pet_reset(uint32_t seed){
 rng=seed?seed:0x273f84b6u;tick=stamp=0;held=info=0;medicine=finish=false;
 fresh();go(Title);
}
int pet_restore(uint32_t seed,int level,int hp,int distance,int enemy,int totalWins){
 if(level<1||hp<1||distance<1||enemy<0||totalWins<0||totalWins>999999||
    !pet.restoreCare(level,hp,distance,enemy))return 0;
 rng=seed?seed:0x273f84b6u;wins=totalWins;hasSave=true;stamp++;go(Title);return 1;
}
void pet_release(){held=0;}
void pet_tick(int mask){
 const unsigned flags=unsigned(mask)&63,edge=flags&~held;
 held=flags;tick++;
 if(info)info--;
 switch(phase){
 case Title:
   if(edge&32)home();
   else if(edge&16){if(hasSave)go(Confirm);else{fresh();home();}}
   break;
 case Confirm:
   if(edge&32)go(Title);
   else if(edge&16){fresh();home();}
   break;
 case Home:
   if(edge&16){result=Nothing;go(Meal,40);}
   else if(edge&32){result=Nothing;pet.refreshEnemy();pet.startBattle();go(Approach,36);}
   else if(edge&15){
     if(info)stamp++;
     info=40;
   }
   break;
 case Meal:
   if(frames==15){pet.incHP(1);result=Fed;stamp++;}
   if(frames&&!--frames)go(Report,20);
   break;
 case Approach:if(frames&&!--frames)go(Aim);break;
 case Aim:
   if(edge&48){
      result=pet.getBar(pet.getArrowPosition(false))==1?Hit:Miss;
      go(Feedback,20);
   }else pet.getArrowPosition(true);
   break;
 case Feedback:if(frames&&!--frames)go(Clash,36);break;
 case Clash:if(frames&&!--frames)resolve();break;
 case Report:
   if(frames&&!--frames){
     if(finish){finish=false;go(Journey);}
     else home();
   }
   break;
 case Rest:
   if(frames){if(!--frames&&medicine){pet.incHP(MAX_LIFE);result=Fed;stamp++;go(Report,20);}}
   else if(edge&48){medicine=true;frames=20;}
   break;
 case Journey:if(edge&48)home();break;
 }
}
int pet_read(unsigned i){
 switch(i){
 case 0:return phase;
 case 1:return pet.getHP();
 case 2:return min(pet.getLevel()+1,MAX_LIFE);
 case 3:return pet.getLevel();
 case 4:return pet.getDistance();
 case 5:return pet.getHPEnemy();
 case 6:return pet.getArrowPosition(false);
 case 7:{int m=0;for(unsigned j=0;j<MAX_BATTLE_POINTS;j++)if(pet.getBar(j))m|=1<<j;return m;}
 case 8:return frames;
 case 9:return result;
 case 10:return wins;
 case 11:return info;
 case 12:return stamp;
 case 13:return pet.getCurrentEnemyID();
 case 14:return tick;
 case 15:return rng;
 case 16:return medicine?1:0;
 case 17:return hasSave?1:0;
 default:return 0;
 }
}
