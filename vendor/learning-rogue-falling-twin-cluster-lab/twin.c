/* Original two-specimen classroom tray. No source game code/assets. */
enum { W=6,H=8,N=48 };
enum {PHASE,AGE,TRIAL,STAGE,VARIANT,BATCH,MODE,PREV,QUAL,MARKS,MARKCOUNT,SCORE,TARGET,PAIRSUSED,SUPPLY,PAIRLIVE,PX,PY,ORIENT,PA,PB,ID0,ID1,FALLCLOCK,SETTLECLOCK,FLASH,CHAIN,LASTCHAIN,BESTCHAIN,TOTALSTAGES,CHAINMASK,CHAINFALLS,FALLSINCE,CASCADES,CLEARS,LASTCOUNT,LASTGROUPS,LASTTYPES,CLEAR0,CLEAR1,CLEARGROUPS,CLEARCOUNT,CLEARTYPES,MAXGROUPS,REMOVED0,REMOVED1,REMOVED2,REMOVED3,RECENT0,RECENT1,RECENT2,RECENT3,DUPCLEAR,NEXTID,INITIALTOTAL,PAIRTOTAL,RETIRED,PLACEMENTS,SPLITFRAMES,SETTLEMOVES,LASTMOVE,CONTACT,LOCKX0,LOCKY0,LOCKX1,LOCKY1,REJECTS,ROTATIONS,MOVES,DROPS,SCANS,REASON,BOARD0,NF=BOARD0+N};
static int g[NF];
enum {L=1,R=2,U=4,D=8,A=16,B=32};
static const char *const columns[16][6]={
 {"2","1","41143","421","4","23"},
 {"13","21","","22111","31",""},
 {"444","21","443","433","",""},
 {"11411","3242","33","14","","11"},
 {"42","2","4","","4433","3431"},
 {"11423","2","31","23","233","34"},
 {"","14","21","41133","2344","223"},
 {"41","241","2","32","1441","124"},
 {"441","","413","4","224","23311"},
 {"31434","22332","32","1","23","1142"},
 {"12321","341","2","22","1112","24244"},
 {"324","331","11","32422","","21142"},
 {"2224","1","34244","121","11","444"},
 {"244","42244","23112","2","433","44311"},
 {"2342","23412","","33314","41","43334"},
 {"32221","214","4132","32313","","42142"}
};
static const int queue[16][3][2]={
 {{1,4},{1,2},{3,2}},
 {{2,1},{2,3},{4,3}},
 {{3,4},{1,4},{1,2}},
 {{1,3},{4,2},{3,1}},
 {{4,3},{4,1},{2,1}},
 {{1,3},{4,2},{3,1}},
 {{1,3},{4,2},{3,1}},
 {{4,1},{2,1},{2,3}},
 {{2,4},{1,3},{4,2}},
 {{2,3},{4,3},{4,1}},
 {{1,2},{3,2},{3,4}},
 {{1,3},{4,2},{3,1}},
 {{4,1},{2,1},{2,3}},
 {{3,4},{1,4},{1,2}},
 {{3,4},{1,4},{1,2}},
 {{2,1},{2,3},{4,3}}
};
static const int targets[16]={9,3,12,5,12,5,5,9,10,6,3,5,9,12,12,3};
static const int ox[4]={0,1,0,-1},oy[4]={1,0,-1,0};
static int shape(int cell){return cell&7;}
static int idof(int cell){return cell>>3;}
static int at(int x,int y){return y*W+x;}
static int *board(void){return &g[BOARD0];}
static int available(int x,int y){return x>=0&&x<W&&y>=0&&y<H&&board()[at(x,y)]==0;}
static int legal(int x,int y,int o){return available(x,y)&&available(x+ox[o],y+oy[o]);}
static int authored(void){return 2*(g[TRIAL]?g[VARIANT]:g[STAGE])+g[BATCH];}
static int newcell(int t){int id=g[NEXTID]++;return id*8+t;}
static int cellmask(int i){return 1<<(i%24);}
static int flagged(int i){return g[CLEAR0+i/24]&cellmask(i);}
static int board_count(void){int n=0;for(int i=0;i<N;i++)n+=board()[i]!=0;return n;}
static void fail(int reason){g[PHASE]=2;g[REASON]=reason;}
static void spawn(void){
 if(g[PAIRSUSED]>=g[SUPPLY]){fail(1);return;}
 g[PX]=2;g[PY]=6;g[ORIENT]=0;g[PAIRLIVE]=0;g[MODE]=0;
 if(!legal(g[PX],g[PY],g[ORIENT])){fail(2);return;}
 const int *p=queue[authored()][g[PAIRSUSED]];
 g[PA]=newcell(p[0]);g[PB]=newcell(p[1]);g[ID0]=idof(g[PA]);g[ID1]=idof(g[PB]);g[PAIRTOTAL]+=2;
 g[PAIRSUSED]++;g[PAIRLIVE]=1;g[FALLCLOCK]=g[SETTLECLOCK]=g[FLASH]=0;
 g[CHAIN]=g[CHAINMASK]=g[CHAINFALLS]=g[FALLSINCE]=g[LASTMOVE]=g[CONTACT]=0;
}
static void setup(int batch){
 g[BATCH]=batch;g[TARGET]=targets[authored()];g[PAIRSUSED]=0;g[SUPPLY]=3;g[MODE]=0;g[PAIRLIVE]=0;
 for(int i=0;i<N;i++)board()[i]=0;
 const char *const *layout=columns[authored()];
 for(int x=0;x<W;x++)for(int y=0;layout[x][y]&&y<H;y++){board()[at(x,y)]=newcell(layout[x][y]-'0');g[INITIALTOTAL]++;}
 g[CLEAR0]=g[CLEAR1]=g[CLEARGROUPS]=g[CLEARCOUNT]=g[CLEARTYPES]=0;
 spawn();
}
void twin_begin(int trial,int stage,int variant){
 for(int i=0;i<NF;i++)g[i]=0;
 g[TRIAL]=!!trial;g[STAGE]=stage&7;g[VARIANT]=variant&7;g[NEXTID]=1;setup(0);
}
static void lock_pair(void){
 const int x=g[PX],y=g[PY],o=g[ORIENT],sx=x+ox[o],sy=y+oy[o];
 g[CONTACT]=(!available(x,y-1)?1:0)|(!available(sx,sy-1)?2:0);
 g[LOCKX0]=x;g[LOCKY0]=y;g[LOCKX1]=sx;g[LOCKY1]=sy;
 board()[at(x,y)]=g[PA];board()[at(sx,sy)]=g[PB];g[PAIRLIVE]=0;g[PLACEMENTS]++;g[QUAL]=1;
 g[MODE]=2;g[SETTLECLOCK]=0;g[LASTMOVE]=0;
}
static int settle(void){
 int moved=0,mask=0;
 for(int x=0;x<W;x++)for(int y=1;y<H;y++){
  int from=at(x,y),to=at(x,y-1),cell=board()[from];
  if(cell&&!board()[to]){board()[to]=cell;board()[from]=0;moved++;
   if(idof(cell)==g[ID0])mask|=1;
   if(idof(cell)==g[ID1])mask|=2;
  }
 }
 g[LASTMOVE]=mask;g[SETTLEMOVES]+=moved;
 if(!g[CHAIN]&&(mask==1||mask==2))g[SPLITFRAMES]++;
 if(g[CHAIN]){g[FALLSINCE]+=moved;g[CHAINFALLS]+=moved;}
 return moved;
}
static void resolved(void){
 g[LASTCHAIN]=g[CHAIN];if(g[CHAIN]>g[BESTCHAIN])g[BESTCHAIN]=g[CHAIN];
 if(g[CHAIN]>=2&&g[CHAINFALLS]>0&&(g[CHAINMASK]&g[TARGET])==g[TARGET]){
  const int mark=1<<g[BATCH];if(!(g[MARKS]&mark)){g[MARKS]|=mark;g[MARKCOUNT]++;}
  if(g[BATCH]==1){g[PHASE]=1;return;}
  g[RETIRED]+=board_count();setup(1);return;
 }
 spawn();
}
static void scan(void){
 volatile int seen[N];int q[N],groups=0,count=0,types=0;for(int i=0;i<N;i++)seen[i]=0;g[SCANS]++;g[CLEAR0]=g[CLEAR1]=0;
 for(int i=0;i<N;i++){
  const int t=shape(board()[i]);if(!t||seen[i])continue;
  int n=1;seen[i]=1;q[0]=i;
  for(int h=0;h<n;h++){
   const int x=q[h]%W,y=q[h]/W;
   const int nx[4]={x-1,x+1,x,x},ny[4]={y,y,y-1,y+1};
   for(int j=0;j<4;j++)if(nx[j]>=0&&nx[j]<W&&ny[j]>=0&&ny[j]<H){
    int k=at(nx[j],ny[j]);if(!seen[k]&&shape(board()[k])==t){seen[k]=1;q[n++]=k;}
   }
  }
  if(n>=4){groups++;count+=n;types|=1<<(t-1);for(int j=0;j<n;j++)g[CLEAR0+q[j]/24]|=cellmask(q[j]);}
 }
 g[CLEARGROUPS]=groups;g[CLEARCOUNT]=count;g[CLEARTYPES]=types;
 if(groups){g[MODE]=3;g[FLASH]=8;if(groups>g[MAXGROUPS])g[MAXGROUPS]=groups;}
 else resolved();
}
static void remove_groups(void){
 int removed=0,types=0;
 for(int j=0;j<4;j++)g[RECENT0+j]=0;
 for(int i=0;i<N;i++)if(flagged(i)){
  const int cell=board()[i];if(!cell)continue;
  const int id=idof(cell)-1,part=id/30,bit=1<<(id%30);
  if(part<0||part>=4||(g[REMOVED0+part]&bit)){g[DUPCLEAR]++;continue;}
  g[REMOVED0+part]|=bit;g[RECENT0+part]|=bit;board()[i]=0;removed++;types|=1<<(shape(cell)-1);
 }
 if(removed>0){
  if(g[CHAIN]>0&&g[FALLSINCE]>0)g[CASCADES]++;
  g[CHAIN]++;g[TOTALSTAGES]++;g[CLEARS]+=removed;g[SCORE]+=removed*10*g[CHAIN];g[CHAINMASK]|=types;
  g[LASTCOUNT]=removed;g[LASTGROUPS]=g[CLEARGROUPS];g[LASTTYPES]=types;
 }
 g[CLEAR0]=g[CLEAR1]=g[CLEARGROUPS]=g[CLEARCOUNT]=g[CLEARTYPES]=0;
 g[FALLSINCE]=0;g[FLASH]=0;g[MODE]=2;g[SETTLECLOCK]=0;
}
void twin_tick(int keys,int cut){
 if(g[PHASE])return;
 if(cut){g[PHASE]=3;g[REASON]=cut==1?3:4;return;}
 g[AGE]++;int edge=keys&~g[PREV];g[PREV]=keys;
 if(g[MODE]==2){if(++g[SETTLECLOCK]>=3){g[SETTLECLOCK]=0;if(!settle())scan();}return;}
 if(g[MODE]==3){if(--g[FLASH]<=0)remove_groups();return;}
 const int dx=!!(edge&R)-!!(edge&L),rot=!!(edge&B)-!!(edge&A);
 if(dx){int x=g[PX]+dx;if(legal(x,g[PY],g[ORIENT])){g[PX]=x;g[MOVES]++;g[QUAL]=1;g[MODE]=1;}else g[REJECTS]++;}
 if(rot){int o=(g[ORIENT]+rot+4)&3;if(legal(g[PX],g[PY],o)){g[ORIENT]=o;g[ROTATIONS]++;g[QUAL]=1;g[MODE]=1;}else g[REJECTS]++;}
 if((edge&D)&&g[MODE]==0)g[MODE]=1;
 if(g[MODE]==0)return;
 const int period=(keys&D)?3:18;
 if(++g[FALLCLOCK]>=period){
  g[FALLCLOCK]=0;if(legal(g[PX],g[PY]-1,g[ORIENT])){g[PY]--;g[DROPS]++;g[QUAL]=1;}
  else lock_pair();
 }
}
int twin_get(int i){return i>=0&&i<NF?g[i]:0;}
#ifdef NATIVE_TRACE
#include <stdio.h>
int main(void){char op;int x,y,z;while(scanf(" %c",&op)==1){if(op=='b'){if(scanf("%d%d%d",&x,&y,&z)!=3)return 2;twin_begin(x,y,z);}else if(op=='t'){if(scanf("%d%d",&x,&y)!=2)return 3;twin_tick(x,y);}else return 4;for(int i=0;i<NF;i++)printf("%s%d",i?",":"",g[i]);puts("");}return 0;}
#endif
