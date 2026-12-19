// Browser ABI, original greenhouse maps, LCD geometry, and safe platform adapters.
using byte=unsigned char;
static byte x,y,z,nr0,nr1,nr2,nr3,nr4,nr5,spel[5][6],bezet[5][6],lijn,einde,doel,doel2;
static unsigned short einde2[5][5];
static int stack[512][4],stack_nr,Lx,Ly,LSx,LSy,Lr,Rx,Ry,zoek,Cx,Cy,Sx,Sy;
static int chapter,checks,moves,showing,completed,finished,remaining,locked;
static byte optics[88][6];
static byte beams[2][64][64];
static unsigned char touched[25];

// Deduced rules (up/right/down/left), no original sprite data or original lookup-byte table.
static int across(int entry,int first,int second){
  return entry==((first+2)&3)?second:entry==((second+2)&3)?first:4;
}
static void ruleGeometry(byte* r,int direction,int reach) {
  // Own centerline geometry. An incoming line ends at the center; blocked ones stop at the rim.
  if(direction&1){r[0]=direction==1?0:12-reach+1;r[1]=reach;}
  else{r[2]=direction==2?0:12-reach+1;r[3]=reach;}
}
static void rayGeometry(byte* r,int out,int length) {
  if(out&1) { r[0]=out==3?0:12-length+1;r[1]=length;}
  else {r[2]=out==0?0:12-length+1;r[3]=length;}
}
static void buildRules(){
 for(int tile=0;tile<22;++tile)for(int d=0;d<4;++d){
   auto r=optics[tile*4+d];
   r[0]=r[1]=r[2]=r[3]=0;r[4]=r[5]=4;
   if(tile==0){r[4]=d;ruleGeometry(r,d,13);continue;}
   if(tile<=4){
      int first=(tile-1),second=tile&3;
      r[4]=across(d,first,second);
      ruleGeometry(r,d,r[4]<4?7:3);
      if(r[4]<4)rayGeometry(r,r[4],7);
   }else if(tile<=8){
      int edge=tile&1?3:1;
      // Two diagonal orientations. Straight light proceeds; the reflected branch may change wavelength.
      r[4]=d;
      // For \\ geometry right goes down and for / geometry right goes up.
      r[5]=(edge-d)&3;
      ruleGeometry(r,d,13);
      rayGeometry(r,r[5],tile<=6?7:3);
   }else if(tile<=16 && d==((tile-9+2)&3)){
      r[5]=tile<=12?5:6;ruleGeometry(r,d,7);
   }else ruleGeometry(r,d,3);
 }
}
static byte readRule(const byte* v) {
 // Original core increments visitation itself. At its ceiling, do not queue another split at a repeated tile.
 // This prevents endless splitter loops; counts and routing before the ceiling remain the authored core.
 if(v==&optics[zoek][5] && einde2[LSy][LSx]>=10 && *v<4)return 4;
 return *v;
}
#define tabel optics
#define pgm_read_byte(p) readRule(p)
static const byte pion=0; // Draw-call tag only; no imported bitmap.
struct InkToLcd {
  static void drawPixel(int px,int py) {
    px-=47; py-=1;
    if(px>=0&&px<64&&py>=0&&py<64&&lijn>=1&&lijn<=2)beams[lijn-1][py][px]=1;
  }
};
struct Sprites {
  static void drawSelfMasked(int px,int py,int,int) {
    const int ix=(px-49)/12,iy=(py-3)/12;
    if(ix>=0&&ix<5&&iy>=0&&iy<5)touched[iy*5+ix]=1;
  }
};
static InkToLcd arduboy;
#include "../laser-maze/trace.inc"
#include "gardens.inc"
#undef pgm_read_byte
#undef tabel

static void resetInk() {
 for(int y0=0;y0<64;++y0)for(int x0=0;x0<64;++x0)beams[0][y0][x0]=beams[1][y0][x0]=0;
 for(int i=0;i<25;++i)touched[i]=0;
}
static constexpr int count=sizeof(stages)/sizeof(stages[0]);
static void begin(int id){
 chapter=id;checks=moves=showing=completed=finished=locked=0;
 Cx=Sx=5;Cy=Sy=0;doel=doel2=0;resetInk();
 for(int cy=0;cy<5;++cy)for(int cx=0;cx<6;++cx){
   const byte tile=spel[cy][cx]=stages[id][cy][cx];
   bezet[cy][cx]=0;
   if(cx<5&&tile>0&&tile<9)bezet[cy][cx]=1;
   if(cx<5&&tile>=9&&tile<=16){bezet[cy][cx]=2;doel++;}
   if(cx<5&&tile>=17){bezet[cy][cx]=4;if(tile>17){Lx=cx;Ly=cy;}}
 }
 remaining=doel;
}
static void walk(int dx,int dy){
 for(int cx=Cx+dx,cy=Cy+dy;cx>=0&&cx<6&&cy>=0&&cy<5;cx+=dx,cy+=dy){
   if(bezet[cy][cx]<=1){Cx=cx;Cy=cy;return;}
 }
}
static void handleA(){
 auto &here=spel[Cy][Cx];
 if(Cx<5&&!here&&bezet[Sy][Sx]==0&&spel[Sy][Sx]){
   here=spel[Sy][Sx];spel[Sy][Sx]=0;Sx=Cx;Sy=Cy;++moves;return;
 }
 if(!here)return;
 if(Sx!=Cx||Sy!=Cy){Sx=Cx;Sy=Cy;return;}
 if(Cx>=5)return;
 auto old=here;
 if(here>=1 && here<=4)here=here==4?1:here+1;
 else if(here==5||here==6)here=here==5?6:5;
 else if(here==7||here==8)here=here==7?8:7;
 if(here!=old)++moves;
}
static void handleB(){
 if(showing){
   if(completed && !locked){
     if(chapter+1<count)begin(chapter+1);else finished=1;
   }else if(!completed){
     showing=0;remaining=doel;resetInk();
   }
 }else{
   showing=1;++checks;resetInk();
   teken_laser();remaining=doel2;completed=remaining==0;
 }
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(lm_reset)(int id){if(id<0||id>=count)return 0;buildRules();begin(id);return 1;}
API(lm_lock)(int enabled){locked=!!enabled;return locked;}
API(lm_press)(int act){
 if(finished)return 0;
 if(act==32){handleB();return 1;}
 if(showing)return 0;
 switch(act){case 1: walk(0,-1);break;case 2:walk(-1,0);break;case 4:walk(0,1);break;case 8:walk(1,0);break;case 16:handleA();break;default:return 0;}
 return 1;
}
API(lm_cell)(int index){return index>=0&&index<30?spel[index/6][index%6]:-1;}
API(lm_hit)(int index){return index>=0&&index<25?touched[index]:0;}
API(lm_ray)(int channel,int index){return channel>=0&&channel<2&&index>=0&&index<4096?beams[channel][index/64][index%64]:0;}
API(lm_meta)(int i){
 switch(i){case 0:return chapter;case 1:return Cy*6+Cx;case 2:return Sy*6+Sx;case 3:return showing;case 4:return completed;
 case 5:return finished;case 6:return remaining;case 7:return moves;case 8:return checks;case 9:return count;case 10:return doel;default:return -1;}
}
API(lm_logic)(int tile,int dir,int out){return tile>=0&&tile<22&&dir>=0&&dir<4&&out>=0&&out<2?optics[tile*4+dir][4+out]:-1;}
