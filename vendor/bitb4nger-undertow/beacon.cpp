// Original canal expedition game. Imported MIT terrain reach is isolated below.
#include <stdint.h>
#define EX(n) extern "C" __attribute__((used,visibility("default"))) int n
constexpr int MAP_W=9,MAP_H=7,MAP_N=MAP_W*MAP_H,COURSES=8,COUNT=4;
constexpr uint8_t NONE=255,NO_PASS=255,UNREACH=0x7F;
enum {Map,Move,Act,TurnMenu,Enemy,Clear,Lost,Status};
enum {NoNote,Picked,Walked,Bell,Lit,Passed,Blinked,Denied,Finished,Over};
struct Point{int x,y;};
struct Plan{Point u[4];int goal;Point g[3];char row[7][10];};
static constexpr Plan boards[]={
{{{1,3},{1,5},{4,3},{8,1}},1,{{7,3},{-1,-1},{-1,-1}},
 ".........","...::....","....~....","....=....","....~....","....=....","........."},
{{{1,5},{1,2},{4,4},{7,1}},1,{{7,4},{-1,-1},{-1,-1}},
 "~~~~~~~~~","........~","...:~...~","....=...~","..::=..:~","....~...~","~~~~~~~~~"},
{{{1,4},{1,5},{6,2},{8,5}},2,{{2,1},{7,4},{-1,-1}},
 ".........","...:~....","...:~....","..s.=....","....~..:.","....=....","~~~~~~~~~"},
{{{2,5},{1,3},{5,3},{7,2}},2,{{6,1},{7,5},{-1,-1}},
 "~~~~~~~~~",".....:..~","...~....~","..==.:..~","...~..:.~",".....:..~","~~~~~~~~~"},
{{{1,3},{2,5},{5,5},{8,0}},2,{{4,1},{7,3},{-1,-1}},
 ".........","..:....:~","....~...~","....=...~","....~...~","..s.=...~","~~~~~~~~~"},
{{{1,5},{1,2},{5,1},{7,2}},2,{{2,1},{7,5},{-1,-1}},
 "~~~~~~~~~","....=...~","....~...~",".:..~.:.~","..s.=...~","....~...~","........."},
{{{1,2},{2,5},{3,3},{8,1}},2,{{6,4},{7,5},{-1,-1}},
 "~~~~~~~~~","...:.....","....~..:~","...:=...~","..s.~...~","....=...~","~~~~~~~~~"},
{{{1,5},{2,4},{4,3},{7,2}},3,{{2,1},{7,1},{7,4}},
 ".........","..:....:~","....~...~","..:.=...~","....~...~","....=...~","~~~~~~~~~"},
{{{1,3},{1,5},{4,3},{-1,-1}},1,{{7,3},{-1,-1},{-1,-1}},
 ".........","....~....","....~....","....=....","....~....","....=....","....~...."}
};
struct Unit {int x,y,h,mov,range,used;};
static Unit units[4];
static uint8_t dist[MAP_N];
static int fields[MAP_N],goals[3],lamp,goalCount,level,trial,cx,cy,sel,phase,turn,maxturn,event,note,menu,targets[4],nTargets,
 ox,oy,steps,acted,impact,ep,enemyClock,enemyMoved,danger,qualify,score;
