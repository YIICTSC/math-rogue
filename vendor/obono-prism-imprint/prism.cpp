// Independently authored Room Routes. No original Lasers code, values, or ray drawings.
struct Gate {int x,stand,gap,period,offset;};
struct Room {Gate gate[3];int count;};
static constexpr Room rooms[]={
 {{{35,0,2,26,0},{73,2,0,32,14},{0,0,0,1,0}},2},
 {{{29,2,1,23,16},{63,0,2,28,6},{95,1,0,25,2}},3},
 {{{31,1,0,34,28},{61,0,1,24,13},{91,2,1,29,0}},3},
 {{{27,2,0,27,27},{57,1,2,25,14},{87,0,1,20,5}},3},
 {{{33,1,2,19,12},{63,0,2,21,18},{93,2,1,24,10}},3},
 {{{29,0,2,18,17},{59,2,0,19,8},{89,1,0,21,12}},3},
 {{{35,2,1,20,11},{65,0,1,17,20},{95,2,0,19,26}},3},
 {{{31,1,2,17,16},{61,2,0,16,21},{93,0,1,15,18}},3},
 {{{35,0,2,29,5},{79,2,0,32,18},{0,0,0,1,0}},2},
};
static int room,shortGame,external,t,x,l,p,charge,marks,faults,phase,serial,event,blink,denied;
static int clamp(int a,int lo,int hi){return a<lo?lo:a>hi?hi:a;}
static int ray(const Gate& g){return ((t+g.offset)/g.period)&1;}
static void notice(int e){event=e;++serial;}
extern "C" void prism_begin(int n,int trial,int host){
 room=trial?8:clamp(n,0,7);shortGame=trial?1:0;external=shortGame&&host;
 t=0;x=9;l=1;p=0;charge=0;marks=0;faults=0;phase=0;serial=0;event=0;blink=0;denied=0;
}
extern "C" int prism_tick(unsigned held,unsigned edge){
 if(phase)return phase;
 if(shortGame&&!external&&t>=360){phase=3;notice(7);return phase;}
 ++t;if(blink)--blink;
 if((edge&4)&&!(edge&8))l=clamp(l-1,0,2);else if((edge&8)&&!(edge&4))l=clamp(l+1,0,2);
 if(edge&32){p^=1;notice(1);}
 const Room& map=rooms[room];const int move=int(bool(held&2))-int(bool(held&1));
 int next=clamp(x+2*move,5,123);
 if(move){
  for(int i=0;i<map.count;i++){
   const Gate& g=map.gate[i];const int b=1<<i;
   const bool crossing=move>0?x<g.x&&next>=g.x:x>g.x&&next<=g.x;
   if(!crossing)continue;
   if(l==g.gap){notice(2);continue;}
   if(p==ray(g)){if(!(marks&b))charge|=b;notice(3);continue;}
   next=g.x-2*move;
   if(!blink){++faults;blink=12;charge&=~b;notice(4);if(faults>=3)phase=2;}
  }
 }
 x=next;
 if(phase==2)return phase;
 if(edge&16){
  bool printed=false;
  for(int i=0;i<map.count;i++){
   const Gate& g=map.gate[i];const int b=1<<i;
   if((charge&b)&&!(marks&b)&&l==g.stand&&x>=g.x+4&&x<=g.x+12){
    marks|=b;charge&=~b;notice(5);printed=true;break;
   }
  }
  if(!printed){++denied;notice(8);}
 }
 if(x>=117&&marks==(1<<map.count)-1){phase=1;notice(6);}
 return phase;
}
extern "C" int prism_get(int i){
 const auto &r=rooms[room];
 switch(i){
 case 0:return phase;case 1:return t;case 2:return x;case 3:return l;case 4:return p;
 case 5:return charge;case 6:return marks;case 7:return faults;case 8:return blink;
 case 9:return serial;case 10:return event;case 11:return denied;case 12:return r.count;
 case 13:return phase==1?200+100*r.count-30*faults:0;
 case 14:return (shortGame&&!external)?clamp(360-t,0,360):-1;
 case 15:{int bits=0;for(int j=0;j<r.count;j++)bits|=ray(r.gate[j])<<j;return bits;}
 default:return 0;
 }
}
