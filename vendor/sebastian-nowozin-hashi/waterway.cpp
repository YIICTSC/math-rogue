#include "bridge-law.h"
#include "boards.h"
namespace {
using namespace hashi_law;
enum {Cover,Shelf,Play,Pause,Clear,Finish};
enum {Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
enum {None,Increase,Reduce,Quota,Crossing,Empty};
constexpr int STAGES=12,MAX_EDGES=32;
int mode,open,selected,stage,cursor,edges,filled,moves,refused,last,qualified,marks,lanes[MAX_EDGES],degree[14];
bool trial;
Edge links[MAX_EDGES];
const Board& board(){return boards[trial?STAGES:stage];}
int mod(int n,int count){return ((n%count)+count)%count;}
int min(int a,int b){return a<b?a:b;}
int max(int a,int b){return a>b?a:b;}
void start(int n){
 stage=selected=max(0,min(STAGES-1,n));mode=Play;cursor=edges=filled=moves=refused=last=qualified=marks=0;
 for(auto& d:degree)d=0;
 for(auto& lane:lanes)lane=0;
 const auto& g=board();
 // New map neighbors: find the first positive-x and positive-y aligned pole.
 for(int i=0;i<g.count;++i){
  const auto a=g.islands[i];
  for(int axis=0;axis<2;++axis) {
   int next=-1,nearest=64;
   for(int j=0;j<g.count;++j){
    const auto b=g.islands[j];
    if((axis?b.x-a.x:b.y-a.y)!=0)continue;
    const int gap=axis?b.y-a.y:b.x-a.x;
    if(gap>0&&gap<nearest){nearest=gap;next=j;}
   }
   if(next>=0&&edges<MAX_EDGES)links[edges++]={i,next};
  }
 }
}
void change(int amount){
 const auto &g=board();const auto [a,b]=links[cursor];
 if(lanes[cursor]+amount<0){last=Empty;++refused;return;}
 if(lanes[cursor]+amount>2||degree[a]+amount>g.islands[a].need||degree[b]+amount>g.islands[b].need){
  last=Quota;++refused;return;
 }
 if(amount>0&&lanes[cursor]==0){
  for(int i=0;i<edges;++i)if(lanes[i]&&crosses(g.islands[a],g.islands[b],g.islands[links[i].a],g.islands[links[i].b])){
   last=Crossing;++refused;return;
  }
 }
 lanes[cursor]+=amount;degree[a]+=amount;degree[b]+=amount;last=amount>0?Increase:Reduce;++moves;marks+=amount;
 filled=0;for(int i=0;i<g.count;++i)if(degree[i]==g.islands[i].need)++filled;
 if(amount==1&&filled)qualified=1;
 if(compatible(g.islands,degree,g.count)&&connected(links,lanes,edges,g.count)){
  mode=Clear;
  if(!trial&&stage+2>open)open=min(stage+2,STAGES);
 }
}
}
extern "C" {
void hs_reset(int unlocked,int isTrial){
 open=max(1,min(STAGES,unlocked));
 trial=isTrial!=0;start(0);if(!trial)mode=Cover;
}
void hs_cmd(int mask){
 switch(mode){
 case Cover:if(mask&(A|B))mode=Shelf;return;
 case Shelf:
  if(mask&Left)selected=mod(selected-1,open);
  else if(mask&Right)selected=mod(selected+1,open);
  else if(mask&Up)selected=mod(selected-3,open);
  else if(mask&Down)selected=mod(selected+3,open);
  else if(mask&A)start(selected);
  else if(mask&B)mode=Cover;
  return;
 case Pause:if(mask&Menu)mode=Play;return;
 case Clear:
  if(trial)return;
  if(mask&B)mode=Shelf;else if(mask&A){if(stage+1==STAGES)mode=Finish;else start(stage+1);}
  return;
 case Finish:if(mask&(A|B))mode=Shelf;return;
 default:break;
 }
 if(mask&Menu){if(!trial)mode=Pause;return;}
 if(mask&A){change(1);return;}
 if(mask&B){change(-1);return;}
 int delta=(mask&Left)?-1:(mask&Right)?1:(mask&Up)?-3:(mask&Down)?3:0;
 if(delta){cursor=mod(cursor+delta,edges);last=None;}
}
int hs_read(int i){
 const auto& g=board();
 switch(i){
 case 0:return mode;case 1:return stage;case 2:return selected;case 3:return open;case 4:return cursor;case 5:return g.count;
 case 6:return edges;case 7:return filled;case 8:return moves;case 9:return refused;case 10:return last;case 11:return qualified;
 case 12:return marks;case 13:return compatible(g.islands,degree,g.count);
 case 14:return connected(links,lanes,edges,g.count);case 15:return trial;
 }
 if(i>=20&&i<20+g.count*4){const int j=(i-20)/4;const auto a=g.islands[j];
  switch((i-20)%4){case 0:return a.x;case 1:return a.y;case 2:return a.need;default:return degree[j];}}
 if(i>=80&&i<80+edges*3){const int j=(i-80)/3;
  switch((i-80)%3){case 0:return links[j].a;case 1:return links[j].b;default:return lanes[j];}}
 return -1;
}
int hs_cross(int a,int b,int c,int d){return crosses({a%12,a/12,0},{b%12,b/12,0},{c%12,c/12,0},{d%12,d/12,0});}
int hs_network(int t){const Edge e[]={{0,1},{2,3},{1,2}};const int w[]={1,1,t>0?1:0};return connected(e,w,3,4);}
}
