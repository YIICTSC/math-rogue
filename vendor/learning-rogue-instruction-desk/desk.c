/*
 * Independently authored paper-machine FIFO sorting desk for Learning Rogue.
 * No original reference game code, data or assets. Neutral ordered page pairs.
 */
enum{L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,ACTIVE=0,GAP=1,BETWEEN=2,DONE=3,MAX_MOD=6,MAX_PAGE=4};
typedef struct{int id,lane,mark,result,compatible,page,at,goal;} Log;
typedef struct{int id,a,b,valid,kind;} Page;
typedef struct{int n,window,gap,cap,need,net;int lanes[6];} Course;
static const Course courses[9]={
 {6,52,7,4,3,5,{0,1,1,0,0,1}},
 {6,50,7,4,3,5,{1,0,0,1,1,0}},
 {6,48,7,4,3,5,{0,0,1,1,0,1}},
 {6,46,7,4,3,5,{1,1,0,0,1,0}},
 {6,44,6,4,3,5,{0,1,0,1,1,0}},
 {6,42,6,4,3,5,{1,0,1,0,0,1}},
 {6,40,6,4,3,5,{0,1,1,0,1,0}},
 {6,38,5,4,3,5,{1,0,0,1,0,1}},
 {4,52,8,3,2,3,{0,1,1,0,0,1}}
};
static Log logs[2][MAX_MOD];
static Page pages[2][MAX_PAGE];
static int head[2],pageCount[2],validCount[2],badCount[2],netScore[2];
static int phase,stage,age,tray,state,remaining,slotWindow,goal,lane,slot,ma,mb,op,mark,markedSlot,accepted,correct,wrong,missed,seals,integrity,loads,duplicate,late,preview,score,reason,host,shortMode,completed,overflow,autoLoads,passLoads,rejectLoads,lastSlot,lastLane,lastResult,lastA,lastB,lastValid,corruption,position,scoreAtStart;
static int min(int a,int b){return a<b?a:b;} static int max(int a,int b){return a>b?a:b;}
/* Module descriptor is immutable per stage and id; target goal changes by tray.
 * KEEP or SWAP transforms two actual page symbols. This is not a quiz answer table.
 */
