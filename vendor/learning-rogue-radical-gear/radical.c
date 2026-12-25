/* Independent Learning Rogue fictional gear workshop, from public factual README only. */
enum { L=1,R=2,U=4,D=8,A=16,B=32, END=1,FAIL=2 };
enum { OK=0, HEAT=1, CLUTCH=2, RIVAL=3, UNSKILLED=4 };
enum { PHASE,AGE,GEAR,TARGET,SHIFT,SPEED,RPM,TEMP,FAULTS,DISTANCE,GOAL,RIVAL_POS,SHIFTS,SCORE,REASON,STAGE,SHORT,HOST,MAX_GEAR,DUEL,LAST,CLUTCH_ON,POWER,HEAT_PEAK,COOL_TICKS,H_MODE,SHIFT_MAX };
static int f[27];
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
int radical_get(int i){return i>=0&&i<27?f[i]:-1;}
void radical_begin(int stage,int short_mode,int host){
  for(int i=0;i<27;i++) f[i]=0;
  stage=max(0,min(7,stage));
  f[STAGE]=stage; f[SHORT]=short_mode!=0; f[HOST]=host!=0;
  f[GEAR]=1;f[TARGET]=1;
  f[GOAL]=f[SHORT]?1650:2250+stage*280;
  f[MAX_GEAR]=stage>=4&&!f[SHORT]?5:4;
  f[DUEL]=!f[SHORT]&&(stage&1); f[H_MODE]=!f[SHORT]&&stage>=4;
  f[SHIFT_MAX]=f[SHORT]?9:10+(stage/3);
}
static int finish(int phase,int reason){
  f[PHASE]=phase;f[REASON]=reason;
  if(phase==END)f[SCORE]=max(1,1200+f[SHIFTS]*40-f[TEMP]*2-f[FAULTS]*90-f[AGE]/3+max(0,f[DISTANCE]-f[RIVAL_POS])/10);
  return phase;
}
static void fault(void){
  f[FAULTS]++; f[SHIFT]=0;f[TARGET]=f[GEAR];f[TEMP]=min(100,f[TEMP]+15);
  f[SPEED]=max(0,f[SPEED]-12);
}
int radical_tick(int held,int edge){
  if(f[PHASE])return f[PHASE];held&=63;edge&=63;
  f[AGE]++; f[LAST]=held;f[CLUTCH_ON]=!!(held&A); f[POWER]=!!(held&B);
  int gear=f[GEAR];
  if(f[SHIFT]){
    if(!(held&A))fault();
    else if(--f[SHIFT]==0){f[GEAR]=f[TARGET];f[SHIFTS]++;}
  }else if(held&A){
    int dest=gear;
    if(f[H_MODE]){
      /* visually arranged H gate, no real-world mechanism */
      if(edge&L)dest=gear>2?gear-2:gear;
      else if(edge&R)dest=gear+2<=f[MAX_GEAR]?gear+2:gear;
      else if(edge&U)dest=gear%2?gear:gear-1;
      else if(edge&D)dest=(gear%2&&gear+1<=f[MAX_GEAR])?gear+1:gear;
    }else if(edge&U)dest=min(f[MAX_GEAR],gear+1);
    else if(edge&D)dest=max(1,gear-1);
    if(dest!=gear){f[TARGET]=dest;f[SHIFT]=f[SHIFT_MAX];}
  }
  gear=f[GEAR];
  const int cap=20+gear*16;
  int torque= gear==1?5:gear==2?4:gear==3?3:2;
  if((held&B)&&!(held&A)&&!f[SHIFT]){
    f[SPEED]=min(cap,f[SPEED]+torque);
    f[RPM]=min(100,14+f[SPEED]*100/cap);
    if(f[RPM]>=82)f[TEMP]=min(100,f[TEMP]+1+(f[RPM]-82)/9+(gear>=4));
    else if(f[TEMP]&&f[AGE]%5==0)f[TEMP]--;
  }else{
    f[SPEED]=max(0,f[SPEED]-(held&A?1:2));
    f[RPM]=max(0, f[RPM]-5);
    if(!(held&B)){f[TEMP]=max(0,f[TEMP]-3);f[COOL_TICKS]++;}
    else if(f[AGE]%4==0)f[TEMP]=max(0,f[TEMP]-1);
  }
  f[HEAT_PEAK]=max(f[TEMP],f[HEAT_PEAK]);
  f[DISTANCE]+=f[SPEED]/4;
  if(f[DUEL])f[RIVAL_POS]+=f[AGE]<25?1:7+f[STAGE]/2;
  if(f[FAULTS]>=3)return finish(FAIL,CLUTCH);
  if(f[TEMP]>=100)return finish(FAIL,HEAT);
  if(f[DISTANCE]>=f[GOAL]){
    if(f[SHIFTS]<2)return finish(FAIL,UNSKILLED);
    if(f[DUEL]&&f[RIVAL_POS]>=f[GOAL])return finish(FAIL,RIVAL);
    return finish(END,OK);
  }
  if(f[DUEL]&&f[RIVAL_POS]>=f[GOAL])return finish(FAIL,RIVAL);
  return 0;
}
