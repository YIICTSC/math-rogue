/*
 * Learning Rogue: Clockwork Arc Lab, independently authored game and levels.
 * Abstract angle and collection rules informed by dima-78's named Arduboy source
 * Devil Pendulum World version 1.02 under CC0 1.0. See UPSTREAM.json.
 * New numerical guardrails, maps, jumps, qualitative controls, scoring, hit rules
 * and audiovisual work. Not based on the unresolved catalog variant "1051".
 */
struct Course {
 int anchor,drift,g1,g2,time,hearts,total; // geometry/sampling: new laboratory units
 double first,second,pace;
 int specimens[4][2];
};
static const Course firstStage={65,4,16,13,660,3,2,0.82,-0.18,0.074,{{35,39},{93,36},{0,0},{0,0}}};
static const Course courses[]={
 {64,4,17,13,1470,4,3,0.74,-0.26,0.075,{{32,40},{96,38},{47,42},{0,0}}},
 {69,10,16,15,1515,4,3,-0.94,0.19,0.077,{{93,43},{33,38},{81,40},{0,0}}},
 {61,6,20,12,1560,4,3,1.16,-0.67,0.079,{{26,36},{102,44},{45,40},{0,0}}},
 {70,8,18,16,1635,4,4,-0.46,0.99,0.081,{{38,43},{99,36},{87,41},{28,40}}},
 {59,9,16,16,1650,5,4,1.25,0.26,0.085,{{91,37},{29,41},{46,36},{103,43}}},
 {64,12,19,15,1710,5,4,-0.95,-0.62,0.088,{{27,39},{91,41},{37,37},{106,41}}},
 {70,9,20,14,1770,5,4,1.07,-0.95,0.091,{{34,41},{102,37},{52,39},{21,42}}},
 {63,12,21,15,1860,5,4,1.38,0.58,0.095,{{103,42},{27,36},{83,38},{42,42}}},
};
static constexpr int coursesN=sizeof(courses)/sizeof(courses[0]);
static constexpr int floorY=54;
static constexpr double tau=6.283185307179586,pi=tau/2,halfpi=pi/2;
static const Course* c=nullptr;
static double a1,a2,w1,w2,px,py,vy,pivot,kneeX,kneeY,tipX,tipY;
static int stage,trial,tick,phase,prev,hearts,air,shield,jumps,braces,brace,got,event,note,hits,score;
static double absf(double a){return a<0?-a:a;}
static double clamp(double v,double lo,double hi){return v<lo?lo:(v>hi?hi:v);}
static double sine(double y){
 while(y>pi)y-=tau;
 while(y< -pi)y+=tau;
 if(y>halfpi)y=pi-y;
 else if(y< -halfpi)y=-pi-y;
 const double x=y*y;
 return y*(1+x*(-0.1666666666666663+x*(0.008333333333320+x*(-0.00019841269820+x*(0.0000027557309+x*(-0.000000025048))))));
}
static double cosine(double y){return sine(y+halfpi);}
static void sound(int n){++event;note=n;}
static void locate(){
 pivot=c->anchor+c->drift*sine(tick*0.021);
 kneeX=pivot+c->g1*sine(a1);
 kneeY=10+c->g1*cosine(a1);
 tipX=kneeX+c->g2*sine(a2);
 tipY=kneeY+c->g2*cosine(a2);
}
static void stepArc() {
 // Source-scoped acceleration structure (v1.02 L210–L228); loss of energy,
 // maximum velocity and course-dependent steps are original stabilizers.
 const double l=c->g1,r=c->g2,g=14.2,m=1.45,n=1.1;
 const double difference=a1-a2,s=sine(difference),q=cosine(difference);
 const double denom=2*m+n-n*cosine(2*difference);
 const double first=(-g*(2*m+n)*sine(a1)-n*g*sine(a1-2*a2)
  -2*s*n*(w2*w2*r+w1*w1*l*q))/(l*denom);
 const double second=2*s*(w1*w1*l*(m+n)+g*(m+n)*cosine(a1)+w2*w2*r*n*q)/(r*denom);
 w1=clamp((w1+first*c->pace)*0.9993,-3.4,3.4);
 w2=clamp((w2+second*c->pace)*0.9993,-3.4,3.4);
 a1+=w1*c->pace;a2+=w2*c->pace;
 // Angles are kept within a single turn for arbitrary-length sessions.
 if(a1>pi)a1-=tau;else if(a1< -pi)a1+=tau;
 if(a2>pi)a2-=tau;else if(a2< -pi)a2+=tau;
 locate();
}
static bool untimedTrial;
extern "C" int arc_begin(int idx,int shortRun){
 stage=idx<0?0:(idx>=coursesN?coursesN-1:idx);
 trial=shortRun?1:0;untimedTrial=shortRun==2;c=trial?&firstStage:&courses[stage];
 a1=c->first;a2=c->second;w1=0.12;w2=-0.09;px=14;py=floorY;vy=0;
 tick=phase=prev=air=shield=jumps=braces=brace=got=event=note=hits=score=0;
 hearts=c->hearts;locate();return coursesN;
}
extern "C" int arc_cancel(){prev=0;return phase;}
extern "C" int arc_tick(int input){
 if(phase)return phase;
 ++tick;stepArc();
 const int rise=input&~prev;prev=input;
 int dir=(input&2?1:0)-(input&1?1:0);
 px=clamp(px+dir*(air?1.32:1.76),6,122);
 if((rise&16)&&air==0){vy=-3.63;air=1;brace=0;++jumps;sound(1);}
 if((rise&32)&&air>0&&!brace){brace=1;++braces;vy=clamp(vy+2.8,0.9,4.4);sound(2);}
 if(air){
  py+=vy;vy=clamp(vy+0.287,-4.2,4.4);
  if(py>=floorY){py=floorY;vy=0;air=0;brace=0;}else ++air;
 }
 if(shield>0)--shield;
 if(!shield&&(air>0||tipY>44)&&absf(px-tipX)<4.1&&absf(py-3-tipY)<5.0){
  ++hits;--hearts;shield=31;sound(3);
  if(!hearts){phase=2;sound(6);return phase;}
 }
 if(air>=3&&got<c->total&&absf(px-c->specimens[got][0])<=4.0
    &&absf(py-3-c->specimens[got][1])<=4.2){
  ++got;score+=10;
  if(got==c->total){score+=5*hearts;phase=1;sound(5);return phase;}
  sound(4);
 }
 if(!untimedTrial&&tick>=c->time){phase=3;sound(6);}
 return phase;
}
static int q(double v){return static_cast<int>(v*256);}
extern "C" int arc_get(int field){
 if(!c)return 0;
 switch(field){
  case 0:return phase;case 1:return tick;case 2:return q(px);case 3:return q(py);case 4:return q(vy);case 5:return air;
  case 6:return q(pivot);case 7:return q(kneeX);case 8:return q(kneeY);case 9:return q(tipX);case 10:return q(tipY);
  case 11:return got;case 12:return c->total;case 13:return hearts;case 14:return c->hearts;case 15:return shield;
  case 16:return jumps;case 17:return braces;case 18:return hits;case 19:return event;case 20:return note;
  case 21:return stage;case 22:return trial;case 23:return untimedTrial?0:c->time;case 24:return score;
  case 25:return got<c->total?c->specimens[got][0]:-1;
  case 26:return got<c->total?c->specimens[got][1]:-1;
  default:return 0;
 }
}
extern "C" int arc_sample(int i,int d){
 if(!c||i<0||i>=c->total||d<0||d>=2)return -1;
 return c->specimens[i][d];
}
