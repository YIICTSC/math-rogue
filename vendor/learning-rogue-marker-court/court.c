/* Independent abstract school-table contest. Public traditional rules; no ported code. */
#ifdef COURT_NATIVE
#include <stdio.h>
#endif
#define N 18
#define M 12
#define RESERVE 6
#define MAX_LOG 320
#define HISTORY 144
#define L 1
#define R 2
#define U 4
#define D 8
#define A 16
#define B 32
#define EX(name) __attribute__((visibility("default"))) int name
typedef unsigned int uint;
static const int lines[M][3]={{0,1,2},{3,4,5},{6,7,8},{9,10,11},{12,13,14},{15,16,17},{0,6,12},{1,7,13},{2,8,14},{3,9,15},{4,10,16},{5,11,17}};
/* The challenge openings are replayed legal histories, never state injection. */
static const int opening_len[9]={10,20,22,20,22,18,10,10,10};
static const int openings[9][32][3]={
{{-1,9,-1},{-1,16,-1},{-1,15,-1},{-1,1,-1},{-1,2,-1},{-1,4,-1},{-1,3,4},{-1,17,-1},{-1,10,-1},{-1,4,-1}},
{{-1,5,-1},{-1,7,-1},{-1,0,-1},{-1,10,-1},{-1,1,-1},{-1,9,-1},{-1,2,10},{-1,4,-1},{-1,6,-1},{-1,10,-1},{-1,12,4},{-1,11,5},{2,8,-1},{10,16,-1},{8,14,-1},{11,5,-1},{12,13,-1},{5,11,-1},{14,8,-1},{16,15,-1}},
{{-1,4,-1},{-1,7,-1},{-1,3,-1},{-1,13,-1},{-1,5,13},{-1,6,-1},{-1,0,-1},{-1,8,0},{-1,16,-1},{-1,15,-1},{-1,1,-1},{-1,14,-1},{4,10,-1},{15,9,-1},{3,4,9},{6,0,-1},{10,11,-1},{0,6,1},{11,10,14},{7,3,-1},{10,11,-1},{3,7,11}},
{{-1,8,-1},{-1,0,-1},{-1,13,-1},{-1,7,-1},{-1,5,-1},{-1,12,-1},{-1,2,-1},{-1,6,2},{-1,2,-1},{-1,17,-1},{-1,14,17},{-1,11,-1},{5,4,-1},{11,17,-1},{2,1,-1},{17,11,-1},{4,10,-1},{11,5,-1},{1,2,5},{0,1,-1}},
{{-1,2,-1},{-1,15,-1},{-1,7,-1},{-1,16,-1},{-1,13,-1},{-1,1,-1},{-1,6,-1},{-1,17,13},{-1,3,-1},{-1,12,-1},{-1,8,12},{-1,14,-1},{7,13,-1},{16,10,-1},{13,7,14},{10,11,-1},{7,13,-1},{15,16,-1},{13,14,1},{16,5,3},{6,0,-1},{5,9,-1}},
{{-1,13,-1},{-1,9,-1},{-1,1,-1},{-1,15,-1},{-1,7,15},{-1,16,-1},{-1,2,-1},{-1,10,-1},{-1,17,-1},{-1,11,17},{-1,0,16},{-1,17,-1},{7,6,-1},{9,8,-1},{6,12,-1},{8,9,13},{2,8,-1},{9,3,-1}},
{{-1,2,-1},{-1,4,-1},{-1,7,-1},{-1,15,-1},{-1,5,-1},{-1,10,-1},{-1,13,-1},{-1,6,-1},{-1,0,-1},{-1,3,-1}},
{{-1,9,-1},{-1,11,-1},{-1,16,-1},{-1,5,-1},{-1,6,-1},{-1,17,16},{-1,10,-1},{-1,3,-1},{-1,15,-1},{-1,4,10}},
{{-1,9,-1},{-1,15,-1},{-1,3,-1},{-1,1,-1},{-1,11,-1},{-1,16,-1},{-1,10,15},{-1,15,-1},{-1,17,-1},{-1,14,-1}}
};
typedef struct {int b[N],reserve[2],turn,pending,phase,reason,selected,cursor,stage,shortMode,untimed,age,played,moved,flew,retired[2],placements[2],turns,quiet,lastLines,lastOwnFrom,lastOwnTo,lastOwnRet,lastCpuFrom,lastCpuTo,lastCpuRet,dual,logN,log[MAX_LOG],historyN;uint hashes[HISTORY];} Game;
static Game g;
static int count(int t){int n=0;for(int i=0;i<N;i++)n+=g.b[i]==t+1;return n;}
static int adjacent(int f,int d){if(f<0||d<0||f>=N||d>=N)return 0;int x=f%6,y=f/6,a=d%6,b=d/6;return (x==a&&(y-b==1||b-y==1))||(y==b&&(x-a==1||a-x==1)&&(x/3==a/3||y==1));}
static int mills(int t){int m=0;for(int i=0;i<M;i++)if(g.b[lines[i][0]]==t+1&&g.b[lines[i][1]]==t+1&&g.b[lines[i][2]]==t+1)m|=1<<i;return m;}
static int pop(int v){int n=0;while(v){n+=v&1;v>>=1;}return n;}
static int protectedAt(int t,int x){int m=mills(t);for(int i=0;i<M;i++)if((m&(1<<i))&&(lines[i][0]==x||lines[i][1]==x||lines[i][2]==x))return 1;return 0;}
static int mayRetire(int t,int x){if(x<0||x>=N||g.b[x]!=t+1)return 0;if(!protectedAt(t,x))return 1;for(int i=0;i<N;i++)if(g.b[i]==t+1&&!protectedAt(t,i))return 0;return 1;}
static int legal(int t,int f,int d){if(d<0||d>=N||g.b[d])return 0;if(g.reserve[t])return f==-1;if(f<0||f>=N||g.b[f]!=t+1)return 0;return count(t)==3||adjacent(f,d);}
static int canMove(int t){for(int f=-1;f<N;f++)for(int d=0;d<N;d++)if(legal(t,f,d))return 1;return 0;}
/* Base-3 board occupancy and turn fit exactly in u32. 
   Reserves only decrease during placement, so positions cannot repeat across differing reserve counts.
   Reset history on every placement or retirement, thus 3^18*2 fits exactly. */
