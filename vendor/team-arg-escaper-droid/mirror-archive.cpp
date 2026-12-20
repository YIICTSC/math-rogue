// Original orthographic archive and authored Learning Rogue workshops.
#include "door-rules.h"
namespace {
enum{Title,Shelf,Play,Pause,Clear,Time,Finish};
enum{Left=1,Right=2,Up=4,Down=8,A=16,B=32,Menu=64};
constexpr int Count=8,Height=7,MaxW=13,Deadline=22*60;
struct Room{int width;const char* rows[Height];};
constexpr Room map[Count+1]={
 {13,{"#############","#S..#.#..*..#","#.#.#.#.##..#","#o#...n.pf.E#","#.#.#.##.#..#","#...#.*.....#","#############"}},
 {13,{"#############","#S..#.*n..#E#","#.#.#..##.#f#","#.#....o..#.#","#.#####.###.#","#......p....#","#############"}},
 {13,{"#############","#...o.#..E..#","#.###.#.#f#.#","#S#...n.#.*.#","#.#.###.###.#","#....*#..p..#","#############"}},
 {13,{"#############","#S....#..#E.#","###.#.#.#.f.#","#o..#n..#.#.#","#.#.#.###.#.#","#.*.#...p...#","#############"}},
 {13,{"#############","#S..o#..*..E#","#.##.###.##f#","#...n...#...#","#.#.###.#.#.#","#.*...p.....#","#############"}},
 {13,{"#############","#E#...#..o..#","#f#.#.#.#.#.#","#...#...#.#S#","#.######n##.#","#p..*.....*.#","#############"}},
 {13,{"#############","#S...#..E...#","#.##.#.#f#..#","#...n..#...p#","###.##.####.#","#*o..*......#","#############"}},
 {13,{"#############","#S#..*..#p.E#","#.#.##..#.#f#","#.#o#...n.#.#","#.#.#.###.#.#","#......*....#","#############"}},
 {11,{"###########","#S..#..*..#","###.#.##..#","#o..n.p.fE#","#.#.##.#..#","#...*..#..#","###########"}}
};
int phase,stage,selected,open,x,y,ordinary,exitKey,normalOpened,exitOpened,notes,qualified,frame,old,held,duration,moves,blocked,inspection,restarts,feedback;
bool trial,hostDeadline;
char cells[Height*MaxW];
const Room& room(){return map[trial?Count:stage];}
int clip(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
int idx(int j,int i){return j+i*MaxW;}
void setup(int n,bool keep){
 const int elapsed=keep?frame:0, qualifiedBefore=keep?qualified:0, attempts=keep?restarts:0;
 stage=selected=clip(n,0,Count-1);phase=Play;ordinary=exitKey=normalOpened=exitOpened=notes=moves=blocked=inspection=feedback=0;
 frame=elapsed;qualified=qualifiedBefore;restarts=attempts;held=duration=0;
 for(int row=0;row<Height;row++)for(int col=0;col<MaxW;col++){
  char c=col<room().width?room().rows[row][col]:'#';
  if(c=='S'){x=col;y=row;c='.';}cells[idx(col,row)]=c;
 }
}
void walk(int dir){
 int nx=x,ny=y;if(dir==Left)--nx;if(dir==Right)++nx;if(dir==Up)--ny;if(dir==Down)++ny;
 if(nx<0||ny<0||nx>=room().width||ny>=Height)return;
 char& c=cells[idx(nx,ny)];if(c=='#')return;
 if(c=='n'||c=='f'){
  const bool finalDoor=c=='f';
  if(!escaper_droid_author::openDoor(finalDoor,ordinary,exitKey)){++blocked;feedback=finalDoor?-2:-1;return;}
  c='.';qualified=1;if(finalDoor){++exitOpened;feedback=4;}else{++normalOpened;feedback=3;}
 }else if(c=='o'){
  ++ordinary;c='.';feedback=1;
 }else if(c=='p'){
  ++exitKey;c='.';feedback=2;
 }else if(c=='*'){
  ++notes;c='.';feedback=5;
 }else if(c=='E'){
  if(normalOpened<1||exitOpened<1){++blocked;feedback=-3;return;}
 }
 x=nx;y=ny;++moves;
 if(c=='E'){phase=Clear;if(!trial&&stage+2>open)open=clip(stage+2,1,Count);}
}
}
extern "C" {
void ed_reset(int available,int isTrial,int host){trial=isTrial!=0;hostDeadline=host!=0;open=clip(available,1,Count);old=0;setup(0,false);if(!trial)phase=Title;}
void ed_release(){old=held=duration=0;}
void ed_tick(int mask){
 const int edge=mask&~old;old=mask;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
  if(edge&Left)selected=(selected+open-1)%open;
  if(edge&Right)selected=(selected+1)%open;
  if(edge&A)setup(selected,false);else if(edge&B)phase=Title;return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Clear:
  if(trial)return;
  if(edge&A){if(stage+1==Count)phase=Finish;else setup(stage+1,false);}
  else if(edge&B)phase=Shelf;
  return;
 case Time:case Finish:
  if(trial)return;
  if(edge&A)setup(stage,false);else if(edge&B)phase=Shelf;
  return;
 default:break;
 }
 if(!trial&&(edge&Menu)){phase=Pause;return;}
 if(trial&&!hostDeadline&&frame>=Deadline){phase=Time;return;}
 ++frame;
 if(edge&A){++inspection;feedback=6;}
 if(edge&B){++restarts;setup(stage,trial);return;}
 const int d=(mask&Left)?Left:(mask&Right)?Right:(mask&Up)?Up:(mask&Down)?Down:0;
 if(d!=held){held=d;duration=0;}else if(d)++duration;
 if(d&&(duration==0||(duration>=13&&(duration-13)%6==0)))walk(d);
}
int ed_read(int k){
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return selected;case 3:return open;case 4:return x;case 5:return y;
 case 6:return ordinary;case 7:return exitKey;case 8:return normalOpened;case 9:return exitOpened;case 10:return notes;
 case 11:return qualified;case 12:return frame;case 13:return moves;case 14:return blocked;case 15:return inspection;
 case 16:return restarts;case 17:return feedback;case 18:return room().width;case 19:return Height;case 20:return trial?1:0;
 }
 if(k>=40&&k<40+Height*MaxW)return cells[k-40];
 return 0;
}
}
