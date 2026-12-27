#include "shape.h"
/* Original paper-geometry competition. Each array is one independent notebook.
 * The opponent's placement is private. Only public counts and observations
 * enter the pure coordinate-selection function. There are no sensed entities
 * or physical-world systems. All arithmetic is about a fictional paper board. */
enum {L=1,R=2,U=4,D=8,A=16,B=32};
typedef struct {int board[SH_MAX],seen[SH_MAX],rows[5],cols[6],complete;} Notebook;
static Notebook player,rival;
static int w,h,n,count,len[3],stage,variant,small,timed,mode,phase,reason,cur,rot,placed,turn,budget,age,event,qualified,score,lastMine,lastCpu,cpuTurns;
static uint32_t cpuSeed;
static uint32_t mix(uint32_t x){x^=x>>16;x*=UINT32_C(0x7feb352d);x^=x>>15;x*=UINT32_C(0x846ca68b);return x^(x>>16);}
static int pop(int x){int k=0;while(x){k+=x&1;x>>=1;}return k;}
static void zero(Notebook *p){for(int i=0;i<SH_MAX;i++)p->board[i]=p->seen[i]=0;for(int i=0;i<5;i++)p->rows[i]=0;for(int i=0;i<6;i++)p->cols[i]=0;p->complete=0;}
static int fits(const Notebook*p,int at,int direction,int length){
 int x=at%w,y=at/w;
 if(at<0||at>=n||(!direction&&x+length>w)||(direction&&y+length>h))return 0;
 for(int j=0;j<length;j++)if(p->board[at+j*(direction?w:1)])return 0;
 return 1;
}
static void insert(Notebook*p,int at,int direction,int length,int id){
 for(int j=0;j<length;j++){int k=at+j*(direction?w:1);p->board[k]=id;p->rows[k/w]++;p->cols[k%w]++;}
}
/* Distinct component identities, not aggregate occupancy, decide completion.
 * An occupied cell is unlabeled until every cell of its actual strip is checked. */
static int check(Notebook*p,int at){
 int id=p->board[at];p->seen[at]=id?2:1;if(!id)return 1;
 for(int i=0;i<n;i++)if(p->board[i]==id&&!p->seen[i])return 2;
 p->complete|=1<<(id-1);
 for(int i=0;i<n;i++)if(p->board[i]==id)p->seen[i]=2+id;
 return 3;
}
/* Pure, limited to public clues and observed cells. No Notebook pointer and no
 * reference to either private board. Identical observations = identical choice. */