static uint repeatKey(void){uint k=0;for(int i=0;i<N;i++)k=k*3+(uint)g.b[i];return k*2+(uint)g.turn;}
static void finish(int winner,int reason){g.phase=winner==0?1:winner==1?2:3;g.reason=reason;g.pending=0;g.selected=-1;}
static void endTurn(void){g.pending=0;g.selected=-1;g.turn^=1;g.turns++;if(!g.reserve[0]&&!g.reserve[1]&&count(g.turn)<3){finish(g.turn^1,1);return;}if(!canMove(g.turn)){finish(g.turn^1,2);return;}uint h=repeatKey();int repeats=1;for(int i=0;i<g.historyN;i++)repeats+=g.hashes[i]==h;if(repeats>=3){finish(2,3);return;}if(g.historyN<HISTORY)g.hashes[g.historyN++]=h;if(g.quiet>=42||g.turns>=130){finish(2,4);}}
static void motion(int f,int d){int t=g.turn,old=mills(t),flying=(f>=0&&count(t)==3&&!adjacent(f,d));g.quiet++;
 if(f>=0){g.b[f]=0;if(t==0){g.moved++;g.flew+=flying;}}else{g.reserve[t]--;g.placements[t]++;g.quiet=0;g.historyN=0;}
 g.b[d]=t+1;g.selected=-1;int made=mills(t)&~old;
 if(t==0){g.played++;g.lastLines=pop(made);g.dual+=g.lastLines>1;g.lastOwnFrom=f;g.lastOwnTo=d;g.lastOwnRet=-1;}else{g.lastCpuFrom=f;g.lastCpuTo=d;g.lastCpuRet=-1;}
 g.pending=made&&count(t^1);if(!g.pending)endTurn();}
