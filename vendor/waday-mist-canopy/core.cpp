// Independently authored, peaceful book-care timing rules. No upstream code.
struct Room{int slots[3],interval,local;};
static constexpr Room rooms[]={
 {{1,0,2},70,0},
 {{2,1,0},70,2},
 {{0,2,1},68,1},
 {{0,1,2},66,0},
 {{2,0,1},65,2},
 {{1,2,0},63,1},
 {{2,0,2},61,0},
 {{0,2,0},59,2},
 {{0,2,1},86,2},
};
static int room,ticks,slot,ink,marks,guard,stock,charge,shade,phase,serial,event,points,external;
static int limit(){return room==8?360:780;}
static int low(int a,int b){return a<b?a:b;}
static int high(int a,int b){return a>b?a:b;}
static void cue(int e){event=e;++serial;}
static int wave(){return ticks?((ticks-1)/rooms[room].interval)%(room==8?3:5):0;}
static int age(){return ticks?1+(ticks-1)%rooms[room].interval:0;}
static int lane(int w){return w==1?-1:w==3?rooms[room].local:rooms[room].slots[w/2];}
static int bitCount(){return bool(marks&1)+bool(marks&2)+bool(marks&4);}
extern "C" void mist_begin(int stage,int trial,int host){
 room=trial?8:low(7,high(0,stage));external=trial&&host;
 ticks=ink=marks=guard=shade=phase=serial=event=points=0;slot=1;stock=2;charge=52;
}
extern "C" int mist_tick(unsigned held,unsigned edge){
 if(phase)return phase;
 if(!external&&ticks>=limit()){phase=3;cue(7);return phase;}
 ++ticks;
 if((edge&3)==1&&slot>0){--slot;cue(1);}
 else if((edge&3)==2&&slot<2){++slot;cue(1);}
 else if((edge&12)==4&&slot!=1){slot=1;cue(1);}
 const int previousShade=shade;
 shade=(held&32)&&charge>0;
 if(shade){--charge;if(!previousShade)cue(2);}
 else if(!(held&32)&&ticks%5==0)charge=low(52,charge+1);
 const int w=wave(),a=age(),l=lane(w),len=rooms[room].interval;
 if((w&1)&&a==len-15&&(l<0||l==slot)){
  if(shade){++guard;cue(4);}
  else{--stock;cue(5);if(!stock){phase=2;return phase;}}
 }
 if(!(w&1)&&a>=len-26&&a<len-5&&!(marks&(1<<(w/2)))&&slot==l&&(held&16)&&!shade){
   if(++ink>=8){ink=0;marks|=1<<(w/2);cue(3);}
 }else ink=0;
 if(bitCount()==(room==8?2:3)&&guard>0){phase=1;points=220+stock*35+low(170,high(0,(limit()-ticks)/4));cue(6);}
 return phase;
}
extern "C" int mist_get(int id){
 switch(id){
 case 0:return phase;case 1:return room;case 2:return ticks;case 3:return slot;case 4:return ink;case 5:return marks;
 case 6:return guard;case 7:return stock;case 8:return points;case 9:return serial;case 10:return event;
 case 11:return external?-1:high(0,limit()-ticks);case 12:return charge;case 13:return shade;
 case 14:return wave();case 15:return age();case 16:return rooms[room].interval;case 17:return lane(wave());case 18:return bitCount();
 default:return 0;
 }
}
