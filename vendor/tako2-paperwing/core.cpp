// Learning Rogue original code. Galaxion is credited solely for the idea
// of a craft rejoining a slot relative to a moving convoy.
extern "C" {
enum {L=1,R=2,U=4,D=8,A=16,B=32,UNIT=8,WARM=16};
struct Sky {int startX,startY,span,shear,wide;int x[3],y[3],dir[3],drift[3];};
constexpr Sky sky[]={
 {52,49,15,1,13,{86,43,78},{32,47,21},{-1,1,-1},{4,5,6}},
 {63,49,16,2,12,{35,85,61},{34,48,20},{-1,1,-1},{5,6,3}},
 {47,49,17,2,11,{82,62,32},{34,20,47},{-1,-1,1},{6,4,5}},
 {57,22,14,2,11,{87,39,66},{47,31,17},{1,-1,-1},{4,6,7}},
 {44,48,18,3,10,{30,84,56},{29,44,20},{-1,1,-1},{6,7,4}},
 {79,49,16,3,10,{44,87,63},{36,19,47},{-1,-1,1},{6,5,6}},
 {63,22,18,3,9,{37,90,54},{45,25,46},{1,-1,1},{5,7,5}},
 {49,50,17,4,9,{87,41,72},{31,45,16},{-1,1,-1},{7,6,8}},
};
struct Bird {int x,y,vx,vy;};
static Bird lead,left,right;
static int phase,course,age,trial,host,goal,count,stock,guides,steady,soundNo,sound,points,fit,report,lastLock,lastFit,lastFlags,archX,arches;
static int absint(int n){return n<0?-n:n;}
static int clampi(int n,int low,int hi){return n<low?low:n>hi?hi:n;}
static int approach(int from,int to,int step){return from<to?clampi(from+step,from,to):clampi(from-step,to,from);}
static int tri(int t,int span){ t%=4*span;return t<span?t:t<span*3?2*span-t:t-4*span; }
static void emit(int cue){sound=cue;++soundNo;}
static void locate(const Sky& s){const int g=goal<arches?goal:arches-1;const int w=s.drift[g];archX=(s.x[g]+tri(age/(7+(course%3))+g*11+course*2,w))*UNIT;}
void wing_begin(int n,int shortRun,int hostOwns){
 course=clampi(n,0,7);const Sky& s=sky[course];phase=age=goal=count=guides=steady=soundNo=sound=points=fit=report=lastLock=lastFit=lastFlags=0;
 trial=!!shortRun;host=trial&&!!hostOwns;stock=3;arches=trial?2:3;
 lead={s.startX*UNIT,s.startY*UNIT,0,0};
 left={(s.startX-30)*UNIT,(s.startY-7)*UNIT,0,0};
 right={(s.startX+27)*UNIT,(s.startY-17)*UNIT,0,0};
 locate(s);
}
static void moveWing(Bird& b,int side,int offset,int dy,int swirl,int enabled){
 const int x=lead.x+side*offset*UNIT,y=lead.y+dy*UNIT;
 if(enabled){
  b.vx=clampi(b.vx*3/4+(x-b.x)/6, -20,20);
  b.vy=clampi(b.vy*3/4+(y-b.y)/6, -18,18);
 }else{
  const int wind=tri(age/6+swirl*3,5);
  b.vx=clampi(b.vx*3/4+side*(2+swirl)+(wind/2),-15,15);
  b.vy=clampi(b.vy*3/4+(side<0?-swirl:swirl)+(wind/2),-10,10);
 }
 b.x=clampi(b.x+b.vx,6*UNIT,121*UNIT);b.y=clampi(b.y+b.vy,13*UNIT,57*UNIT);
}
static int inSlot(const Bird& b,int dx,int dy,int tolerance){
 return absint(b.x-lead.x-dx*UNIT)<=tolerance && absint(b.y-lead.y-dy*UNIT)<=tolerance &&
        absint(b.vx-lead.vx)<=13 && absint(b.vy-lead.vy)<=13;
}
int wing_tick(int mask,int edge){
 if(phase)return phase;const Sky& s=sky[course];
 ++age;
 if(edge&A){guides^=1;emit(1);}
 if(edge&B){guides^=2;emit(2);}
 const int priorY=lead.y;
 const int dx=((mask&R)?1:0)-((mask&L)?1:0),dy=((mask&D)?1:0)-((mask&U)?1:0);
 lead.vx=approach(lead.vx,dx*10,2);lead.vy=approach(lead.vy,dy*8,2);
 lead.x=clampi(lead.x+lead.vx,12*UNIT,115*UNIT);lead.y=clampi(lead.y+lead.vy,14*UNIT,53*UNIT);
 const int ly=4+(course%3),ry=7-(course%3);
 moveWing(left,-1,s.span,ly,s.shear,guides&1);moveWing(right,1,s.span,ry,s.shear+1,guides&2);
 fit=((guides&1)&&inSlot(left,-s.span,ly,29)?1:0)|((guides&2)&&inSlot(right,s.span,ry,29)?2:0);
 if(fit==3){if(steady<WARM&&++steady==WARM)emit(3);}else steady=0;
 locate(s);const int y=s.y[goal]*UNIT;
 const int crosses=s.dir[goal]<0?(priorY>y&&lead.y<=y):(priorY<y&&lead.y>=y);
 if(crosses&&absint(lead.x-archX)<=s.wide*UNIT){
  lastLock=steady;lastFit=fit;lastFlags=guides;
  if(steady==WARM){++count;points+=100+stock*15;report=1;emit(4);
   if(count==arches){phase=1;emit(5);}
   else{++goal;steady=0;locate(s);}
  }else{report=2;emit(6);if(--stock==0)phase=2;}
 }
 if(!phase&&!host&&age>=(trial?360:1320)){phase=3;emit(7);}
 return phase;
}
int wing_get(int i){
 const Sky& s=sky[course];
 switch(i){
 case 0:return phase;case 1:return course;case 2:return age;case 3:return count;
 case 4:return stock;case 5:return points;case 6:return soundNo;case 7:return sound;
 case 8:return host?-1:clampi((trial?360:1320)-age,0,1320);
 case 9:return lead.x;case 10:return lead.y;case 11:return lead.vx;case 12:return lead.vy;
 case 13:return left.x;case 14:return left.y;case 15:return right.x;case 16:return right.y;
 case 17:return guides;case 18:return fit;case 19:return steady;case 20:return archX;
 case 21:return s.y[goal];case 22:return s.dir[goal];case 23:return s.wide;case 24:return arches;
 case 25:return report;case 26:return lastLock;case 27:return lastFit;case 28:return lastFlags;
 case 29:return s.span;case 30:return 4+course%3;case 31:return 7-course%3;
 default:return 0;
 }
}
}
