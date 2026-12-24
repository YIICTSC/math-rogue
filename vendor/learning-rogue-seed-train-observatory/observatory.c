/* Learning Rogue: Seed Train Observatory. Independently authored rules and
   new tray maps; no upstream source, expression, ROM, graphics or sound. */
typedef int i32;
enum{ROWS=6,COLS=14,MAX_SEG=12,MAX_PULSE=3,UP=4,DOWN=8,A=16,PLAY=0,CLEAR=1,LOST=2};
typedef struct{i32 active,col,row,parent,dir;} Seed;
typedef struct{i32 active,col,row;} Pulse;
typedef struct{i32 col,head,dir,num;} Chain;
typedef struct{i32 period,player,chains;Chain chain[3];i32 obstacles[6][2];} Wave;
static const Wave waves[]={
 {16,2,1,{{12,4,1,5},{0},{0}},{{8,0},{10,5},{6,4},{0,0},{0,0},{0,0}}},
 {15,3,2,{{13,4,1,4},{10,1,-1,2},{0}},{{8,1},{11,4},{5,5},{0,0},{0,0},{0,0}}},
 {14,2,2,{{13,1,-1,4},{10,4,1,3},{0}},{{9,0},{8,5},{6,2},{4,4},{0,0},{0,0}}},
 {14,3,2,{{13,4,1,5},{10,2,-1,3},{0}},{{9,1},{7,4},{5,0},{11,5},{0,0},{0,0}}},
 {13,2,3,{{13,1,-1,4},{11,4,1,3},{9,1,-1,2}},{{7,0},{7,5},{5,2},{10,0},{4,4},{0,0}}},
 {12,3,3,{{13,4,1,4},{11,1,-1,3},{9,4,1,3}},{{8,1},{7,4},{5,5},{10,5},{4,0},{0,0}}},
 {11,2,3,{{13,1,-1,4},{11,4,1,4},{9,1,-1,3}},{{8,0},{6,5},{10,0},{7,3},{4,2},{5,4}}},
 {11,3,3,{{13,4,1,4},{11,1,-1,4},{9,4,1,4}},{{8,1},{7,4},{10,5},{6,0},{4,3},{5,5}}},
};
static const Wave trials[]={
 {16,2,1,{{12,4,1,4},{0},{0}},{{8,0},{10,5},{6,4},{0,0},{0,0},{0,0}}},
 {15,3,1,{{12,1,-1,5},{0},{0}},{{8,5},{10,0},{6,1},{0,0},{0,0},{0,0}}},
};
static Seed seeds[MAX_SEG];
static Pulse pulses[MAX_PULSE];
static i32 beds[ROWS][COLS];
static i32 stage,short_run,status,started,target,remaining,collected,player,lives,score,age,clock_ticks,splits,turns,pots,shots,hits,penalties,reason,serial,event,period,last_hit,last_col,last_row,moveticks,cleared,move_cool,shot_cool;
static i32 old_col[MAX_SEG],old_row[MAX_SEG],old_dir[MAX_SEG];
static i32 clamp(i32 v,i32 lo,i32 hi){return v<lo?lo:v>hi?hi:v;}
static i32 heads(void){i32 n=0;for(i32 i=0;i<target;i++)if(seeds[i].active&&seeds[i].parent<0)n++;return n;}
static i32 pulse_count(void){i32 n=0;for(i32 i=0;i<MAX_PULSE;i++)n+=pulses[i].active;return n;}
static i32 pot_count(void){i32 n=0;for(i32 r=0;r<ROWS;r++)for(i32 c=1;c<COLS;c++)n+=beds[r][c]>0;return n;}
static i32 contains(i32 col,i32 row,i32 except){
 for(i32 i=0;i<target;i++)if(i!=except&&seeds[i].active&&seeds[i].col==col&&seeds[i].row==row)return 1;
 return 0;
}
static void add_chain(const Chain *c){
 i32 at=target;
 for(i32 j=0;j<c->num&&target<MAX_SEG;j++){
  i32 i=target++;seeds[i].active=1;seeds[i].col=c->col;seeds[i].row=c->head-c->dir*j;seeds[i].parent=i==at?-1:i-1;seeds[i].dir=c->dir;
 }
}
void seed_begin(i32 short_mode,i32 wave){
 short_run=short_mode!=0;stage=short_run?(wave&1):clamp(wave,0,7);const Wave *w=short_run?&trials[stage]:&waves[stage];
 status=started=target=remaining=collected=score=age=clock_ticks=splits=turns=pots=shots=hits=penalties=reason=serial=event=moveticks=cleared=move_cool=shot_cool=0;
 last_hit=last_col=last_row=-1;player=w->player;period=w->period;lives=3;
 for(i32 i=0;i<MAX_SEG;i++)seeds[i]=(Seed){0,0,0,-1,1};
 for(i32 i=0;i<MAX_PULSE;i++)pulses[i]=(Pulse){0,0,0};
 for(i32 r=0;r<ROWS;r++)for(i32 c=0;c<COLS;c++)beds[r][c]=0;
 for(i32 j=0;j<w->chains;j++)add_chain(&w->chain[j]);
 for(i32 j=0;j<6;j++){i32 c=w->obstacles[j][0],r=w->obstacles[j][1];if(c>0)beds[r][c]=2;}
 remaining=target;
}
static i32 detach_after(i32 i){
 i32 cut=0;for(i32 j=0;j<target;j++)if(seeds[j].active&&seeds[j].parent==i){seeds[j].parent=-1;cut++;}
 return cut;
}
static void harvest(i32 i){
 Seed*s=&seeds[i];if(!s->active)return;
 last_hit=i;last_col=s->col;last_row=s->row;
 s->active=0;remaining--;collected++;hits++;serial++;score+=100;
 i32 cut=detach_after(i);if(cut){splits+=cut;score+=20*cut;event=3;}else event=2;
 if(s->col>0){if(!beds[s->row][s->col])pots++;beds[s->row][s->col]=1;}
 if(!remaining){status=CLEAR;event=7;serial++;}
}
static void pulse_step(void){
 for(i32 j=0;j<MAX_PULSE&&status==PLAY;j++){
  Pulse*p=&pulses[j];if(!p->active)continue;
  p->col++;if(p->col>=COLS){p->active=0;continue;}
  if(beds[p->row][p->col]){beds[p->row][p->col]--;p->active=0;serial++;event=4;if(!beds[p->row][p->col])cleared++;continue;}
  for(i32 i=0;i<target;i++)if(seeds[i].active&&seeds[i].col==p->col&&seeds[i].row==p->row){p->active=0;harvest(i);break;}
 }
}
static void replant(i32 i){
 Seed*s=&seeds[i];detach_after(i);s->parent=-1;
 // A train that reaches the left tray must be recovered later. It is not
 // labelled collected. Cost a real durability point and safely re-enter
 // on a free right column of the same board.
 i32 nr=s->row,nc=COLS-1,found=0;
 for(i32 c=COLS-1;c>=COLS-3&&!found;c--)for(i32 d=0;d<ROWS;d++){
  i32 r=(nr+d)%ROWS;
  if(!beds[r][c]&&!contains(c,r,i)){nc=c;nr=r;found=1;break;}
 }
 s->col=nc;s->row=nr;s->dir=nr<ROWS/2?1:-1;
 lives--;penalties++;serial++;event=5;
 if(lives<=0){status=LOST;reason=1;event=6;}
}
static void train_step(void){
 moveticks++;
 for(i32 i=0;i<target;i++){old_col[i]=seeds[i].col;old_row[i]=seeds[i].row;old_dir[i]=seeds[i].dir;}
 for(i32 i=0;i<target&&status==PLAY;i++){
  Seed*s=&seeds[i];if(!s->active)continue;
  i32 parent=s->parent;
  if(parent>=0&&seeds[parent].active){s->col=old_col[parent];s->row=old_row[parent];s->dir=old_dir[parent];continue;}
  s->parent=-1;const i32 nr=s->row+s->dir;
  // The train reverses vertical travel and steps toward the observation tray
  // when a boundary or a trellis/pot blocks its next cell.
  if(nr>=0&&nr<ROWS&&!beds[nr][s->col]){s->row=nr;}
  else {
   i32 c=s->col-1;turns++;serial++;event=1;s->dir=-s->dir;
   while(c>0&&beds[s->row][c])c--;
   if(c<=0)replant(i);else s->col=c;
  }
 }
}
i32 seed_tick(i32 mask,i32 expired){
 if(status!=PLAY)return status;
 if(expired){status=LOST;reason=2;event=8;serial++;return status;}
 clock_ticks++;event=0;
 if(!started){if(mask&A){started=1;event=9;serial++;}return status;}
 age++;
 if(move_cool>0)move_cool--;
 if(shot_cool>0)shot_cool--;
 if(!move_cool){
  if((mask&UP)&&!(mask&DOWN)){player=clamp(player-1,0,ROWS-1);move_cool=4;}
  if((mask&DOWN)&&!(mask&UP)){player=clamp(player+1,0,ROWS-1);move_cool=4;}
 }
 if((mask&A)&&!shot_cool){
  for(i32 i=0;i<MAX_PULSE;i++)if(!pulses[i].active){pulses[i]=(Pulse){1,0,player};shots++;shot_cool=5;break;}
 }
 pulse_step();if(status!=PLAY)return status;
 if(age%period==0)train_step();
 return status;
}
i32 seed_get(i32 k){
 switch(k){
 case 0:return status;case 1:return stage;case 2:return short_run;case 3:return started;case 4:return target;case 5:return remaining;case 6:return collected;case 7:return player;case 8:return lives;case 9:return score;
 case 10:return age;case 11:return clock_ticks;case 12:return splits;case 13:return heads();case 14:return turns;case 15:return pots;case 16:return shots;case 17:return hits;case 18:return penalties;case 19:return reason;
 case 20:return serial;case 21:return event;case 22:return period;case 23:return pulse_count();case 24:return last_hit;case 25:return moveticks;case 26:return cleared;case 27:return pot_count();case 28:return last_col;case 29:return last_row;
 }
 if(k>=30&&k<30+MAX_SEG*5){Seed*s=&seeds[(k-30)/5];switch((k-30)%5){case 0:return s->active;case 1:return s->col;case 2:return s->row;case 3:return s->parent;case 4:return s->dir;}}
 if(k>=100&&k<100+ROWS*COLS)return beds[(k-100)/COLS][(k-100)%COLS];
 if(k>=190&&k<190+MAX_PULSE*3){Pulse*p=&pulses[(k-190)/3];switch((k-190)%3){case 0:return p->active;case 1:return p->col;case 2:return p->row;}}
 return 0;
}
#ifdef SEED_NATIVE
#include <stdio.h>
int main(void){
 char cmd;int a,b;
 while(scanf(" %c%d%d",&cmd,&a,&b)==3){
  if(cmd=='b')seed_begin(a,b);else if(cmd=='t')seed_tick(a,b);else return 2;
  for(int i=0;i<199;i++)printf("%d%c",seed_get(i),i==198?'\n':' ');
 }
 return 0;
}
#endif
