// Cribbage BSD-3 rules reference only: a whole running total can mark 15 or 31.
// No upstream cards, source implementation, other scoring rules, levels, graphics or sound.
namespace {
constexpr int FULL=8,TRIAL=8,TRIAL_CLOCK=600,LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int goals[]{15,31};
struct Table {int base[2],max[2],count;int cards[8];};
constexpr Table tables[]{
 {{3,5},{2,3},6,{8,9,4,7,10,6,0,0}},
 {{1,4},{2,3},7,{5,7,9,3,8,6,12,0}},
 {{0,2},{3,3},8,{4,8,6,3,12,5,9,7}},
 {{2,6},{3,3},8,{10,3,7,5,4,8,6,12}},
 {{0,0},{3,4},8,{9,2,4,7,8,6,5,12}},
 {{4,7},{3,4},8,{1,9,7,6,3,8,5,4}},
 {{6,11},{2,3},8,{5,7,3,2,4,6,10,8}},
 {{2,3},{4,4},8,{8,6,4,3,10,2,7,1}},
 {{0,0},{2,3},6,{9,7,12,8,10,6,0,0}}
};
struct State {int table,trial,phase,tick,time,cursor,bay,placed,used,undo,mark,last,lastBay,amp,event,note,result,sum[2],slots[2];};
State s;
const Table& t(){return tables[s.table];}
bool taken(int i){return bool(s.used&(1<<i));}
int seals(){return (s.sum[0]==goals[0]?1:0)|(s.sum[1]==goals[1]?2:0);}
bool anyFit(){
 for(int lane=0;lane<2;++lane)if(s.sum[lane]<goals[lane]&&s.slots[lane]<t().max[lane])
  for(int k=0;k<t().count;++k)if(!taken(k)&&s.sum[lane]+t().cards[k]<=goals[lane])return true;
 return false;
}
void sound(int note){s.note=note;++s.event;}
void out(int phase){s.phase=phase;sound(6);}
int best(){return s.phase==1?300+30*(t().count-s.placed)+(s.undo?15:0):0;}
void focusFree(int step){
 if(!s.placed||s.placed<t().count)
  for(int count=0;count<t().count;++count){s.cursor=(s.cursor+t().count+step)%t().count;if(!taken(s.cursor))return;}
}
}
extern "C" {
int ledger_begin(int stage,int trial){
 s.table=trial?TRIAL:stage>=0&&stage<FULL?stage:0;s.trial=trial?1:0;
 s.phase=s.tick=s.cursor=s.bay=s.placed=s.used=s.mark=s.event=s.note=s.result=s.amp=0;s.undo=1;s.last=-1;s.lastBay=0;
 s.time=trial==1?TRIAL_CLOCK:0;
 for(int i=0;i<2;i++){s.sum[i]=t().base[i];s.slots[i]=0;}return s.table;
}
int ledger_tick(int input){
 if(s.phase)return s.phase;
 ++s.tick;if(s.time>0&&--s.time==0){s.time=0;out(2);return s.phase;}
 if(input==LEFT||input==RIGHT){focusFree(input==LEFT?-1:1);return 0;}
 if(input==UP||input==DOWN){s.bay=input==UP?0:1;return 0;}
 if(input==B&&s.undo&&s.last>=0){
  s.used&=~(1<<s.last);--s.placed;s.sum[s.lastBay]-=t().cards[s.last];--s.slots[s.lastBay];
  s.bay=s.lastBay;s.cursor=s.last;s.last=-1;s.undo=0;s.result=4;sound(5);return 0;
 }
 if(input!=A)return 0;
 const int i=s.bay,value=t().cards[s.cursor];
 if(taken(s.cursor)||s.sum[i]==goals[i]||s.slots[i]>=t().max[i]||s.sum[i]+value>goals[i]){
  s.result=3;s.amp=s.sum[i]+value;sound(1);return 0;
 }
 s.used|=1<<s.cursor;++s.placed;++s.slots[i];s.last=s.cursor;s.lastBay=i;
 s.sum[i]+=value;s.amp=s.sum[i];s.result=s.sum[i]==goals[i]?2:1;
 if(s.result==2){s.mark|=1<<i;sound(3);}else sound(2);
 if(seals()==3){s.phase=1;sound(4);return s.phase;}
 if((s.slots[i]==t().max[i]&&s.sum[i]!=goals[i])||s.placed==t().count){out(3);return s.phase;}
 if(!anyFit()){if(s.undo&&s.last>=0){s.result=5;sound(1);}else{out(3);return s.phase;}}
 focusFree(1);return 0;
}
int ledger_get(int k){
 switch(k){case 0:return s.phase;case 1:return s.tick;case 2:return s.time;case 3:return s.cursor;case 4:return s.bay;
 case 5:return s.sum[0];case 6:return s.sum[1];case 7:return s.slots[0];case 8:return s.slots[1];case 9:return t().max[0];case 10:return t().max[1];
 case 11:return s.used;case 12:return s.placed;case 13:return t().count;case 14:return seals();case 15:return s.mark;
 case 16:return s.undo;case 17:return s.amp;case 18:return s.result;case 19:return s.event;case 20:return s.note;case 21:return best();
 default:return -1;}
}
int ledger_card(int i){return i>=0&&i<t().count?t().cards[i]:-1;}
}
