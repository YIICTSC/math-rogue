// Original Learning Rogue top-down irrigation cart. No upstream code or assets.
namespace {
constexpr int stages=9, dockCap=4, U=4, D=8, L=1, R=2, A=16, B=32;
struct Dock {int x,y,up,down;};
struct Layout {int sx,sy,n,duty; Dock d[dockCap]; unsigned p[5];};
// x=1..15, y=0..4. Isolated rain gardens block selected cells.
constexpr unsigned wall(int x){return 1u<<x;}
constexpr Layout maps[stages]={
 {2,2,2,4,{{6,2,11,13},{12,2,13,11}}, {0,wall(8),0,wall(9),0}},
 {3,1,3,5,{{5,0,14,9},{10,2,15,11},{14,4,16,9}}, {wall(9),wall(8)|wall(11),0,wall(7)|wall(11),0}},
 {13,3,3,3,{{10,4,10,15},{5,2,11,18},{2,0,12,16}}, {wall(9),wall(7)|wall(13),wall(9),wall(8),0}},
 {2,4,3,4,{{6,3,17,12},{4,0,11,18},{13,1,16,15}}, {wall(7)|wall(10),wall(8),wall(6)|wall(10),0,wall(9)}},
 {8,4,3,5,{{13,3,20,9},{10,1,15,10},{2,2,19,12}}, {0,wall(5)|wall(12),wall(6)|wall(8),wall(5)|wall(9),0}},
 {14,4,4,3,{{12,1,10,18},{8,3,11,20},{3,4,12,18},{2,0,10,23}}, {wall(7),wall(3)|wall(8),wall(5)|wall(10)|wall(14),0,wall(9)}},
 {2,1,4,4,{{4,2,14,14},{7,4,20,10},{14,3,13,18},{11,0,17,17}}, {wall(5),wall(7)|wall(13),wall(9),wall(8)|wall(11),0}},
 {8,2,4,5,{{13,0,22,9},{15,4,21,11},{3,3,20,13},{2,0,24,11}}, {wall(7),wall(4)|wall(11),0,wall(7)|wall(11),wall(6)}},
 {2,2,2,4,{{6,2,10,10},{11,2,12,11}}, {wall(8),wall(9),0,wall(9),wall(8)}},
};
int map,phase,age,x,y,face,docked,filling,north,south,settle,done,spills,left,score,event,serial,cool,oldHeld;
const Layout& layout(){return maps[map];}
const Dock& dock(){return layout().d[done<layout().n?done:layout().n-1];}
void emit(int v){event=v;++serial;}
int limit(int n,int low,int hi){return n<low?low:n>hi?hi:n;}
bool engaged(){return north>0||south>0;}
void depart(){
 if(engaged()){
  ++spills;emit(spills>=3?6:4);
  if(spills>=3)phase=2;
 } else emit(2);
 docked=0;filling=0;north=0;south=0;settle=0;cool=0;
}
}
extern "C" {
void hatch_begin(int requested,int shortMode,int externalClock){
 map=shortMode?8:limit(requested,0,7);phase=0;age=0;x=layout().sx;y=layout().sy;face=1;
 docked=filling=north=south=settle=done=spills=score=event=serial=cool=oldHeld=0;
 left=shortMode?(externalClock?-1:1350):1800;
}
int hatch_tick(int edge,int held){
 if(phase)return phase;
 ++age;if(left>0&&--left==0){phase=3;emit(7);return phase;}
 const Dock& k=dock();
 if(edge&A){
  if(docked){depart();if(phase)return phase;}
  else if(x==k.x&&y==k.y){docked=1;emit(1);}
  else emit(8);
  return phase;
 }
 if(edge&B){
  if(docked){filling^=1;emit(filling?3:2);}
  else emit(8);
 }
 if(docked&&filling){
  const bool phaseUp=(settle++&7)<layout().duty;
  const int oldN=north,oldS=south;
  if(phaseUp&&north<k.up)++north;
  if(!phaseUp&&south<k.down)++south;
  if(north==k.up&&south==k.down){
   ++done;score=done*100+(3-spills)*15;
   docked=filling=settle=0;
   if(done==layout().n){phase=1;emit(5);}
   else{north=south=0;emit(9);}
  } else if((oldN!=north&&north==k.up)||(oldS!=south&&south==k.down))emit(10);
  return phase;
 }
 if(docked)return phase;
 const int dirs=(edge|held)&15;
 if(cool>0)--cool;
 if(!held||held!=oldHeld)cool=0;
 oldHeld=held&15;
 if(dirs&&(!cool||(edge&15))){
  int nx=x,ny=y;
  if(dirs&L){--nx;face=-1;}else if(dirs&R){++nx;face=1;}else if(dirs&U)--ny;else if(dirs&D)++ny;
  nx=limit(nx,1,15);ny=limit(ny,0,4);
  if(!(layout().p[ny]&wall(nx))){x=nx;y=ny;}
  cool=4;
 }
 return phase;
}
int hatch_get(int i){
 const Dock& k=dock();
 switch(i){
 case 0:return phase;case 1:return age;case 2:return x;case 3:return y;case 4:return face;
 case 5:return docked;case 6:return filling;case 7:return north;case 8:return south;
 case 9:return done;case 10:return layout().n;case 11:return spills;case 12:return left;
 case 13:return score;case 14:return event;case 15:return serial;case 16:return map;
 case 17:return k.x;case 18:return k.y;case 19:return k.up;case 20:return k.down;
 case 21:return static_cast<int>(layout().p[0]);case 22:return static_cast<int>(layout().p[1]);
 case 23:return static_cast<int>(layout().p[2]);case 24:return static_cast<int>(layout().p[3]);
 case 25:return static_cast<int>(layout().p[4]);case 26:return settle;
 default:return 0;
 }
}
}
