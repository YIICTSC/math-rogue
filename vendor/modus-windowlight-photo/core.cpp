// Windowlight Photo Run. Original simulation, no upstream gameplay or asset bytes.
namespace {
struct Take {int kind,plane,y,start;};
constexpr Take albums[9][5]={
 {{0,1,31,99},{2,0,40,112},{1,1,23,110},{4,0,37,109},{3,1,28,114}},
 {{5,0,24,105},{3,1,34,111},{0,0,42,119},{4,1,25,119},{2,1,37,104}},
 {{2,1,39,109},{4,0,24,112},{5,1,31,105},{0,0,41,110},{3,0,22,105}},
 {{3,0,24,114},{5,0,43,106},{2,1,34,120},{1,1,23,109},{0,1,40,116}},
 {{4,1,25,108},{1,0,37,116},{3,1,23,110},{2,0,45,102},{5,1,32,108}},
 {{1,0,42,110},{2,1,23,119},{4,1,34,118},{5,0,43,109},{0,0,24,104}},
 {{5,1,33,103},{0,1,42,115},{1,0,22,113},{3,1,33,121},{4,0,24,109}},
 {{4,0,41,111},{3,1,25,115},{1,1,39,103},{5,0,30,118},{2,1,23,117}},
 {{0,1,31,98},{2,0,38,112},{1,1,30,99}}
};
int stage,phase,ticks,x,y,plane,frame,shots,taken,points,serial,event,limit,total,report;
constexpr int ab(int v){return v<0?-v:v;}
int clamp(int n,int l,int r){return n<l?l:n>r?r:n;}
void mark(int kind){serial++;event=kind;}
const Take& take(){return albums[stage][taken<total?taken:total-1];}
int object(int i,int field){
 const auto &s=take();
 if(i==0){if(field==0)return s.start-(s.plane?frame/2:frame);if(field==1)return s.y;if(field==2)return s.plane;return s.kind;}
 if(i==1){
  // In front of the far feature: distinct silhouette and differential speed. At t=26 it covers it.
  if(field==0)return s.plane?s.start-13+26-frame:s.start+29-frame/2;
  if(field==1)return s.y+(s.plane?0:7);
  if(field==2)return s.plane?0:1;
  return (s.kind+3)%6;
 }
 if(field==0)return i==2?126-(frame*5/4):93-frame/3;
 if(field==1)return i==2?(s.y<34?46:20):(s.y<34?41:19);
 if(field==2)return i==2?0:1;
 return (s.kind+i)%6;
}
bool occluded(){
 if(!take().plane)return false;
 for(int i=1;i<4;i++){
  if(object(i,2)==0&&ab(object(i,0)-object(0,0))<=8&&ab(object(i,1)-object(0,1))<=5)return true;
 }
 return false;
}
int aim(){
 const int center=object(0,0);
 if(center<10||center>118||ab(x-center)>6||ab(y-take().y)>4)return 1;
 if(plane!=take().plane)return 2;
 if(occluded())return 3;
 return 4;
}
}
extern "C" void photo_begin(int level,int trial,int host){
 stage=trial?8:clamp(level,0,7);total=trial?3:5;limit=trial?(host?-1:360):780;
 phase=ticks=frame=taken=points=serial=event=report=0;shots=2;x=64;y=31;plane=0;
}
extern "C" int photo_tick(int held,int edge){
 if(phase)return phase;
 if(limit>=0&&ticks>=limit){phase=3;mark(6);return phase;}
 ticks++;
 frame=(frame+1)%164;
 x=clamp(x+((held&2)?1:0)-((held&1)?1:0),7,120);y=clamp(y+((held&8)?1:0)-((held&4)?1:0),15,48);
 if(edge&32){plane^=1;mark(1);}
 if(!(edge&16))return phase;
 report=aim();
 if(report!=4){shots--;mark(2);if(!shots)phase=2;return phase;}
 points+=120+(100-clamp(frame,0,100));taken++;frame=0;
 if(taken==total){phase=1;mark(5);}else mark(3);
 return phase;
}
extern "C" int photo_get(int k){
 if(k>=18&&k<34)return object((k-18)/4,(k-18)%4);
 switch(k){case 0:return phase;case 1:return stage;case 2:return ticks;case 3:return x;case 4:return plane;
 case 5:return taken;case 6:return frame;case 7:return shots;case 8:return points;case 9:return serial;
 case 10:return event;case 11:return limit<0?-1:limit-ticks;case 12:return y;case 13:return report;
 case 14:return aim();case 15:return take().kind;case 16:return occluded();case 17:return total;
 default:return 0;}
}
