// Independently authored Greenhouse. Ben Combee credited for the abstract in-field motion only.
struct Plant{int start,low,high,dock;};
struct Room{int size;Plant plants[3];};
static constexpr Room rooms[]={
 {3,{{24,30,54,70},{94,88,64,48},{46,46,72,94}}},
 {3,{{32,32,60,78},{100,100,74,56},{68,64,44,30}}},
 {3,{{38,32,64,88},{84,92,60,42},{48,54,74,100}}},
 {3,{{26,26,54,70},{98,90,62,46},{58,56,36,22}}},
 {3,{{46,52,80,96},{92,100,72,54},{26,30,52,76}}},
 {3,{{22,28,50,76},{72,68,46,28},{96,90,68,44}}},
 {3,{{98,102,72,48},{40,46,70,92},{64,60,32,24}}},
 {3,{{34,40,70,94},{96,88,56,34},{54,58,86,102}}},
 {2,{{30,30,52,68},{98,98,70,54}}}
};
static const Room* room;
static const Plant* plant;
static int stage,phase,pot,care,tries,score,left,ticks,serial,event,mx,x,y,lifted,slides,bad,drop,recovery,safe,busy,hold,external,cap;
static constexpr int FLOOR=55,LOW=43,HIGH=29,DOCK=15,MIN=16,MAX=112;
static int dist(int a,int b){return a>b?a-b:b-a;}
static int floorMax(int a,int b){return a>b?a:b;}
static int ceilMin(int a,int b){return a<b?a:b;}
static int clamp(int v,int lo,int hi){return floorMax(lo,ceilMin(hi,v));}
static void cue(int e){event=e;++serial;}
static void resetPlant(){
 plant=&room->plants[pot];x=mx=plant->start;y=FLOOR;recovery=safe=hold=0;
}
extern "C" void lift_begin(int index,int trial,int host){
 external=host&&trial;cap=trial?288:950;
 stage=trial?8:clamp(index,0,7);room=&rooms[stage];pot=care=0;tries=3;score=0;phase=1;left=external?-1:cap;
 ticks=serial=event=lifted=slides=bad=drop=busy=0;resetPlant();
}
static bool struck(int a,int b,int gate,int center){return a>gate&&b<=gate&&dist(x,center)>6;}
extern "C" int lift_tick(int /*edge*/,int mask){
 if(!room||phase!=1)return phase;
 ++ticks;if(!external&&--left<=0){phase=4;cue(6);return phase;}
 if(bool(mask&1)!=bool(mask&2))mx=clamp(mx+((mask&1)?-2:2),MIN,MAX);
 if(busy){
  if(!(mask&48))busy=0;
  return phase;
 }
 if(recovery){--recovery;return phase;}
 const int old=y;
 if((mask&32)&&dist(x,mx)<=34){
  hold=2;const int oldX=x,to=x+clamp(mx-x,-2,2);
  if((dist(y,LOW)>2||dist(to,plant->low)<=6)&&(dist(y,HIGH)>2||dist(to,plant->high)<=6))x=to;
  if(x!=oldX){++slides;if(slides%9==1)cue(2);}
 }else if((mask&16)&&dist(x,mx)<=10){
  hold=1;
  const int next=y-2;
  if(struck(y,next,LOW,plant->low)||struck(y,next,HIGH,plant->high)||struck(y,next,DOCK,plant->dock)){
   ++bad;--tries;recovery=12;y=ceilMin(FLOOR,y+4);cue(4);
   if(!tries){phase=3;cue(7);}
   return phase;
  }
  y=next;++lifted;
  if(old>LOW&&y<=LOW){safe|=1;cue(3);}
  else if(old>HIGH&&y<=HIGH){safe|=2;cue(3);}
  else if(lifted%9==1)cue(1);
  if(y<=DOCK&&(safe&3)==3){
   ++care;score+=140;
   if(care==room->size){phase=2;cue(5);return phase;}
   ++pot;resetPlant();busy=1;cue(5);return phase;
  }
 }else{
  hold=0;int next=ceilMin(FLOOR,y+1);
  if((y<LOW&&next>=LOW&&dist(x,plant->low)>6)||(y< HIGH&&next>=HIGH&&dist(x,plant->high)>6))next=y;
  if(next!=old){y=next;++drop;}
 }
 return phase;
}
extern "C" int lift_get(int f){
 if(!room)return 0;
 switch(f){case 0:return phase;case 1:return stage;case 2:return mx;case 3:return x;case 4:return y;
 case 5:return care;case 6:return room->size;case 7:return tries;case 8:return serial;case 9:return event;
 case 10:return score;case 11:return left;case 12:return ticks;case 13:return plant->low;case 14:return plant->high;
 case 15:return plant->dock;case 16:return recovery;case 17:return safe;case 18:return hold;case 19:return bad;
 case 20:return drop;case 21:return lifted;case 22:return slides;case 23:return busy;case 24:return pot;default:return 0;}
}