int desk_module(int lev,int id,int field){
 if(lev<0||lev>8||id<0||id>=courses[lev].n)return -1;
 int a=(lev*3+id*2)%8+1,b=(lev*5+id*3+3)%8+1;if(a==b)b=b%8+1;
 int low=min(a,b),high=max(a,b),swap=(id+lev/2)%2,asc=(id+lev)%2==0;
 int left=(asc!=swap)?low:high,right=(asc!=swap)?high:low;
 switch(field){case 0:return left;case 1:return right;case 2:return swap;case 3:return swap?right:left;case 4:return swap?left:right;default:return -1;}
}
static void select_slot(void){
 const Course *c=&courses[stage];
 lane=c->lanes[position]^(tray&1);slot=lane+2*head[lane];
 ma=desk_module(stage,slot,0);mb=desk_module(stage,slot,1);op=desk_module(stage,slot,2);
 slotWindow=c->window+(position==0?8:0);remaining=slotWindow;mark=0;markedSlot=-1;state=ACTIVE;
}
static void begin_tray(int which){
 tray=which;head[0]=head[1]=0;position=0;goal=(stage+tray)%2==0;scoreAtStart=seals;
 select_slot();
}
void desk_begin(int level,int short_flag,int host_deadline){
 shortMode=short_flag!=0;stage=shortMode?8:max(0,min(7,level));host=host_deadline!=0;
 phase=age=tray=state=remaining=goal=lane=slot=ma=mb=op=mark=accepted=correct=wrong=missed=loads=duplicate=late=preview=score=reason=completed=overflow=autoLoads=passLoads=rejectLoads=lastResult=lastA=lastB=lastValid=corruption=position=scoreAtStart=0;
 markedSlot=lastSlot=lastLane=-1;seals=4;integrity=3;
 for(int t=0;t<2;t++){
  pageCount[t]=validCount[t]=badCount[t]=netScore[t]=0;
  for(int i=0;i<MAX_MOD;i++){Log l={-1,-1,0,0,0,-1,0,0};logs[t][i]=l;}
  for(int i=0;i<MAX_PAGE;i++){Page p={-1,0,0,0,0};pages[t][i]=p;}
 }
 begin_tray(0);
}
static int put_page(int id,int a,int b,int valid,int kind){
 int index;
 if(pageCount[tray]>=courses[stage].cap){
  overflow++;
  // A wrongly marked load physically jams/replaces the last buffered page.
  // Mere full-buffer auto/correct loads are discarded, not fabricated.
  if(kind<3)return -1;
  index=pageCount[tray]-1;
  if(pages[tray][index].valid)validCount[tray]--;else badCount[tray]--;
 }else index=pageCount[tray]++;
 Page p={id,a,b,valid,kind};pages[tray][index]=p;
 if(valid)validCount[tray]++;else badCount[tray]++;
 return index;
}
static void load_slot(void){
 int outA=op?mb:ma,outB=op?ma:mb;
 int ok=goal?outA<outB:outA>outB;
 int expected=ok?1:-1,result=0,page=-1;
 // Marked good and bad operations follow distinct actual routes. An unmarked
 // module physically auto-loads, costing one seal, without an integrity penalty.
 if(mark==0){missed++;seals--;autoLoads++;result=3;page=put_page(slot,outA,outB,ok,2);}
 else if(mark==expected){correct++;seals+=2;if(mark>0){passLoads++;result=1;page=put_page(slot,outA,outB,1,1);}else{rejectLoads++;result=2;}}
 else{
  wrong++;integrity--;corruption++;
  if(mark>0){passLoads++;result=4;page=put_page(slot,outA,outB,0,3);}
  else{rejectLoads++;result=5;page=put_page(slot,0,0,0,4);}
 }
 Log l={slot,lane,mark,result,ok,page,age,goal};logs[tray][position]=l;
 lastSlot=slot;lastLane=lane;lastResult=result;lastA=outA;lastB=outB;lastValid=ok;
 loads++;head[lane]++;position++;netScore[tray]=seals-scoreAtStart;
 mark=0;markedSlot=-1;slot=-1;lane=-1;ma=mb=op=-1;
 if(integrity<=0){phase=2;reason=1;state=DONE;remaining=0;return;}
 const Course *c=&courses[stage];
 if(position>=c->n){
  // Successful report requires real ordered pages in the finite output buffer
  // plus independent seals, integrity and bounded actual bad pages.
  if(validCount[tray]<c->need||badCount[tray]>1||netScore[tray]<c->net){phase=2;reason=2;state=DONE;remaining=0;}
  else{
   completed++;
   if(tray==0){state=BETWEEN;remaining=0;}
   else{phase=1;state=DONE;remaining=0;score=20*seals+30*integrity+10*(validCount[0]+validCount[1]);}
  }
 }else{state=GAP;remaining=c->gap;}
}
int desk_tick(int held,int edge){
 (void)held;if(phase||edge==MENU)return phase;
 age++;
 if(edge&B)preview=1-preview;
 int classification=edge&(U|D),choice=classification==U?1:classification==D?-1:0;
 if(state==BETWEEN){if(choice)late++;if(edge&A)begin_tray(1);}
 else if(state==GAP){if(choice)late++;if(--remaining<=0)select_slot();}
 else if(state==ACTIVE){
  if(choice){if(!mark){mark=choice;markedSlot=slot;accepted++;}else duplicate++;}
  if(--remaining<=0)load_slot();
 }
 if(!phase&&shortMode&&!host&&age>=1200){phase=2;reason=3;state=DONE;}
 return phase;
}
/* Observability exposes actual committed simulator state; no mutation endpoint. */
int desk_fields(void){return 51 + 2*MAX_MOD*8 + 2*MAX_PAGE*5;}
int desk_get(int field){
 switch(field){
 case 0:return phase;case 1:return stage;case 2:return age;case 3:return tray;case 4:return state;case 5:return remaining;case 6:return slotWindow;case 7:return goal;
 case 8:return lane;case 9:return head[0];case 10:return head[1];case 11:return slot;case 12:return ma;case 13:return mb;case 14:return op;case 15:return mark;case 16:return markedSlot;
 case 17:return accepted;case 18:return correct;case 19:return wrong;case 20:return missed;case 21:return seals;case 22:return integrity;case 23:return loads;case 24:return duplicate;case 25:return late;
 case 26:return preview;case 27:return score;case 28:return reason;case 29:return host;case 30:return completed;case 31:return overflow;case 32:return autoLoads;case 33:return passLoads;case 34:return rejectLoads;
 case 35:return lastSlot;case 36:return lastLane;case 37:return lastResult;case 38:return lastA;case 39:return lastB;case 40:return lastValid;case 41:return corruption;
 case 42:return position;case 43:return courses[stage].cap;case 44:return courses[stage].n;case 45:return pageCount[tray];case 46:return validCount[tray];case 47:return badCount[tray];case 48:return netScore[tray];
 case 49:return validCount[0];case 50:return validCount[1];
 default:break;}
 int k=field-51;
 if(k>=0&&k<2*MAX_MOD*8){Log *l=&logs[k/(MAX_MOD*8)][(k/8)%MAX_MOD];switch(k%8){case 0:return l->id;case 1:return l->lane;case 2:return l->mark;case 3:return l->result;case 4:return l->compatible;case 5:return l->page;case 6:return l->at;default:return l->goal;}}
 k-=2*MAX_MOD*8;if(k<0||k>=2*MAX_PAGE*5)return 0;
 Page *p=&pages[k/(MAX_PAGE*5)][(k/5)%MAX_PAGE];switch(k%5){case 0:return p->id;case 1:return p->a;case 2:return p->b;case 3:return p->valid;default:return p->kind;}
}
#ifdef DESK_NATIVE
#include <stdio.h>
int main(void){char cmd;int a,b,c;while(scanf(" %c",&cmd)==1){
 if(cmd=='B'){if(scanf("%d%d%d",&a,&b,&c)!=3)return 1;desk_begin(a,b,c);}
 else if(cmd=='T'){if(scanf("%d%d",&a,&b)!=2)return 1;desk_tick(a,b);}
 else if(cmd=='M'){if(scanf("%d%d",&a,&b)!=2)return 1;for(int f=0;f<5;f++)printf("%s%d",f?" ":"",desk_module(a,b,f));putchar('\n');continue;}
 else return 1;
 for(int i=0;i<desk_fields();i++){printf("%s%d",i?" ":"",desk_get(i));}putchar('\n');
 }return 0;}
#endif