static int abs(int x){return x<0?-x:x;}
static int man(int a,int b,int c,int d){return abs(a-c)+abs(b-d);}
static uint16_t idx(int x,int y){return uint16_t(x+y*MAP_W);}
static uint8_t dcost(uint16_t i){return dist[i]&0x7F;}
static bool isEnemy(uint8_t n){return n>=2;}
static uint8_t terrainAt(int x,int y){return uint8_t(fields[idx(x,y)]);}
static uint8_t tCost(uint8_t t){return t<2?1:t==2?2:t==3?3:NO_PASS;}
static uint8_t unitAt(int x,int y){
 for(int i=0;i<COUNT;++i)if(units[i].h>0&&units[i].x==x&&units[i].y==y)return uint8_t(i);
 return NONE;
}
static bool canStand(int x,int y,int u){const uint8_t o=unitAt(x,y);return o==NONE||o==u;}
#include "bounded-reach.inc"
static void compute(int u){
 for(auto &d:dist)d=UNREACH;
 if(u<0||u>=COUNT||units[u].h<=0)return;
 const auto a=units[u];const int m=a.mov;dist[idx(a.x,a.y)]=0;
 relax(uint8_t(m),uint8_t(u),uint8_t(a.x>m?a.x-m:0),uint8_t(a.x+m<MAP_W?a.x+m:MAP_W-1),
       uint8_t(a.y>m?a.y-m:0),uint8_t(a.y+m<MAP_H?a.y+m:MAP_H-1));
}
static void tell(int m){note=m;++event;}
static int unlitAt(int x,int y){for(int i=0;i<goalCount;++i)if(goals[i]==idx(x,y)&&!(lamp&(1<<i)))return i;return -1;}
static void actions(){
 nTargets=0;const auto a=units[sel];
 if(unlitAt(a.x,a.y)>=0)targets[nTargets++]=-2;
 for(int i=2;i<COUNT;++i)if(units[i].h>0&&man(a.x,a.y,units[i].x,units[i].y)<=a.range)targets[nTargets++]=i;
 targets[nTargets++]=-1;menu=0;
}
static void scoreWin(){phase=Clear;score=240+30*goalCount+15*(units[0].h+units[1].h)+(maxturn-turn)*7;tell(Finished);}
static void scoreLoss(){phase=Lost;score=0;tell(Over);}
static void endTurn(){phase=Enemy;qualify=1;ep=2;enemyClock=0;enemyMoved=0;impact=-1;tell(Passed);}
static void chooseUnit(int u){sel=u;ox=units[u].x;oy=units[u].y;compute(u);phase=Move;danger=-1;tell(Picked);}
static void cursor(int d){
 if(d==1&&cx>0)--cx;if(d==2&&cx+1<MAP_W)++cx;if(d==3&&cy>0)--cy;if(d==4&&cy+1<MAP_H)++cy;
}
static void enemyOne(int i){
 auto &a=units[i];if(a.h<=0)return;
 int hero=-1,minDist=100;
 for(int k=0;k<2;++k)if(units[k].h>0){const int d=man(a.x,a.y,units[k].x,units[k].y);if(d<minDist){minDist=d;hero=k;}}
 if(hero<0)return;
 if(a.mov>0&&minDist>1){
  compute(i);const auto b=units[hero];int x0=a.x,y0=a.y;int best=minDist;
  // The original bounded movement works here too. Destination choice is original.
  for(int y=0;y<MAP_H;++y)for(int x=0;x<MAP_W;++x){const int d=man(x,y,b.x,b.y);
   if(d<best&&dcost(idx(x,y))!=UNREACH&&canStand(x,y,i)){best=d;x0=x;y0=y;}}
  if(a.x!=x0||a.y!=y0){a.x=x0;a.y=y0;enemyMoved=1;tell(Blinked);}
 }
 for(int k=0;k<2;++k)if(units[k].h>0&&man(a.x,a.y,units[k].x,units[k].y)<=a.range){--units[k].h;impact=k;tell(Blinked);break;}
}
EX(ut_begin)(int room,int shortTrial){
 trial=!!shortTrial;level=trial?0:room>=0&&room<COURSES?room:0;const auto &plan=boards[trial?COURSES:level];
 for(int j=0;j<MAP_H;++j)for(int i=0;i<MAP_W;++i){const char z=plan.row[j][i];fields[idx(i,j)]=z=='='?1:z==':'?2:z=='s'?3:z=='~'?4:z=='#'?5:0;}
 for(int i=0;i<COUNT;++i){const auto pos=plan.u[i];units[i]=Unit{pos.x,pos.y,pos.x<0?0:i==0?7:i==1?5:3,
  i==0?4:i==1?3:i==2?0:level>2?1:0,i==1?2:1,0};}
 for(int i=0;i<3;++i)goals[i]=i<plan.goal?idx(plan.g[i].x,plan.g[i].y):-1;
 cx=units[0].x;cy=units[0].y;sel=NONE;phase=Map;turn=1;maxturn=trial?3:13;goalCount=plan.goal;
 lamp=event=note=menu=nTargets=steps=acted=ep=enemyClock=enemyMoved=qualify=score=0;impact=danger=-1;
 for(auto &d:dist)d=UNREACH;return phase;
}
EX(ut_input)(int a){
 if(phase==Clear||phase==Lost||phase==Enemy||a<1||a>6)return phase;
 if(phase==Map){
  if(a<5){cursor(a);danger=-1;return phase;}
  if(a==6){for(int i=0;i<2;++i)if(units[i].h>0&&!units[i].used){cx=units[i].x;cy=units[i].y;break;}return phase;}
  const auto u=unitAt(cx,cy);
  if(u==NONE){menu=0;phase=TurnMenu;return phase;}
  if(u<2&&!units[u].used){chooseUnit(u);return phase;}
  if(u>=2&&danger!=u){compute(u);danger=u;return phase;}
  sel=u;phase=Status;return phase;
 }
 if(phase==Status){if(a==5||a==6){sel=NONE;phase=Map;}return phase;}
 if(phase==TurnMenu){if(a<5){menu=1-menu;return phase;}if(a==6||menu==1){phase=Map;return phase;}endTurn();return phase;}
 if(phase==Move){
  if(a<5){cursor(a);return phase;}
  if(a==6){phase=Map;sel=NONE;return phase;}
  if(dcost(idx(cx,cy))==UNREACH||!canStand(cx,cy,sel)){tell(Denied);return phase;}
  if(units[sel].x!=cx||units[sel].y!=cy){qualify=1;++steps;}
  units[sel].x=cx;units[sel].y=cy;actions();phase=Act;tell(Walked);return phase;
 }
 if(phase==Act){
  if(a<5){menu=(menu+nTargets+(a==1||a==3?-1:1))%nTargets;return phase;}
  if(a==6){units[sel].x=ox;units[sel].y=oy;compute(sel);cx=ox;cy=oy;phase=Move;return phase;}
  if(targets[menu]==-2){const int l=unlitAt(cx,cy);if(l>=0)lamp|=1<<l;tell(Lit);}
  else if(targets[menu]>=2){const int i=targets[menu];auto &b=units[i];b.h-=sel==0?2:1;if(b.h<0)b.h=0;impact=i;tell(Bell);}
  else tell(Passed);
  qualify=1;units[sel].used=1;++acted;sel=NONE;phase=Map;
  if(lamp==(1<<goalCount)-1)scoreWin();
 }
 return phase;
}
EX(ut_tick)(){
 if(phase!=Enemy)return phase;if(++enemyClock<9)return phase;enemyClock=0;
 if(ep<COUNT){enemyOne(ep++);return phase;}
 if((units[0].h<=0&&units[1].h<=0)||turn>=maxturn){scoreLoss();return phase;}
 ++turn;units[0].used=units[1].used=0;phase=Map;danger=-1;return phase;
}
EX(ut_terrain)(int x,int y){return x>=0&&x<MAP_W&&y>=0&&y<MAP_H?fields[idx(x,y)]:-1;}
EX(ut_cost)(int x,int y){return x>=0&&x<MAP_W&&y>=0&&y<MAP_H?dcost(idx(x,y)):-1;}
EX(ut_unit)(int i,int f){
 if(i<0||i>=COUNT)return -1;const auto a=units[i];return f==0?a.x:f==1?a.y:f==2?a.h:f==3?a.mov:f==4?a.range:f==5?a.used:-1;
}
EX(ut_get)(int n){
 switch(n){case 0:return phase;case 1:return cx;case 2:return cy;case 3:return sel;case 4:return turn;case 5:return maxturn;
 case 6:return menu;case 7:return phase==Act?nTargets:phase==TurnMenu?2:0;case 8:return phase==Act?targets[menu]:-9;
 case 9:return goalCount;case 10:return lamp;case 11:return goals[0];case 12:return goals[1];case 13:return goals[2];
 case 14:return qualify;case 15:return steps;case 16:return acted;case 17:return event;case 18:return note;case 19:return score;
 case 20:return level;case 21:return trial;case 22:return enemyMoved;case 23:return impact;case 24:return danger;default:return -1;}
}
