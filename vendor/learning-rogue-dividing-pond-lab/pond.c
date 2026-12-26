/* Learning Rogue - independent observation pond mechanics, 2026.
 * No upstream firmware, game source, media or original levels are used. */
#include <stdint.h>
#define W 22
#define H 11
#define N (W*H)
#define MAX_B 4
#define L 1
#define R 2
#define U 4
#define D 8
#define A 16
#define B 32
#define EMPTY 0
#define FENCE 1
#define POOL 2
#define GROW 3
typedef struct {int x,y,dx,dy;} Bead;
typedef struct {int count,period,markers,target,rockX,rockY,rockN;} Plan;
static const Plan fullPlan[8]={
 {2,13,7,88,9,3,0},{2,11,7,96,11,2,2},{3,13,8,99,7,4,3},{3,11,8,105,15,2,3},
 {3,10,8,109,5,7,3},{3,9,9,112,12,4,4},{4,11,9,114,8,2,4},{4,9,10,118,15,6,3}
};
static uint8_t board[N],seen[N];
static int queue[N];
static Bead beads[MAX_B];
static int phase,age,cx,cy,orient,markers,miss,closed,filled,goal,active,starts,score,count,period,reason,trail,ends,ax,ay,bx,by,prev,repeat,stage,trial,variant,growth;
static int inside(int x,int y){return x>=0&&x<W&&y>=0&&y<H;}
static int idx(int x,int y){return y*W+x;}
static int at(int x,int y){return inside(x,y)?board[idx(x,y)]:FENCE;}
static int occupied(int x,int y){for(int i=0;i<count;i++)if(beads[i].x==x&&beads[i].y==y)return 1;return 0;}
static void set(int x,int y,int v){if(inside(x,y))board[idx(x,y)]=(uint8_t)v;}
static int clamp(int a,int low,int hi){return a<low?low:a>hi?hi:a;}
static void update_score(void){int v=filled*4+closed*45+markers*12-miss*30;score=clamp(v,0,20000);}
static void end_test(void){
 update_score();
 if(closed>=2&&filled>=goal){phase=1;reason=0;}
 else if(miss>=3){phase=2;reason=1;}
 else if(markers<=0&&!active){phase=2;reason=2;}
}
static void erase_line(void){for(int i=0;i<N;i++)if(board[i]==GROW)board[i]=EMPTY;active=trail=ends=growth=0;}
static void fail(void){if(!active)return;erase_line();miss++;end_test();}
static void enq(int x,int y,int *tail){if(!inside(x,y))return;const int i=idx(x,y);if(seen[i]||board[i]!=EMPTY)return;seen[i]=1;queue[(*tail)++]=i;}
static void seal(void){
 if(!active)return;
 for(int i=0;i<N;i++){if(board[i]==GROW)board[i]=FENCE;seen[i]=0;}
 int head=0,tail=0;
 for(int i=0;i<count;i++)enq(beads[i].x,beads[i].y,&tail);
 while(head<tail){int n=queue[head++],x=n%W,y=n/W;enq(x-1,y,&tail);enq(x+1,y,&tail);enq(x,y-1,&tail);enq(x,y+1,&tail);}
 for(int i=0;i<N;i++)if(board[i]==EMPTY&&!seen[i]){board[i]=POOL;filled++;}
 active=ends=trail=growth=0;closed++;end_test();
}
static void plant(void){
 if(active||markers<=0||at(cx,cy)!=EMPTY)return;
 starts++;markers--;active=1;ends=0;trail=1;growth=0;ax=bx=cx;ay=by=cy;
 if(occupied(cx,cy)){fail();return;}set(cx,cy,GROW);update_score();
}
static void arm(int sign,int which,int *x,int *y){
 if(ends&which)return;
 int nx=*x+(orient?sign:0),ny=*y+(orient?0:sign);
 if(!inside(nx,ny)||at(nx,ny)!=EMPTY){ends|=which;return;}
 if(occupied(nx,ny)){fail();return;}
 *x=nx;*y=ny;set(nx,ny,GROW);trail++;
}
static void grow(void){
 if(!active)return;
 if(++growth<6)return;
 growth=0;
 arm(-1,1,&ax,&ay);if(!active)return;arm(1,2,&bx,&by);if(!active)return;
 if(ends==3)seal();
}
static void bead_axis(Bead *b,int horizontal){
 int *d=horizontal?&b->dx:&b->dy;
 int nx=b->x+(horizontal?*d:0),ny=b->y+(horizontal?0:*d);
 if(at(nx,ny)==GROW){fail();if(phase)return;}
 if(at(nx,ny)!=EMPTY){*d=-*d;nx=b->x+(horizontal?*d:0);ny=b->y+(horizontal?0:*d);}
 if(at(nx,ny)==GROW){fail();if(phase)return;}
 if(at(nx,ny)==EMPTY){b->x=nx;b->y=ny;}
}
static void move_beads(void){
 for(int i=0;i<count&&!phase;i++){bead_axis(&beads[i],1);if(!phase)bead_axis(&beads[i],0);}
}
void pond_begin(int istrial,int course,int v){
 trial=istrial?1:0;stage=clamp(course,0,7);variant=v&7;
 const int p=trial?variant:stage;const Plan plan=fullPlan[p];
 for(int i=0;i<N;i++)board[i]=EMPTY;
 if(!trial)for(int j=0;j<plan.rockN;j++)set(plan.rockX+(j&1),plan.rockY+j/2,FENCE);
 count=trial?2:plan.count;period=trial?(11+(variant%3)):plan.period;
 // Eight newly authored start configurations: reflected velocities and offsets,
 // not the original commercial playfield, levels or score/life parameters.
 int xs[4]={3+(p&1),15+(p%3),6+(p%2),18-(p%2)};
 int ys[4]={2+(p%2),7-(p%2),8-(p%3),3+(p%3)};
 for(int i=0;i<count;i++){beads[i].x=xs[i];beads[i].y=ys[i];beads[i].dx=(i==1||((p>>1)&1))?-1:1;beads[i].dy=(i&1)?-1:1;if(board[idx(xs[i],ys[i])])board[idx(xs[i],ys[i])]=EMPTY;}
 for(int i=count;i<MAX_B;i++){beads[i].x=beads[i].y=-1;beads[i].dx=beads[i].dy=0;}
 phase=age=miss=closed=filled=active=starts=reason=trail=ends=prev=repeat=growth=0;
 cx=11;cy=5;orient=0;ax=ay=bx=by=-1;
 markers=trial?6:plan.markers;goal=trial?(85+(variant%2)*3):plan.target;update_score();
}
void pond_tick(int mask,int cut){
 if(phase)return;
 if(cut){erase_line();phase=cut==1?3:2;reason=cut==1?3:4;update_score();return;}
 mask&=63;int edge=mask&~prev,dirs=mask&15,oldDirs=prev&15;
 age++;
 if(!active){
  if(dirs&&((dirs!=oldDirs)||++repeat>=6)){
   repeat=0;int dx=((dirs&R)!=0)-((dirs&L)!=0),dy=((dirs&D)!=0)-((dirs&U)!=0);
   cx=clamp(cx+dx,0,W-1);cy=clamp(cy+dy,0,H-1);
  }else if(!dirs)repeat=0;
  if(edge&B)orient^=1;
  if(edge&A)plant();
 }
 prev=mask;
 if(phase)return;
 // A bead moves one axis at a time, so it cannot tunnel through a completed fence.
 if(age%period==0)move_beads();
 if(!phase)grow();
}
int pond_get(int k){
 switch(k){case 0:return phase;case 1:return age;case 2:return cx;case 3:return cy;case 4:return orient;case 5:return markers;case 6:return miss;case 7:return closed;case 8:return filled;case 9:return goal;case 10:return active;case 11:return starts;case 12:return score;case 13:return count;case 14:return period;case 15:return reason;case 16:return trail;case 17:return ax;case 18:return ay;case 19:return bx;case 20:return by;case 21:return ends;case 22:return variant;case 23:return W;case 24:return H;case 25:return stage;case 26:return trial;case 27:return growth;case 28:return prev;case 29:return repeat;default:return -1;}
}
int pond_cell(int x,int y){return inside(x,y)?board[idx(x,y)]:-1;}
int pond_bead(int i,int f){if(i<0||i>=count)return -1;const Bead b=beads[i];switch(f){case 0:return b.x;case 1:return b.y;case 2:return b.dx;case 3:return b.dy;default:return -1;}}
#ifdef NATIVE_TRACE
#include <stdio.h>
static void dump(void){for(int i=0;i<30;i++)printf("%d ",pond_get(i));for(int y=0;y<H;y++)for(int x=0;x<W;x++)printf("%d ",pond_cell(x,y));for(int i=0;i<MAX_B;i++)for(int f=0;f<4;f++)printf("%d ",pond_bead(i,f));puts("");}
int main(void){int k,a,b,c;while(scanf("%d%d%d%d",&k,&a,&b,&c)==4){if(k==0)pond_begin(a,b,c);else pond_tick(a,b);dump();}return 0;}
#endif
