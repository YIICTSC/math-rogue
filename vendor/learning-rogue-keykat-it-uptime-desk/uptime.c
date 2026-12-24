/*
 * Learning Rogue independent fictional terminal-care rules.
 * Information from the public keykat-it README ONLY: keep at least
 * 25% of machines working, restore failed machines by an off/on sequence,
 * and increase the fault rate. No upstream source or assets were consulted.
 * Every state field, algorithm, layout, progression and input here is new.
 */
typedef unsigned int u32;
enum { PHASE,AGE,STAGE,SHORT,CURSOR,COUNT,ACTIVE,FAULT,OFF,BOOT,RESTORED,GOAL,
       MIN_AGE,INTERVAL,NEXT,AVERAGE,SCORE,CUE,MIN_ACTIVE,SEED,FAILS,ACTIVE_TIME,
       UNIQUE,UNIQUE_MASK,BOOT_TICKS,LEFT,STATE=32,REMAIN=44,FIELDS=56 };
enum { ONLINE=0, BROKEN=1, POWER_OFF=2, WARMING=3 };
enum { LEFT_KEY=1, RIGHT_KEY=2, UP_KEY=4, DOWN_KEY=8, A_KEY=16, B_KEY=32 };
static const int sizes[8]={8,8,8,12,12,12,12,12};
static const int goals[8]={3,4,4,5,5,6,6,7};
static const int span[8]={390,480,540,570,630,690,750,810};
static const int pace[8]={156,144,130,125,116,105,96,88};
static int f[FIELDS];
static u32 entropy;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static u32 draw(void){
 entropy^=entropy<<13; entropy^=entropy>>17; entropy^=entropy<<5; return entropy;
}
static void counts(void){
 int i;
 for(i=ACTIVE;i<=BOOT;i++)f[i]=0;
 for(i=0;i<f[COUNT];i++)f[ACTIVE+f[STATE+i]]++;
 f[AVERAGE]=f[AGE]?f[ACTIVE_TIME]*100/(f[AGE]*f[COUNT]):f[ACTIVE]*100/f[COUNT];
}
static int threshold(void){return (f[COUNT]+3)/4;}
static void finish(int phase,int reason){
 f[PHASE]=phase;f[CUE]=reason;
 f[SCORE]=f[RESTORED]*45+f[UNIQUE]*30+f[AVERAGE]+(phase==1?100+f[STAGE]*15:0);
}
void uptime_begin(int short_mode,int stage,int seed){
 int i,n,broken;
 for(i=0;i<FIELDS;i++)f[i]=0;
 f[SHORT]=short_mode?1:0;
 f[STAGE]=short_mode?1:max(1,min(stage,8)); n=f[STAGE]-1;
 f[COUNT]=short_mode?8:sizes[n];
 f[GOAL]=short_mode?2:goals[n];
 f[MIN_AGE]=short_mode?0:span[n];
 f[INTERVAL]=short_mode?270:pace[n];
 f[NEXT]=f[INTERVAL];
 f[BOOT_TICKS]=12;
 f[SEED]=seed;
 f[LEFT]=-1; // no fixed game deadline, only the uptime requirement
 entropy=0x6d31a7b9u^(u32)seed^((u32)f[STAGE]*0x9e3779b9u);
 if(!entropy)entropy=1;
 broken=short_mode?2:(f[COUNT]==12?3:2);
 // Fixed, nonadjacent initial requests for seed 0, shifted for replay seeds.
 const int offset=(int)(((u32)seed)%((u32)f[COUNT]));
 const int first=(1+offset)%f[COUNT], second=(5+offset)%f[COUNT], third=(9+offset)%f[COUNT];
 f[STATE+first]=BROKEN;
 f[STATE+second]=BROKEN;
 if(broken==3)f[STATE+third]=BROKEN;
 counts(); f[MIN_ACTIVE]=f[ACTIVE]; f[AVERAGE]=f[ACTIVE]*100/f[COUNT];
}
int uptime_tick(int key){
 if(f[PHASE])return 0;
 int i,progress=0,at=f[CURSOR],n=f[COUNT];
 f[AGE]++;f[CUE]=0;
 // OFF or ON applies only when the selected fictional terminal needs it.
 // Jumping directly from broken to on deliberately does nothing.
 if(key&LEFT_KEY){if(at%4>0)at--;}
 else if(key&RIGHT_KEY){if(at%4<3&&at+1<n)at++;}
 else if(key&UP_KEY){if(at>=4)at-=4;}
 else if(key&DOWN_KEY){if(at+4<n)at+=4;}
 f[CURSOR]=at;
 if((key&A_KEY)&&f[STATE+at]==BROKEN){f[STATE+at]=POWER_OFF;f[CUE]=1;}
 else if((key&B_KEY)&&f[STATE+at]==POWER_OFF){f[STATE+at]=WARMING;f[REMAIN+at]=f[BOOT_TICKS];f[CUE]=2;}
 for(i=0;i<n;i++)if(f[STATE+i]==WARMING){
  if(--f[REMAIN+i]<=0){
   f[REMAIN+i]=0; f[STATE+i]=ONLINE; f[RESTORED]++; progress++;
   if(!(f[UNIQUE_MASK]&(1<<i))){f[UNIQUE_MASK]|=1<<i;f[UNIQUE]++;}
   f[CUE]=3;
  }
 }
 if(f[NEXT]>0)--f[NEXT];
 if(!f[NEXT]){
  int choices[12],k=0;
  for(i=0;i<n;i++)if(f[STATE+i]==ONLINE)choices[k++]=i;
  if(k>0){i=choices[draw()%(u32)k];f[STATE+i]=BROKEN;f[FAILS]++;f[CUE]=4;}
  // In a full shift, the pace gradually tightens as uptime accumulates.
  // The untimed short problem also gradually tightens after its first four faults.
  if(f[SHORT])f[INTERVAL]=max(180,270-max(0,f[FAILS]-4)*9);
  else f[INTERVAL]=max(54,pace[f[STAGE]-1]-f[FAILS]*3);
  f[NEXT]=f[INTERVAL];
 }
 counts();
 f[ACTIVE_TIME]+=f[ACTIVE];
 f[MIN_ACTIVE]=min(f[MIN_ACTIVE],f[ACTIVE]);
 f[AVERAGE]=f[ACTIVE_TIME]*100/(f[AGE]*n);
 f[SCORE]=f[RESTORED]*45+f[UNIQUE]*30+f[AVERAGE];
 if(f[ACTIVE]<threshold()){finish(2,5);return -1;}
 if(f[UNIQUE]>=f[GOAL]&&f[AGE]>=f[MIN_AGE]){finish(1,6);return 1;}
 return progress?2:0;
}
void uptime_end(void){if(!f[PHASE])finish(3,7);}
int uptime_get(int index){return index>=0&&index<FIELDS?f[index]:-999;}
