// Independent learning-orchard implementation. Only BananaReaper README's ripe/early-pick rule facts were consulted.
namespace {
constexpr int N=6,COLS=3,ROWS=2;
struct Fruit{int phase,timer,span,serial,kind;};
Fruit plot[N];
int status,stage,trial,variant,age,cursor,score,ripe,early,missed,combo,target,mistakeLimit,actions,prev,inspect,feedback,lastKind,bestCombo,count,goal,moves,repeat,lastPlot;
unsigned prng;
unsigned next(){prng^=prng<<13;prng^=prng>>17;prng^=prng<<5;return prng;}
int random(int n){return static_cast<int>(next()%static_cast<unsigned>(n));}
int window(){return trial?232:252-stage*15;}
int bound(int n,int a,int b){return n<a?a:n>b?b:n;}
void state(Fruit& f,int phase,int timer){f.phase=phase;f.timer=timer;f.span=timer;}
void recover(Fruit& f){++f.serial;f.kind=random(2);state(f,0,75+random(46));}
void grow(Fruit& f){state(f,1,(trial?74:88)+stage*4+random(95));}
void advance(Fruit& f){
 if(--f.timer>0)return;
 if(f.phase==0)grow(f);
 else if(f.phase==1)state(f,2,window()+random(28));
 else if(f.phase==2)state(f,3,64);
 else {++missed;combo=0;recover(f);}
}
void pick(){
 Fruit& f=plot[cursor];++actions;lastPlot=cursor;
 if(f.phase==0){lastKind=0;feedback=46;return;}
 if(f.phase==1){
  score-=2;++early;combo=0;lastKind=-1;feedback=78;recover(f);
  if(early>=mistakeLimit)status=2;
  return;
 }
 if(f.phase==3){++missed;combo=0;lastKind=-2;feedback=60;recover(f);return;}
 score+=3;++ripe;++combo;if(combo>bestCombo)bestCombo=combo;lastKind=1;feedback=70;recover(f);
 if(score>=target&&ripe>=goal)status=1;
}
bool shift(int direction){
 int col=cursor%COLS,row=cursor/COLS;
 if(direction==1)col=(col+COLS-1)%COLS;
 else if(direction==2)col=(col+1)%COLS;
 else if(direction==4)row=(row+ROWS-1)%ROWS;
 else if(direction==8)row=(row+1)%ROWS;
 else return false;
 int at=row*COLS+col;if(at==cursor)return false;cursor=at;++moves;++actions;return true;
}
}
extern "C" void reaper_begin(int isTrial,int difficulty,int seed){
 trial=isTrial!=0;stage=trial?0:bound(difficulty,0,7);variant=((seed%8)+8)%8;
 status=age=score=ripe=early=missed=combo=actions=prev=inspect=feedback=lastKind=bestCombo=moves=repeat=0;lastPlot=-1;count=N;
 cursor=(variant*5+stage)%N;target=trial?15:18+stage*3;goal=trial?5:6+stage;mistakeLimit=3;
 prng=0x5feaa321u^(static_cast<unsigned>(variant+1)*0x9e3779b9u)^(static_cast<unsigned>(stage+1)*0x27d4eb2du);if(!prng)prng=1;
 for(int i=0;i<N;i++){Fruit &f=plot[i];f={0,1,1,0,random(2)};int phase=(i+variant+stage)%N;
  if(phase==0||phase==3)state(f,2,window()-(phase==3?52:0));
  else state(f,1,40+phase*27+random(31));
 }
}
extern "C" int reaper_tick(int bits,int expired){
 if(status)return status;
 if(expired){status=3;return status;}
 int keys=bits&63,edge=keys&~prev;int directional=keys&15,old=prev&15;prev=keys;
 if(age<2147483646)++age;
 if(feedback>0)--feedback;
 if(directional==1||directional==2||directional==4||directional==8){
  if(directional!=old){repeat=15;shift(directional);}
  else if(--repeat<=0){repeat=9;shift(directional);}
 }else repeat=0;
 if(edge&32){inspect=1-inspect;++actions;}
 if(edge&16)pick();
 if(status)return status;
 for(int i=0;i<count;i++)advance(plot[i]);
 return status;
}
extern "C" int reaper_get(int i){
 switch(i){
 case 0:return status;case 1:return stage;case 2:return trial;case 3:return variant;case 4:return age;case 5:return cursor;
 case 6:return score;case 7:return ripe;case 8:return early;case 9:return missed;case 10:return combo;case 11:return target;
 case 12:return mistakeLimit;case 13:return actions;case 14:return prev;case 15:return inspect;case 16:return feedback;case 17:return lastKind;
 case 18:return bestCombo;case 19:return count;case 20:return goal;case 21:return moves;case 22:return repeat;case 23:return lastPlot;
 }
 if(i>=24&&i<24+N*5){const Fruit& f=plot[(i-24)/5];switch((i-24)%5){case 0:return f.phase;case 1:return f.timer;case 2:return f.span;case 3:return f.serial;default:return f.kind;}}
 return -1;
}
