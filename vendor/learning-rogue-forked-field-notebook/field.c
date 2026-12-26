/* Independent, original paper-notebook game. No source game implementation or assets. */
#include "field.h"
#if defined(__wasm__)
/* Freestanding aggregate reset on Wasm32; no host libc dependency. */
void *memset(void *p,int value,unsigned long count){volatile unsigned char *b=p;while(count--)*b++=(unsigned char)value;return p;}
#endif

/* Each invented field station has a required observation total, entry cost,
 * supply award and study award. One visit per region: selection is irreversible.
 * Each region then consumes actual supplies at its exit. */
typedef struct { uint8_t target,entry,supply,study; } Station;
typedef struct { Station choice[2]; uint8_t exit_cost; } Region;
typedef struct { uint8_t count,start; Region regions[5]; } Course;
#define N(g,e,s,x) {g,e,s,x}
#define R(a,b,c,d,e,f,g,h,k) {{N(a,b,c,d),N(e,f,g,h)},k}
static const Course courses[9]={
 {3,4,{R(2,0,2,1,3,1,1,2,1),R(3,0,1,1,5,1,1,1,1),R(4,0,2,1,6,1,0,1,2)}},
 {3,3,{R(2,0,2,1,3,1,0,2,1),R(4,0,1,1,5,0,1,1,2),R(3,0,2,1,7,1,1,1,1)}},
 {4,4,{R(1,0,1,1,3,1,2,2,1),R(4,0,1,1,5,1,0,1,1),R(3,0,1,1,6,1,1,1,2),R(5,0,2,1,7,1,0,1,1)}},
 {4,5,{R(2,0,1,1,3,2,1,2,1),R(3,0,2,1,5,1,0,1,2),R(5,0,1,1,6,0,2,1,1),R(4,0,2,1,7,1,1,1,2)}},
 {4,3,{R(1,0,2,1,3,0,0,2,1),R(3,0,2,1,5,1,1,1,2),R(4,0,2,1,6,0,1,1,1),R(5,0,2,1,7,2,0,1,1)}},
 {5,5,{R(2,0,2,1,3,1,0,2,2),R(3,0,1,1,5,1,2,1,1),R(4,0,2,1,6,2,1,1,1),R(3,0,1,1,7,1,1,1,2),R(5,0,2,1,7,1,0,1,1)}},
 {5,4,{R(2,0,2,1,3,1,2,2,1),R(4,0,2,1,6,1,0,1,2),R(3,0,1,1,5,1,2,1,1),R(5,0,2,1,7,2,1,1,2),R(4,0,2,1,7,1,0,1,1)}},
 {5,5,{R(2,0,1,1,3,1,1,2,1),R(4,0,2,1,5,2,1,1,1),R(5,0,1,1,7,0,2,1,2),R(4,0,2,1,6,1,0,1,1),R(5,0,2,1,8,1,2,1,2)}},
 /* Independent two-region short course; variants use different deterministic
  * rolls without changing visible rules. */
 {2,4,{R(2,0,2,1,2,1,1,2,1),R(3,0,1,1,5,1,1,1,2)}}
};
#undef R
#undef N

typedef struct {
 int stage,short_game,variant,timed,phase,reason,region,choice,chosen,supplies,rank;
 int marks[3],count,provisional,banked,extensions,bright,rerolls,erased,attempts;
 int score,records,paths,age,accepted,qualified,crossings,rank_growth,last_gain;
 int riskvalue,last_supply,rolls,spent,losses,bankTotal;
 uint32_t random;
} Notebook;
static Notebook n;
static const Course *course(void){return &courses[n.stage];}
static const Region *region(void){int r=n.region; if(r>=course()->count)r=course()->count-1;return &course()->regions[r];}
static const Station *station(void){return &region()->choice[n.chosen==1?1:0];}
static int min(int a,int b){return a<b?a:b;}
static uint32_t random_next(void){
 uint32_t v=n.random; v^=v<<13;v^=v>>17;v^=v<<5;n.random=v?v:0x7351d549u;return n.random;
}
/* Abstract marks, not conventional dice pips. Blank, single, paired, bright:
 * six tokens in a bag-like equally probable draw (with replacement). */
