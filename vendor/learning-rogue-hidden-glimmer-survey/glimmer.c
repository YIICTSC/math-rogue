/* Original non-combat observation-card puzzle, independent of upstream code/art. */
enum {
 PHASE, AGE, TRIAL, STAGE, VARIANT, COUNT, GOAL, SEALS, RECORDS, MASK, SCORE, ROW, SYMBOL, CLUE, CYCLE, KIND, SEENROW, SEENMARK, EPOCH, PENDING, PENDINGROW, PENDINGMARK, PENDINGID, ACCEPTED, RESOLVED, MISSES, DUPLICATES, BLOCKED, WAITS, PREV, OUTCOME, NOTICE, REASON, PERIOD, ROW0, ROW1, ROW2, ROW3, MARK0, MARK1, MARK2, MARK3, NF
};
static int g[NF];
static int alive(int i){return i>=0&&i<g[COUNT]&&!(g[MASK]&(1<<i));}
static int next_clue(int from){
 for(int j=1;j<=g[COUNT];j++){int i=(from+j+g[COUNT])%g[COUNT];if(alive(i))return i;}
 return -1;
}
static void start_clue(int from){
 g[CLUE]=next_clue(from);g[CYCLE]=0;g[KIND]=0;
}
void glimmer_begin(int trial,int stage,int variant){
 for(int i=0;i<NF;i++)g[i]=0;
 g[TRIAL]=trial!=0;g[STAGE]=stage&7;g[VARIANT]=variant&7;
 g[COUNT]=g[GOAL]=g[TRIAL]?2:3+(g[STAGE]>=4);g[SEALS]=g[TRIAL]?3:4;
 g[PERIOD]=260+((g[STAGE]+g[VARIANT])%3)*12;
 int mark=(2*g[STAGE]+g[VARIANT]+3*g[TRIAL])%5;
 int ms=(g[STAGE]+g[VARIANT])&1?2:3;
 int row=(g[STAGE]+g[VARIANT])&3;
 int rs=(g[STAGE]^g[VARIANT])&1?1:3;
 for(int i=0;i<4;i++){g[ROW0+i]=i<g[COUNT]?(row+i*rs)&3:-1;g[MARK0+i]=i<g[COUNT]?(mark+i*ms)%5:-1;}
 g[PENDINGROW]=g[PENDINGMARK]=g[PENDINGID]=-1;g[CLUE]=0;
}
static void clue_tick(void){
 if(!alive(g[CLUE])){start_clue(g[CLUE]);return;}
 if(++g[CYCLE]>=g[PERIOD]){start_clue(g[CLUE]);return;}
 int n=g[CYCLE],b=1<<g[CLUE];
 g[KIND]=n>=18&&n<108?1:n>=130&&n<226?2:0;
 if(g[KIND]==1)g[SEENROW]|=b;
 if(g[KIND]==2)g[SEENMARK]|=b;
}
static void resolve(void){
 int id=g[PENDINGID];g[RESOLVED]++;g[PENDINGROW]=g[PENDINGMARK]=g[PENDINGID]=-1;g[NOTICE]=95;
 if(alive(id)){
  g[MASK]|=1<<id;g[RECORDS]++;g[SCORE]+=100+20*g[SEALS]+(g[TRIAL]?0:7*g[STAGE]);g[OUTCOME]=1;
  if(g[RECORDS]>=g[GOAL]){g[PHASE]=1;g[KIND]=0;return;}
 }else {
  g[MISSES]++;g[SEALS]--;g[EPOCH]++;g[OUTCOME]=2;g[SEENROW]=g[SEENMARK]=0;
  int shift=(g[EPOCH]&1)?1:3;
  for(int i=0;i<g[COUNT];i++)if(alive(i))g[ROW0+i]=(g[ROW0+i]+shift)&3;
  if(!g[SEALS]){g[PHASE]=2;g[REASON]=1;g[KIND]=0;return;}
 }
 start_clue(g[CLUE]);
}
void glimmer_tick(int mask,int cut){
 if(g[PHASE])return;
 if(cut){g[PHASE]=3;g[REASON]=cut==1?2:3;g[KIND]=0;return;}
 g[AGE]++;int edge=mask&~g[PREV];g[PREV]=mask;
 if(g[NOTICE]>0)g[NOTICE]--;
 if(g[PENDING]){
  if(edge&16)g[BLOCKED]++;
  if(--g[PENDING]==0){resolve();return;}
  clue_tick();return;
 }
 if(edge&1)g[SYMBOL]=(g[SYMBOL]+4)%5;
 else if(edge&2)g[SYMBOL]=(g[SYMBOL]+1)%5;
 if(edge&4)g[ROW]=(g[ROW]+3)&3;
 else if(edge&8)g[ROW]=(g[ROW]+1)&3;
 if(edge&32)g[WAITS]++;
 if(edge&16){
  int dup=0,id=-1;
  for(int i=0;i<g[COUNT];i++)if(g[MARK0+i]==g[SYMBOL]){
   if(!alive(i))dup=1;
   else if(g[ROW0+i]==g[ROW]&&(g[SEENROW]&g[SEENMARK]&(1<<i)))id=i;
  }
  if(dup){g[DUPLICATES]++;g[OUTCOME]=3;g[NOTICE]=72;}
  else {g[PENDING]=30;g[PENDINGROW]=g[ROW];g[PENDINGMARK]=g[SYMBOL];g[PENDINGID]=id;g[ACCEPTED]++;g[OUTCOME]=0;g[NOTICE]=0;}
 }
 clue_tick();
}
int glimmer_get(int f){return f<0||f>=NF?0:g[f];}
#ifdef NATIVE_TRACE
#include <stdio.h>
static void print_all(void){for(int i=0;i<NF;i++)printf("%s%d",i?",":"",g[i]);puts("");}
int main(void){char kind;int a,b,c;while(scanf(" %c",&kind)==1){if(kind=='b'){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;glimmer_begin(a,b,c);}else if(kind=='t'){if(scanf("%d%d",&a,&b)!=2)return 3;glimmer_tick(a,b);}else return 4;print_all();}return 0;}
#endif
