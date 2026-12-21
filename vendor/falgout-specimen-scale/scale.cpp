// Learning Rogue's original physical hanging scale. Abstract side-weight offset credited in SOURCE.txt.
struct Display{int slot,mass;};
struct Room{int count;Display exhibits[3];};
static constexpr Room rooms[]={
 {3,{{0,2},{4,3},{3,4}}},
 {3,{{5,3},{1,4},{2,5}}},
 {3,{{4,4},{2,3},{0,3}}},
 {3,{{3,5},{1,4},{5,2}}},
 {3,{{2,4},{0,2},{5,3}}},
 {3,{{3,3},{4,5},{1,3}}},
 {3,{{5,3},{2,4},{0,2}}},
 {3,{{1,5},{4,5},{0,3}}},
 {2,{{0,2},{4,4}}}
};
static constexpr int arms[]={-3,-2,-1,1,2,3};
static const Room* room;
static const Display* specimen;
static int stage,phase,item,done,tries,score,left,ticks,serial,event,cursor,pick,moment,angle,age,steady,lock,mistakes,rejected,canceled,host;
static int slot[3];
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static int clamp(int x,int lo,int hi){return min(hi,max(lo,x));}
static int stepTo(int x,int y){return x<y?x+1:x>y?x-1:x;}
static void tone(int e){event=e;++serial;}
static void torque(){
 moment=arms[specimen->slot]*specimen->mass;
 for(int i=0;i<3;i++)if(slot[i]>=0)moment+=arms[slot[i]]*(i+1);
}
static void prepare(){
 specimen=&room->exhibits[item];for(int i=0;i<3;i++)slot[i]=-1;
 cursor=4;pick=0;angle=age=steady=0;torque();
}
extern "C" void scale_begin(int index,int trial,int owns){
 stage=trial?8:clamp(index,0,7);room=&rooms[stage];host=trial&&owns;
 phase=1;item=done=score=ticks=serial=event=lock=mistakes=rejected=canceled=0;
 left=host?-1:trial?288:1000;tries=3;prepare();
}
extern "C" int scale_tick(int edge,int mask){
 if(!room||phase!=1)return phase;
 ++ticks;if(!host&&--left<=0){phase=4;tone(6);return phase;}
 if(lock){if(!(mask&32))lock=0;angle=stepTo(angle,0);return phase;}
 if(mask&32){
  if(!age){angle=6;tone(2);}
  ++age;angle=stepTo(angle,clamp(moment*3,-12,12));
  if(!moment&&!angle)++steady;else steady=0;
  if(steady>=12){
   ++done;score+=135;
   if(done==room->count){lock=1;phase=2;tone(5);return phase;}
   ++item;prepare();lock=1;tone(5);return phase;
  }
  if(age>=23&&moment){
   ++mistakes;--tries;age=steady=0;lock=1;tone(4);
   if(!tries){phase=3;tone(7);}
  }
  return phase;
 }
 if(age){age=steady=0;++canceled;tone(3);}
 angle=stepTo(angle,0);
 if(bool(edge&1)!=bool(edge&2))cursor=(cursor+(edge&1?5:1))%6;
 if(bool(edge&4)!=bool(edge&8))pick=(pick+(edge&4?2:1))%3;
 if(edge&16){
  bool collision=cursor==specimen->slot;
  for(int i=0;i<3;i++)if(i!=pick&&slot[i]==cursor)collision=true;
  if(collision){++rejected;tone(4);}
  else {slot[pick]=slot[pick]==cursor?-1:cursor;torque();tone(1);}
 }
 return phase;
}
extern "C" int scale_get(int f){
 if(!room)return 0;
 switch(f){case 0:return phase;case 1:return stage;case 2:return cursor;case 3:return pick;case 4:return moment;
 case 5:return done;case 6:return room->count;case 7:return tries;case 8:return serial;case 9:return event;
 case 10:return score;case 11:return left;case 12:return ticks;case 13:return specimen->slot;case 14:return specimen->mass;
 case 15:return angle;case 16:return age;case 17:return steady;case 18:return mistakes;case 19:return rejected;
 case 20:return lock;case 21:return slot[0];case 22:return slot[1];case 23:return slot[2];case 24:return canceled;
 case 25:return item;default:return 0;}
}
