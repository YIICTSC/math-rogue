// New astronomical measuring game; only the concept of held extension and release-based endpoint detection
// is inspired by NoobGeek-Ilia's Apache-2.0 Arduboy work. New numbers, layouts, state, and all graphics/audio.
#include "lens.hpp"
struct Mark { int reach,height,margin; };
struct Lesson { Mark marks[3]; int time; };
static constexpr Lesson lessons[]={
 {{{16,3,2},{28,1,2},{38,4,2}},1080},
 {{{20,0,2},{32,3,2},{23,1,1}},1170},
 {{{27,2,2},{35,4,2},{17,0,1}},1110},
 {{{36,1,2},{22,4,1},{40,2,2}},1150},
 {{{18,4,1},{34,0,2},{41,2,1}},1120},
 {{{42,3,2},{25,1,1},{31,4,1}},1200},
 {{{33,0,1},{21,2,1},{44,3,1}},1180},
 {{{43,4,1},{29,0,1},{37,3,1}},1250},
 {{{18,3,2},{32,1,2},{0,0,0}},645},
};
static_assert(sizeof(lessons)/sizeof(*lessons)==9);
struct State {int trial,stage,phase,done,ticks,height,reach,gear,armed,hold,gate,reason,serial,sound,faults,latched,wait;};
static State s;
static const Lesson& current(){return lessons[s.trial?8:s.stage];}
static int goal(){return s.trial?2:3;}
static const Mark& mark(){return current().marks[s.done<goal()?s.done:goal()-1];}
static int absdiff(int l,int r){return l<r?r-l:l-r;}
static void signal(int c){s.sound=c;++s.serial;}
static void clearHold(){s.armed=0;s.hold=0;s.reach=0;}
extern "C" void lens_begin(int stage,int trial){
 s={};s.stage=stage<0?0:stage>7?7:stage;s.trial=!!trial;
 s.height=2;s.ticks=trial==2?0:current().time;
}
extern "C" void lens_cancel(){clearHold();s.gate=1;}
extern "C" int lens_tick(int held,int edge){
 if(s.phase)return s.phase;
 if(s.ticks>0&&--s.ticks==0){clearHold();s.reason=5;signal(4);return s.phase=3;}
 const bool a=held&16;
 if(edge&32){lens_cancel();s.reason=4;return 0;}
 if(s.gate){if(a)return 0;s.gate=0;}
 if(s.wait){--s.wait;if(a)s.gate=1;return 0;}
 if(!s.armed){
  if((edge&4)&&s.height<4)++s.height;
  if((edge&8)&&s.height>0)--s.height;
  if(edge&1)s.gear=0;
  if(edge&2)s.gear=1;
 }
 if(a){
   if(!s.armed){s.armed=1;s.reason=0;s.hold=0;s.reach=0;}
   const int step=s.gear?2:(s.hold%2?0:1);
   s.reach=s.reach+step>=48?48:s.reach+step;++s.hold;
 }else if(s.armed){
   const auto m=mark();
   s.latched=s.reach;clearHold();
   if(s.height==m.height&&absdiff(s.latched,m.reach)<=m.margin){
      ++s.done;s.reason=3;s.wait=5;signal(s.done==goal()?3:2);
      if(s.done==goal())return s.phase=1;
   }else{
      ++s.faults;s.reason=s.height!=m.height?2:1;s.wait=3;signal(1);
      if(s.faults>=3)return s.phase=2;
   }
 }
 return s.phase;
}
extern "C" int lens_get(int k){
 switch(k){
 case 0:return s.phase;case 1:return s.trial;case 2:return s.stage;case 3:return goal();case 4:return s.done;
 case 5:return s.ticks;case 6:return s.height;case 7:return mark().height;case 8:return s.reach;case 9:return mark().reach;
 case 10:return mark().margin;case 11:return s.gear;case 12:return s.armed;case 13:return s.reason;case 14:return s.serial;
 case 15:return s.sound;case 16:return s.faults;case 17:return s.latched;
 case 18:return 125*s.done+(s.phase==1?s.ticks/6+24*(3-s.faults):0);case 19:return s.wait;
 default:return -1;
 }
}
