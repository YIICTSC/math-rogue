// Original Starvault game. One pinned BSD-3-Clause endpoint function is isolated in its include.
#include <stdint.h>
#define EX(n) extern "C" __attribute__((used,visibility("default"))) int n
constexpr int W=34,H=24,N=W*H,ROOMS=6,FOES=6,STAGES=9;
struct Point{int x,y;};
struct Rect{int x,y,width,height;};
struct Corridor{Point start,end;bool middle;};
struct Foe{int x,y,hp,tell,wait,family,sx,sy;};
static Rect rooms[ROOMS];
static Foe foes[FOES];
static uint8_t tiles[N];
static int phase,t,x,y,face,hp,runes,need,score,steps,slashes,hits,played,event,note,gx,gy,stage,trial,attack,dash,inv,stepDelay,last,nRooms,hor,ver,bent,defeated;
static uint32_t state;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int abs(int a){return a<0?-a:a;}
static int random(int l,int r){
 uint32_t k=state;k^=k<<13;k^=k>>17;k^=k<<5;state=k;
 return r<=l?l:l+int(k%uint32_t(r-l));
}
#include "corridor-endpoints.inc"
static int distance(int ax,int ay,int bx,int by){return abs(ax-bx)+abs(ay-by);}
static bool inside(int x,int y){return x>=0&&x<W&&y>=0&&y<H;}
static uint8_t at(int x,int y){return inside(x,y)?tiles[y*W+x]:0;}
static void setTile(int a,int b,int value){if(inside(a,b))tiles[b*W+a]=uint8_t(value);}
static void line(Point a,Point b){
 const int dx=(b.x>a.x)-(b.x<a.x),dy=(b.y>a.y)-(b.y<a.y);
 if(dx&&dy)return;
 while(a.x!=b.x||a.y!=b.y){setTile(a.x,a.y,1);a.x+=dx;a.y+=dy;}
 setTile(b.x,b.y,1);
}
static Point center(Rect r){return {r.x+r.width/2,r.y+r.height/2};}
static void passage(Rect *a,Rect *b){
 const Corridor c=gen_corridor(a,b);
 if(c.middle){++bent;const Point pivot{c.start.x,c.end.y};line(c.start,pivot);line(pivot,c.end);}
 else {if(c.start.x==c.end.x)++ver;else ++hor;line(c.start,c.end);}
}
static void signal(int e){note=e;++event;}
static int occupied(int px,int py){
 for(int i=0;i<FOES;++i)if(foes[i].hp>0&&foes[i].x==px&&foes[i].y==py)return i;
 return -1;
}
static constexpr int dx[]={0,-1,1,0,0},dy[]={0,0,0,-1,1};
static bool step(int dir){
 const int px=x+dx[dir],py=y+dy[dir];
 if(!at(px,py)||occupied(px,py)>=0)return false;
 x=px;y=py;++steps;played=1;
 if(at(x,y)==2){setTile(x,y,1);++runes;signal(2);}
 if(at(x,y)==3&&runes>=need){phase=1;score=100*stage+220*runes+28*defeated+25*hp+max(0,180-t/2);signal(5);}
 return true;
}
static bool withinSlash(int px,int py){
 const int ox=px-x,oy=py-y,d=abs(ox)+abs(oy);
 if(d<=1)return true;
 const int forward=ox*dx[face]+oy*dy[face];
 return d<=3&&forward>0&&at(x+dx[face],y+dy[face]);
}
static void swing(){
 attack=11;++slashes;signal(1);
 for(auto &f:foes)if(f.hp>0&&withinSlash(f.x,f.y)){
  --f.hp;++hits;played=1;f.tell=0;f.wait=20;
  if(!f.hp)++defeated;
  signal(3);
 }
}
static void enemyTick(){
 for(auto &f:foes){
  if(f.hp<=0)continue;
  const int d=distance(x,y,f.x,f.y);
  if(f.tell>0){
   if(--f.tell==0){f.wait=20;if(d<=1&&!inv){inv=21;--hp;signal(4);if(hp<=0){phase=2;signal(6);return;}}}
  }else if(f.wait>0)--f.wait;
  else if(d<=1)f.tell=8;
  else if(f.family==2&&d<=4&&t%13==0){
   // Own slow sentinel: may leave its plinth by one square but never crosses a narrow doorway.
   const int px=f.x+(x>f.x)-(x<f.x),py=f.y+(y>f.y)-(y<f.y);
   if(distance(px,f.y,f.sx,f.sy)<=1&&at(px,f.y)==1&&occupied(px,f.y)<0)f.x=px;
   else if(distance(f.x,py,f.sx,f.sy)<=1&&at(f.x,py)==1&&occupied(f.x,py)<0)f.y=py;
  }
 }
}
EX(ac_begin)(int level,int tiny,int seed) {
 trial=!!tiny;stage=trial?0:max(0,min(STAGES-1,level));
 // Preserve each seed bit instead of conflating consecutive pairs with odd-only seeding.
 state=(uint32_t(seed)^uint32_t(40173+stage*6151))^1U;
 if(!state)state=0x9e3779b9U;
 for(auto &tile:tiles)tile=0;
 for(auto &f:foes)f=Foe{};
 phase=t=runes=score=steps=slashes=hits=played=event=note=attack=dash=inv=stepDelay=last=hor=ver=bent=defeated=0;
 face=2;hp=trial?3:5;nRooms=trial?3:ROOMS;need=trial?1:3+int(stage>=5);
 if(trial){
  rooms[0]={2,4,7,5};rooms[1]={12,4,7,6};rooms[2]={23,13,8,7};
 }else{
  for(int i=0;i<ROOMS;++i){
   const int col=i%3,row=i/3;
   rooms[i]={2+11*col+random(0,2),2+11*row+random(0,3),random(6,9),random(5,8)};
  }
 }
 for(int i=0;i<nRooms;++i){
  const Rect r=rooms[i];
  for(int yy=r.y;yy<r.y+r.height;++yy)for(int xx=r.x;xx<r.x+r.width;++xx)setTile(xx,yy,1);
 }
 // Connect a different circuit with later shelves, without ever requiring a room overlap.
 if(trial){passage(&rooms[0],&rooms[1]);passage(&rooms[1],&rooms[2]);}
 else {
  passage(&rooms[0],&rooms[1]);passage(&rooms[0],&rooms[3]);passage(&rooms[1],&rooms[5]);
  passage(&rooms[3],&rooms[4]);passage(&rooms[4],&rooms[2]);
  if(stage%3==1)passage(&rooms[1],&rooms[2]);
  if(stage%3==2)passage(&rooms[4],&rooms[5]);
 }
 const Point spawn=center(rooms[0]),goal=center(rooms[nRooms-1]);x=spawn.x;y=spawn.y;gx=goal.x;gy=goal.y;
 setTile(gx,gy,3);
 for(int i=1;i<=need;++i){
  const Point p=center(rooms[i]);setTile(p.x,p.y,2);
  const int family=trial?0:(stage+i)%3;
  foes[i-1]={p.x,p.y,trial?2:(family==1?3:2),0,0,family,p.x,p.y};
 }
 if(!trial&&stage>=4)foes[4]={gx-2,gy,2,0,0,2,gx-2,gy};
 if(!trial&&stage>=7)foes[5]={gx,gy+1,3,0,0,1,gx,gy+1};
 return phase;
}
EX(ac_tick)(int mask) {
 if(phase)return phase;
 ++t;if(attack)--attack;if(dash)--dash;if(inv)--inv;
 const int dir=mask&1?1:mask&2?2:mask&4?3:mask&8?4:0;
 if(dir)face=dir;
 if((mask&16)&&!attack)swing();
 if((mask&32)&&!(last&32)&&!dash){
  dash=27;
  if(step(face)){if(!phase)step(face);inv=max(inv,9);if(!note||note==1)signal(7);}
  stepDelay=4;
 }else{
  if(stepDelay)--stepDelay;
  if(!dir)stepDelay=0;
  else if(!stepDelay){step(dir);stepDelay=4;}
 }
 last=mask;
 if(!phase)enemyTick();
 return phase;
}
EX(ac_get)(int n){
 switch(n){
  case 0:return phase;case 1:return t;case 2:return x;case 3:return y;case 4:return face;case 5:return hp;
  case 6:return runes;case 7:return need;case 8:return score;case 9:return steps;case 10:return slashes;case 11:return hits;case 12:return played;
  case 13:return event;case 14:return note;case 15:return gx;case 16:return gy;case 17:return stage;case 18:return trial;case 19:return attack;case 20:return dash;case 21:return inv;case 22:return defeated;case 23:return nRooms;case 24:return hor;case 25:return ver;case 26:return bent;
 }
 return 0;
}
EX(ac_tile)(int x,int y){return at(x,y);}
EX(ac_enemy)(int i,int k){
 if(i<0||i>=FOES)return 0;
 const auto f=foes[i];
 switch(k){case 0:return f.x;case 1:return f.y;case 2:return f.hp;case 3:return f.tell;case 4:return f.family;}
 return 0;
}
EX(ac_room)(int i,int k){
 if(i<0||i>=nRooms)return -1;
 const Rect r=rooms[i];switch(k){case 0:return r.x;case 1:return r.y;case 2:return r.width;case 3:return r.height;}
 return -1;
}
