/* Independently authored learning puzzle. No upstream code, level, sprite, or sound. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define W 16
#define H 7
#define N (W*H)
enum { FLOOR,WALL,WATER,BRIDGE,CARGO,SLASH,BACKSLASH,PORTAL,GLASS };
enum { LIVE,CLEAR,LOSS };
static const char maps[9][H][W+1]={
 {
  "################",
  "#P.....~.......#",
  "#....\\o~.......#",
  "#.##...~.......#",
  "#......~..##.E.#",
  "#...=..~.......#",
  "################",
 },
 {
  "################",
  "#........~=....#",
  "#.##.....~...E.#",
  "#...#....~.#...#",
  "#...../o.~.....#",
  "#P.......~.....#",
  "################",
 },
 {
  "################",
  "#P.........\\.=.#",
  "#..##......o...#",
  "#~~~~~~~~~~~~~~#",
  "#......#=......#",
  "#...E..........#",
  "################",
 },
 {
  "################",
  "#P...~.....~.E.#",
  "#..\\o~.....~#..#",
  "#....~.....~...#",
  "###..~=../o~...#",
  "#....~.....~...#",
  "################",
 },
 {
  "################",
  "#............P.#",
  "###./..=.......#",
  "#...o....\\.#...#",
  "#~~~~~~~~~~~~~~#",
  "#...........E..#",
  "################",
 },
 {
  "################",
  "#P......~......#",
  "#.....\\o~.../.##",
  "#.##=...~...o..#",
  "#.......~~~~~~~#",
  "#.......~.E....#",
  "################",
 },
 {
  "################",
  "#P.....\\.~.....#",
  "#......=.~..#..#",
  "#..##..\\o~.....#",
  "#........~....##",
  "#....=...~...E.#",
  "################",
 },
 {
  "################",
  "#P..\\.~.....~.E#",
  "#...=.~=....~..#",
  "###.\\o~...\\.~#.#",
  "#.....~.#.=.~..#",
  "#.....~...\\o~..#",
  "################",
 },
 {
  "################",
  "#P......~..#...#",
  "#.......~......#",
  "#.##..\\o~....E.#",
  "#...=...~......#",
  "#.......~.#....#",
  "################",
 },
};
static const int needs[9]={1,1,1,2,1,2,1,2,1};
static const int dx[4]={0,1,0,-1},dy[4]={-1,0,1,0};
static int grid[N],path[N],player,face,stage,phase,moves,pulses,bridges,goal,score,untimed,reason,actions,pushes,reflections,rayLength,preview,totalReflections;
static int count(int t){int n=0;for(int i=0;i<N;i++)n+=grid[i]==t;return n;}
static int at(int x,int y){return x>=0&&x<W&&y>=0&&y<H?y*W+x:-1;}
static int next(int p,int d){return at(p%W+dx[d],p/W+dy[d]);}
static void clear_trace(void){for(int i=0;i<N;i++)path[i]=0;rayLength=reflections=preview=0;}
void prism_begin(int course,int trial,int hostUntimed){
 stage=trial?8:course>=0&&course<8?course:0;untimed=!!hostUntimed;
 player=W+1;face=1;phase=moves=pulses=bridges=score=reason=actions=pushes=totalReflections=0;goal=needs[stage];clear_trace();
 for(int i=0;i<N;i++){
  switch(maps[stage][i/W][i%W]){
   case '#':grid[i]=WALL;break;case '~':grid[i]=WATER;break;case 'o':grid[i]=CARGO;break;
   case '/':grid[i]=SLASH;break;case '\\':grid[i]=BACKSLASH;break;case '=':grid[i]=GLASS;break;
   case 'E':grid[i]=PORTAL;break;case 'P':grid[i]=FLOOR;player=i;break;default:grid[i]=FLOOR;break;
  }
 }
}
/* Discrete abstract light path, no physical parameters. Each grid direction
   can only be visited once, so even a closed mirror loop terminates. */
static void trace(int apply){
 clear_trace();preview=!apply;
 unsigned char seen[N];for(int i=0;i<N;i++)seen[i]=0;
 int p=player,d=face;
 for(int step=0;step<N*4;step++){
  int q=next(p,d);if(q<0||grid[q]==WALL||q==player)break;
  if(seen[q]&(1<<d))break;
  seen[q]|=1<<d;path[p]|=(1<<d);path[q]|=1<<((d+2)%4);rayLength++;
  int t=grid[q];
  if(t==CARGO){
   int to=next(q,d);
   if(apply&&to>=0&&to!=player&&(grid[to]==FLOOR||grid[to]==WATER)){
    if(grid[to]==WATER){grid[to]=BRIDGE;bridges++;}
    else grid[to]=CARGO;
    grid[q]=FLOOR;pushes++;
   }
   break;
  }
  if(t==SLASH||t==BACKSLASH){d=t==SLASH?(d^1):(3-d);reflections++;}
  p=q;
 }
 if(apply){pulses++;totalReflections+=reflections;}
}
int prism_step(int input){
 if(phase)return phase;
 int d=input==1?3:input==2?1:input==4?0:input==8?2:-1;
 if(d>=0){
  clear_trace();face=d;actions++;int q=next(player,d);
  if(q<0)return phase;
  if(grid[q]==WATER){player=q;phase=LOSS;reason=1;}
  else if(grid[q]==FLOOR||grid[q]==BRIDGE){player=q;moves++;}
  else if(grid[q]==PORTAL&&bridges>=goal){
   player=q;moves++;phase=CLEAR;score=500+bridges*100-moves*4-pulses*8;
   if(score<1)score=1;
  }
 }else if(input==16){trace(1);actions++;}
 else if(input==32){if(preview)clear_trace();else trace(0);actions++;}
 return phase;
}
int prism_get(int i){
 if(i>=32&&i<32+N)return grid[i-32];
 if(i>=160&&i<160+N)return path[i-160];
 switch(i){
 case 0:return phase;case 1:return player;case 2:return face;case 3:return moves;case 4:return pulses;case 5:return bridges;case 6:return goal;
 case 7:return W;case 8:return H;case 9:return score;case 10:return -1;case 11:return untimed;case 12:return stage;case 13:return reason;
 case 14:return actions;case 15:return pushes;case 16:return reflections;case 17:return rayLength;case 18:return preview;case 19:return totalReflections;case 20:return count(CARGO);
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<160+N;k++)printf("%d%c",prism_get(k),k==159+N?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;prism_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;prism_step(a);}else return 2;emit();}return 0;}
#endif
