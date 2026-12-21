/* Mosslight Breath Survey, an original authored cabinet.
 * Abstract gradual pending recovery and periodic decay credited to Glove,
 * Copyright (c) 2016 fuopy, MIT (see public arcade COPYING.txt).
 * No upstream source, art, corridor maps, hardware, or audio compiled here.
 */
namespace {
constexpr int A=16, B=32, CAP=28;
constexpr char fields[9][19]={"##.m.ES~1~2~m#..3#","mS.###~#1~mE...~2.","E~2.m###~#1.#m~~S.","##1~mS..~~##E3.m2.","m~1~m#S.#~2E.3m..#",".2..mEm~##~3S.1~~.","E.3~m#~#.~#12m~.mS","S.m1~###~#2mE3m~~~",".m.###S~1~2E###m##"};
constexpr int spawn[9]={6,1,16,5,6,12,17,0,6};
constexpr int goal[9]={5,11,0,12,11,5,0,12,11};
constexpr int required[9]={7,3,3,7,7,7,7,7,3};
int state[21];
enum Field { PHASE,T,AT,FROM,AIR,RESERVE,VENTS,FIND,STAGE,SERIAL,EVENT,FLOW,GOAL,SCORE,LEFT,AGE,WET,NEED,STAMP,ORIGIN,LOSS };
int limit(int a,int b){return a<b?a:b;}
char tile(int i){return fields[state[STAGE]][i];}
void notice(int code){state[EVENT]=code;++state[SERIAL];}
}
extern "C" void moss_begin(int stage,int trial,int host){
 for(int &value:state)value=0;
 int n=trial?8:(stage>=0&&stage<8?stage:0);
 state[STAGE]=n;state[AT]=state[FROM]=spawn[n];
 state[AIR]=20;state[GOAL]=goal[n];state[NEED]=required[n];
 state[AGE]=7;state[ORIGIN]=-1;state[LEFT]=trial?(host?-1:360):1500;
}
extern "C" int moss_tick(int /* held */,int pressed){
 if(state[PHASE])return 0;
 const int t=++state[T];
 if(state[LEFT]>0&&!--state[LEFT]){notice(7);return state[PHASE]=3;}
 state[AGE]=limit(7,state[AGE]+1);
 if(state[RESERVE]&&t%3==0){
  const int add=limit(2,CAP-state[AIR]);
  state[RESERVE]-=2;state[AIR]+=add;
  if(add&&state[AT]!=state[ORIGIN])state[FLOW]=limit(state[FLOW]+1,31);
 }
 const int dir=pressed&15;
 if(dir){
  int x=state[AT]%6,y=state[AT]/6;
  switch(dir){case 1:x--;break;case 2:x++;break;case 4:y--;break;case 8:y++;break;default:x=-1;}
  if(x<0||x>=6||y<0||y>=3||tile(y*6+x)=='#')notice(2);
  else{
   state[FROM]=state[AT];state[AT]=y*6+x;state[AGE]=0;
   const char n=tile(state[AT]);state[WET]=n=='~'||(n>='1'&&n<='3');
   if(state[WET])state[AIR]-=n=='~'?5:3;
  }
 }
 if(t%(state[WET]?6:24)==0)state[AIR]--;
 if(state[AIR]<=0){state[AIR]=0;state[LOSS]=1;notice(6);return state[PHASE]=2;}
 if(dir)return 0;
 const char n=tile(state[AT]);const int here=1<<state[AT];
 if(pressed&B){
  if(n=='m'&&!(state[VENTS]&here)){
   state[VENTS]|=here;state[RESERVE]=limit(30,state[RESERVE]+26);
   state[ORIGIN]=state[AT];notice(3);
  }else notice(2);
  return 0;
 }
 if(!(pressed&A))return 0;
 if(n>='1'&&n<='3'){
  const int flag=1<<(n-'1');
  if(state[FIND]&flag)notice(2);
  else if(state[AIR]<8)notice(5);
  else{state[FIND]|=flag;++state[STAMP];state[AIR]-=5;notice(4);}
  return 0;
 }
 if(n=='E'&&state[FIND]==state[NEED]&&state[FLOW]>=2){
  state[SCORE]=220+45*state[STAMP]+3*state[AIR]+state[FLOW];
  notice(8);return state[PHASE]=1;
 }
 notice(n=='E'?5:2);return 0;
}
extern "C" int moss_get(int field){return field>=0&&field<21?state[field]:0;}
