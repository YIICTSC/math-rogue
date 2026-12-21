// Original day-end animal care game. All rules below are authored for Learning Rogue.
namespace {
enum {PLAY=1,WIN=2,MISS=3,TIME=4,L=1,R=2,U=4,D=8,GUIDE=16,RECALL=32};
struct Plan { int left,right,atLeft,atRight; };
struct Court { int count,window; Plan data[4]; };
constexpr Court cards[]={
 {2,15, {{0,2,42,65},{1,0,67,45}}},
 {2,15, {{2,1,45,66},{0,2,68,48}}},
 {3,14, {{2,0,39,57},{1,2,66,47},{0,1,42,67}}},
 {3,14, {{1,0,57,45},{2,2,44,62},{0,2,62,42}}},
 {3,13, {{2,1,43,53},{0,2,59,45},{1,0,50,61}}},
 {3,13, {{1,2,58,44},{2,0,47,57},{0,1,61,50}}},
 {4,12, {{2,1,41,53},{0,2,56,43},{2,0,53,62},{1,2,51,44}}},
 {4,12, {{0,2,57,47},{2,1,42,51},{0,1,50,61},{2,0,56,45}}},
 {1,15, {{0,2,42,66}}},
};
struct Session{
 int phase,route,trial,host,wave,age,ticks,side,keeper[2],due[2],perch[2],served,recall,miss,serial,event,score,points,actions,rejected;
} g;
int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
const Court& court(){return cards[g.route];}
void sound(int event){g.event=event;++g.serial;}
int limit(){return g.trial?255:1320;}
void flight(){
 const auto& w=court().data[g.wave];
 g.age=0;g.due[0]=w.atLeft;g.due[1]=w.atRight;g.perch[0]=w.left;g.perch[1]=w.right;
 g.served=0;g.recall=-1;g.points=0;
}
}
extern "C" void aviary_begin(int route,int trial,int host){
 g.route=trial?8:clamp(route,0,7);g.trial=trial!=0;g.host=host!=0;g.phase=PLAY;
 g.wave=g.ticks=g.side=g.miss=g.serial=g.event=g.score=g.actions=g.rejected=0;
 g.keeper[0]=g.keeper[1]=1;flight();
}
extern "C" int aviary_tick(int edge){
 if(g.phase!=PLAY)return g.phase;
 if(!g.host&&++g.ticks>=limit()){g.phase=TIME;sound(5);return g.phase;}
 if(g.host&&g.ticks<360000)++g.ticks;
 ++g.age;
 if((edge&3)==L)g.side=0;
 else if((edge&3)==R)g.side=1;
 if((edge&12)==U)g.keeper[g.side]=clamp(g.keeper[g.side]-1,0,2);
 else if((edge&12)==D)g.keeper[g.side]=clamp(g.keeper[g.side]+1,0,2);
 const int b=1<<g.side, at=g.due[g.side], band=court().window;
 if((edge&48)==RECALL&&g.recall<0&&!(g.served&b)&&g.age>=at-18&&g.age<at+band){
   g.due[g.side]+=26;g.recall=g.side;sound(6);
 }
 if((edge&48)==GUIDE&&!(g.served&b)){
   ++g.actions;
   if(g.age>=at&&g.age<at+band&&g.keeper[g.side]==g.perch[g.side]){
    g.served|=b;g.points+=g.age<at+5?120:100;sound(1);
   }else{++g.rejected;sound(4);}
 }
 if(g.served==3){
   g.score+=g.points;
   if(g.wave+1==court().count){g.phase=WIN;sound(3);}
   else{++g.wave;flight();sound(2);}
   return g.phase;
 }
 const int later=g.due[0]>g.due[1]?g.due[0]:g.due[1];
 if(g.age>later+band+20){
   if(++g.miss>=3){g.phase=MISS;sound(5);}
   else{flight();sound(5);}
 }
 return g.phase;
}
extern "C" int aviary_get(int n){
 switch(n){
  case 0:return g.phase;case 1:return g.route;case 2:return g.side;case 3:return g.keeper[0];case 4:return g.keeper[1];
  case 5:return g.served;case 6:return court().count;case 7:return g.miss;case 8:return g.serial;case 9:return g.event;
  case 10:return g.score;case 11:return g.host?-1:limit()-g.ticks;case 12:return g.wave;case 13:return g.perch[0];
  case 14:return g.perch[1];case 15:return g.due[0];case 16:return g.due[1];case 17:return g.age;
  case 18:return g.recall;case 19:return court().window;case 20:return g.actions;case 21:return g.ticks;
  case 22:return g.rejected;default:return 0;
 }
}