static void retire(int x){int t=g.turn;g.b[x]=0;g.retired[t]++;g.quiet=0;g.historyN=0;if(t==0)g.lastOwnRet=x;else g.lastCpuRet=x;endTurn();}
static int degree(int d){int n=0;for(int i=0;i<N;i++)n+=adjacent(d,i);return n;}
static int weight(int t,int f,int d){int old=mills(t);if(f>=0)g.b[f]=0;g.b[d]=t+1;int s=100*pop(mills(t)&~old);
 for(int k=0;k<M;k++){int a=0,b=0,z=0;for(int j=0;j<3;j++){int v=g.b[lines[k][j]];a+=v==t+1;b+=v==2-t;z+=v==0;}if(a==2&&z==1)s+=9;if(b==2&&z==1)s-=11;}
 g.b[d]=0;if(f>=0)g.b[f]=t+1;return s+degree(d);}
static int retirementWeight(int t,int x){int s=degree(x);for(int k=0;k<M;k++){int n=0,contains=0;for(int j=0;j<3;j++){int i=lines[k][j];n+=g.b[i]==2-t;contains|=i==x;}if(contains&&n==2){int z=0;for(int j=0;j<3;j++)z+=g.b[lines[k][j]]==0;if(z==1)s+=12;}}return s;}
static void cpu(void){if(g.turn!=1||g.phase||g.pending)return;int bf=-2,bd=-1,best=-10000;
 for(int f=-1;f<N;f++)for(int d=0;d<N;d++)if(legal(1,f,d)){int w=weight(1,f,d);if(w>best){best=w;bf=f;bd=d;}}
 if(bd<0){finish(0,2);return;}motion(bf,bd);
 if(g.pending){int k=-1,s=-10000;for(int i=0;i<N;i++)if(mayRetire(0,i)){int w=retirementWeight(1,i);if(w>s){s=w;k=i;}}if(k>=0)retire(k);}
}
static void record(int n){if(g.logN<MAX_LOG)g.log[g.logN++]=n;else finish(2,4);}
static int click(int n){if(g.phase||g.turn||n<-1||n>=N)return 0;
 if(n==-1){if(!g.pending&&g.selected>=0){g.selected=-1;return 1;}return 0;}
 g.cursor=n;
 if(g.pending){if(!mayRetire(1,n))return 0;retire(n);record(n);if(!g.phase)cpu();return 1;}
 if(g.reserve[0]){if(!legal(0,-1,n))return 0;motion(-1,n);record(n);if(!g.phase&&!g.pending)cpu();return 1;}
 if(g.b[n]==1){if(g.selected!=n){g.selected=n;return 1;}return 0;}
 if(g.selected<0||!legal(0,g.selected,n))return 0;int f=g.selected;motion(f,n);record(f);record(n);if(!g.phase&&!g.pending)cpu();return 1;}
EX(court_begin)(int stage,int shortMode,int untimed){for(unsigned i=0;i<sizeof(g);i++)((volatile unsigned char*)&g)[i]=0;g.stage=shortMode?8:(stage<0||stage>7?0:stage);g.shortMode=!!shortMode;g.untimed=!!untimed;g.reserve[0]=g.reserve[1]=RESERVE;g.selected=-1;g.lastOwnFrom=g.lastOwnTo=g.lastOwnRet=g.lastCpuFrom=g.lastCpuTo=g.lastCpuRet=-1;
 const int (*p)[3]=openings[g.stage];for(int i=0;i<opening_len[g.stage];i++){int f=p[i][0],d=p[i][1],r=p[i][2];if(g.phase||!legal(g.turn,f,d))return -1;motion(f,d);if(g.pending){if(!mayRetire(g.turn^1,r))return -2;retire(r);}else if(r!=-1)return -3;}
 if(g.phase||g.turn||g.pending)return -4;g.played=g.moved=g.flew=g.dual=g.lastLines=0;g.lastOwnFrom=g.lastOwnTo=g.lastOwnRet=g.lastCpuFrom=g.lastCpuTo=g.lastCpuRet=-1;g.cursor=0;return 0;}