static int mark(void){static const uint8_t values[6]={0,1,1,2,2,3};return values[random_next()%6];}
static void lose(int reason){n.reason=reason;n.phase=NF_LOSS;n.losses++;}
static void reset_measure(void){
 n.count=0;n.provisional=0;n.extensions=0;n.bright=0;n.riskvalue=-1;n.marks[0]=n.marks[1]=n.marks[2]=-1;
}
void notebook_begin(int stage,int short_game,uint32_t variant,int timed){
 n=(Notebook){0};n.stage=short_game?8:(stage<0?0:stage>7?7:stage);n.short_game=!!short_game;
 n.variant=(int)(variant&7u);n.timed=!!timed&&n.short_game;n.phase=NF_FORK;n.chosen=-1;n.rank=1;
 n.supplies=course()->start;n.last_supply=n.supplies;
 n.random=0x91c28b3du ^ ((uint32_t)(n.stage+13)*0x85ebca6bu) ^ ((uint32_t)(n.variant+1)*0x9e3779b9u);
 if(!n.random)n.random=1;
 reset_measure();
}
static void failed_report(int erased){
 if(erased)n.erased++;
 n.phase=NF_RETRY;
}
static void initial_roll(void){
 reset_measure();n.count=n.rank;n.rolls++;n.attempts++;
 for(int i=0;i<n.count;i++){int v=mark();n.marks[i]=v;n.provisional+=v;if(v==3)n.bright=1;}
 n.phase=NF_ROLLED;
 if(!n.provisional)failed_report(0);
}
static void bank(void){
 if(n.provisional<station()->target){failed_report(0);return;}
 const Station *s=station();
 int before=n.rank;
 n.banked=n.provisional;n.bankTotal+=n.banked;n.records++;
 n.last_gain=s->supply;n.last_supply=n.supplies;n.supplies=min(9,n.supplies+s->supply);
 n.rank=min(3,n.rank+s->study);n.rank_growth+=n.rank-before;
 n.score+=n.banked*12+(n.chosen?27:9)+s->study*6;
 n.phase=NF_REVIEW;
}
int notebook_act(int input){
 if(n.phase>=NF_WIN)return 0;
 if(n.phase==NF_FORK){
  if(input==NF_L||input==NF_U||input==NF_R||input==NF_D){
   int next=(input==NF_R||input==NF_D);if(n.choice==next)return 0;n.choice=next;return 1;
  }
  if(input!=NF_A)return 0;
  n.chosen=n.choice;n.paths|=(n.chosen<<n.region);n.qualified=1;n.accepted++;
  const Station *s=station();if(n.supplies<s->entry){lose(NF_ENTRY);return 1;}
  n.supplies-=s->entry;n.spent+=s->entry;n.phase=NF_READY;return 1;
 }
 if(n.phase==NF_READY){
  if(input!=NF_A)return 0;
  n.accepted++;initial_roll();return 1;
 }
 if(n.phase==NF_ROLLED){
  if(input==NF_B){n.accepted++;bank();return 1;}
  /* Only a bright mark permits one risk extension. Another bright can allow
   * a further extension, capped at two. Blank erases the whole unbanked report. */
  if(input==NF_A&&n.bright&&n.extensions<2){
   n.accepted++;n.extensions++;n.rerolls++;n.riskvalue=mark();n.bright=n.riskvalue==3;
   if(!n.riskvalue){n.provisional=0;failed_report(1);}
   else n.provisional+=n.riskvalue;
   return 1;
  }
  return 0;
 }
 if(n.phase==NF_RETRY){
  if(input==NF_B){n.accepted++;lose(NF_QUIT);return 1;}
  if(input!=NF_A)return 0;
  n.accepted++;
  if(n.supplies<=0){lose(NF_REPORT);return 1;}
  --n.supplies;++n.spent;initial_roll();return 1;
 }
 if(n.phase==NF_REVIEW){
  if(input!=NF_A)return 0;
  n.accepted++;
  int cost=region()->exit_cost;
  if(n.supplies<cost){lose(NF_SUPPLY);return 1;}
  n.last_supply=n.supplies;n.supplies-=cost;n.spent+=cost;n.crossings++;
  n.region++;
  if(n.region>=course()->count){
   if(n.supplies<1){lose(NF_SUPPLY);return 1;}
   n.score+=n.supplies*17;n.phase=NF_WIN;return 1;
  }
  n.phase=NF_FORK;n.chosen=-1;n.choice=0;reset_measure();return 1;
 }
 return 0;
}
int notebook_tick(void){
 if(n.phase>=NF_WIN)return n.phase;
 if(n.age<1000000)n.age++;
 if(n.timed&&n.age>=460)lose(NF_CLOCK);
 return n.phase;
}
int notebook_get(int i){
 const Station *a=&region()->choice[0],*b=&region()->choice[1];const Station *s=station();
 switch(i){
  case 0:return n.phase;case 1:return n.reason;case 2:return n.stage;case 3:return n.variant;
  case 4:return n.region;case 5:return course()->count;case 6:return n.choice;case 7:return n.chosen;
  case 8:return n.supplies;case 9:return n.rank;case 10:return n.count;
  case 11:return n.marks[0];case 12:return n.marks[1];case 13:return n.marks[2];
  case 14:return n.provisional;case 15:return n.banked;case 16:return n.extensions;
  case 17:return n.bright&&n.extensions<2&&n.phase==NF_ROLLED;case 18:return n.rerolls;
  case 19:return n.erased;case 20:return n.attempts;case 21:return n.score;case 22:return n.records;
  case 23:return n.paths;case 24:return n.age;case 25:return n.accepted;case 26:return n.qualified;
  case 27:return n.crossings;case 28:return n.rank_growth;case 29:return n.last_gain;
  case 30:return n.riskvalue;case 31:return n.last_supply;case 32:return n.rolls;
  case 33:return n.spent;case 34:return n.losses;case 35:return s->target;case 36:return region()->exit_cost;
  case 37:return a->target;case 38:return a->entry;case 39:return a->supply;case 40:return a->study;
  case 41:return b->target;case 42:return b->entry;case 43:return b->supply;case 44:return b->study;
  default:return -1;
 }
}
