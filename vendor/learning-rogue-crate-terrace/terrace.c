/* Original Learning Rogue rules and levels; no upstream implementation was used. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
typedef struct {int n,p,count,b[2],g[2];const char *floors;} Board;
static const Board levels[9]={
 {5,2,1,{11,-1},{0,-1},"0000001110011100000000000"},
 {5,17,1,{8,-1},{19,-1},"0000001#10011100010000000"},
 {5,20,1,{6,-1},{14,-1},"00000011#0012100111000000"},
 {6,34,2,{20,15},{28,0},"0000000111100122#0011110000100000000"},
 {6,25,2,{14,20},{30,7},"00000001#10001221001121000#110000000"},
 {6,12,2,{13,28},{9,1},"00000001111001221001#210011110000000"},
 {6,17,2,{20,13},{12,0},"000000011#10012210011#10011110000000"},
 {6,10,2,{28,20},{32,5},"00000001#110012210011210011#10000000"},
 {5,0,1,{12,-1},{18,-1},"0000001110011100000000000"}
};
static const int dx[]={-1,1,0,0},dy[]={0,0,-1,1};
enum {LEFT=1,RIGHT=2,UP=4,DOWN=8,TURN=16,PUSH=32};
static const Board *board;
static int player,box[2],view,phase,moves,pushes,stage,untimed,reason,actions,matched,score;
static uint64_t allowed[2];
static int h(int i){
 if(i<0||i>=board->n*board->n||board->floors[i]=='#')return -1;
 return board->floors[i]-'0';
}
static int at(int x,int y){return x>=0&&y>=0&&x<board->n&&y<board->n?y*board->n+x:-1;}
static int neighbor(int i,int d){return at(i%board->n+dx[d],i/board->n+dy[d]);}
static int walkable(int p,int q){int a=h(p),b=h(q);return a>=0&&b>=0&&a-b<=1&&b-a<=1;}
static int pushable(int p,int q){int a=h(p),b=h(q);return a>=0&&b>=0&&a>=b&&a-b<=1;}
static void calc_open(int i){
 /* Sound, conservative dead-square proof: reverse a crate route ignoring
    other crates and player reachability. If even that superset cannot
    reach this crate's own marker, no real future move can solve it. */
 uint64_t m=(uint64_t)1<<board->g[i],old=0;
 while(m!=old){old=m;
  for(int t=0;t<board->n*board->n;t++) if(m&((uint64_t)1<<t)){
   for(int d=0;d<4;d++){
    int f=at(t%board->n-dx[d],t/board->n-dy[d]);
    int p=at(t%board->n-2*dx[d],t/board->n-2*dy[d]);
    if(pushable(f,t)&&walkable(p,f))m|=(uint64_t)1<<f;
   }
  }
 }
 allowed[i]=m;
}
void terrace_begin(int which,int trial,int hostUntimed){
 stage=trial?8:(which>=0&&which<8?which:0);
 board=&levels[stage];untimed=!!hostUntimed;
 player=board->p;box[0]=board->b[0];box[1]=board->b[1];
 view=phase=moves=pushes=reason=actions=matched=score=0;
 for(int i=0;i<board->count;i++)calc_open(i);
}
static int world_dir(int d){
 int x=dx[d],y=dy[d],t;
 for(int i=0;i<view;i++){t=x;x=y;y=-t;}
 for(int i=0;i<4;i++)if(dx[i]==x&&dy[i]==y)return i;
 return d;
}
int terrace_step(int mask){
 if(phase)return phase;
 int direction=mask&15;
 if(mask&TURN){if(direction==0){view=(view+1)%4;actions++;}return phase;}
 if(!direction||(direction&(direction-1)))return phase;
 int d=0;while((1<<d)!=direction)d++;
 d=world_dir(d);
 int n=neighbor(player,d);
 if(!walkable(player,n))return phase;
 int b=-1;for(int i=0;i<board->count;i++)if(box[i]==n)b=i;
 if(b>=0){
  if(!(mask&PUSH))return phase;
  int to=neighbor(n,d);
  if(!pushable(n,to))return phase;
  for(int i=0;i<board->count;i++)if(box[i]==to)return phase;
  box[b]=to;pushes++;
 }
 player=n;moves++;actions++;
 matched=0;for(int i=0;i<board->count;i++)if(box[i]==board->g[i])matched++;
 if(matched==board->count){phase=1;score=250+50*(board->count-1)-2*moves-pushes;if(score<10)score=10;}
 else for(int i=0;i<board->count;i++)if(!(allowed[i]&((uint64_t)1<<box[i]))){phase=2;reason=1;break;}
 return phase;
}
int terrace_get(int i){
 if(!board)return -1;
 if(i>=32&&i<68)return h(i-32);
 switch(i){
 case 0:return phase;case 1:return player;case 2:return view;
 case 3:return moves;case 4:return pushes;case 5:return matched;case 6:return board->count;
 case 7:return board->n;case 8:return board->n;case 9:return box[0];case 10:return box[1];
 case 11:return board->g[0];case 12:return board->g[1];case 13:return score;
 case 14:return -1;case 15:return untimed;case 16:return stage;case 17:return reason;case 18:return actions;
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<68;k++)printf("%d%c",terrace_get(k),k==67?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;terrace_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;terrace_step(a);}else return 2;emit();}return 0;}
#endif
