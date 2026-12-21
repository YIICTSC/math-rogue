// Threshold, exact debit, and advancement concept adapted from a narrow, MIT-licensed Star Honor scope.
// New implementation and all graph data written for this cabinet.
#include "lantern.hpp"
struct Circuit { int seed,sun,g0,g1,g2,start,ticks; };
static constexpr Circuit circuits[] = {
  {0,10,4,5,3,7,1230},
  {1,34,3,5,6,8,1450},
  {2,12,1,5,6,8,1430},
  {3,18,2,3,6,8,1460},
  {4,68,1,3,5,8,1440},
  {5,24,2,5,6,8,1450},
  {6,72,4,2,5,9,1420},
  {7,40,1,2,6,8,1450},
  {8,18,2,3,6,6,735},
};
static_assert(sizeof(circuits)/sizeof(*circuits)==9);
struct Run { int phase,trial,room,node,choice,energy,time,done,solar,seq,sfx,last,turns; };
static Run s{};
static const Circuit& route(){return circuits[s.trial?8:s.room];}
static int gate(int n){const auto& r=route();return n==0?r.g0:n==1?r.g1:r.g2;}
static int goal(){return s.trial?2:3;}
static int price(int n){return 2+(route().seed+n)%2;}
static int target(int i){
 const int delta=i==0?1:i==1?6:2+(route().seed+s.node)%3;
 return (s.node+delta)%7;
}
static int cost(int i){return i==2?2+(route().seed+s.node)%2:1+(route().seed+s.node+i)%2;}
static int pop(int b){return (b&1)+((b>>1)&1)+((b>>2)&1);}
static int available(){for(int i=0;i<goal();++i)if(gate(i)==s.node&&!(s.done&(1<<i)))return i;return -1;}
static void emit(int e){s.sfx=e;++s.seq;}
extern "C" void lantern_begin(int room,int trial){
 s.phase=0;s.node=0;s.choice=0;s.done=0;s.solar=0;
 s.seq=0;s.sfx=0;s.last=0;s.turns=0;
 s.room=room<0?0:room>7?7:room;
 s.trial=trial!=0;s.energy=route().start;s.time=trial==2?0:route().ticks;
}
extern "C" int lantern_tick(int bits){
 if(s.phase)return s.phase;
 if(s.time>0&&--s.time==0){s.time=0;emit(5);return s.phase=3;}
 if(bits&1)s.choice=(s.choice+2)%3;
 else if(bits&2)s.choice=(s.choice+1)%3;
 else if(bits&4)s.choice=0;
 else if(bits&8)s.choice=2;
 int i=available();
 if(bits&16){
  int c=cost(s.choice);
  if(s.energy<c){s.last=2;emit(4);}
  else{
   s.node=target(s.choice);s.energy-=c;s.choice=0;++s.turns;s.last=0;
   const int mask=1<<s.node;
   if((route().sun&mask)&&!(s.solar&mask)){
    s.solar|=mask;s.energy+=5;if(s.energy>12)s.energy=12;s.last=1;emit(2);
   }else emit(1);
  }
 }else if(bits&32){
  if(i<0){s.last=3;emit(4);}
  else if(s.energy<price(i)){s.last=2;emit(4);}
  else{
   s.energy-=price(i);s.done|=1<<i;s.last=4;emit(3);
   if(pop(s.done)==goal()){emit(6);return s.phase=1;}
  }
 }
 return s.phase;
}
extern "C" int lantern_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.room;case 3:return s.node;
 case 4:return s.choice;case 5:return s.energy;case 6:return s.time;case 7:return s.done;
 case 8:return s.solar;case 9:return s.seq;case 10:return s.sfx;case 11:return s.last;
 case 12:return 130*pop(s.done)+(s.phase==1?s.time/6+s.energy*10:0);
 case 13:return goal();case 14:return route().sun;case 15:return s.turns;case 16:return route().seed;
 case 17:return gate(0);case 18:return gate(1);case 19:return gate(2);
 case 20:return target(0);case 21:return target(1);case 22:return target(2);
 case 23:return cost(0);case 24:return cost(1);case 25:return cost(2);
 case 26:return available();case 27:return available()==-1?0:price(available());
 case 28:return price(0);case 29:return price(1);case 30:return price(2);
 default:return -1;
 }
}
