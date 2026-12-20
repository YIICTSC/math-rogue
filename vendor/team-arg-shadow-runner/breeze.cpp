#include "courier.inc"

namespace {
constexpr int A=16,B=32,L=1,N=8;
struct Run {
 int phase,tick,stage,trial,mask,life,jump,duck,raise,pose,safe,jumps,slides,hit,heal,report,sound,flash,score,contacts;
 int good[14],touched[14],judged[14];
} r;
const Course& course(){return courses[r.trial?N:r.stage];}
int xAt(int i){return 24+((course().m[i].at-r.tick)*course().speed)/2;}
int maxi(int x,int y){return x>y?x:y;}
int lift(int frame){return (frame*(26-frame)*69)/(26*26);}
void playSound(int kind,int delay){r.sound=kind;++r.report;r.flash=delay;}
}

// This translation is limited to TEAM a.r.g. Shadow Runner (MIT), pinned
// playfield.h lines 140–159 (exclusive crouch vs jump) and 179–222 (different
// small contact drains, refill once). Everything spatial/temporal below,
// course rhythm, qualifying rule, stakes, and theme are newly made here.
extern "C" {
int sr_begin(int stage,int trial){
 auto* bytes=reinterpret_cast<volatile unsigned char*>(&r);
 for(unsigned i=0;i<sizeof(r);++i)bytes[i]=0;
 r.stage=stage<0?0:stage>=N?N-1:stage;r.trial=trial?1:0;r.life=128;
 return course().count;
}
int sr_cancel(){r.mask=0;return r.phase;}
int sr_tick(int buttons){
 if(r.phase)return r.phase;
 const int fresh=buttons&~r.mask;r.mask=buttons;++r.tick;
 if(r.flash)--r.flash;
 if(r.jump>0&&++r.jump>=26)r.jump=0;
 if(r.duck>0&&++r.duck>=24)r.duck=0;
 if((fresh&B)&&!r.jump&&!r.duck){r.jump=1;++r.jumps;playSound(1,9);}
 else if((fresh&(L|A))&&!(fresh&B)&&!r.duck&&!r.jump){r.duck=1;++r.slides;playSound(2,8);}
 r.raise=r.jump?lift(r.jump):0;r.pose=r.jump?1:r.duck?2:0;
 const int before=r.life;
 for(int i=0;i<course().count;++i){
  const int kind=course().m[i].kind,x=xAt(i);
  if(r.judged[i])continue;
  if(x-4<=28&&x+4>=21){
   if(kind==3){
    if(!r.jump||r.raise<=4){
     r.life=128;r.score+=500;r.judged[i]=1;++r.heal;playSound(5,24);
    }
    continue;
   }
   ++r.contacts;
   const bool evade=kind==1?r.raise>=8:r.pose==2;
   if(evade){r.good[i]=1;}
   else{r.life=maxi(0,r.life-(kind==1?4:2));r.touched[i]=1;++r.hit;}
  }
  if(x+4<21){
   r.judged[i]=1;
   if(kind!=3&&r.good[i]&&!r.touched[i]){++r.safe;r.score+=120;playSound(3,20);}
  }
 }
 if(r.life<before&&r.flash<7)playSound(4,15);
 if(r.life==0){r.phase=2;playSound(6,35);}
 else if(r.tick>=course().last){
  r.phase=r.safe>=course().wanted?1:3;
  if(r.phase==1)r.score+=r.life+r.safe*25;
  playSound(r.phase==1?7:6,35);
 }
 return r.phase;
}
int sr_get(int n){
 switch(n){
 case 0:return r.phase;case 1:return r.tick;case 2:return r.raise;case 3:return r.pose;case 4:return r.life;
 case 5:return r.safe;case 6:return r.jumps;case 7:return r.slides;case 8:return r.hit;case 9:return r.heal;
 case 10:return r.report;case 11:return r.sound;case 12:return r.flash;case 13:return r.score;
 case 14:return course().wanted;case 15:return course().count;case 16:return r.stage+1;case 17:return r.trial;
 case 18:return course().last;case 19:return r.contacts;case 20:return course().speed;
 default:return -1;
 }
}
int sr_mark(int i,int tag){
 if(i<0||i>=course().count)return -1;
 switch(tag){case 0:return xAt(i);case 1:return course().m[i].kind;case 2:return r.judged[i];
 case 3:return course().m[i].at;case 4:return r.touched[i];case 5:return r.good[i];default:return -1;}
}
}
