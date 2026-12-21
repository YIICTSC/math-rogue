// Original peaceful educational paired weaving. No upstream code.
struct Hooks{int center,gap;};
struct Room{int pace,total;Hooks hooks[5];};
static constexpr Room rooms[]={
 {82,5,{{4,2},{7,1},{5,3},{3,2},{6,1}}},
 {80,5,{{6,2},{4,1},{7,3},{3,1},{5,2}}},
 {79,5,{{3,1},{6,3},{4,3},{7,1},{5,2}}},
 {77,5,{{7,2},{3,3},{6,1},{4,2},{7,3}}},
 {74,5,{{4,3},{7,3},{5,1},{3,2},{6,2}}},
 {73,5,{{6,2},{3,2},{7,1},{4,3},{6,3}}},
 {70,5,{{3,3},{6,3},{4,1},{7,2},{5,1}}},
 {68,5,{{7,3},{3,3},{6,1},{4,2},{7,2}}},
 {89,3,{{3,2},{7,1},{5,3},{0,0},{0,0}}},
};
static int room,tick,frame,row,x,span,stock,grip,stable,phase,rate,cueN,event,points,external,drift,repeats;
static int limit(){return room==8?360:810;}
static int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
static void cue(int e){event=e;++cueN;}
extern "C" void warp_begin(int i,int trial,int host){
 room=trial?8:clamp(i,0,7); external=trial&&host; tick=frame=row=grip=stable=phase=cueN=event=points=drift=repeats=0;
 rate=rooms[room].pace;x=5;span=1;stock=2;
}
extern "C" int warp_tick(unsigned held,unsigned edge){
 if(phase)return phase;
 if(!external&&tick>=limit()){phase=3;cue(6);return phase;}
 ++tick;++frame;
 const int wanted=(held&3)==1?-1:(held&3)==2?1:0;
 const int step=wanted&&((edge&3)!=0||wanted!=drift||repeats>=4)?wanted:0;
 repeats=step||!wanted?0:repeats+1;drift=wanted;
 if((edge&12)==4){span=clamp(span-1,1,3);cue(1);}
 else if((edge&12)==8){span=clamp(span+1,1,3);cue(1);}
 else if(edge&32){span=span==3?1:span+1;cue(1);}
 if(step){int next=clamp(x+step,span,10-span);if(next!=x){x=next;cue(1);}}
 x=clamp(x,span,10-span);
 const Room& r=rooms[room];const Hooks& h=r.hooks[row];stable=(x-span==h.center-h.gap&&x+span==h.center+h.gap);
 const bool near=frame>=rate-24&&frame<rate-4;
 if(near&&stable&&(held&16)){
  if(++grip>=7){
   ++row;frame=grip=0;rate=clamp(rate-9,38,r.pace);cue(2);
   if(row==r.total){phase=1;points=210+stock*38+clamp((limit()-tick)/5,0,180);cue(5);}
  }
 }else grip=0;
 if(frame==rate-4&&(held&16)){
   --stock;rate=clamp(rate+6,38,r.pace);frame=grip=0;cue(3);
   if(stock==0)phase=2;
 }else if(frame>=rate){frame=grip=0;cue(4);}
 return phase;
}
extern "C" int warp_get(int id){
 const Room& r=rooms[room];const Hooks& h=r.hooks[row<r.total?row:r.total-1];
 switch(id){
 case 0:return phase;case 1:return room;case 2:return tick;case 3:return x;case 4:return span;case 5:return row;
 case 6:return frame;case 7:return stock;case 8:return points;case 9:return cueN;case 10:return event;
 case 11:return external?-1:clamp(limit()-tick,0,limit());case 12:return rate;case 13:return grip;case 14:return stable;
 case 15:return h.center;case 16:return h.gap;case 17:return r.total;default:return 0;
 }
}