EX(court_tick)(int held,int input){(void)held;if(g.phase)return g.phase;if(input&64)return g.phase;g.age++;int c=g.cursor;
 if(input&L)c=(c/6)*6+(c%6+5)%6;
 else if(input&R)c=(c/6)*6+(c%6+1)%6;
 if(input&U)c=((c/6+2)%3)*6+c%6;
 else if(input&D)c=((c/6+1)%3)*6+c%6;
 g.cursor=c;
 if(input&B)click(-1);else if(input&A)click(c);
 if(g.shortMode&&!g.untimed&&!g.phase&&g.age>=1100){g.phase=2;g.reason=5;g.pending=0;g.selected=-1;}
 return g.phase;}
EX(court_replay)(int n){return click(n);}
EX(court_restore_age)(int n){if(n<0||n>200000||g.phase)return 0;g.age=n;return 1;}
EX(court_record)(int i){return (i>=0&&i<g.logN)?g.log[i]:-2;}
EX(court_line)(int i,int j){return i>=0&&i<M&&j>=0&&j<3?lines[i][j]:-1;}
EX(court_edge)(int f,int d){return adjacent(f,d);}
EX(court_history)(int stage,int n,int col){return stage>=0&&stage<=8&&n>=0&&n<opening_len[stage]&&col>=0&&col<3?openings[stage][n][col]:-2;}
EX(court_history_len)(int stage){return stage>=0&&stage<=8?opening_len[stage]:0;}
EX(court_fields)(void){return 104;}
EX(court_get)(int i){
 switch(i){
 case 0:return g.phase;case 1:return g.reason;case 2:return g.age;case 3:return g.stage;case 4:return g.turn;case 5:return g.pending;case 6:return g.cursor;case 7:return g.selected;
 case 8:return g.reserve[0];case 9:return g.reserve[1];case 10:return count(0);case 11:return count(1);case 12:return g.played;case 13:return g.moved;case 14:return g.flew;case 15:return g.retired[0];case 16:return g.retired[1];case 17:return g.placements[0];case 18:return g.placements[1];case 19:return g.turns;case 20:return g.quiet;case 21:return g.lastLines;case 22:return g.lastOwnFrom;case 23:return g.lastOwnTo;case 24:return g.lastOwnRet;case 25:return g.lastCpuFrom;case 26:return g.lastCpuTo;case 27:return g.lastCpuRet;case 28:return g.dual;case 29:return g.logN;case 30:return g.phase==1?300+50*count(0)+35*g.retired[0]+10*g.flew:0;case 31:return mills(0);case 32:return mills(1);case 33:return g.shortMode;case 34:return g.untimed;case 35:return g.historyN;case 36:return g.age<1100?1100-g.age:0;
 default:break;}
 if(i>=37&&i<55)return g.b[i-37];
 if(i>=55&&i<73)return protectedAt(0,i-55)||protectedAt(1,i-55);
 if(i>=73&&i<91){int x=i-73;return g.phase?0:g.pending?mayRetire(1,x):g.reserve[0]?legal(0,-1,x):g.b[x]==1||(g.selected>=0&&legal(0,g.selected,x));}
 if(i>=91&&i<103)return ((mills(0)>> (i-91))&1)+2*((mills(1)>>(i-91))&1);
 if(i==103)return g.reserve[0]?0:count(0)==3?2:1;
 return 0;}
#ifdef COURT_NATIVE
int main(void){int code,a,b,c;while(scanf("%d %d %d %d",&code,&a,&b,&c)==4){int result;
 if(code==0)result=court_begin(a,b,c);else if(code==1)result=court_tick(a,b);else if(code==2)result=court_replay(a);else if(code==3)result=court_restore_age(a);else return 2;
 printf("%d",result);for(int i=0;i<court_fields();i++)printf(" %d",court_get(i));puts("");}return 0;}
#endif
