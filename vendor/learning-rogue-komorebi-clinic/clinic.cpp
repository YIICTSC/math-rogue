// Original Learning Rogue deterministic, 30 Hz clinic simulator. See public/arcade/komorebi-clinic/SOURCE.txt.
namespace clinic {
constexpr int LEFT=1, RIGHT=2, UP=4, DOWN=8, A=16, B=32, MENU=64;
constexpr int X0=7, XMAX=116, HALL=118, SERVICE=12;
enum Signal {NONE=0, PICK=1, STARTED=2, HELPED=4, MIXUP=5, OUT=6, REFILL=7, WIN=8, LOSS=9, TIME=10, PAUSE=11};
enum GuestStatus {WAIT, WALK, REST};
struct Guest {int seat, x, need, status, pace;};
struct Room {int n, needs[4], seats[4];};
constexpr Room rooms[]={
 {2,{0,1,0,0},{39,84,0,0}}, // short, distinct supplies
 {3,{0,2,0,0},{31,63,96,0}},
 {3,{1,0,2,0},{35,59,87,0}},
 {4,{2,1,2,0},{25,44,65,91}},
 {3,{0,1,1,0},{34,55,91,0}},
 {4,{2,0,1,2},{30,50,79,96}},
 {4,{1,1,0,2},{28,48,72,94}},
 {4,{0,2,2,1},{29,54,73,94}},
 {4,{2,0,2,0},{32,51,78,96}}
};
struct State {
 int room,n,x,kit,stock[3], refills, age,left, pause, phase, mistakes, active, progress,
     served, walked, score, locked, problem, cue, cueTo;
 Guest guest[4];
};
State s;
int clamp(int v,int lo,int hi){return v<lo?lo:v>hi?hi:v;}
int abs(int n){return n<0?-n:n;}
int emit(int cue){s.cue=cue;s.cueTo=s.age+24;return cue;}
int nearest(){int best=-1,d=5;for(int i=0;i<s.n;++i){if(s.guest[i].status!=WAIT)continue;
 const int dist=abs(s.x-s.guest[i].seat);if(dist<d){best=i;d=dist;}}return best;}
}
extern "C" {
void clinic_begin(int room,int time){
 using namespace clinic; s.room=clamp(room,0,8);const Room& r=rooms[s.room];
 s.n=r.n;s.x=X0;s.kit=0;s.refills=s.room?2:1;
 s.stock[0]=s.stock[1]=s.stock[2]=1;
 s.age=s.pause=s.phase=s.mistakes=s.progress=s.served=s.walked=s.score=s.locked=s.problem=s.cue=s.cueTo=0;
 s.active=-1;s.left=time>0?time:-1;
 for(int i=0;i<4;++i)s.guest[i]={r.seats[i],r.seats[i],r.needs[i],WAIT,(i%2)+2};
}
void clinic_end(){using namespace clinic;if(!s.phase){s.phase=2;s.progress=0;emit(TIME);}}
int clinic_step(int held,int edge){
 using namespace clinic;if(s.phase)return NONE;
 if(edge&MENU){s.pause^=1;s.active=-1;s.progress=0;s.locked=1;return emit(PAUSE);}
 if(s.pause)return NONE;
 ++s.age;if(s.left>0&&!--s.left){clinic_end();return TIME;}
 if(s.cue&&s.age>=s.cueTo)s.cue=0;
 for(int i=0;i<s.n;++i){
  Guest& g=s.guest[i];if(g.status!=WALK)continue;
  g.x=clamp(g.x+g.pace,g.seat,HALL);
  if(g.x==HALL){g.status=REST;++s.walked;}}
 if(s.walked==s.n){s.phase=1;s.score=s.n*160+(3-s.mistakes)*35+s.refills*20;return emit(WIN);}
 const int walk=(held|edge)&(LEFT|RIGHT);
 const bool movement=walk==LEFT||walk==RIGHT;
 if(movement)s.x=clamp(s.x+(walk==RIGHT?2:-2),X0,XMAX);
 if((edge&(UP|DOWN))==UP){s.kit=(s.kit+2)%3;s.active=-1;s.progress=0;emit(PICK);}
 if((edge&(UP|DOWN))==DOWN){s.kit=(s.kit+1)%3;s.active=-1;s.progress=0;emit(PICK);}
 if(edge&B){
  if(s.x<=X0+5&&s.refills>0) {
   if(s.stock[0]<2||s.stock[1]<2||s.stock[2]<2){--s.refills;s.stock[0]=s.stock[1]=s.stock[2]=2;return emit(REFILL);}
  }else{s.problem=s.x>X0+5?3:4;return emit(OUT);}
 }
 if(!(held&A)){
  s.active=-1;s.progress=0;s.locked=0;
  return edge&(UP|DOWN)?PICK:NONE;
 }
 const int who=nearest();
 if(who<0||movement||s.locked){s.progress=0;s.active=-1;return NONE;}
 if(s.active!=who){s.active=who;s.progress=0;}
 if(++s.progress<SERVICE)return s.progress==1?emit(STARTED):NONE;
 s.progress=0;s.locked=1;
 if(!s.stock[s.kit]){s.problem=1;return emit(OUT);}
 --s.stock[s.kit];
 Guest& g=s.guest[who];
 if(g.need!=s.kit){s.problem=2;if(++s.mistakes>=3){s.phase=3;return emit(LOSS);}return emit(MIXUP);}
 ++s.served;g.status=WALK;return emit(HELPED);
}
int clinic_get(int i){
 using namespace clinic;
 switch(i){case 0:return s.phase;case 1:return s.age;case 2:return s.left;case 3:return s.x;
 case 4:return s.kit;case 5:return s.stock[0];case 6:return s.stock[1];case 7:return s.stock[2];
 case 8:return s.refills;case 9:return s.mistakes;case 10:return s.progress;case 11:return s.active;
 case 12:return nearest();case 13:return s.served;case 14:return s.walked;case 15:return s.n;
 case 16:return s.score;case 17:return s.pause;case 18:return s.cue;case 19:return s.problem;}
 if(i>=20&&i<36){
  const Guest& g=s.guest[(i-20)/4];
  switch((i-20)%4){case 0:return g.seat;case 1:return g.x;case 2:return g.need;case 3:return g.status;}
 }
 return 0;
}
}
