// Original introduction to after-school ribbon duet choreography.
struct Cue {int form,beat,feint;};
struct Court {int count,min; Cue notes[6];};
static constexpr Court courts[]={
 {3,2,{{16,47,0},{32,52,0},{2,48,0}}},
 {5,4,{{16,46,0},{32,49,0},{2,49,0},{16,51,0},{1,47,0}}},
 {5,4,{{1,45,0},{32,51,0},{16,44,32},{2,47,0},{32,48,0}}},
 {5,4,{{32,50,16},{1,43,0},{32,48,0},{16,49,2},{2,46,0}}},
 {6,4,{{16,45,2},{2,41,0},{1,46,16},{32,51,0},{1,44,32},{16,43,0}}},
 {6,4,{{2,45,1},{1,44,32},{32,48,0},{16,46,2},{32,46,0},{1,41,0}}},
 {6,5,{{32,51,1},{16,43,32},{2,42,0},{2,40,16},{1,40,2},{32,46,0}}},
 {6,5,{{1,43,2},{32,47,1},{16,41,32},{2,40,16},{1,40,0},{16,42,32}}},
 {6,5,{{32,43,16},{1,39,2},{32,45,2},{2,38,1},{16,40,32},{1,39,16}}}
};
static int stage,trial,now,at,pos,score,stamps,combo,peak,status,decided,pending,clean,prev,event,signal,feedback;
static constexpr int settle=16;
static bool legit(int k){return k==1||k==2||k==16||k==32;}
static int windup(int k){return k==32?10:k==16?5:0;}
static const Court &court(){return courts[trial?0:stage+1];}
static const Cue &cue(){return court().notes[pos];}
static int width(){return trial?10:stage<3?9:8;}
static int open(){return cue().beat-windup(cue().form)-width()+1;}
static int close(){return cue().beat-windup(cue().form);}
static int window(){return !status&&!decided&&!pending&&at>=open()&&at<=close();}
static int feint(){return !status&&!decided&&cue().feint&&at>=cue().beat-26&&at<=cue().beat-21?cue().feint:0;}
static void note(int e){feedback=e;signal++;}
extern "C" int duet_begin(int level,int shortMode){
 stage=level<0?0:level>7?7:level;trial=shortMode!=0;now=at=pos=score=stamps=combo=peak=status=decided=pending=clean=prev=event=signal=feedback=0;
 return stage;
}
extern "C" int duet_tick(int keys){
 const int fresh=(keys&63)&~prev;prev=keys&63;
 if(status)return status;
 if(!decided&&!pending&&((fresh&51)!=0)){
  const int form=fresh&51;
  if(legit(form)&&form==cue().form&&window()){
   pending=form;clean=at>=close()-1;event=1;note(1);
  }else{decided=-1;event=3;combo=0;note(3);}
 }
 if(at==cue().beat&&!decided){
  if(pending){decided=1;event=2;stamps++;combo++;if(combo>peak)peak=combo;score+=100+combo*10+(clean?25:0);note(2);}
  else{decided=-1;event=4;combo=0;note(3);}
 }
 if(at==cue().beat+settle){
  if(pos+1==court().count){status=stamps>=court().min?1:3;event=status==1?5:6;note(event);return status;}
  pos++;at=0;decided=pending=clean=event=0;
 }else at++;
 now++;return 0;
}
extern "C" int duet_get(int key){
 switch(key){
 case 0:return status;case 1:return now;case 2:return at;case 3:return pos;case 4:return court().count;
 case 5:return stamps;case 6:return court().min;case 7:return score;case 8:return combo;case 9:return peak;
 case 10:return cue().form;case 11:return cue().beat;case 12:return window();case 13:return feint();
 case 14:return pending;case 15:return decided;case 16:return event;case 17:return signal;case 18:return feedback;
 case 19:return open();case 20:return close();default:return 0;
 }
}