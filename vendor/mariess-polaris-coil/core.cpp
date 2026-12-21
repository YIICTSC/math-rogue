// Original Polaris Coil Ferry simulation. No upstream implementation or assets.
namespace {
struct Wave {int flip,x0,x1,left,right,gap;};
constexpr Wave waves[9][5]={
 {{0,-1,2,27,100,6},{1,2,-1,28,101,7},{1,0,-2,27,101,7},{0,3,3,28,100,8},{1,-2,1,26,102,8}},
 {{1,2,-2,27,102,7},{0,-1,3,26,103,7},{1,3,1,28,103,8},{0,-2,2,25,101,8},{0,0,-2,26,100,9}},
 {{0,1,-2,28,100,8},{0,3,-1,29,100,9},{1,-3,2,25,102,6},{1,0,1,27,102,8},{0,-1,0,26,101,7}},
 {{1,0,1,26,102,9},{0,-1,-1,26,100,6},{1,2,-1,28,101,9},{0,1,-3,27,98,8},{1,0,-2,27,101,8}},
 {{0,-3,2,24,102,9},{1,2,-3,24,103,8},{0,3,1,29,101,7},{1,-1,-3,24,101,7},{0,-2,2,25,102,9}},
 {{1,-3,2,29,98,8},{1,2,0,27,103,9},{0,1,-2,27,100,6},{0,-2,-1,25,100,8},{1,0,3,30,101,9}},
 {{0,2,3,29,103,7},{1,2,1,28,103,8},{0,-1,-2,26,99,8},{1,-2,2,29,99,9},{1,0,-1,27,101,6}},
 {{1,1,-2,25,102,9},{0,2,-2,28,100,8},{0,-2,3,25,103,6},{1,3,-1,26,103,7},{0,0,1,27,101,8}},
 {{0,0,0,27,101,6},{1,1,-1,26,102,7},{0,-2,2,25,102,8}}
};
int stage,phase,ticks,cx,cy,flip,age,budget,progress,points,serial,event,limit,total,last,motor,waitFor,waveIndex;
int x[2],v[2],land[2],arrival[2];
constexpr int ab(int n){return n<0?-n:n;}
int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
int sign(int n){return (n>0)-(n<0);}
const Wave& wave(){return waves[stage][waveIndex];}
int spread(){return ((waveIndex+stage)%4-1)*3;}
int lane(int side){return side?wave().right+spread():wave().left-spread();}
int dock(int i){return lane(i!=wave().flip);}
int rise(){return stage==8?0:(stage%3-1)*3+(waveIndex%2)*3;}
int y(int i){return rise()+(i?15-wave().gap+(age*7)/10:15+(age*6)/10);}
int chute(){return 48+rise();}
int ghost(int i){
 int xx=x[i],vv=v[i];
 while(vv){vv-=sign(vv)*clamp(ab(vv),0,3);xx+=vv;}
 return clamp((xx+8)/16,10,118);
}
void sound(int k){event=k;++serial;}
void launch(){
 waveIndex=progress<total?progress:total-1;
 age=motor=land[0]=land[1]=v[0]=v[1]=arrival[0]=arrival[1]=0;
 x[0]=(64+wave().x0)*16;x[1]=(64+wave().x1)*16;
}
}
extern "C" void coil_begin(int level,int trial,int host){
 stage=trial?8:clamp(level,0,7);total=trial?3:5;limit=trial?(host?-1:360):780;
 phase=ticks=progress=points=serial=event=last=waitFor=0;budget=2;flip=0;cx=64;cy=20;launch();
}
extern "C" int coil_tick(int held,int edge){
 if(phase)return phase;
 if(limit>=0&&ticks>=limit){phase=3;sound(6);return phase;}
 ++ticks;
 cx=clamp(cx+((held&2)?2:0)-((held&1)?2:0),12,116);
 cy=clamp(cy+((held&8)?1:0)-((held&4)?1:0),14,42);
 if(edge&32){flip^=1;sound(1);}
 if(waitFor){if(!--waitFor)launch();return phase;}
 ++age;
 if(held&16)++motor;
 for(int i=0;i<2;i++){
  if(land[i])continue;
  const int px=(x[i]+8)/16,py=y(i);
  if((held&16)&&ab(px-cx)<=43&&ab(py-cy)<=15){
   const int direction=(i==flip)?-1:1;
   v[i]=clamp(v[i]+3*direction,-32,32);
  }else{
   v[i]-=sign(v[i])*clamp(ab(v[i]),0,3);
  }
  x[i]=clamp(x[i]+v[i],10*16,118*16);
  if(x[i]==10*16||x[i]==118*16)v[i]=0;
  if(py>=chute()){arrival[i]=age;land[i]=ab((x[i]+8)/16-dock(i))<=7?1:-1;}
 }
 if(!land[0]||!land[1])return phase;
 last=(land[0]>0?1:0)|(land[1]>0?2:0);
 if(last==3&&ab(arrival[0]-arrival[1])<=8){
  points+=190+20*budget;progress++;
  if(progress>=total){phase=1;sound(5);}
  else {waitFor=12;sound(3);}
 }else{
  waitFor=12;
  if(motor){budget--;sound(2);if(!budget)phase=2;}
 }
 return phase;
}
extern "C" int coil_get(int k){
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return ticks;case 3:return cx;case 4:return flip;
 case 5:return progress;case 6:return age;case 7:return budget;case 8:return points;case 9:return serial;case 10:return event;
 case 11:return limit<0?-1:limit-ticks;case 12:return cy;case 13:return last;case 14:return motor;case 15:return wave().flip;case 16:return waitFor;case 17:return total;
 case 18:return (x[0]+8)/16;case 19:return (x[1]+8)/16;case 20:return clamp(y(0),0,chute());case 21:return clamp(y(1),0,chute());
 case 22:return v[0];case 23:return v[1];case 24:return lane(0);case 25:return lane(1);case 26:return land[0];case 27:return land[1];
 case 28:return arrival[0];case 29:return arrival[1];case 30:return ghost(0);case 31:return ghost(1);
 case 32:return chute();case 33:return waveIndex;
 default:return 0;
 }
}
