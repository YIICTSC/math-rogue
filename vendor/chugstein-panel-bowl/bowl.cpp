// Independently written tabletop sport; only one-use physical panel contact credited.
struct Tile{int x,lane,type;};
struct Course{int size,goal;Tile field[7];};
static constexpr Course courses[]={
 {7,4,{{34,0,0},{34,3,1},{34,1,2},{34,2,2},{92,1,1},{110,2,0},{83,0,2}}},
 {7,4,{{37,1,1},{37,2,0},{37,0,2},{37,3,2},{106,0,1},{96,3,0},{83,2,2}}},
 {7,4,{{40,0,0},{40,2,1},{40,1,2},{40,3,2},{92,0,1},{110,1,1},{83,3,2}}},
 {7,4,{{34,1,1},{34,3,0},{34,0,2},{34,2,2},{106,2,0},{96,3,1},{83,0,2}}},
 {7,4,{{37,0,1},{37,2,0},{37,1,2},{37,3,2},{92,1,0},{110,3,1},{83,2,2}}},
 {7,4,{{40,1,0},{40,3,1},{40,0,2},{40,2,2},{106,0,0},{96,2,1},{83,1,2}}},
 {7,4,{{34,0,0},{34,3,1},{34,1,2},{34,2,2},{92,0,1},{110,3,0},{83,2,2}}},
 {7,4,{{37,1,1},{37,2,0},{37,0,2},{37,3,2},{106,1,0},{96,2,1},{83,0,2}}},
 {6,2,{{39,1,0},{39,0,2},{39,2,2},{39,3,2},{101,2,1},{83,1,2}}}
};
static const Course* c;
static int phase,stage,lane,bend,disc,flat,cleared,shots,serial,event,points,left,ticks,travel,px,py,contact,fault,hostOwn,trial;
static int min(int a,int b){return a<b?a:b;}static int max(int a,int b){return a>b?a:b;}
static int clamp(int x,int low,int high){return min(high,max(low,x));}
static int magnitude(int v){return v<0?-v:v;}
static int yFor(int x){
 const int d=clamp(lane+bend,0,3)-lane, k=clamp(x-48,0,28);
 return 17+lane*12+d*12*k*k*(84-2*k)/21952;
}
static void signal(int id){event=id;++serial;}
static int finish(int id){
 travel=0;
 if(cleared==c->goal){phase=2;signal(6);}
 else if(shots==0){phase=3;signal(5);}
 else signal(id);
 return phase;
}
extern "C" void bowl_begin(int course,int useTrial,int owner){
 trial=useTrial!=0;hostOwn=trial&&owner;
 stage=trial?8:clamp(course,0,7);c=&courses[stage];
 phase=1;lane=1;bend=0;disc=0;flat=cleared=0;shots=c->goal+3;
 serial=event=points=ticks=travel=fault=0;contact=-1;px=12;py=yFor(px);
 left=hostOwn?-1:trial?270:900;
}
extern "C" int bowl_tick(int edge){
 if(!c||phase!=1)return phase;
 ++ticks;
 if(!hostOwn&&--left<=0){phase=4;travel=0;signal(7);return phase;}
 if(!travel){
  if(bool(edge&1)!=bool(edge&2))lane=(lane+((edge&1)?3:1))%4;
  if(bool(edge&4)!=bool(edge&8))bend=clamp(bend+((edge&4)?-1:1),-1,1);
  if(edge&32){disc^=1;signal(1);}
  if(edge&16){--shots;px=12;py=yFor(px);travel=1;contact=-1;signal(2);}
  return phase;
 }
 const int old=px;px+=5;py=yFor(px);
 for(int i=0;i<c->size;i++){
  const auto &tile=c->field[i];
  if((flat&(1<<i))||old>=tile.x||px<tile.x||magnitude(yFor(tile.x)-(17+12*tile.lane))>4)continue;
  px=tile.x;py=yFor(px);contact=i;
  if(tile.type!=disc){++fault;return finish(4);}
  flat|=1<<i;++cleared;points+=125;return finish(3);
 }
 if(px>=124){++fault;return finish(4);}
 return phase;
}
extern "C" int bowl_get(int f){
 if(!c)return 0;
 if(f>=18&&f<39){
  int i=(f-18)/3;if(i>=c->size)return -1;
  const auto &v=c->field[i];const int which=(f-18)%3;
  return which==0?v.x:which==1?v.lane:v.type;
 }
 switch(f){case 0:return phase;case 1:return stage;case 2:return lane;case 3:return bend;case 4:return disc;case 5:return flat;case 6:return c->goal;
 case 7:return shots;case 8:return serial;case 9:return event;case 10:return points;case 11:return left;case 12:return ticks;
 case 13:return travel;case 14:return px;case 15:return py;case 16:return contact;case 17:return c->size;case 39:return fault;
 case 40:return cleared;default:return 0;}
}
