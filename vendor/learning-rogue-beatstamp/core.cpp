// Beatstamp Workshop: wholly original rules and data. See public/arcade/beatstamp-workshop/SOURCE.txt.
namespace {
enum { L=1,R=2,U=4,D=8,A=16,B=32, SIZE=5, ShortRoom=8 };
struct Measure { int seq[SIZE], len, lead, width; };
constexpr Measure songs[9][3]={
 {{{L,U},2,24,26},{{D,R,L},3,29,24},{{U,U,R},3,27,26}},
 {{{D,D,L},3,30,24},{{L,R,U,D},4,35,23},{{U,R,U},3,28,24}},
 {{{R,U,R},3,23,24},{{L,L,D,R},4,34,22},{{D,D,U,R},4,39,20}},
 {{{U,D,L,R},4,30,21},{{R,U,L,D},4,40,24},{{L,D,D,U},4,32,20}},
 {{{D,L,R,U,R},5,31,23},{{U,U,L,D},4,42,20},{{R,L,D,L},4,35,19}},
 {{{R,R,D,U},4,40,20},{{D,U,U,L,R},5,26,19},{{U,D,L,D,R},5,35,20}},
 {{{U,R,D,R},4,33,19},{{L,U,R,D,L},5,39,18},{{L,D,U,D,L},5,35,17}},
 {{{R,U,D,L,R},5,36,17},{{D,R,U,L,D},5,29,17},{{U,L,R,D,U},5,41,16}},
 {{{L,U},2,23,27},{{R,D,L},3,28,24},{{},1,24,24}}
};
int song,stage,roundAge,shortRun,bounded,outcome,measureIndex,buffer,beat,ready,ink,marks,points,event,serial,feedback;
const Measure& bar(){return songs[song][measureIndex];}
void sound(int n){event=n;++serial;}
void retry(){buffer=0;beat=0;ready=0;}
int miss(){
 --ink;retry();feedback=28;sound(4);
 if(!ink){outcome=2;sound(5);}
 return outcome;
}
}
extern "C" void stamp_begin(int stageNo,int trial,int host){
 stage=stageNo<0?0:stageNo>7?7:stageNo;shortRun=!!trial;song=shortRun?ShortRoom:stage;
 bounded=shortRun&&!host;roundAge=0;outcome=0;measureIndex=0;ink=shortRun?3:4;marks=0;points=0;
 event=0;serial=0;feedback=0;retry();
}
extern "C" int stamp_tick(int edge){
 if(outcome)return outcome;
 ++roundAge;if(feedback>0)--feedback;
 if(bounded&&roundAge>360){outcome=3;sound(5);return outcome;}
 const auto& note=bar();
 if(edge&B){
  if(ready){retry();sound(6);}
  else if(buffer){--buffer;sound(6);}
  return outcome;
 }
 if(ready){
  ++beat;
  if(beat==note.lead)sound(2);
  if(edge&A){
   if(beat<note.lead||beat>=note.lead+note.width)return miss();
   ++marks; points+=100+note.len*10;
   const int delta=beat-(note.lead+note.width/2);
   if(delta>=-3&&delta<=3)points+=25;
   retry();feedback=0;
   if(marks==(shortRun?2:3)){outcome=1;sound(7);}
   else{++measureIndex;sound(3);}
  }else if(beat>=note.lead+note.width)return miss();
  return outcome;
 }
 if(edge&A)return miss();
 const int k=edge&15;
 if(k){
  if(k!=note.seq[buffer])return miss();
  ++buffer;ready=buffer==note.len; sound(1);
 }
 return outcome;
}
extern "C" int stamp_get(int id){
 const auto& m=bar();
 switch(id){
 case 0:return outcome;case 1:return roundAge;case 2:return buffer;case 3:return marks;
 case 4:return ink;case 5:return beat;case 6:return ready;case 7:return m.lead;
 case 8:return m.width;case 9:return event;case 10:return serial;
 case 11:return m.len;case 12:return bounded?360-roundAge:-1;case 13:return shortRun?2:3;
 case 14:return points;case 15:return stage;case 16:return ready&&beat>=m.lead&&beat<m.lead+m.width;
 case 17:return feedback;
 default:return id>=18&&id<=22?m.seq[id-18]:0;
 }
}
