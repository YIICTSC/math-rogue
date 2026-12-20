// Original arcade charts, level pacing, controls and portable state machine. No third-party audio/art.
extern "C" int rb_judge(int,int,int);
namespace {
constexpr int lanes[6]={1,4,8,2,16,32};
constexpr int fullCells=32, courses=6, noteCapacity=82;
constexpr int lead=92, quietTail=55, practiceLead=105;
constexpr int stepTicks[courses]={9,8,9,8,7,8};
constexpr int requiredPct[courses]={66,68,68,71,72,74};
constexpr int training[8]={1,16,4,32,8,2,16,32};
// Original one-bar cells at quarter-beat resolution: lane bit masks; 0 = rest.
constexpr int pattern[courses][fullCells]={
 {1,0,0,0,16,0,0,0,4,0,0,0,32,0,0,0,8,0,0,0,16,0,0,0,2,0,0,0,32,0,0,0},
 {4,0,0,0,16,0,32,0,2,0,0,0,16,0,0,0,1,0,8,0,32,0,0,0,4,0,0,0,16,0,32,0},
 {8,0,16,0,2,0,0,0,1,0,32,0,4,0,0,0,16,0,0,0,8,0,4,0,2,0,0,0,32,0,0,0},
 {1,0,32,0,4,0,16,0,34,0,0,0,8,0,0,0,4,0,32,0,17,0,0,0,2,0,16,0,8,0,0,0},
 {8,0,0,16,2,0,32,0,1,0,0,4,16,0,8,0,32,0,0,2,4,0,16,0,33,0,0,0,8,0,2,0},
 {17,0,0,0,32,0,2,0,12,0,0,0,16,0,0,0,34,0,0,4,8,0,16,0,5,0,0,0,32,0,2,0}
};
constexpr int laneTwist[6]={2,8,4,1,32,16};
struct Note{ int at,mask,state; };
Note chart[noteCapacity];
int count,age,lastTick,goal,course,kind,relax,span,pct,tight,lenient,combo,maxCombo,hit,miss,precise,points,status,mark,lastMask,quality,cue,finish,examTick;
void add(int until,int bits){
 for(int m:lanes)if((bits&m)&&count<noteCapacity)chart[count++]={until,m,0};
}
int transform(int m){for(int i=0;i<6;++i)if(lanes[i]==m)return laneTwist[i];return m;}
void signal(int k,int v){lastMask=k;quality=v;++cue;examTick=age;}
}
extern "C" void rb_begin(int track,int mode,int wide){
 course=(track>=0&&track<courses)?track:0;kind=(mode>=0&&mode<=2)?mode:0;relax=wide!=0;
 count=age=combo=maxCombo=hit=miss=precise=points=status=mark=lastMask=quality=cue=examTick=0;
 tight=relax?7:4;lenient=relax?13:8;span=kind==1?10:stepTicks[course];pct=requiredPct[course];
 if(kind==1){
  for(int i=0;i<8;++i)add(lead+i*4*span,training[i]);
  goal=6;
 }else if(kind==2){
  for(int i=0;i<12;++i)add(practiceLead+i*4*10,lanes[i%6]);
  goal=1;span=10;
 }else{
  for(int bar=0;bar<3;++bar){
   for(int i=0;i<fullCells;++i){
    int mask=pattern[course][i];
    if(bar==2&&mask){int extra=0;for(int b:lanes)if(mask&b)extra|=transform(b);mask=extra;}
    add(lead+(bar*fullCells+i)*span,mask);
   }
  }
  goal=(count*pct+99)/100;
 }
 lastTick=chart[count-1].at;finish=lastTick+lenient+quietTail;
}
extern "C" void rb_tick(int input){
 if(status)return;
 ++age;input&=63;
 // More than one newly pressed control can consume different targets on a chord.
 for(int i=0;i<count;++i){
  Note& n=chart[i];
  if(n.state)continue;
  const int j=rb_judge(n.at-age,tight,lenient);
  if(j<0){
   n.state=-1;++miss;combo=0;signal(n.mask,-1);continue;
  }
  if(j>0&&(input&n.mask)){
   input&=~n.mask;n.state=j;++hit;++combo;if(combo>maxCombo)maxCombo=combo;
   points+=(j==2?100:60)+(combo>12?12:combo)*2;precise+=j==2;mark=1;signal(n.mask,j);
  }
 }
 if(age>=finish)status=hit>=goal?1:2;
}
extern "C" int rb_get(int id){
 switch(id){case 0:return status;case 1:return age;case 2:return kind;case 3:return course;
  case 4:return tight;case 5:return lenient;case 6:return span;case 7:return hit;case 8:return miss;case 9:return precise;case 10:return combo;case 11:return maxCombo;
  case 12:return points;case 13:return goal;case 14:return count;case 15:return mark;case 16:return lastMask;case 17:return quality;case 18:return cue;case 19:return finish;
  case 20:return kind==2?practiceLead:lead;case 21:return relax;case 22:return examTick;case 23:return lastTick;case 24:return pct;default:return 0;
 }
}
extern "C" int rb_note(int i,int field){
 if(i<0||i>=count)return 0;
 if(field==0)return chart[i].at;
 if(field==1)return chart[i].mask;
 if(field==2)return chart[i].state;
 return 0;
}
