/*
 * Little Rook Chess sliding direction rule adapted from LittleRookChess.ino
 * lines 1146-1211, Oliver Kraus, copyright 2016, BSD-2-Clause.
 * See COPYING.txt for the complete preserved notice. Changed board addressing,
 * ray enumeration, safety checking and UI state. Original palettes, pieces,
 * authored lessons, goals, timing, input and save policy; no firmware or media.
 */
namespace {
enum Phase{Cover,Shelf,Play,Pause,Clear,Finish,Time,Out};
enum Goal{Take,CoverKing,Ring,Mate};
enum Event{Quiet,Picked,Invalid,NotGoal,Solved,All};
enum Keys{Left=1,Right=2,Up=4,Down=8,A=16,B=32,Esc=64};
struct Puzzle{Goal goal;const char* target;const char* men[10];int tries;};
constexpr Puzzle trialDeck[]={
 {Take,"e5",{"Ke1","Re2","kh8","re5"},4},
 {Mate,nullptr,{"Kf7","Re6","kh8"},4},
};
// Independently authored sparse, legal positions. White moves first once.
constexpr Puzzle benches[]={
 {Take,"a7",{"Ke1","Ra1","Nf3","kb8","ra7"},4},
 {Ring,nullptr,{"Kd2","Rb4","kh7","pf4","nb8"},4},
 {CoverKing,nullptr,{"Kd1","Bb3","Ra1","kh8","rd8","pe7"},4},
 {Mate,nullptr,{"Kc7","Rd6","ka8"},4},
 {Take,"f4",{"Kg2","Ra2","Nd3","ke8","rf4","pa5"},4},
 {Ring,nullptr,{"Kf2","Rf4","Bb2","ka8","pa5","nd6"},3},
 {CoverKing,nullptr,{"Kg1","Rf3","Be2","ka8","qe3"},3},
 {Mate,nullptr,{"Kb6","Rh3","ka8"},3},
 {Take,"d5",{"Kh2","Rd1","Bg2","ka8","nd5","pg4"},3},
 {Mate,nullptr,{"Kf7","Rb3","Bc5","kh8","pa7"},3}
};
constexpr int boardCount=sizeof(benches)/sizeof(benches[0]);
int phase,trial,lesson,shelf,opened,cursor,selected,tries,solved,qualified,seq,event,gap,wrong,rejected,valid,preCheck;
char tiles[64];
int sign(int n){return (n>0)-(n<0);}
int absN(int n){return n<0?-n:n;}
int pos(const char* a){return !a?-1:(a[0]-'a')+8*('8'-a[1]);}
bool inside(int i){return i>=0&&i<64;}
bool white(char p){return p>='A'&&p<='Z';}
char piece(char p){return white(p)?p:char(p-('a'-'A'));}
const Puzzle & puzzle(){return trial?trialDeck[lesson]:benches[lesson];}
bool rayClear(int from,int to,int dx,int dy){
 // The bounded author-derived rule: walk one coordinate per direction,
 // stop at the first interposed piece and never traverse an occupied square.
 int x=from%8+dx,y=from/8+dy,tx=to%8,ty=to/8;
 while(x!=tx||y!=ty){if(x<0||x>=8||y<0||y>=8||tiles[y*8+x])return false;x+=dx;y+=dy;}
 return true;
}
bool shape(int a,int b,bool attacks){
 if(!inside(a)||!inside(b)||a==b||!tiles[a])return false;
 const char p=tiles[a];const int dx=b%8-a%8,dy=b/8-a/8,ax=absN(dx),ay=absN(dy);
 switch(piece(p)){
  case 'K': return ax<=1&&ay<=1;
  case 'N': return (ax==1&&ay==2)||(ax==2&&ay==1);
  case 'B': return ax==ay&&rayClear(a,b,sign(dx),sign(dy));
  case 'R': return (dx==0||dy==0)&&rayClear(a,b,sign(dx),sign(dy));
  case 'Q': return (dx==0||dy==0||ax==ay)&&rayClear(a,b,sign(dx),sign(dy));
  case 'P': {
   const int f=white(p)?-1:1;
   if(attacks)return ax==1&&dy==f;
   if(ax==1&&dy==f)return tiles[b]!=0&&white(tiles[b])!=white(p);
   if(ax==0&&dy==f)return tiles[b]==0;
   if(ax==0&&dy==2*f&&a/8==(white(p)?6:1))return !tiles[a+8*f]&&!tiles[b];
   return false;
  }
 }
 return false;
}
int monarch(bool side){const char k=side?'K':'k';for(int n=0;n<64;n++)if(tiles[n]==k)return n;return -1;}
bool attacked(int b,bool side){
 for(int a=0;a<64;a++)if(tiles[a]&&white(tiles[a])==side&&shape(a,b,true))return true;
 return false;
}
bool check(bool side){const int k=monarch(side);return k<0||attacked(k,!side);}
char promoted(char p,int to){
 if(piece(p)=='P'&&(to/8==(white(p)?0:7)))return white(p)?'Q':'q';
 return p;
}
bool legal(int a,int b,bool side){
 if(!inside(a)||!inside(b)||!tiles[a]||white(tiles[a])!=side)return false;
 const char p=tiles[a],q=tiles[b];
 if(q&&(white(q)==side||piece(q)=='K'))return false;
 if(!shape(a,b,false))return false;
 tiles[a]=0;tiles[b]=promoted(p,b);
 const bool ok=!check(side);tiles[a]=p;tiles[b]=q;return ok;
}
bool mate(bool side){
 if(!check(side))return false;
 for(int a=0;a<64;a++)if(tiles[a]&&white(tiles[a])==side)
  for(int b=0;b<64;b++)if(legal(a,b,side))return false;
 return true;
}
void emit(int e){event=e;++seq;}
void setup(bool newTries){
 for(int n=0;n<64;n++)tiles[n]=0;
 for(const char* s:puzzle().men)if(s)tiles[pos(s+1)]=s[0];
 cursor=monarch(true);selected=-1;if(newTries)tries=puzzle().tries;
 preCheck=check(true);
}
void moveOrPick(){
 if(selected<0){if(!tiles[cursor]||!white(tiles[cursor])){++rejected;emit(Invalid);return;}selected=cursor;emit(Picked);return;}
 if(cursor==selected){selected=-1;emit(Quiet);return;}
 if(tiles[cursor]&&white(tiles[cursor])){selected=cursor;emit(Picked);return;}
 if(!legal(selected,cursor,true)){++rejected;emit(Invalid);return;}
 const int a=selected,b=cursor;const char p=tiles[a],q=tiles[b];++valid;
 tiles[a]=0;tiles[b]=promoted(p,b);selected=-1;
 bool goal=false;
 switch(puzzle().goal){
  case Take:goal=b==pos(puzzle().target)&&q&&!white(q);break;
  case CoverKing:goal=preCheck&&p!='K';break;
  case Ring:goal=p=='R'&&check(false);break;
  case Mate:goal=mate(false);break;
 }
 if(goal){
  ++solved;qualified=1;
  if(trial&&lesson==0){++lesson;setup(true);gap=9;emit(Solved);}
  else{
   phase=Clear;
   if(!trial&&lesson+2<=boardCount&&lesson+2>opened)opened=lesson+2;
   emit(All);
  }
 }else{
  --tries;++wrong;
  if(!tries)phase=Out;else gap=14;
  emit(NotGoal);
 }
}
}
extern "C" void lr_reset(int progress,int shortTrial) {
 trial=shortTrial!=0;opened=progress<1?1:progress>boardCount?boardCount:progress;
 lesson=shelf=solved=qualified=seq=event=gap=wrong=rejected=valid=0;
 phase=trial?Play:Cover;setup(true);
}
extern "C" void lr_cmd(int bit){
 if(bit==Esc){
  if(phase==Play)phase=Pause;else if(phase==Pause)phase=Play;
  return;
 }
 if(phase==Pause||phase==Time)return;
 if(phase==Cover){if(bit==A||bit==B)phase=Shelf;return;}
 if(phase==Shelf){
  if(bit==Left||bit==Up)shelf=(shelf+opened-1)%opened;
  if(bit==Right||bit==Down)shelf=(shelf+1)%opened;
  if(bit==A){lesson=shelf;phase=Play;setup(true);}
  else if(bit==B)phase=Cover;
  return;
 }
 if(phase==Clear||phase==Out||phase==Finish){
  if(trial)return;
  if(bit==B){shelf=lesson;phase=Shelf;gap=0;}
  else if(bit==A){
   if(phase==Out){phase=Play;gap=0;setup(true);}
   else if(phase==Finish){shelf=0;phase=Shelf;}
   else if(lesson+1>=boardCount)phase=Finish;
   else {++lesson;shelf=lesson;phase=Play;setup(true);}
  }
  return;
 }
 if(phase!=Play||gap)return;
 const int col=cursor%8,row=cursor/8;
 if(bit==Left&&col>0)--cursor;
 if(bit==Right&&col<7)++cursor;
 if(bit==Up&&row>0)cursor-=8;
 if(bit==Down&&row<7)cursor+=8;
 if(bit==B){selected=-1;emit(Quiet);}
 if(bit==A)moveOrPick();
}
extern "C" void lr_step(){
 if(phase!=Play||gap<=0)return;
 --gap;
 if(gap==0&&event==NotGoal)setup(false);
}
extern "C" int lr_read(int i){
 switch(i){
  case 0:return phase;case 1:return trial;case 2:return lesson;case 3:return shelf;case 4:return opened;
  case 5:return cursor;case 6:return selected;case 7:return tries;case 8:return puzzle().goal;case 9:return pos(puzzle().target);
  case 10:return solved;case 11:return qualified;case 12:return seq;case 13:return event;case 14:return gap;
  case 15:return wrong;case 16:return rejected;case 17:return valid;case 18:return check(true);case 19:return check(false);
  case 20:return boardCount;case 21:return monarch(true);case 22:return monarch(false);case 23:return preCheck;
  default:break;
 }
 return i>=64&&i<128?tiles[i-64]:-1;
}
extern "C" int lr_target(int n){return phase==Play&&gap==0&&selected>=0&&legal(selected,n,true);}
