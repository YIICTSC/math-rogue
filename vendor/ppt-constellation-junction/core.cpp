// Original Learning Rogue puzzle. Provenance and scope: public/arcade/constellation-junction/SOURCE.txt.
#include <stdint.h>

namespace {
constexpr int width=9,height=7,cells=width*height,limit=12,portsMax=36;
constexpr int L=1,R=2,U=4,D=8,A=16,B=32;
enum Dir{E,S,W,N};
constexpr int dx[]={1,0,-1,0},dy[]={0,1,0,-1};
struct Point{int x,y;};
struct Port{int x,y,d,ink,active;};
struct Goal{int x,y,ink;};
struct Plan{int x,y,d,ink,numGoals,numTiles,numRocks;Goal goals[4];int tiles[limit];Point rocks[7];};
constexpr int pair(int a,int b){return a*5+b;}
// The arrangements, fixed rocks, sockets, endpoint symbols and draft trays are original.
constexpr Plan charts[]={
 {1,3,E,1,2,4,3,{{3,1,2},{3,5,3}},{pair(1,2),pair(3,1),pair(1,1),pair(1,4)},{{5,3},{1,1},{1,5}}},
 {3,5,N,2,2,4,4,{{1,3,4},{5,3,1}},{pair(1,2),pair(2,2),pair(2,4),pair(2,0)},{{3,1},{1,5},{5,5},{7,3}}},
 {7,3,W,3,3,7,3,{{3,1,4},{3,5,2},{1,3,1}},{pair(3,3),pair(0,4),pair(0,3),pair(2,0),pair(0,0),pair(1,0),pair(3,4)},{{5,5},{2,1},{6,4}}},
 {1,3,E,4,3,7,4,{{3,1,2},{3,5,0},{7,3,3}},{pair(4,2),pair(4,4),pair(0,4),pair(3,1),pair(4,1),pair(4,3),pair(4,2)},{{1,5},{5,1},{5,5},{6,2}}},
 {1,3,E,0,3,7,5,{{3,1,1},{5,5,3},{7,3,4}},{pair(0,4),pair(0,0),pair(3,0),pair(0,1),pair(0,0),pair(2,0),pair(0,2)},{{3,5},{5,1},{2,5},{7,1},{7,5}}},
 {1,1,E,2,4,8,4,{{1,3,0},{5,3,1},{3,5,4},{5,1,3}},{pair(2,0),pair(2,2),pair(2,1),pair(4,2),pair(2,2),pair(2,3),pair(2,4),pair(3,2)},{{1,5},{5,5},{7,3},{7,1}}},
 {7,5,W,3,3,9,4,{{1,1,2},{1,5,4},{5,1,1}},{pair(0,4),pair(0,3),pair(3,3),pair(1,3),pair(0,2),pair(3,3),pair(0,0),pair(3,4),pair(3,2)},{{3,1},{3,5},{7,3},{7,1}}},
 {3,1,S,1,4,10,4,{{1,1,4},{1,5,2},{5,1,2},{5,5,3}},{pair(1,1),pair(1,2),pair(3,1),pair(1,1),pair(1,4),pair(2,1),pair(1,1),pair(1,0),pair(4,0),pair(1,4)},{{3,5},{7,3},{0,0},{7,1}}},
 {7,1,W,4,4,10,5,{{1,1,1},{7,3,2},{3,5,3},{5,5,0}},{pair(4,4),pair(4,0),pair(1,0),pair(4,4),pair(2,4),pair(4,4),pair(4,3),pair(0,4),pair(4,2),pair(4,1)},{{1,3},{1,5},{7,5},{3,0},{5,0}}},
};
constexpr int fullCount=sizeof(charts)/sizeof(charts[0])-1;
struct State{
 const Plan* chart;int board[cells],link[cells],phase,ticks,left,stage,trial,placed,stock,lights,used,selected,flipped,numPorts,port,serial,cue,why;
 Port ports[portsMax];
} s;
bool inside(int x,int y){return x>=0&&x<width&&y>=0&&y<height;}
int cell(int x,int y){return y*width+x;}
int goal(int x,int y){for(int j=0;j<s.chart->numGoals;j++)if(s.chart->goals[j].x==x&&s.chart->goals[j].y==y)return j;return -1;}
void signal(int n){s.cue=n;s.serial++;}
void port(int x,int y,int d,int ink){
 // Keep physically in-range sockets selectable, including visible obstruction.
 const int x2=x+2*dx[d],y2=y+2*dy[d];if(!inside(x2,y2)||s.numPorts>=portsMax)return;
 s.ports[s.numPorts++]={x,y,d,ink,1};
}
int check(const Port&p,int tile,int flip){
 const int a=flip?tile%5:tile/5,b=flip?tile/5:tile%5;
 if(p.ink!=a)return 1;
 const int x1=p.x+dx[p.d],y1=p.y+dy[p.d],x2=x1+dx[p.d],y2=y1+dy[p.d];
 if(!inside(x2,y2)||s.board[cell(x1,y1)]||s.board[cell(x2,y2)]||goal(x1,y1)>=0)return 2;
 const int target=goal(x2,y2);
 if(target>=0&&s.chart->goals[target].ink!=b)return 3;
 return 0;
}
int advancePort(int from,int dir){
 for(int n=1;n<=s.numPorts;n++){const int j=(from+n*dir+s.numPorts)%s.numPorts;if(s.ports[j].active)return j;}return -1;
}
int advanceTile(int from,int dir){
 for(int n=1;n<=s.chart->numTiles;n++){const int j=(from+n*dir+s.chart->numTiles)%s.chart->numTiles;if(!(s.used&(1<<j)))return j;}return -1;
}
bool hasDraft(){
 for(int i=0;i<s.chart->numTiles;i++)if(!(s.used&(1<<i)))
  for(int j=0;j<s.numPorts;j++)if(s.ports[j].active&&(!check(s.ports[j],s.chart->tiles[i],0)||!check(s.ports[j],s.chart->tiles[i],1)))return true;
 return false;
}
void connect(int x,int y,int d){
 s.link[cell(x,y)]|=1<<d;s.link[cell(x+dx[d],y+dy[d])]|=1<<((d+2)%4);
}
}
extern "C" void junction_begin(int stage,int trial,int hostDeadline){
 s.chart=&charts[trial?0:(stage>=0&&stage<fullCount?stage:0)+1];
 s.stage=trial?0:(stage>=0&&stage<fullCount?stage:0);s.trial=!!trial;
 s.phase=s.ticks=s.placed=s.lights=s.used=s.selected=s.flipped=s.numPorts=s.port=s.serial=s.cue=s.why=0;
 s.stock=4;s.left=trial?(hostDeadline?-1:360):2700;
 for(int i=0;i<cells;i++)s.board[i]=s.link[i]=0;
 for(int i=0;i<s.chart->numRocks;i++)s.board[cell(s.chart->rocks[i].x,s.chart->rocks[i].y)]=1;
 s.board[cell(s.chart->x,s.chart->y)]=s.chart->ink+2;port(s.chart->x,s.chart->y,s.chart->d,s.chart->ink);
}
extern "C" int junction_tick(int mask,int edge){
 (void)mask;
 if(!s.chart||s.phase)return s.phase;
 s.ticks++;
 if(s.left>0&&!--s.left){s.phase=3;s.why=9;signal(9);return s.phase;}
 if(edge&L){s.port=advancePort(s.port,-1);s.why=0;signal(4);return 0;}
 if(edge&R){s.port=advancePort(s.port,1);s.why=0;signal(4);return 0;}
 if(edge&(U|D)){s.selected=advanceTile(s.selected,edge&D?1:-1);s.flipped=0;s.why=0;signal(4);return 0;}
 if(edge&B){s.flipped^=1;s.why=0;signal(4);return 0;}
 if(!(edge&A)||s.selected<0||s.port<0)return 0;
 const Port p=s.ports[s.port];const int tile=s.chart->tiles[s.selected];
 s.why=check(p,tile,s.flipped);
 if(s.why){signal(s.why);if(!--s.stock)s.phase=2;return s.phase;}
 const int a=s.flipped?tile%5:tile/5,b=s.flipped?tile/5:tile%5;
 const int x1=p.x+dx[p.d],y1=p.y+dy[p.d],x2=x1+dx[p.d],y2=y1+dy[p.d],target=goal(x2,y2);
 s.board[cell(x1,y1)]=a+2;s.board[cell(x2,y2)]=b+2;
 connect(p.x,p.y,p.d);connect(x1,y1,p.d);
 s.ports[s.port].active=0;s.used|=1<<s.selected;s.placed++;
 const int oldSelected=s.selected;s.selected=advanceTile(oldSelected,1);s.flipped=0;
 if(target>=0){s.lights|=1<<target;s.why=6;signal(6);}
 else{
  port(x2,y2,p.d,b);
  if(a==b){port(x2,y2,(p.d+3)%4,b);port(x2,y2,(p.d+1)%4,b);s.why=5;signal(5);}
  else{signal(10);}
 }
 s.port=advancePort(s.port,1);
 if(s.lights==((1<<s.chart->numGoals)-1)){s.phase=1;s.why=7;signal(7);}
 else if(!hasDraft()){s.phase=2;s.why=8;signal(8);}
 return s.phase;
}
extern "C" int junction_get(int k){
 if(!s.chart)return 0;
 if(k>=100&&k<100+cells)return s.board[k-100]|(s.link[k-100]<<3);
 if(k>=200&&k<200+portsMax){const int j=k-200;if(j>=s.numPorts)return -1;const Port p=s.ports[j];return p.x|(p.y<<4)|(p.d<<8)|(p.ink<<10)|(p.active<<13);}
 if(k>=250&&k<250+4){
  const int j=k-250;if(j>=s.chart->numGoals)return -1;
  const Goal g=s.chart->goals[j];return g.x|(g.y<<4)|(g.ink<<8)|(((s.lights>>j)&1)<<11);
 }
 if(k>=260&&k<260+limit){const int j=k-260;if(j>=s.chart->numTiles)return -1;return s.chart->tiles[j]|(((s.used>>j)&1)<<5);}
 switch(k){
 case 0:return s.phase;case 1:return s.stage;case 2:return s.ticks;case 3:return s.left;
 case 4:return s.lights;case 5:return s.placed;case 6:return s.serial;case 7:return s.cue;
 case 8:return s.stock;case 9:return s.selected;case 10:return s.port;case 11:return s.flipped;
 case 12:return s.why;case 13:return s.chart->numGoals;case 14:return s.chart->numTiles;
 case 15:return s.numPorts;case 16:return s.chart->x;case 17:return s.chart->y;
 case 18:return s.trial;case 19:return s.used;default:return -1;
 }
}