int shape_choose_observed(int width,int height,const int *seen,const int *rows,const int *cols,uint32_t seed,int t,int strength){
 int rr[5],cc[6],ur[5]={0},uc[6]={0};
 for(int y=0;y<height;y++)rr[y]=rows[y];
 for(int x=0;x<width;x++)cc[x]=cols[x];
 for(int y=0;y<height;y++)for(int x=0;x<width;x++){
  int v=seen[y*width+x];if(v>=2){rr[y]--;cc[x]--;}if(!v){ur[y]++;uc[x]++;}
 }
 int best=-1,bestRank=-1;
 for(int p=0;p<width*height;p++)if(!seen[p]){
  int y=p/width,x=p%width;
  if(rr[y]<=0||cc[x]<=0)continue;
  int probability=600*rr[y]*cc[x]/(ur[y]*uc[x]);
  int random=(int)(mix(seed^(uint32_t)(t*257+p*701))%1000u);
  int rank=probability*strength+random;
  if(rank>bestRank){best=p;bestRank=rank;}
 }
 /* Valid states with unconfirmed strips always have at least one feasible cell.
  * Defensive fallback is still only a public unchecked coordinate. */
 if(best<0)for(int p=0;p<width*height;p++)if(!seen[p])return p;
 return best;
}
void shape_begin(int st,int sm,uint32_t sd,int tm){
 static const int widths[8]={5,5,5,6,5,6,6,6};
 static const int lengths[8][3]={{2,3,0},{2,2,0},{3,3,0},{2,3,2},{3,2,2},{2,4,2},{3,3,2},{3,2,4}};
 static const int budgets[8]={15,14,16,18,16,19,20,21};
 small=!!sm;stage=small?8:(st>=0&&st<8?st:0);variant=small?(int)(sd&7u):0;timed=!!tm;
 w=small?5:widths[stage];h=5;n=w*h;
 if(small){len[0]=2;len[1]=3;len[2]=0;count=2;budget=8;}
 else{for(int i=0;i<3;i++)len[i]=lengths[stage][i];count=len[2]?3:2;budget=budgets[stage];}
 zero(&player);zero(&rival);
 uint32_t q=mix(UINT32_C(0x47b124a3)+(uint32_t)(stage*47+variant*103));
 cpuSeed=mix(q^UINT32_C(0x3398c42d));
 for(int j=0;j<count;j++){
  q=mix(q+(uint32_t)(j+1)*UINT32_C(0x127));
  int start=(int)(q%(uint32_t)(2*n));
  for(int i=0;i<2*n;i++){int trial=(start+i)%(2*n),at=trial/2,d=trial&1;
   if(fits(&rival,at,d,len[j])){insert(&rival,at,d,len[j],j+1);break;}}
 }
 mode=phase=reason=cur=rot=placed=turn=age=event=qualified=score=cpuTurns=0;lastMine=lastCpu=-1;
}
static void end(int p,int r){phase=p;reason=r;event=0;if(p==1)score=1000-20*turn;}
int shape_act(int k){
 if(phase)return 0;
 int x=cur%w,y=cur/w,old=cur;
 if(k==L&&x>0)cur--;else if(k==R&&x<w-1)cur++;else if(k==U&&y>0)cur-=w;else if(k==D&&y<h-1)cur+=w;
 if(cur!=old){event=0;return 1;}
 if(k==B&&!mode){rot^=1;event=0;return 1;}
 if(k!=A)return 0;
 if(!mode){
  if(!fits(&player,cur,rot,len[placed])){event=1;return 1;}
  insert(&player,cur,rot,len[placed],placed+1);placed++;rot=0;event=2;
  if(placed==count){mode=1;cur=0;event=0;}
  return 1;
 }
 if(rival.seen[cur]){event=3;return 1;}
 lastMine=cur;event=3+check(&rival,cur);turn++;qualified=1;
 if(rival.complete==(1<<count)-1){end(1,0);return 1;}
 lastCpu=shape_choose_observed(w,h,player.seen,player.rows,player.cols,cpuSeed,cpuTurns,small?0:stage/2);
 if(lastCpu>=0){check(&player,lastCpu);cpuTurns++;}
 if(player.complete==(1<<count)-1){end(2,1);return 1;}
 if(turn>=budget){end(2,2);return 1;}
 return 1;
}
int shape_tick(void){if(phase)return 0;age++;if(timed&&age>=550){end(2,3);return 1;}return 1;}
/* Public presentation boundary: no rival board, seed for CPU, or unresolved
 * individual identity here. Public row/column totals are explicit clues.
 * Out-of-range index returns -1 rather than adjacent private memory. */
int shape_get(int i){
 switch(i){
  case 0:return phase;case 1:return reason;case 2:return stage;case 3:return variant;
  case 4:return w;case 5:return h;case 6:return count;case 7:return len[0];case 8:return len[1];case 9:return len[2];
  case 10:return mode;case 11:return cur;case 12:return rot;case 13:return placed;case 14:return turn;case 15:return budget;
  case 16:return event;case 17:return qualified;case 18:return age;case 19:return score;case 20:return lastMine;case 21:return lastCpu;
  case 22:return cpuTurns;case 23:return pop(rival.complete);case 24:return pop(player.complete);
  case 25:return !mode?fits(&player,cur,rot,len[placed]):0;
 }
 if(i>=26&&i<56)return player.board[i-26];
 if(i>=56&&i<86)return rival.seen[i-56];
 if(i>=86&&i<116)return player.seen[i-86];
 /* Hide rival clues until actual human placement completes. */
 if(i>=116&&i<121)return mode?rival.rows[i-116]:0;
 if(i>=121&&i<127)return mode?rival.cols[i-121]:0;
 if(i>=127&&i<132)return player.rows[i-127];
 if(i>=132&&i<138)return player.cols[i-132];
 return -1;
}
