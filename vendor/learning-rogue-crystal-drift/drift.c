/* Reading-derived mechanics, independently authored Learning Rogue cave survey.
   Boards, code and all rendering are original. No upstream implementation read. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define W 16
#define H 7
#define N (W*H)
enum { AIR, EARTH, WALL, ROCK, GEM, EAST, WEST };
enum { LIVE, CLEAR, LOSS };
enum { CRUSH=1, CRAWLER=2 };
/* Original geology field exercises: walls and intact soil support loose stone;
   each region has separate crystal pockets and traversable corridors. */
static const char maps[9][H][W+1]={
 {
  "################",
  "#P..*....o.....#",
  "###.###...#....#",
  "#......*..*....#",
  "#...#..o...##..#",
  "#..*.. >  ..*..#",
  "################"
 },{
  "################",
  "#P...#.*o.....##",
  "#.##.#.##..##..#",
  "#.*..#..> ...*.#",
  "#.##...##.#....#",
  "#..o.*...*.....#",
  "################"
 },{
  "################",
  "#P.#...*...o...#",
  "#..#..##...#...#",
  "#*....*..#.....#",
  "#...##...#.*...#",
  "#...o... <  .*.#",
  "################"
 },{
  "################",
  "#P..*##..o.*...#",
  "#.##....###....#",
  "#o...*..>  ....#",
  "#..##...##..#..#",
  "#.*....o...*.*.#",
  "################"
 },{
  "################",
  "#P......*...o..#",
  "##.#####..#....#",
  "#*....o...#.*..#",
  "#.###.. > #.##.#",
  "#..*......*..*.#",
  "################"
 },{
  "################",
  "#P..#.*....o...#",
  "#.#...###...#..#",
  "#*#..o...*..#..#",
  "#...###...##.*.#",
  "#..*.. <  .*...#",
  "################"
 },{
  "################",
  "#P...o.*.##....#",
  "#.##...#....*..#",
  "#.*.....#...o..#",
  "#...###.*..>  .#",
  "#..*...o...##.*#",
  "################"
 },{
  "################",
  "#P..*.......*..#",
  "#...##...##..o.#",
  "#....*......*.o#",
  "#..#..#>  #..o##",
  "#.*.......*....#",
  "################"
 },{
  "################",
  "#P..*...o......#",
  "#.##.....#.....#",
  "#...*.o....#...#",
  "#..#...#.##....#",
  "#...*.. >  ..*.#",
  "################"
 }
};
static int grid[N],player,stage,phase,reason,ticks,moves,collected,goal,score,untimed,falls,pushes,digs;
static int enemy(int t){return t==EAST||t==WEST;}
static int safe(int p){return p>=0&&p<N;}
static int count(int t){int n=0;for(int i=0;i<N;i++)n+=grid[i]==t;return n;}
void drift_begin(int course,int trial,int hostUntimed){
 stage=trial?8:course>=0&&course<8?course:0;
 phase=reason=ticks=moves=collected=goal=score=falls=pushes=digs=0;player=W+1;untimed=!!hostUntimed;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int at=y*W+x,v=EARTH;
  switch(maps[stage][y][x]){
   case '#':v=WALL;break;case ' ':v=AIR;break;
   case 'o':v=ROCK;break;case '*':v=GEM;goal++;break;
   case '>':v=EAST;break;case '<':v=WEST;break;
   case 'P':v=AIR;player=at;break;default:break;
  }
  grid[at]=v;
 }
}
static void die(int why){phase=LOSS;reason=why;}
static int direction(int m){return m==1?-1:m==2?1:m==4?-W:m==8?W:0;}
/* One intention per simulation beat. Gravitational movement and patrols run
   even without input. Bottom-to-top update moves each stone at most one cell. */
int drift_tick(int mask){
 if(phase)return phase;
 ticks++;
 int d=direction(mask&15),q=player+d;
 if(d&&safe(q)&&grid[q]!=WALL){
  if(enemy(grid[q])){die(CRAWLER);return phase;}
  if(grid[q]==ROCK){
   if((d==1||d==-1)&&safe(q+d)&&grid[q+d]==AIR){
    grid[q+d]=ROCK;grid[q]=AIR;pushes++;player=q;moves++;
   }
  }else{
   if(grid[q]==GEM)collected++;
   if(grid[q]==EARTH)digs++;
   grid[q]=AIR;player=q;moves++;
  }
 }
 for(int p=N-W-1;p>=W;p--){
  int falling=grid[p];if(falling!=ROCK&&falling!=GEM)continue;
  int down=p+W,t=grid[down];
  if(t==AIR||enemy(t)){
   grid[down]=falling;grid[p]=AIR;falls++;
   if(down==player){die(CRUSH);return phase;}
  }
 }
 /* Crawlers are harmless looking cave sprites that patrol traversable
    passages; solid walls/soil/stone make them turn around. */
 if(ticks%3==0){
  unsigned char handled[N];for(int i=0;i<N;i++)handled[i]=0;
  for(int p=W;p<N-W;p++){
   int v=grid[p];if(!enemy(v)||handled[p])continue;
   int to=p+(v==EAST?1:-1);
   if(grid[to]==AIR){
    grid[to]=v;grid[p]=AIR;handled[to]=1;
    if(to==player){die(CRAWLER);return phase;}
   }else grid[p]=v==EAST?WEST:EAST;
  }
 }
 if(collected==goal){phase=CLEAR;score=150+goal*40+(200-moves>0?200-moves:0);}
 return phase;
}
int drift_get(int i){
 if(i>=32&&i<32+N)return grid[i-32];
 switch(i){
 case 0:return phase;case 1:return player;case 2:return moves;case 3:return collected;case 4:return goal;case 5:return W;case 6:return H;
 case 7:return score;case 8:return -1;case 9:return untimed;case 10:return stage;case 11:return reason;case 12:return ticks;
 case 13:return count(ROCK);case 14:return falls;case 15:return pushes;case 16:return count(EAST)+count(WEST);case 17:return digs;
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<32+N;k++)printf("%d%c",drift_get(k),k==31+N?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;drift_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;drift_tick(a);}else return 2;emit();}return 0;}
#endif
