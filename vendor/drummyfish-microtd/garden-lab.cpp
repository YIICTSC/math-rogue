// MicroTD adaptation: author CC0 rules gameMenuConfirm and buildSelectedTower for resource checks,
// placement, selected upgrade and deliberate wave launch; all data/mechanics below independent.
namespace {
constexpr int W=14,H=6,N=W*H,STAGES=6,MAX_PATH=32,MAX_INK=13,STEP=20,TIME=26000;
enum Phase{Cover,Build,Menu,Wave,Win,Lost,Time,Finish};
enum MenuRow{Sun,Mist,Prism,Polish,Extend,Release,Rows};
enum Key{Left=1,Right=2,Up=4,Down=8,A=16,B=32};
enum Event{Quiet,Put,Upgraded,Open,Tagged,Spill,Rest,Cleared,Ended,Blocked};
struct Point{int x,y;};
struct Garden{Point anchors[9];int count,startX,startY,budget,lives,waves;};
// Original garden, observatory, greenhouse, courtyard, sky terrace and archive.
constexpr Garden maps[]={
 {{{0,2},{5,2},{5,4},{10,4},{10,2},{13,2}},6,3,1,12,5,3},
 {{{0,4},{2,4},{2,1},{7,1},{7,4},{11,4},{11,2},{13,2}},8,2,3,13,5,3},
 {{{0,1},{4,1},{4,3},{7,3},{7,1},{11,1},{11,4},{13,4}},8,3,2,14,5,4},
 {{{0,3},{3,3},{3,1},{9,1},{9,4},{12,4},{12,3},{13,3}},8,3,2,14,5,4},
 {{{0,4},{5,4},{5,1},{8,1},{8,4},{10,4},{10,1},{13,1}},8,4,3,15,5,4},
 {{{0,2},{2,2},{2,4},{5,4},{5,1},{8,1},{8,4},{12,4},{12,2}},9,2,1,16,5,5},
 {{{0,2},{5,2},{5,3},{9,3},{9,2},{13,2}},6,3,1,10,2,2},
};
struct Sigil{int kind,polish,extend,reload,flash;};
struct Ink{int active,kind,p,hp,maxHp,slow,flash;};
struct Spell{int cost,hit,reach,delay;};
constexpr Spell spells[]={{4,2,17,470},{3,1,19,500},{6,2,15,770}};
Sigil grid[N]; Ink ink[MAX_INK]; Point route[MAX_PATH];
int lanes[N],goalX,goalY,pathCount,phase,stage,unlocked,trial,pace,menu,x,y,money,lives,wave,waves,score,plants,tagged,launch,qualified,elapsed,acc,spawn,spawned,want,seq,event,buttons,repeat,spent;

int clip(int n,int a,int b){return n<a?a:n>b?b:n;}
int cycle(int n,int m){return (n+m)%m;}
int sign(int n){return (n>0)-(n<0);}
void emit(int e){event=e;++seq;}
const Garden& garden(){return maps[trial?STAGES:stage];}
int slot(){return y*W+x;}
int cost(int item){
 if(item>=0&&item<3)return spells[item].cost;
 if(item==Polish||item==Extend)return 3+((grid[slot()].kind==Prism+1)?1:0);
 return 0;
}
int eligible(int item){
 if(item<0||item>=Rows)return 0;
 const auto s=grid[slot()];
 if(item<3)return lanes[slot()]==0&&s.kind==0&&money>=cost(item);
 if(item==Polish||item==Extend)return s.kind!=0&&!(item==Polish?s.polish:s.extend)&&money>=cost(item);
 return true;
}
void start(){
 const auto& m=garden();
 x=m.startX;y=m.startY;money=m.budget;lives=m.lives;waves=m.waves;
 wave=0;score=0;plants=0;tagged=0;launch=0;qualified=0;elapsed=0;spent=0;acc=0;spawn=0;spawned=0;want=0;menu=0;
 for(int i=0;i<N;++i){grid[i]=Sigil{};lanes[i]=0;}
 for(int i=0;i<MAX_INK;++i)ink[i]=Ink{};
 pathCount=0;
 Point p=m.anchors[0];
 route[pathCount++]=p;
 for(int i=1;i<m.count;++i){
  Point q=m.anchors[i];
  while(p.x!=q.x){p.x+=sign(q.x-p.x);route[pathCount++]=p;}
  while(p.y!=q.y){p.y+=sign(q.y-p.y);route[pathCount++]=p;}
 }
 while(p.x<W-1){++p.x;route[pathCount++]=p;}
 for(int i=0;i<pathCount;++i)lanes[route[i].y*W+route[i].x]=1;
 auto a=route[0],b=route[pathCount-1];lanes[a.y*W+a.x]=2;lanes[b.y*W+b.x]=3;
 goalX=b.x;goalY=b.y;phase=Build;emit(Quiet);
}
void confirm(){
 if(!eligible(menu)){emit(Blocked);return;}
 if(menu<3){
  const int fee=cost(menu);money-=fee;spent+=fee;
  grid[slot()]={menu+1,0,0,0,0};++plants;
  phase=Build;menu=0;emit(Put);return;
 }
 if(menu==Polish||menu==Extend){
  const int fee=cost(menu);money-=fee;spent+=fee;
  if(menu==Polish)grid[slot()].polish=1;
  else grid[slot()].extend=1;
  emit(Upgraded);return;
 }
 ++wave;++launch;spawn=60;spawned=0;want=(trial?4:5)+wave*2+(trial?0:stage/2);
 phase=Wave;menu=0;emit(Open);
}
void action(int bit){
 if(phase==Cover){
  if(bit==Left||bit==Right)stage=cycle(stage+(bit==Right?1:-1),clip(unlocked+1,1,STAGES));
  else if(bit==A)start();
  return;
 }
 if(phase==Win||phase==Lost||phase==Finish){
  if(trial)return;
  if(bit==B){phase=Cover;return;}
  if(bit==A){
   if(phase==Win&&stage==STAGES-1){phase=Finish;emit(Cleared);return;}
   if(phase==Finish){stage=0;phase=Cover;return;}
   if(phase==Win)++stage;
   start();
  }
  return;
 }
 if(phase==Build||phase==Wave){
  if(bit==Left)x=clip(x-1,0,W-1);
  else if(bit==Right)x=clip(x+1,0,W-1);
  else if(bit==Up)y=clip(y-1,0,H-1);
  else if(bit==Down)y=clip(y+1,0,H-1);
  else if(phase==Build&&bit==A){phase=Menu;menu=0;}
 }else if(phase==Menu){
  if(bit==Left||bit==Up)menu=cycle(menu-1,Rows);
  else if(bit==Right||bit==Down)menu=cycle(menu+1,Rows);
  else if(bit==A)confirm();
  else if(bit==B){phase=Build;menu=0;}
 }
}
int at(int p,int axis){
 const int i=clip(p/256,0,pathCount-1),j=clip(i+1,0,pathCount-1),part=p%256;
 const int a=axis==0?route[i].x:route[i].y,b=axis==0?route[j].x:route[j].y;
 return a*8+4+(b-a)*8*part/256;
}
int squareDistance(int index,const Ink& a){
 const int dx=index%W*8+4-at(a.p,0),dy=index/W*8+4-at(a.p,1);
 return dx*dx+dy*dy;
}
void sparkle(Ink& a,int damage,int duration){
 if(!a.active)return;
 a.hp-=damage;a.flash=130;
 if(duration>a.slow)a.slow=duration;
 if(a.hp<=0){
  a.active=0;++tagged;money+=1+(a.kind==2);score+=3+a.kind;
  if(plants&&launch)qualified=1;
  emit(Tagged);
 }
}
void march(){
 if(spawned<want){
  spawn-=STEP;
  if(spawn<=0)for(int i=0;i<MAX_INK;++i)if(!ink[i].active){
   int kind=0;if(wave>=2&&spawned%4==2)kind=1;
   if(!trial&&wave>=3&&spawned%5==4)kind=2;
   const int hp=(trial?(wave==1?2:3):4)+(wave>2?1:0)+(kind==2?4:0);
   ink[i]={1,kind,0,hp,hp,0,0};++spawned;spawn=(trial?490:520)+(kind==2?180:0);break;
  }
 }
 int active=0;
 for(auto& a:ink)if(a.active){
  const int speed=(a.kind==1?22:(a.kind==2?10:16))+stage/2;
  a.p+=a.slow>0?(speed+1)/2:speed;
  if(a.slow>0)a.slow-=STEP;
  if(a.flash>0)a.flash-=STEP;
  if(a.p>=(pathCount-1)*256+160){a.active=0;--lives;emit(Spill);}
  else ++active;
 }
 if(lives<=0){lives=0;phase=Lost;emit(Ended);return;}
 for(int i=0;i<N;++i)if(grid[i].kind){
  auto& s=grid[i];const auto& spell=spells[s.kind-1];
  if(s.flash>0)s.flash-=STEP;
  if(s.reload>0)s.reload-=STEP;
  if(s.reload>0)continue;
  const int range=spell.reach+s.extend*6;
  int target=-1;
  for(int j=0;j<MAX_INK;++j)if(ink[j].active&&squareDistance(i,ink[j])<=range*range&&
      (target<0||ink[j].p>ink[target].p))target=j;
  if(target<0)continue;
  s.reload=spell.delay;s.flash=150;
  auto& t=ink[target];const int cx=at(t.p,0),cy=at(t.p,1);
  sparkle(t,spell.hit+s.polish,s.kind==Mist+1?620+s.polish*160:0);
  if(s.kind==Prism+1)
   for(int j=0;j<MAX_INK;++j)if(j!=target&&ink[j].active){
    const int dx=cx-at(ink[j].p,0),dy=cy-at(ink[j].p,1);
    if(dx*dx+dy*dy<=100)sparkle(ink[j],1+s.polish,0);
   }
 }
 // Keep a short observable final sparkle; evaluate after the last visible mote.
 if(!active&&spawned==want){
  if(wave>=waves){score+=lives*4;phase=Win;if(!trial&&unlocked<stage+1)unlocked=stage+1;emit(Cleared);}
  else{money+=3+wave;phase=Build;emit(Rest);}
 }
}
int dominant(int v){if(v&Left)return Left;if(v&Right)return Right;if(v&Up)return Up;if(v&Down)return Down;return 0;}
}
extern "C" {
static bool untimedTrial;
void mt_reset(int saved,int speed,int shortMode){
 unlocked=clip(saved,0,STAGES);trial=shortMode?1:0;untimedTrial=shortMode==2;stage=0;pace=speed?1:0;
 buttons=0;repeat=0;seq=0;start();if(!trial)phase=Cover;
}
void mt_clear(){buttons=repeat=0;}
void mt_input(int mask){
 const int changed=(~buttons)&mask;const int d=dominant(changed),old=dominant(buttons);buttons=mask&63;
 if(d){action(d);repeat=-260;}else if(dominant(buttons)!=old){repeat=-260;}
 if(changed&A)action(A);
 if(changed&B)action(B);
}
void mt_pace(int value){if(phase==Cover&&!trial)pace=value?1:0;}
void mt_clock(int ms){
 if(ms<=0||phase==Cover||phase>=Win)return;
 // Trial uses wall-time (pause handled by host), full mode can slow animation without affecting rules.
 elapsed+=ms;
 if(trial&&!untimedTrial&&elapsed>=TIME){phase=Time;emit(Ended);return;}
 if(const int d=dominant(buttons)){repeat+=ms;while(repeat>=0){action(d);repeat-=125;}}
 acc+=ms*(pace?3:4);
 while(acc>=STEP*4){acc-=STEP*4;if(phase==Wave)march();}
}
int mt_read(int f){
 switch(f){
 case 0:return phase;case 1:return stage;case 2:return unlocked;case 3:return pace;
 case 4:return x;case 5:return y;case 6:return money;case 7:return lives;
 case 8:return wave;case 9:return waves;case 10:return menu;case 11:return cost(menu);
 case 12:return eligible(menu);case 13:return plants;case 14:return score;case 15:return qualified;
 case 16:return tagged;case 17:return elapsed;case 18:return seq;case 19:return event;
 case 20:return launch;case 21:return pathCount;case 22:return goalX;case 23:return goalY;
 case 24:return trial;case 25:return spent;case 26:return eligible(Sun);case 27:return eligible(Mist);
 case 28:return eligible(Prism);case 29:return eligible(Polish);case 30:return eligible(Extend);
 default:return 0;
 }
}
int mt_cell(int i,int f){
 if(i<0||i>=N)return 0;
 const auto s=grid[i];
 switch(f){case 0:return lanes[i];case 1:return s.kind;case 2:return s.polish;case 3:return s.extend;case 4:return s.flash;default:return 0;}
}
int mt_ink(int i,int f){
 if(i<0||i>=MAX_INK)return 0;
 const auto a=ink[i];
 switch(f){case 0:return a.active;case 1:return at(a.p,0);case 2:return at(a.p,1);case 3:return a.kind;
 case 4:return a.hp;case 5:return a.maxHp;case 6:return a.flash;case 7:return a.slow;default:return 0;}
}
int mt_path(int i,int axis){if(i<0||i>=pathCount)return -1;return axis==0?route[i].x:route[i].y;}
}
