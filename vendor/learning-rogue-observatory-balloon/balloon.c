/* Original Learning Rogue observatory experiment. No upstream game code. */
enum { GROUND=0,AIRBORNE=1,COMPRESS=2,ASCENT=3,WIN=4,LOSE=5 };
enum { BTN_A=16,BTN_B=32,TOP=1000,MAXAIR=20000 };
typedef struct { int strokes,spring,press,leak,goal; } Course;
static const Course courses[8] = {
 {6,50,108,84,100}, {7,44,95,90,120}, {7,55,82,106,110}, {8,40,110,110,140},
 {8,58,90,120,140}, {8,45,78,95,165}, {9,38,120,112,160}, {9,52,85,125,180}
};
static const Course trials[8] = {
 {4,50,108,84,38},{4,44,95,88,26},{4,54,88,99,32},{5,40,110,104,37},
 {5,58,90,110,65},{5,45,78,94,63},{5,39,120,103,43},{5,52,85,115,60}
};
static int phase,stage,short_mode,variant,stroke_limit,spring,press_rate,leak_rate,goal;
static int plate,jump_y,jump_v,air,stroke_count,quality,streak,bottom_age,air_fraction,stroke_air;
static int ascent_y,ascent_v,peak,fuel,score,stars,perfect,frame,launch_frame,last_key,last_event,landings,full_strokes,land_plate;
static int max(int a,int b){ return a>b?a:b; }
static int min(int a,int b){ return a<b?a:b; }
static int clamp(int a,int lo,int hi){ return max(lo,min(a,hi)); }
static int ceil_div(int a,int b){ return (a+b-1)/b; }
void balloon_begin(int lv,int trial,int seed){
 stage=clamp(lv,0,7); short_mode=!!trial; variant=seed&7;
 Course c=(short_mode?trials[variant]:courses[stage]);
 stroke_limit=c.strokes;spring=c.spring;press_rate=c.press;leak_rate=c.leak;goal=c.goal;
 phase=GROUND;plate=TOP;jump_y=jump_v=air=stroke_count=quality=streak=bottom_age=air_fraction=stroke_air=0;
 ascent_y=ascent_v=peak=fuel=score=stars=perfect=frame=launch_frame=last_key=last_event=landings=full_strokes=land_plate=0;
}
static void launch(void){
 phase=ASCENT;fuel=air;ascent_y=0;ascent_v=0;peak=0;launch_frame=frame;last_event=4;
}
static void jump(int key){
 int off=(phase==COMPRESS?ceil_div(TOP-plate,press_rate):bottom_age);
 if(!stroke_count)off=0; /* First observation can start at any time. */
 quality=max(0,100-7*max(0,off-5));
 if(quality>=72)streak=min(4,streak+1);else streak=0;
 if(quality>=88 && key==BTN_B)perfect++;
 stroke_count++; last_key=key;last_event=1;stroke_air=0;air_fraction=0;
 jump_y=TOP-plate;jump_v=key==BTN_B?240:152;phase=AIRBORNE;
}
static void finish(void){
 phase=peak>=goal?WIN:LOSE;last_event=phase==WIN?5:6;
 stars=phase==WIN?(peak>=goal+goal/3?3:peak>=goal+goal/8?2:1):0;
 score=peak*4+air/25+perfect*15+full_strokes*5;
}
int balloon_tick(int edge){
 if(phase>=WIN)return phase;
 last_event=0;frame=min(10000000,frame+1);
 if((edge==BTN_A||edge==BTN_B)&&(phase==GROUND||phase==COMPRESS)&&stroke_count<stroke_limit){jump(edge);}
 if(phase==GROUND){bottom_age=min(1000,bottom_age+1);}
 else if(phase==AIRBORNE){
  plate=max(0,plate-spring);
  jump_y+=jump_v;jump_v-=20;
  if(jump_v<=0&&jump_y<=TOP-plate){
   jump_y=TOP-plate;phase=COMPRESS;landings++;last_event=2;
   land_plate=plate;
  }
 }else if(phase==COMPRESS){
  int old=plate;
  plate=min(TOP,plate+press_rate);
  int delta=plate-old;
  int gain=delta*(112+quality+streak*11)+air_fraction;
  int next=min(MAXAIR,air+gain/100);
  stroke_air+=next-air;air=next;air_fraction=gain%100;
  jump_y=TOP-plate;
  if(plate==TOP){
   if(land_plate<=spring)full_strokes++;
   bottom_age=0;phase=GROUND;last_event=3;
   if(stroke_count==stroke_limit)launch();
  }
 }else if(phase==ASCENT){
  fuel=max(0,fuel-leak_rate);
  const int force=fuel/300-14;
  const int drag=ascent_v/8;
  ascent_v=clamp(ascent_v+force-drag,-125,200);
  ascent_y=max(0,ascent_y+ascent_v);
  peak=max(peak,ascent_y/75);
  /* The measured apex, not a scripted height or score. */
  if(ascent_v<=0||fuel==0)finish();
 }
 return phase;
}
int balloon_get(int i){
 switch(i){
 case 0:return phase;case 1:return stage;case 2:return short_mode;case 3:return variant;
 case 4:return stroke_limit;case 5:return spring;case 6:return press_rate;case 7:return leak_rate;case 8:return goal;
 case 9:return plate;case 10:return jump_y;case 11:return jump_v;case 12:return air;case 13:return stroke_count;
 case 14:return quality;case 15:return streak;case 16:return bottom_age;case 17:return air_fraction;
 case 18:return stroke_air;case 19:return ascent_y;case 20:return ascent_v;case 21:return peak;case 22:return fuel;
 case 23:return score;case 24:return stars;case 25:return perfect;case 26:return frame;case 27:return launch_frame;
 case 28:return last_key;case 29:return last_event;case 30:return landings;case 31:return full_strokes;
 case 32:return stroke_limit-stroke_count;case 33:return MAXAIR;case 34:return TOP;case 35:return land_plate;default:return 0;
 }
}
#if !defined(__wasm__)
#include <stdio.h>
int main(void){
 int lv,trial,variant_in,edge;
 while(scanf("%d",&edge)==1){
  if(edge==-1){if(scanf("%d%d%d",&lv,&trial,&variant_in)!=3)return 2;balloon_begin(lv,trial,variant_in);}
  else balloon_tick(edge);
  for(int i=0;i<36;i++){printf("%d%c",balloon_get(i),i==35?'\n':' ');}
 }
 return 0;
}
#endif
