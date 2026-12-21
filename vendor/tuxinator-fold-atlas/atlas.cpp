// Independent Fold Atlas rules; no original RPG implementation is compiled.
#if defined(__wasm__)
extern "C" void* memset(void* out,int value,decltype(sizeof(0)) count){
 auto* ptr=static_cast<volatile unsigned char*>(out);
 while(count--) *ptr++=static_cast<unsigned char>(value);
 return out;
}
#endif
namespace {
constexpr int L=1,R=2,U=4,D=8,A=16,B=32;
struct Map {int home,count;unsigned char edges[12];};
constexpr Map maps[9]={
 {0,6,{1,4,18,38,69,86}}, // Sunlit Courtyard
 {0,8,{1,4,18,38,72,86,89,137}}, // Windward Lane
 {1,8,{18,21,38,69,72,86,89,137}}, // Twin Hills
 {1,10,{18,21,35,55,69,72,86,89,103,137}}, // Cloud Crossing
 {0,12,{1,4,21,35,38,55,72,86,103,106,137,154}}, // Bluefold Walk
 {1,10,{18,21,35,55,69,72,103,106,137,154}}, // Dawn Ridge
 {0,12,{1,4,18,35,55,72,86,89,106,123,137,171}}, // Starfold Plaza
 {0,12,{1,4,21,35,38,55,69,86,89,103,106,154}}, // Patchwork Kingdom
 {0,4,{1,4,21,69}}, // Practice Square
};
struct State{int phase,t,room,from,used,need,chart,wrong,stage,serial,event,cross,home,points,left,age;};
State s;
void cue(int event){s.event=event;++s.serial;}
int direction(int from,int to){const int d=to-from;return d==1?R:d==-1?L:d==4?D:d==-4?U:0;}
void edge(int dir){
 const auto& map=maps[s.stage];
 for(int i=0;i<map.count;++i){
  const int a=map.edges[i]>>4,b=map.edges[i]&15;
  const int next=s.room==a?b:s.room==b?a:-1;
  if(next<0||direction(s.room,next)!=dir)continue;
  s.from=s.room;s.room=next;s.age=0;
  if(s.used&(1<<i)){s.phase=2;++s.wrong;cue(4);return;}
  s.used|=1<<i;++s.cross;cue(2);return;
 }
 ++s.wrong;cue(1);
}
}
extern "C" {
void fold_begin(int stage,int trial,int host){
 const int level=trial?8:(stage<0?0:stage>7?7:stage);
 const auto& map=maps[level];const int start=map.home;
 s={0,0,start,start,0,(1<<map.count)-1,0,0,level,0,0,0,start,0,host&&trial?-1:(trial?360:30*65),7};
}
int fold_tick(unsigned mask,unsigned down){
 (void)mask;
 if(s.phase)return 0;
 ++s.t;
 if(s.left>0&&--s.left==0){s.phase=3;cue(7);return 3;}
 if(s.age<7)++s.age;
 if(down&B){s.chart^=1;cue(8);return 0;}
 if(s.chart)return 0;
 const int dirs=down&15;
 if(dirs){
  if(dirs==L||dirs==R||dirs==U||dirs==D)edge(dirs);
  else {++s.wrong;cue(1);}
  return s.phase;
 }
 if(down&A){
  if(s.room==s.home&&s.used==s.need){
   s.phase=1;s.points=200+maps[s.stage].count*15;cue(6);return 1;
  }else cue(s.room==s.home?3:5);
 }
 return 0;
}
int fold_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.t;case 2:return s.room;case 3:return s.from;case 4:return s.used;
 case 5:return s.need;case 6:return s.chart;case 7:return s.wrong;case 8:return s.stage;case 9:return s.serial;
 case 10:return s.event;case 11:return s.cross;case 12:return s.home;case 13:return s.points;case 14:return s.left;case 15:return s.age;
 default:return 0;
 }
}
}
