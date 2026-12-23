// Original procedural storage and authored sheets, Learning Rogue.
namespace {
using U=unsigned int;
constexpr int W=8,H=6,N=W*H,Left=1,Right=2,Up=4,Down=8,Press=16,Guide=32;
enum {Play,Clear,Lost,Time};
enum {Tap=1,Fold,First,Second,Shut,Post,Jam,Paper,GuideOn,Early};
struct Sheet {const char* row[H];int start,finish,mark[2],cap;};
constexpr int c(int x,int y){return x+y*W;}
constexpr int h(int x,int y){return x+y*(W-1);}
constexpr int v(int x,int y){return H*(W-1)+x+y*W;}
constexpr Sheet sheets[]={
 {{"........",".##...#.","...#....",".#.#.##.","...#....","........"},c(0,0),c(7,4),{h(2,0),h(5,2)},3},
 {{"...##...","....#...","##.....#","...#....","....##..","........"},c(0,5),c(7,0),{v(2,3),h(5,2)},4},
 {{"........",".#..####",".##.....","...#..#.","..##..#.","........"},c(0,1),c(7,3),{h(2,0),v(5,2)},4},
 {{"........","###.###.","..#.....","..###...","......#.","...#...."},c(7,5),c(0,0),{v(3,0),h(3,0)},4},
 {{"...#....","...###..","........",".##...##","....#...","...#...."},c(0,0),c(6,5),{h(2,2),v(5,3)},3},
 {{"........",".#.####.","...#....",".##...#.","........","..#..#.."},c(1,5),c(0,2),{v(7,1),h(1,0)},4},
 {{".......#","..#.....","##..#...",".....#..","..##....","......#."},c(7,5),c(0,0),{h(3,1),v(1,0)},3},
 {{"...#....","...#..#.","...#....",".#.#.##.","........","....#..."},c(0,0),c(7,0),{h(3,4),v(7,1)},3},
 {{"........",".##...#.","...#....",".#.#.##.","...#....","........"},c(0,0),c(7,4),{h(2,0),h(5,2)},3},
};
struct Run {int level,pos,fold,stamp,used,phase,score,event,serial,steps,input,hold,guide,untimed,reason;U crease[3];};
Run r;
const Sheet& sheet(){return sheets[r.level];}
void signal(int sound){r.event=sound;++r.serial;}
bool floor(int p){return p>=0&&p<N&&sheet().row[p/W][p%W]=='.';}
int neighbor(int p,int d){
 if(d==Left&&p%W>0) return p-1;
 if(d==Right&&p%W<W-1) return p+1;
 if(d==Up&&p>=W) return p-W;
 if(d==Down&&p<N-W) return p+W;
 return -1;
}
int edge(int a,int b){
 if(a>b){const int t=a;a=b;b=t;}
 return b-a==1?h(a%W,a/W):v(a%W,a/W);
}
bool crease(int i){return (r.crease[i/32]>>(i%32))&1u;}
void wall(int i){r.crease[i/32]|=1u<<(i%32);}
bool reaches(int a,int b){
 if(a==b)return true;
 U seen[2]={0,0}; int list[N]; int read=0,write=0;
 auto push=[&](int t){seen[t/32]|=1u<<(t%32);list[write++]=t;};
 push(a);
 while(read<write){const int p=list[read++];
  for(int d=1;d<=8;d*=2){
   const int n=neighbor(p,d);
   if(!floor(n)||((seen[n/32]>>(n%32))&1u)||crease(edge(p,n)))continue;
   if(n==b)return true;
   push(n);
  }
 }
 return false;
}
void lose(int reason){r.phase=Lost;r.reason=reason;signal(reason==2?Paper:Jam);}
}
extern "C" void washi_begin(int level,int untimed){
 r.level=level<0?0:(level>8?8:level);
 r.pos=sheet().start;r.fold=r.stamp=r.used=r.phase=r.score=r.event=r.serial=r.steps=r.input=r.hold=r.guide=r.reason=0;
 r.untimed=untimed!=0;r.crease[0]=r.crease[1]=r.crease[2]=0;
}
extern "C" int washi_tick(int held,int cutoff){
 if(r.phase)return r.phase;
 if(cutoff&&!r.untimed){r.phase=Time;r.reason=3;signal(Jam);return r.phase;}
 const int keys=held&63, fresh=keys&~r.input, dir=keys&15, before=r.input&15;
 r.input=keys;
 if(fresh&Press){r.fold^=1;signal(r.fold?Fold:Tap);}
 if(fresh&Guide){r.guide^=1;signal(GuideOn);}
 if(dir!=before)r.hold=0;else if(dir)++r.hold;
 if(!dir||(dir&(dir-1))||(r.hold>0&&(r.hold<11||(r.hold-11)%6)))return r.phase;
 const int next=neighbor(r.pos,dir);
 if(!floor(next)){signal(Shut);return r.phase;}
 const int e=edge(r.pos,next);
 if(crease(e)){signal(Shut);return r.phase;}
 r.pos=next;++r.steps;
 if(r.fold){
  wall(e);++r.used;
  if(r.stamp<2&&e==sheet().mark[r.stamp]){++r.stamp;signal(r.stamp==1?First:Second);}
  else if(r.stamp==0&&e==sheet().mark[1]){lose(1);return r.phase;}
  else signal(Fold);
  if(sheet().cap-r.used<2-r.stamp){lose(2);return r.phase;}
  if(!reaches(r.pos,sheet().finish)){lose(1);return r.phase;}
  if(r.stamp<2){const int mark=sheet().mark[r.stamp];const int a=mark<42?c(mark%7,mark/7):mark-42;
   if(!reaches(r.pos,a)){lose(1);return r.phase;}}
 }else signal(Tap);
 if(r.pos==sheet().finish){
  if(r.stamp==2){r.phase=Clear;r.score=160+(sheet().cap-r.used)*17+(r.steps<100?100-r.steps:0)+(r.level==8?0:r.level*10);signal(Post);}
  else signal(Early);
 }
 return r.phase;
}
extern "C" int washi_get(int key){
 switch(key){
 case 0:return r.phase;case 1:return r.level;case 2:return r.pos;case 3:return r.fold;case 4:return r.stamp;
 case 5:return r.used;case 6:return r.reason;case 7:return r.score;case 8:return r.event;case 9:return r.serial;
 case 10:return r.steps;case 11:return r.guide;case 12:return r.untimed;case 13:return sheet().cap;
 case 14:return sheet().mark[0];case 15:return sheet().mark[1];case 16:return sheet().finish;
 case 17:return static_cast<int>(r.crease[0]);case 18:return static_cast<int>(r.crease[1]);case 19:return static_cast<int>(r.crease[2]);
 default:return key>=32&&key<32+N?floor(key-32): -1;
 }
}
