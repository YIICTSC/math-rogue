// Entirely new mosaic edition. See UPSTREAM.json for the exact two MIT excerpts below.
#include <stdint.h>
#define EX(n) extern "C" __attribute__((used,visibility("default"))) int n
using byte=unsigned char;
static void *ruleFill(void *data,int v,unsigned n){auto *p=(byte*)data;for(unsigned i=0;i<n;++i)p[i]=byte(v);return data;}
static byte bord[8][8],vol[16],vol2,control,x,y,keus,Cx,Cy;
static constexpr int N=11,COURSES=8;
// New silhouettes and pattern IDs; no original shape or visual data used.
static constexpr byte maat[N][3]={{2,2,1},{3,2,2},{2,2,3},{1,1,1},{2,1,2},{1,2,3},{2,2,1},{1,3,2},{3,3,3},{3,2,2},{2,3,1}};
static constexpr byte vorm[N*4][4]={
 {0,1},{1,1},{0},{0},
 {1,0,1},{1,1,1},{0},{0},
 {1,1},{1,0},{0},{0},
 {1},{0},{0},{0},
 {1,1},{0},{0},{0},
 {1},{1},{0},{0},
 {1,1},{1,1},{0},{0},
 {1},{1},{1},{0},
 {0,1,0},{1,1,1},{0,1,0},{0},
 {1,1,1},{0,1,0},{0},{0},
 {1,1},{0,1},{0,1},{0}
};
#define memset ruleFill
#include "full-lines.inc"
#undef memset
#include "overlap.inc"
enum {Shelf,Carry,Cleared,Lost};
enum {Silent,Picked,Moved,Stamp,Rejected,Line,Refill,Ended,Return};
static int phase,course,trial,endless,goal,score,placed,lines,bags,sel,bag[3],notice,events,touched,oldMask,newMask,invalid,lastGrabX,lastGrabY;
static uint32_t rng;
static int random(int n){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return int(rng%uint32_t(n));}
static int min(int a,int b){return a<b?a:b;}
static void tell(int n){notice=n;++events;}
static void fillrow(int j){for(int i=0;i<8;++i)bord[i][j]=1+(i+j)%3;}
static void fillcol(int i){for(int j=0;j<8;++j)bord[i][j]=1+(i+j)%3;}
static bool can(){for(int j=0;j<maat[keus][1];++j)for(int i=0;i<maat[keus][0];++i)
 if(vorm[keus*4+j][i]&&bord[Cx+i][Cy+j]!=0)return false;return true;}
