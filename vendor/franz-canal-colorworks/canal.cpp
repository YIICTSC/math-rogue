// Scope: Gary Franz, Flood Fill (MIT): one recolor, orthogonally linked region.
// Authored Canal Colorworks maps, a port gauge, discovery, UI/audio and saves.
#include <stdint.h>
namespace {
constexpr int W=7,H=5,N=W*H,FULL=8,TRIAL=8,DEADLINE=660;
struct Room {const char* map;int intake,budget;};
constexpr Room rooms[]={
 {"S110#330112233001#2330112233000#233",19,6},
 {"2221#332111#3021S1130##003300002330",5,7},
 {"S120133#120#3332111303#220303002230",23,8},
 {"33300213#1##21301S121320#1203200120",13,8},
 {"223#3302#3121023112202S130#02330000",12,8},
 {"0312233011#332S20#22211302211#30010",6,8},
 {"1311332221#203031#233030###3S022223",4,9},
 {"232033S2333#01212##312##32122013301",3,10},
 {"S111#3300121#3##22223001#2330112233",19,6}
};
constexpr uint64_t bit(int i){return uint64_t(1)<<i;}
struct State {
 int room,shortGame,phase,tick,time,used,chosen,dye,port,hits,goal,source,event,note;
 int prevDye;bool canUndo;uint64_t active,prior;
};
State st;
inline const Room& room(){return rooms[st.room];}
inline char kind(int i){return room().map[i];}
int pattern(int i){const char c=kind(i);return c=='#'?-1:c=='S'?0:c-'0';}
int count(uint64_t n){int q=0;while(n){n&=n-1;++q;}return q;}
// Breadth-first expansion using the authored board's fixed patterns and 64-bit region.
// No source stack, map generation, tiles, fonts, or code are copied.
uint64_t extend(uint64_t s,int dye){
 int path[N],tail=0;
 for(int at=0;at<N;++at)if(s&bit(at))path[tail++]=at;
 for(int walk=0;walk<tail;++walk){
  const int i=path[walk];
  const int near[]={i%W?i-1:-1,i%W<W-1?i+1:-1,i>=W?i-W:-1,i<N-W?i+W:-1};
  for(int a:near)if(a>=0&&!(s&bit(a))&&pattern(a)==dye){s|=bit(a);path[tail++]=a;}
 }
 return s;
}
void ring(int n){++st.event;st.note=n;}
int score(){return st.phase==1?300+(room().budget-st.used)*25:0;}
}
extern "C" {
int canal_begin(int level,int shortGame){
 st.room=shortGame?TRIAL:level>=0&&level<FULL?level:0;
 st.shortGame=shortGame?1:0;st.phase=st.tick=st.used=st.chosen=st.dye=st.event=st.note=0;
 st.time=st.shortGame?DEADLINE:0;st.source=st.goal=0;st.port=0;st.canUndo=false;
 for(int i=0;i<N;++i){if(kind(i)!='#')++st.goal;if(kind(i)=='S')st.source=i;}
 st.active=extend(bit(st.source),0);st.hits=count(st.active);return st.room;
}
int canal_tick(int key){
 if(st.phase)return st.phase;
 ++st.tick;
 if(st.shortGame&&--st.time<=0){st.time=0;st.phase=2;ring(6);return st.phase;}
 if(key==1||key==4){st.chosen=(st.chosen+3)&3;return 0;}
 if(key==2||key==8){st.chosen=(st.chosen+1)&3;return 0;}
 if(key==32&&st.canUndo){
  st.active=st.prior;st.dye=st.prevDye;st.canUndo=false;st.hits=count(st.active);ring(5);return 0;
 }
 if(key!=16||st.chosen==st.dye)return 0;
 st.prevDye=st.dye;st.prior=st.active;st.canUndo=true;st.dye=st.chosen;++st.used;
 const int last=st.hits;st.active=extend(st.active,st.dye);st.hits=count(st.active);
 if(!st.port&&(st.active&bit(room().intake))){st.port=1;ring(3);}
 else ring(st.hits>last?2:1);
 if(st.hits==st.goal){st.phase=1;ring(4);}
 else if(st.used==room().budget){st.phase=3;ring(6);}
 return st.phase;
}
int canal_get(int k){
 switch(k){case 0:return st.phase;case 1:return st.tick;case 2:return st.time;case 3:return st.chosen;
 case 4:return st.dye;case 5:return st.used;case 6:return room().budget;case 7:return st.hits;case 8:return st.goal;
 case 9:return room().intake;case 10:return st.source;case 11:return st.port;case 12:return st.event;case 13:return st.note;
 case 14:return score();case 15:return st.canUndo?1:0;default:return -1;}
}
int canal_tile(int i){
 if(i<0||i>=N)return -1;
 const auto p=pattern(i);
 return p<0?-1:(st.active&bit(i))?st.dye+4:p;
}
}
