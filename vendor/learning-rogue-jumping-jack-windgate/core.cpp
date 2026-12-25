// Independent educational tower platform simulation. Only the public factual Jumping Jack rules were consulted.
namespace{
constexpr int W=120,MAX=8,HAZ=4;
struct Hole{int floor,x,half,dx,dy,extra;};Hole holes[MAX];
struct Gust{int floor,x,dx;};Gust wind[HAZ];
int status,stage,trial,variant,age,x,layer,target,mode,timer,grace,lives,score,jumps,falls,bumps,hits,migrations,actions,count,prev,nwind,climbFrom,wraps;
unsigned prng;
int wrap(int a){while(a<0)a+=W;while(a>=W)a-=W;return a;}
int distance(int a,int b){int d=a>b?a-b:b-a;return d>W/2?W-d:d;}
unsigned next(){prng^=prng<<13;prng^=prng>>17;prng^=prng<<5;return prng;}
bool hole(int floor,int at){if(floor<=0||floor>target)return false;for(int i=0;i<count;i++)if(holes[i].floor==floor&&distance(holes[i].x,at)<=holes[i].half-1)return true;return false;}
void birth(){
 // Each ascent adds a roaming opening: first three go down, next three go up, then alternate.
 if(count>=MAX)return;int i=count++;int dir=((jumps-1)/3)%2?-1:1;
 holes[i]={1+static_cast<int>(next()%static_cast<unsigned>(target)),wrap(x+29+static_cast<int>(next()%61)),8,((next()&1u)?1:-1),-dir,1};
}
void drift(){
 const int stride=trial?10:10-stage;
 for(int i=0;i<count;i++){auto& h=holes[i];if(age%(stride+(i%3))==0)h.x=wrap(h.x+h.dx);
  if(h.extra&&age%(125+i*17)==0){h.floor+=h.dy;if(h.floor>target)h.floor=1;if(h.floor<1)h.floor=target;migrations++;}
 }
 // An entire family of primary openings moves between floors together, so each floor always has a route.
 if(age%(trial?330:360-stage*12)==0){int direction=((age/(trial?330:360-stage*12)-1)%2)?-1:1;
  for(int i=0;i<target;i++){holes[i].floor+=direction;if(holes[i].floor>target)holes[i].floor=1;if(holes[i].floor<1)holes[i].floor=target;migrations++;}
 }
 for(int i=0;i<nwind;i++)if(age%(6+i%2)==0)wind[i].x=wrap(wind[i].x+wind[i].dx);
}
}
extern "C" void tower_begin(int isTrial,int difficulty,int seed){
 trial=isTrial!=0;stage=trial?0:(difficulty<0?0:difficulty>7?7:difficulty);variant=((seed%8)+8)%8;target=trial?3:7;
 status=age=layer=mode=timer=grace=score=jumps=falls=bumps=hits=migrations=actions=prev=wraps=climbFrom=0;
 lives=trial?1:3;x=wrap(23+variant*11);count=target;nwind=trial?0:(stage+1)/2;
 prng=0x9ae8ea3bu^(static_cast<unsigned>(variant+1)*0x9e3779b9u)^(static_cast<unsigned>(stage+1)*0x3c6ef35fu);if(!prng)prng=1;
 for(int i=0;i<MAX;i++){holes[i]={0,0,0,0,0,0};if(i<count)holes[i]={i+1,wrap(x+5+i*18+((i%2)?9:0)),trial?14:13-(stage/3),((i+variant)%2)?-1:1,0,0};}
 for(int i=0;i<HAZ;i++){wind[i]={0,0,0};if(i<nwind)wind[i]={1+(i*2+stage)%6,wrap(x+45+i*24),i%2?-1:1};}
}
extern "C" int tower_tick(int bits,int expired){
 if(status)return status;if(expired){status=3;return status;}if(age<2147483646)age++;drift();
 int edge=bits&~prev;prev=bits;bool movable=(mode==0||mode==1);
 if(movable&&((bits&3)==1||(bits&3)==2)){int d=(bits&1)?-2:2;int old=x;x=wrap(x+d);if((d<0&&old<2)||(d>0&&old>=W-2))wraps++;actions++;}
 if(mode==1){timer--;if(timer==6){
   if(hole(climbFrom+1,x)){layer=climbFrom+1;jumps++;score+=100;birth();if(layer==target){status=1;mode=0;timer=0;return status;}}
   else{mode=3;timer=16;bumps++;return status;}
  }else if(timer<=0){mode=0;timer=0;grace=40;}return status;
 }
 if(mode==2){if(--timer<=0){layer--;falls++;mode=3;timer=30;grace=0;
   if(layer==0){lives--;if(lives<=0){status=2;timer=0;}}
  }return status;}
 if(mode==3){if(--timer<=0){mode=0;timer=0;}return status;}
 if(grace>0)grace--;
 if(edge&16){mode=1;timer=12;climbFrom=layer;actions++;return status;}
 if(layer>0&&grace==0&&hole(layer,x)){mode=2;timer=10;return status;}
 if(grace==0){for(int i=0;i<nwind;i++)if(wind[i].floor==layer&&distance(wind[i].x,x)<=3){mode=3;timer=20;hits++;break;}}
 return status;
}
extern "C" int tower_get(int i){
 switch(i){case 0:return status;case 1:return stage;case 2:return trial;case 3:return variant;case 4:return age;case 5:return x;case 6:return layer;case 7:return target;case 8:return mode;case 9:return timer;case 10:return grace;case 11:return lives;case 12:return score;case 13:return jumps;case 14:return falls;case 15:return bumps;case 16:return hits;case 17:return migrations;case 18:return actions;case 19:return count;case 20:return nwind;case 21:return prev;case 22:return climbFrom;case 23:return wraps;}
 if(i>=24&&i<72){auto&g=holes[(i-24)/6];switch((i-24)%6){case 0:return g.floor;case 1:return g.x;case 2:return g.half;case 3:return g.dx;case 4:return g.dy;default:return g.extra;}}
 if(i>=72&&i<84){auto&g=wind[(i-72)/3];switch((i-72)%3){case 0:return g.floor;case 1:return g.x;default:return g.dx;}}
 return -1;
}
