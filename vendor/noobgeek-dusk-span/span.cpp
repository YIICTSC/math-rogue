// Independently authored for Learning Rogue. Design inspiration only, see SOURCE.txt.
struct Span { int gap,width,ticks,band; };
static constexpr Span lanes[9][3]={
 {{21,18,2,2},{31,14,2,2},{22,14,2,1}},
 {{17,20,3,3},{26,19,3,2},{22,17,3,2}},
 {{23,16,3,2},{17,14,2,2},{29,18,2,2}},
 {{28,17,2,2},{38,16,2,2},{21,16,3,2}},
 {{32,16,3,2},{25,10,2,1},{33,14,2,2}},
 {{29,12,2,1},{22,10,2,1},{42,18,2,2}},
 {{44,17,2,2},{25,11,1,1},{34,18,2,2}},
 {{35,12,1,1},{41,14,2,1},{29,9,2,1}},
 {{27,10,1,1},{41,10,2,1},{51,11,2,1}}
};
static constexpr int anchor=22, head=84;
enum Phase {READY, CHARGING, SWING, WALK, DROP, WON, LOST, TIME};
static int level, trial, span, phase, remaining, length, held, age, pos, drop, outcome, marks, score, streak, signal, sound, prev;
static const Span &course(){return lanes[trial?0:level+1][span];}
static void event(int effect){++signal;sound=effect;}
static void reset_span(){phase=READY;length=held=age=drop=outcome=0;pos=anchor-2;}
extern "C" int span_begin(int route,int short_mode){
 level=route<0?0:route>7?7:route;trial=short_mode!=0;
 span=marks=score=streak=signal=sound=prev=0;remaining=short_mode==1?600:0;
 reset_span();return level;
}
extern "C" void span_cancel(){if(phase==CHARGING){reset_span();prev=0;}}
extern "C" int span_tick(int buttons){
 const bool b=(buttons&32)!=0;
 const bool fresh=b&&!prev;
 prev=b;
 if(phase>=WON)return phase;
 if(remaining>0&&--remaining==0){phase=TIME;return phase;}
 const Span &s=course();
 switch(phase){
  case READY:
   if(!fresh)break;
   phase=CHARGING;length=1;held=0;event(1);
   break;
  case CHARGING:
   if(!b){phase=SWING;age=0;event(2);}
   else if(++held%s.ticks==0&&length<head){length++;}
   break;
  case SWING:
   if(++age==13){
    outcome=length<s.gap?-1:length>=s.gap+s.width?1:0;
    phase=WALK;age=0;
   }
   break;
  case WALK: {
   if(++age%2)break;
   const int right=anchor+length;
   const int landing=anchor+s.gap+s.width/2;
   const int goal=outcome?right:landing;
   pos+=3;
   if(pos<goal)break;
   pos=goal;
   if(outcome){streak=0;phase=DROP;age=0;event(4);break;}
   const int offset=right-landing;
   bool center=offset>=-s.band&&offset<=s.band;
   if(center){++marks;++streak;score+=140+(streak>1?20*(streak-1):0);}
   else{streak=0;score+=90;}
   event(center?5:3);
   if(span+1==(trial?2:3)){phase=WON;event(6);}
   else{++span;reset_span();}
   break;
  }
  case DROP:
   ++age;drop=(age*age)/8;
   if(age==19){phase=LOST;event(7);}
   break;
  default:break;
 }
 return phase;
}
extern "C" int span_get(int i){
 const Span &s=course();
 switch(i){
  case 0:return level;case 1:return span;case 2:return phase;case 3:return remaining;
  case 4:return s.gap;case 5:return s.width;case 6:return s.ticks;case 7:return s.band;
  case 8:return length;case 9:return pos;case 10:return drop;case 11:return outcome;
  case 12:return marks;case 13:return score;case 14:return signal;case 15:return sound;
  case 16:return age;case 17:return streak;case 18:return trial;default:return 0;
 }
}