static bool overlap(){
 // The author's fit check expects ghost occupancy encoded as +8; add then remove it without rendering.
 for(int j=0;j<maat[keus][1];++j)for(int i=0;i<maat[keus][0];++i)if(vorm[keus*4+j][i])bord[Cx+i][Cy+j]+=8;
 const bool bad=past_tegel()!=0;
 for(int j=0;j<maat[keus][1];++j)for(int i=0;i<maat[keus][0];++i)if(vorm[keus*4+j][i])bord[Cx+i][Cy+j]-=8;
 return bad;
}
static void deal(){
 // The licensed rule permits a new pack of three. Variety increases after successful assemblies.
 const int count=lines>=9?N:lines>=5?9:lines>=2?7:5;
 static constexpr byte first[]={0,3,4,5,2,6,7,8,9,1,10};
 for(int i=0;i<3;++i)bag[i]=first[random(count)];
 sel=0;
}
static void next(){
 if(bag[0]<0&&bag[1]<0&&bag[2]<0)deal();
 else for(sel=0;bag[sel]<0;++sel){}
}
static void level(int i){
 bag[0]=3;bag[1]=0;bag[2]=4;
 if(trial){fillrow(3);fillcol(3);bord[2][3]=bord[3][2]=bord[3][3]=0;bord[1][0]=2;goal=2;return;}
 if(endless){deal();goal=0;return;}
 switch(i){
 case 0:fillrow(3);bord[3][3]=bord[4][3]=0;bag[0]=4;bag[2]=6;goal=1;break;
 case 1:fillcol(4);bord[4][2]=bord[4][3]=bord[4][4]=0;bag[0]=7;bag[2]=2;goal=1;break;
 case 2:fillrow(5);fillcol(5);bord[4][5]=bord[5][4]=bord[5][5]=0;bag[2]=1;goal=2;break;
 case 3:fillrow(4);fillrow(5);bord[1][4]=bord[1][5]=bord[2][4]=bord[2][5]=0;bag[2]=6;goal=2;break;
 case 4:fillcol(2);fillcol(3);bord[2][2]=bord[3][2]=bord[2][3]=bord[3][3]=0;bag[1]=6;goal=2;break;
 case 5:fillrow(2);fillcol(2);bord[2][2]=bord[2][3]=bord[3][2]=0;bag[0]=2;bag[1]=9;goal=2;break;
 case 6:fillrow(6);bord[1][6]=bord[2][6]=bord[6][6]=0;bag[0]=4;bag[1]=3;goal=1;break;
 default:
  fillrow(4);fillcol(4);bord[3][4]=bord[4][3]=bord[4][4]=bord[1][4]=0;
  bag[0]=3;bag[1]=0;bag[2]=9;goal=2;break;
 }
 bord[0][0]=2;
}
EX(ti_begin)(int i,int mini,int seed){
 trial=!!mini;endless=!trial&&i==COURSES;course=trial?0:(i<0||i>COURSES?0:i);
 rng=uint32_t(seed)^0x9e37f1a5u;if(!rng)rng=1;
 phase=Shelf;score=placed=lines=sel=notice=events=touched=oldMask=newMask=invalid=lastGrabX=lastGrabY=0;bags=3;Cx=Cy=keus=0;
 for(auto &col:bord)for(auto &cell:col)cell=0;
 level(course);return phase;
}
EX(ti_input)(int m){
 // L/R on shelf, each step on grid; A picks then stamps. B safely cancels carrying;
 // on the shelf it spends a refill. A fourth shelf refill loses, as in original.
 if(phase>=Cleared||m<=0||m>6)return phase;
 if(phase==Shelf){
  if(m==1||m==2){
   int d=m==1?2:1,k=(sel+d)%3;while(bag[k]<0)k=(k+d)%3;
   sel=k;tell(Moved);
  }else if(m==5){
   keus=byte(bag[sel]);Cx=Cy=0;touched=1;phase=Carry;invalid=0;tell(Picked);
  }else if(m==6){
   touched=1;
   if(bags==0){phase=Lost;tell(Ended);}
   else{--bags;deal();tell(Refill);}
  }
  return phase;
 }
 if(m>=1&&m<=4){
  const int nx=int(Cx)+(m==1?-1:m==2?1:0),ny=int(Cy)+(m==3?-1:m==4?1:0);
  const int a=8-maat[keus][0],b=8-maat[keus][1];
  Cx=byte(min(a,nx<0?0:nx));Cy=byte(min(b,ny<0?0:ny));tell(Moved);return phase;
 }
 if(m==6){phase=Shelf;invalid=0;tell(Return);return phase;}
 lastGrabX=Cx;lastGrabY=Cy;
 if(overlap()){phase=Shelf;invalid=1;tell(Rejected);return phase;}
 phase=Shelf;invalid=0;++placed;oldMask=newMask;newMask=0;
 for(int j=0;j<maat[keus][1];++j)for(int i=0;i<maat[keus][0];++i)
  if(vorm[keus*4+j][i]){bord[Cx+i][Cy+j]=maat[keus][2];++score;}
 if(contoleer_rijen()){
  for(int i=0;i<16;++i)if(vol[i]){++lines;score+=12;newMask|=1<<i;}
  for(int j=0;j<8;++j)for(int i=0;i<8;++i)if(vol[i]||vol[j+8])bord[i][j]=0;
  tell(Line);
 }else tell(Stamp);
 bag[sel]=-1;next();
 if(goal&&lines>=goal){phase=Cleared;}
 return phase;
}
EX(ti_cell)(int a,int b){return a>=0&&a<8&&b>=0&&b<8?bord[a][b]:-1;}
EX(ti_piece)(int id,int a,int b){return id>=0&&id<N&&a>=0&&a<maat[id][0]&&b>=0&&b<maat[id][1]?vorm[4*id+b][a]:0;}
EX(ti_get)(int f){
 switch(f){case 0:return phase;case 1:return Cx;case 2:return Cy;case 3:return sel;case 4:return bag[0];case 5:return bag[1];case 6:return bag[2];
 case 7:return score;case 8:return lines;case 9:return placed;case 10:return bags;case 11:return touched;case 12:return events;
 case 13:return notice;case 14:return newMask;case 15:return goal;case 16:return course;case 17:return invalid;case 18:return keus;
 case 19:return can()?1:0;case 20:return lastGrabX;case 21:return lastGrabY;default:return -1;}
}
