// Independently authored. Only approaching traffic contact + reset grace inspired by Marcus Sanatan (MIT), not code translation.
struct Board{int count;int marks[3];int start[2];int speed[2];};
static constexpr Board stages[]={
 {3,{1,3,0},{24,101},{2,-2}},
 {3,{0,2,1},{34,119},{2,-3}},
 {3,{3,0,2},{-4,102},{3,-2}},
 {3,{2,1,3},{51,70},{3,-3}},
 {3,{1,0,3},{37,56},{-3,2}},
 {3,{0,3,2},{74,94},{2,-4}},
 {3,{3,2,1},{91,38},{-4,3}},
 {3,{2,0,1},{62,79},{3,-4}},
 {2,{0,3,0},{8,119},{2,-2}}
};
static constexpr int posts[]={24,48,77,102};
struct Guest{int mark,walk,done,grace;};
static Guest g[3];
static const Board* board;
static int state,stage,pick,attention,sign,hold,heldLane,passed,event,serial,left,elapsed,score,miss,rejected,hostOwn,trial;
static int traffic[2];
static int max(int a,int b){return a>b?a:b;} static int min(int a,int b){return a<b?a:b;}
static int dist(int a,int b){return a>=b?a-b:b-a;}
static int track(int p){return p%2;}
static void notice(int e){event=e;++serial;}
static int shift(int x,int d){x+=d;if(x>142)return -14;if(x< -14)return 142;return x;}
extern "C" void guide_begin(int st,int shortRun,int host){
 trial=shortRun!=0;hostOwn=trial&&host;
 stage=trial?8:min(7,max(0,st));board=&stages[stage];
 for(int i=0;i<3;i++)g[i]={ (board->marks[i]+1)%4,0,0,0 };
 for(int i=0;i<2;i++)traffic[i]=board->start[i];
 state=1;pick=0;attention=3;sign=1;hold=0;heldLane=-1;passed=0;event=serial=0;
 left=hostOwn?-1:trial?270:900;elapsed=score=miss=rejected=0;
}
extern "C" int guide_tick(int edge){
 if(!board||state!=1)return state;
 ++elapsed;
 if(!hostOwn&&--left<=0){state=4;notice(6);return state;}
 if(bool(edge&4)!=bool(edge&8)){if(edge&4)pick=(pick+board->count-1)%board->count;if(edge&8)pick=(pick+1)%board->count;}
 auto &f=g[pick];
 if(f.walk==0&&!f.done&&(bool(edge&1)!=bool(edge&2))){if(edge&1)f.mark=(f.mark+3)%4;else f.mark=(f.mark+1)%4;}
 if((edge&32)&&sign&&!f.done&&!f.walk){sign=0;hold=28;heldLane=track(pick);notice(2);}
 if(edge&16){
  if(f.walk||f.done||f.grace||f.mark!=board->marks[pick]){++rejected;notice(3);}
  else{f.walk=1;notice(1);}
 }
 for(int i=0;i<2;i++)if(!hold||heldLane!=i)traffic[i]=shift(traffic[i],board->speed[i]);
 if(hold&&--hold==0)heldLane=-1;
 for(int i=0;i<board->count;i++){
  auto &p=g[i];if(p.grace)--p.grace;if(p.done||!p.walk)continue;
  ++p.walk;
  if(p.walk>=5&&p.walk<=10&&dist(posts[p.mark],traffic[track(i)])<=8){
   p.walk=0;p.grace=17;++miss;--attention;notice(4);
   if(attention<=0){state=3;return state;}
  }else if(p.walk>=15){
   p.walk=0;p.done=1;++passed;score+=130;notice(5);
   if(passed==board->count){state=2;notice(7);return state;}
  }
 }
 return state;
}
extern "C" int guide_get(int f){
 if(!board)return 0;
 if(f>=17&&f<=19)return board->marks[f-17];
 if(f>=20&&f<=22)return g[f-20].mark;
 if(f>=23&&f<=25)return g[f-23].walk;
 if(f>=26&&f<=28)return g[f-26].done;
 if(f>=29&&f<=31)return g[f-29].grace;
 switch(f){case 0:return state;case 1:return stage;case 2:return pick;case 3:return passed;
 case 4:return board->count;case 5:return attention;case 6:return sign;case 7:return hold;
 case 8:return serial;case 9:return event;case 10:return score;case 11:return left;
 case 12:return elapsed;case 13:return traffic[0];case 14:return traffic[1];
 case 15:return board->speed[0];case 16:return board->speed[1];case 32:return heldLane;case 33:return miss;case 34:return rejected;default:return 0;}
}
