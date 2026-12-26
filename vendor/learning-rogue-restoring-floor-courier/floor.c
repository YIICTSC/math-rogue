/* Independent, fictional Learning Rogue sorting-floor observation puzzle. */
#define W 16
#define H 10
#define N (W*H)
#define M 5
#define F 37
#define AIR 0
#define WALL 1
#define HOLLOW 2
#define LADDER 3
#define EXIT 4
static int floors[N],holes[N];
typedef struct {int x,y,state;} Marker;
static Marker markers[M];
static int phase,age,x,y,bx,by,bot,engaged,digs,invalid,restored,fall,botfall,released,collected,carry,goal,score,stage,trial,variant,reason,prev,held,repeat,moves,exitvisits,count,startx,trapx,dropx,mirror,life,opena,openb,lastdig,caught;
static int tile(int x0,int y0){return x0<0||x0>=W||y0<0||y0>=H?WALL:floors[y0*W+x0];}
static int timer(int x0,int y0){return x0<0||x0>=W||y0<0||y0>=H?0:holes[y0*W+x0];}
static int pass(int x0,int y0){int t=tile(x0,y0);return t==AIR||t==LADDER||t==EXIT||(t==HOLLOW&&timer(x0,y0)>0);}
static int ladder(int x0,int y0){int t=tile(x0,y0);return t==LADDER||t==EXIT;}
static int tx(int a){return mirror?W-1-a:a;}
static void set(int x0,int y0,int t){floors[y0*W+tx(x0)]=t;}
static void mark(int i,int a,int b,int state){markers[i]=(Marker){tx(a),b,state};}
void floor_begin(int t,int s,int v){
 trial=t!=0;stage=s&7;variant=v&7;int z=trial?variant:stage;mirror=z&1;int p=4+(z/2)%2,initialbot=11+(z/4)%2;
 phase=age=engaged=digs=invalid=restored=fall=botfall=released=collected=carry=score=reason=prev=held=repeat=moves=exitvisits=opena=openb=caught=0;lastdig=-1;bot=1;
 startx=x=tx(p);y=2;bx=tx(initialbot);by=2;trapx=tx(p-1);dropx=tx(p+1);life=150+((z/2)%4)*6;
 count=trial?3:4+(z>=4);goal=count;
 for(int j=0;j<N;j++){floors[j]=AIR;holes[j]=0;}
 for(int a=0;a<W;a++){set(a,0,WALL);set(a,H-1,WALL);}
 for(int b=1;b<H-1;b++){set(0,b,WALL);set(W-1,b,WALL);}
 for(int a=1;a<W-1;a++){set(a,3,WALL);set(a,6,WALL);}
 for(int b=1;b<H-1;b++){set(2,b,LADDER);set(13,b,LADDER);}
 set(2,1,EXIT);set(p-1,3,HOLLOW);set(p+1,3,HOLLOW);set(p-1,4,WALL); /* closed pocket under optional trap */
 set(7+(z%3),6,HOLLOW);set(4+(z/2)%3,6,HOLLOW);
 for(int a=0;a<M;a++)markers[a]=(Marker){0,0,3};
 mark(0,7+z%3,5,0);mark(1,10+z%3,8,0);mark(2,initialbot,2,1);
 if(!trial)mark(3,10+(z%3),2,0);
 if(count==5)mark(4,3+(z%2),5,0);
}
static void fail(int why){phase=2;reason=why;}
static void expire(void){
 for(int i=0;i<N;i++)if(holes[i]>0&&--holes[i]==0){
  restored++;
  int a=i%W,b=i/W;
  if(x==a&&y==b){fail(2);return;}
  for(int k=0;k<count;k++)if(markers[k].state==0&&markers[k].x==a&&markers[k].y==b){fail(5);return;}
 }
}
static int supported(void){return ladder(x,y)||!pass(x,y+1);}
static void dig(int dir){
 int a=x+dir,b=y+1;
 if(!supported()||tile(a,b)!=HOLLOW||timer(a,b)>0){invalid++;return;}
 holes[b*W+a]=life;lastdig=b*W+a;digs++;engaged=1;if(dir<0)opena++;else openb++;
}
static void move(int d){
 int nx=x,ny=y;if(d==1)nx--;else if(d==2)nx++;else if(d==4){if(ladder(x,y))ny--;else return;}else if(d==8){if(ladder(x,y)||ladder(x,y+1))ny++;else return;}
 if(!pass(nx,ny)||(nx==x&&ny==y))return;
 x=nx;y=ny;moves++;engaged=1;if(tile(x,y)==EXIT)exitvisits++;
}
static void gravity(void){
 if(!ladder(x,y)&&pass(x,y+1)){y++;fall++;if(tile(x,y)==EXIT)exitvisits++;}
 int just=-1;
 if(bot==1&&!ladder(bx,by)&&pass(bx,by+1)){
  by++;botfall++;
  if(tile(bx,by)==HOLLOW&&timer(bx,by)>0&&markers[2].state==1){
   markers[2]=(Marker){bx,by,0};just=2;released++;bot=2;bx=tx(14);by=1;
  }
 }
 for(int k=0;k<count;k++)if(k!=just&&markers[k].state==0&&!ladder(markers[k].x,markers[k].y)&&pass(markers[k].x,markers[k].y+1))markers[k].y++;
}
static void bot_move(void){
 if(bot!=1||!engaged||(!ladder(bx,by)&&pass(bx,by+1)))return;
 int aim=y==by?x:startx,dir=(aim>bx)-(aim<bx);
 if(dir&&pass(bx+dir,by))bx+=dir;
 if(markers[2].state==1){markers[2].x=bx;markers[2].y=by;}
}
static void check(void){
 if(bot==1&&x==bx&&y==by){caught++;fail(1);return;}
 for(int i=0;i<count;i++)if(markers[i].state==0&&markers[i].x==x&&markers[i].y==y){markers[i].state=2;collected++;if(i==2)carry=1;}
 if(collected==count&&carry&&released==1&&tile(x,y)==EXIT){phase=1;score=collected*150+released*200+(restored>0?12:0)+(moves<250?250-moves:0);}
}
void floor_tick(int mask,int stop){
 if(phase)return;
 if(stop){phase=stop==1?3:2;reason=stop==1?3:4;return;}
 age++;expire();if(phase)return;int edge=mask&~prev;prev=mask;
 if(edge&16)dig(-1);
 if(edge&32)dig(1);
 int d=mask&1?1:mask&2?2:mask&4?4:mask&8?8:0;
 if(!d){held=repeat=0;}
 else if(d!=held){held=d;repeat=0;move(d);}
 else if(++repeat>=7){repeat=0;move(d);}
 if(age%6==0)gravity();
 if(age%8==0)bot_move();
 check();
}
int floor_get(int f){switch(f){
 case 0:return phase;case 1:return age;case 2:return x;case 3:return y;case 4:return bx;case 5:return by;case 6:return bot;case 7:return engaged;case 8:return digs;case 9:return invalid;case 10:return restored;case 11:return fall;case 12:return botfall;case 13:return released;case 14:return collected;case 15:return carry;case 16:return goal;case 17:return score;case 18:return stage;case 19:return trial;case 20:return variant;case 21:return reason;case 22:return prev;case 23:return held;case 24:return repeat;case 25:return moves;case 26:return exitvisits;case 27:return count;case 28:return startx;case 29:return trapx;case 30:return dropx;case 31:return mirror;case 32:return life;case 33:return opena;case 34:return openb;case 35:return lastdig;case 36:return caught;default:return -999;
}}
int floor_cell(int i,int field){if(i<0||i>=N)return -999;return field==0?floors[i]:field==1?holes[i]:-999;}
int floor_marker(int i,int field){if(i<0||i>=M)return -999;return field==0?markers[i].x:field==1?markers[i].y:field==2?markers[i].state:-999;}
#ifdef NATIVE_TRACE
#include <stdio.h>
int main(void){int cmd,a,b,c;while(scanf("%d%d%d%d",&cmd,&a,&b,&c)==4){if(!cmd)floor_begin(a,b,c);else floor_tick(a,b);for(int f=0;f<F;f++)printf("%d ",floor_get(f));for(int i=0;i<N;i++)for(int f=0;f<=1;f++)printf("%d ",floor_cell(i,f));for(int i=0;i<M;i++)for(int f=0;f<3;f++)printf("%d%c",floor_marker(i,f),i==M-1&&f==2?'\n':' ');}return 0;}
#endif
