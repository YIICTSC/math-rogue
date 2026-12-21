// Dazzle Dash state rules adapted from Peter Brown © 2023 (MIT), v1.1.
// New terrain, collision tiles, renderer and levels. See COPYING and SOURCE.
namespace {
enum { L=1,R=2,U=4,D=8,A=16,B=32, SIZE=16, COLS=40, ROWS=8, STAGES=9, FPS=50 };
enum Phase { Title, Select, Play, Pause, Clear, Retry, Finished, TimeUp };
struct Object { unsigned char x,y,kind; };
struct Course { int width,needed,exit; char tiles[COLS*ROWS+1]; Object objects[8]; };
constexpr Course courses[STAGES+1]={
 { 18, 1, 15,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "...............E........................"
   "#######..#########......................"
   "#######..#########......................",
   {{10,5,1},{4,5,2},{9,4,2},{12,5,2}} },
 { 22, 1, 19,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "...................E...................."
   "########.#############.................."
   "########.#############..................",
   {{5,5,1},{4,5,2},{10,4,2},{14,5,2},{18,5,2}} },
 { 26, 2, 23,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   ".......................E................"
   "#######..######.##########.............."
   "#######..######.##########..............",
   {{5,5,1},{12,5,1},{9,4,2},{14,4,2},{19,5,2}} },
 { 29, 2, 26,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "......rr........u.........E............."
   "#########..#########.########..........."
   "#########..#########.########...........",
   {{5,5,1},{16,5,1},{8,4,2},{12,4,2},{23,5,2}} },
 { 29, 2, 26,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "............##........##................"
   "..........s...............E............."
   "################..###########..........."
   "################..###########...........",
   {{10,3,1},{20,5,1},{7,4,2},{11,2,2},{18,4,2},{23,5,2}} },
 { 32, 3, 29,
   "........................................"
   "........................................"
   "........................................"
   "............##...........##............."
   "........................................"
   ".............................E.........."
   "########.#########..###.########........"
   "########.#########..###.########........",
   {{6,5,1},{16,5,1},{26,5,1},{9,4,2},{15,4,2},{20,4,2},{27,5,2}} },
 { 33, 2, 30,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "...................uuu.................."
   "..................uuu.l.......E........."
   "############..#########.#########......."
   "############..#########.#########.......",
   {{8,5,1},{20,4,1},{5,5,2},{12,4,2},{19,4,2},{26,5,2}} },
 { 35, 3, 32,
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "........................................"
   "......>.........>........>......E......."
   "########..########..#######..######....."
   "########..########..#######..######.....",
   {{5,5,1},{14,5,1},{23,5,1},{11,4,2},{20,4,2},{30,5,2}} },
 { 36, 3, 33,
   "........................................"
   "........................................"
   "........................................"
   "..............##........##.............."
   "........................................"
   "..............r..l.^....s.^......E......"
   "#########..##########..######.######...."
   "#########..##########..######.######....",
   {{5,5,1},{16,5,1},{25,5,1},{8,4,2},{12,4,2},{20,4,2},{31,5,2}} },
 { 39, 3, 36,
   "........................................"
   "........................................"
   "........................................"
   "..........................##............"
   "...............##......................."
   ".............s.r..>....^.....>...^..E..."
   "########..#########..#########..#######."
   "########..#########..#########..#######.",
   {{6,5,1},{13,3,1},{25,5,1},{9,4,2},{15,3,2},{21,4,2},{31,4,2},{36,5,2}} },
};
float x,y,vx,vy,camX,camY;
int phase,stage,saved,menu,selected,trial,single,remaining,ticks,ground,jump,previous,keys,coins,hearts,lives,invulnerable,cue;
int active,clearFrames,wonFrames,turns,playable,hitSpring;
bool face;
float absf(float v){return v<0?-v:v;}
float maxf(float a,float b){return a>b?a:b;}
float minf(float a,float b){return a<b?a:b;}
float clamp(float a,float lo,float hi){return minf(maxf(a,lo),hi);}
constexpr float PHEH=7.f,PHEV=6.f;
bool untimedTrial;
const Course& course(){return courses[trial?0:stage+1];}
char cell(int tx,int ty){
 const auto& c=course();
 if(tx<0||ty<0||tx>=c.width||ty>=ROWS)return '.';
 return c.tiles[ty*COLS+tx];
}
char tile(float px,float py){return px<0||py<0?'.':cell(int(px/SIZE),int(py/SIZE));}
bool solidAt(float px,float py){return tile(px,py)=='#';}
void initMenu(){phase=Title;menu=0;selected=0;}
void start(int newStage){
 stage=newStage;
 x=39; y=90.f; vx=vy=0; camX=0; camY=60;
 remaining=(trial?26:180)*FPS;ticks=0;wonFrames=0;ground=5;jump=0;
 keys=coins=0;hearts=3;invulnerable=0;active=0;turns=0;hitSpring=0;
 for(int i=0;i<8;++i)if(course().objects[i].kind)active|=1<<i;
 face=true;cue=0;clearFrames=0;phase=Play;
}
void loseLife(){
 cue=5;vx=vy=0;jump=0;
 if(trial){phase=Retry;return;}
 if(!single)--lives;
 phase=Retry;
}
void touchObjects(){
 for(int i=0;i<8;++i){
  if(!(active&(1<<i)))continue;
  Object o=course().objects[i];
  const float opx=o.x*SIZE+8,opy=o.y*SIZE+9;
  if(absf(x-opx)>10||absf(y-opy)>10)continue;
  if(o.kind==1){++keys;cue=2;}else{++coins;cue=3;}
  active&=~(1<<i);
 }
}
void refreshCamera(){
 camX+=(clamp(x-(face?49:65)+vx*3,0.f,course().width*16.f-128)-camX)*.18f;
 camY+=(clamp(y-35,0.f,ROWS*16.f-54)-camY)*.22f;
}
void complete(){
 wonFrames=ticks;clearFrames=0;phase=Clear;cue=6;
 if(!trial&&!single){if(stage+1<STAGES&&stage+1>saved)saved=stage+1;}
}
void physics(int mask,int press){
 float ax=0.f,ay=0.f;
 const float a=ground?.25f:.125f;
 if(mask&L){ax-=a;if(vx< -4.f&&ax<0)ax=0;face=false;}
 if(mask&R){ax+=a;if(vx>4.f&&ax>0)ax=0;face=true;}
 if(ground&&(press&A)){jump=15;cue=1;}
 if(!(mask&A))jump=0;
 else if(jump!=0){--jump;vy=absf(vx)>1.7f?-2.3f:-1.9f;}
 const char curl=tile(x,y);
 if(curl=='u')vy+=(-1.5f-vy)*.25f;
 else if(curl=='r')vx+=(1.5f-vx)*.25f;
 else if(curl=='l')vx+=(-1.5f-vx)*.25f;
 else if(curl=='s'){vy=-5.2f;cue=4;++hitSpring;}
 else if(curl=='>'){vx=3.6f;cue=4;++hitSpring;}
 else if(curl=='<'){vx=-3.6f;cue=4;++hitSpring;}
 else if(curl=='E'&&ground&&keys>=course().needed){complete();return;}
 ax-= (ground?.15f:.05f)*vx; ay+=.2f;
 vx=clamp(vx+ax,-4.f,4.f); vy=clamp(vy+ay,-6.f,6.f);
 const float oldx=x,oldy=y;
 x=clamp(x+vx,PHEH,course().width*16.f-PHEH);
 if(vx>0&&(solidAt(x+PHEH,y-5)||solidAt(x+PHEH,y+5)))x=float(int((x+PHEH)/16))*16-PHEH-.001f;
 else if(vx<0&&(solidAt(x-PHEH,y-5)||solidAt(x-PHEH,y+5)))x=float(int((x-PHEH)/16)+1)*16+PHEH+.001f;
 y+=vy;
 if(ground>0)--ground;
 if(vy<0&&(solidAt(x-6,y-PHEV)||solidAt(x+6,y-PHEV))){y=float(int((y-PHEV)/16)+1)*16+PHEV+.001f;vy=0;jump=0;}
 else if(vy>0&&(solidAt(x-6,y+PHEV)||solidAt(x+6,y+PHEV))){y=float(int((y+PHEV)/16))*16-PHEV-.001f;vy=0;ground=5;}
 if(y<-6.f){y=-6.f;vy=0;jump=0;}
 if((mask&(L|R|A))&&(absf(x-oldx)>.05f||absf(y-oldy)>.15f))playable=1;
 if(y>ROWS*16.f){loseLife();return;}
 if(invulnerable>0)--invulnerable;
 if(!invulnerable&&(tile(x,y)=='^'||tile(x,y+3)=='^')){
  --hearts;cue=5;if(hearts<=0){loseLife();return;}
  invulnerable=75;jump=0;vy=-3.f;vx=face?-2.5f:2.5f;
 }
 touchObjects();refreshCamera();
 if(!untimedTrial&&--remaining==0){if(trial){phase=TimeUp;cue=5;}else loseLife();}
}
}
extern "C" void daz_reset(int progress,int small){
 trial=small?1:0;untimedTrial=small==2;saved=progress<0||progress>=STAGES?0:progress;single=0;
 playable=0;previous=0;lives=5;
 start(trial?0:saved);
 if(!trial)initMenu();
}
extern "C" void daz_clear_input(){previous=0;}
extern "C" void daz_tick(int raw){
 const int press=raw&~previous;previous=raw;cue=0;
 if(phase==Title){
  if(press&U){if(menu>0)--menu;}
  if(press&D){if(menu<2)++menu;}
  if(press&A){
   if(menu==1){selected=0;phase=Select;}
   else {single=0;lives=5;if(menu==2){saved=0;}start(saved);}
  }
  return;
 }
 if(phase==Select){
  if(press&U){if(selected>0)--selected;}
  if(press&D){if(selected<STAGES-1)++selected;}
  if(press&B){initMenu();return;}
  if(press&A){single=1;lives=5;start(selected);}
  return;
 }
 if(phase==Pause){
  if(press&B){phase=Play;return;}
  if(!trial){if(press&U){if(menu>0)--menu;}if(press&D){if(menu<2)++menu;}}
  if(press&A){
   if(menu==0)phase=Play;
   else if(menu==1)start(stage);
   else initMenu();
  }
  return;
 }
 if(phase==Clear){
  if(trial)return;
  if(++clearFrames>=74||(press&A)){
   if(single){selected=stage;phase=Select;}
   else if(stage+1<STAGES)start(stage+1);
   else phase=Finished;
  }
  return;
 }
 if(phase==Retry){
  if(trial)return;
  if(press&B){initMenu();return;}
  if(press&A){if(lives>0||single)start(stage);else initMenu();}
  return;
 }
 if(phase==Finished){
  if(press&(A|B))initMenu();
  return;
 }
 if(phase!=Play)return;
 if(press&B){menu=0;phase=Pause;return;}
 ++ticks;++turns;
 physics(raw,press);
}
extern "C" int daz_read(int f){
 switch(f){
 case 0:return phase;case 1:return stage;case 2:return saved;case 3:return menu;case 4:return selected;
 case 5:return int(x*1000);case 6:return int(y*1000);case 7:return int(vx*1000);case 8:return int(vy*1000);
 case 9:return int(camX);case 10:return int(camY);case 11:return ticks;case 12:return untimedTrial?0:remaining;
 case 13:return ground;case 14:return jump;case 15:return keys;case 16:return coins;case 17:return hearts;
 case 18:return lives;case 19:return playable;case 20:return invulnerable;case 21:return cue;case 22:return active;
 case 23:return wonFrames;case 24:return face?1:0;case 25:return trial;case 26:return single;case 27:return course().needed;
 case 28:return course().width;case 29:return ROWS;case 30:return STAGES;case 31:return turns;case 32:return hitSpring;
 }
 return -1;
}
extern "C" int daz_tile(int tx,int ty){return cell(tx,ty);}
extern "C" int daz_object(int i){
 if(i<0||i>=8)return 0;
 auto const o=course().objects[i];
 return (int(o.kind)<<16)|(int(o.y)<<8)|int(o.x);
}
