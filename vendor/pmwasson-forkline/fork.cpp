// Original deterministic Forkline Rally. No Randocity code/data.
struct Link {int length,kind;};
struct Course {Link paths[3][2];int legs,clock;};
static constexpr Course races[]={
 {{{{340,1},{610,0}},{{580,0},{270,2}},{{310,2},{360,0}}},3,540},
 {{{{360,2},{410,1}},{{590,0},{430,2}},{{270,1},{510,0}}},3,540},
 {{{{480,0},{200,2}},{{260,1},{580,0}},{{360,2},{660,0}}},3,510},
 {{{{660,0},{390,1}},{{280,2},{630,0}},{{620,0},{260,2}}},3,480},
 {{{{470,1},{880,0}},{{500,2},{640,0}},{{280,2},{740,0}}},3,480},
 {{{{660,2},{870,0}},{{820,0},{590,2}},{{740,0},{510,1}}},3,450},
 {{{{820,0},{700,1}},{{600,2},{920,0}},{{960,0},{480,2}}},3,420},
 {{{{760,1},{1090,0}},{{840,0},{430,2}},{{590,1},{970,0}}},3,420},
 {{{{740,1},{960,0}},{{950,0},{780,1}},{{0,0},{0,0}}},2,360},
};
static constexpr int cap[]={12,4,8};
static int stage,clock,segment,choice,v,d,phase,run,serial,event,points,external;
static int hi(int a,int b){return a>b?a:b;}
static int lo(int a,int b){return a<b?a:b;}
static void cue(int e){event=e;++serial;}
extern "C" void fork_begin(int course,int trial,int host){
 stage=trial?8:lo(7,hi(0,course));external=trial&&host;clock=segment=choice=v=d=phase=run=serial=event=points=0;
}
extern "C" int fork_tick(unsigned input,unsigned press){
 if(phase)return phase;
 const Course& c=races[stage];
 if(!external&&clock>=c.clock){phase=2;cue(5);return phase;}
 ++clock;
 if(!run){
  if((press&5)&&choice!=0){choice=0;cue(1);}
  else if((press&10)&&choice!=1){choice=1;cue(1);}
  if(!(press&16))return 0;
  run=1;cue(2);
 }
 const Link& p=c.paths[segment][choice];
 if(input&32)v=hi(0,v-3);
 else if(input&16)v=lo(cap[p.kind],v+2);
 else v=hi(0,v-1);
 d=lo(p.length,d+v);
 if(d<p.length)return 0;
 if(segment+1==c.legs){phase=1;points=100+hi(0,c.clock-clock);cue(4);return phase;}
 ++segment;run=v=d=0;
 // Next junction is a distinct player choice; holding A cannot auto-commit it.
 choice=segment%2;cue(3);return 0;
}
static int estimate(const Link& p){
 int speed=0,now=0,frames=0;
 while(now<p.length){speed=lo(cap[p.kind],speed+2);now+=speed;++frames;}
 return frames;
}
extern "C" int fork_get(int id){
 const Course& c=races[stage];
 const Link& a=c.paths[segment][0];const Link& b=c.paths[segment][1];
 switch(id){
 case 0:return phase;case 1:return stage;case 2:return clock;case 3:return segment;case 4:return choice;
 case 5:return run;case 6:return v;case 7:return d;case 8:return phase==1?points:0;case 9:return serial;
 case 10:return event;case 11:return external?-1:hi(0,c.clock-clock);case 12:return c.legs;
 case 13:return a.length;case 14:return a.kind;case 15:return estimate(a);case 16:return b.length;
 case 17:return b.kind;case 18:return estimate(b);
 default:return 0;
 }
}
