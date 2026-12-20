// Spark Chime School. New fair arbitration, clock, quizzes, synthetic opponent, save and controls.
extern "C" int sc_claim(int);
extern "C" int sc_point(int,int);
namespace {
enum State{READY,OPEN,LOCK,ANSWER,REVIEW,WIN,LOSS,DRAW};
constexpr int pick[2][3]={{4,1,8},{16,2,32}};
constexpr int menu[3]={0,1,2};
int game,course,len,question,age,kind,wide,owner,which,correct,right,event,serial,shown,leftScore,rightScore,played,submits,step,held;
void cue(int what){event=what;++serial;}
void state(State next){game=next;age=0;}
void round(){
 owner=which=-1;shown=0;right=(question*2+course+(kind==1?1:0))%3;
 state(READY);cue(0);
}
int nominal(int stage){
 switch(stage){
  case READY:return kind==1?36:51;
  case OPEN:return kind==1?144:wide?253:168;
  case LOCK:return 14;
  case ANSWER:return kind==1?170:wide?390:246;
  case REVIEW:return kind==1?44:65;
  default:return 0;
 }
}
void claim(int seat){owner=seat;state(LOCK);cue(seat==1?2:3);}
void review(int choice,bool human){
 which=choice;correct=sc_point(choice,right);
 if(choice>=0&&human){played=1;++submits;}
 if(correct){if(owner==1)++leftScore;else if(owner==2)++rightScore;}
 state(REVIEW);shown=1;cue(choice<0?(owner<0?7:8):correct?5:6);
}
}
extern "C" void sc_begin(int topic,int mode,int slow){
 kind=mode>=0&&mode<=2?mode:0;course=topic>=0&&topic<6?topic:0;wide=kind!=1&&slow!=0;
 question=leftScore=rightScore=played=submits=step=held=correct=serial=0;
 len=kind==1?3:8;round();
}
extern "C" void sc_step(int keys){
 if(game>=WIN)return;
 ++age;++step;keys&=63;
 const int edge=keys&~held;held=keys;
 switch(game){
  case READY:if(age>=nominal(READY)){state(OPEN);cue(1);}break;
  case OPEN:{
   const int seat=sc_claim(kind==2?edge:(edge&1));
   if(age>=nominal(OPEN)){review(-1,false);break;}
   if(seat==3){cue(4);break;}
   if(seat!=0){claim(seat);break;}
   // The solo opponent does not know player input. Its original timing is stable.
   if(kind!=2&&age==(wide?114:72)+(question*13+course*5)%33){claim(2);break;}
   break;
  }
  case LOCK:if(age>=nominal(LOCK))state(ANSWER);break;
  case ANSWER:{
   if(age>=nominal(ANSWER)){review(-1,false);break;}
   if(kind!=2&&owner==2){
    if(age==48+(question+course)%17)review((question+course)%3==1?(right+2)%3:right,false);
    break;
   }
   const auto& own=pick[owner-1];
   int tries=0,selected=-1;
   for(int i:menu)if(edge&own[i]){++tries;selected=i;}
   if(tries==1)review(selected,true);
   break;
  }
  case REVIEW:
   if(age>=nominal(REVIEW)){
    if(question+1==len){
     const bool pass=leftScore>rightScore&&(kind!=1||leftScore>=2);
     state(pass?WIN:kind==2&&leftScore==rightScore?DRAW:LOSS);cue(9);
    }else{++question;round();}
   }break;
  default:break;
 }
}
extern "C" int sc_get(int what){
 switch(what){
  case 0:return game;case 1:return course;case 2:return kind;case 3:return question;
  case 4:return len;case 5:return age;case 6:return nominal(game);case 7:return owner;
  case 8:return which;case 9:return shown?right:-1;case 10:return leftScore;case 11:return rightScore;
  case 12:return played;case 13:return submits;case 14:return event;case 15:return serial;
  case 16:return wide;case 17:return step;default:return 0;
 }
}
