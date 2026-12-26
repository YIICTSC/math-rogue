/* Original side-view workshop puzzle. No original calculator levels or port code. */
#define W 16
#define MAX_HEIGHT 5
static const int floors[8][W]={
 {6,1,1,1,1,1,3,3,3,3,3,3,3,3,3,6},
 {6,2,2,2,1,1,1,1,1,3,3,3,3,3,3,6},
 {6,1,1,1,1,3,3,1,1,1,1,3,3,3,3,6},
 {6,1,1,1,1,1,1,4,4,4,4,4,4,4,4,6},
 {6,1,1,1,2,2,2,1,1,1,4,4,4,4,4,6},
 {6,4,4,4,4,2,2,1,1,1,1,1,1,1,1,6},
 {6,1,1,1,1,3,3,1,1,2,2,2,4,4,4,6},
 {6,2,2,2,1,1,1,4,4,1,1,1,3,3,3,6}
};
static const int initial[8][W]={
 {0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0},
 {0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0},
 {0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0},
 {0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0},
 {0,0,1,1,0,0,0,1,0,0,0,0,0,0,0,0},
 {0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0},
 {0,0,1,0,0,0,0,0,1,0,1,0,0,0,0,0},
 {0,0,1,0,1,1,0,0,0,0,1,0,0,0,0,0}
};
/* Low overhead rails in some rooms prohibit carrying through a high gap. */
static const int rail[8][W]={
 {0},{0},{0},{0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0},
 {0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0},{0},{0,0,0,0,0,1,1,0,0,0,0,0,1,1,0,0},
 {0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0}
};
static const int limits[8]={36,38,42,58,64,45,48,60};
static int phase,ticks,level,trial,untimed,left,x,face,held,moves,lifts,places,climbs,falls,exitx,started,score,event,reason,limit,lastplace,reclaims,carried,totalblocks,startx;
static int base[W],boxes[W],placed[W],beams[W];
static int height(int i){return i>0&&i<W-1?base[i]+boxes[i]:6;}
static int space(int i,int load){return i>0&&i<W-1&&height(i)<=MAX_HEIGHT&&height(i)+load<=6-beams[i];}
void carry_begin(int stage,int shortmode,int no_deadline){
 level=(stage>=0&&stage<8)?stage:0;trial=shortmode!=0;untimed=no_deadline!=0;phase=ticks=moves=lifts=places=climbs=falls=started=score=event=reason=reclaims=carried=0;
 limit=limits[level];left=trial&&!untimed?300:-1;startx=level==5?14:1;exitx=level==5?1:14;x=startx;face=exitx>x?1:-1;held=0;lastplace=-1;totalblocks=0;
 for(int i=0;i<W;i++){base[i]=floors[level][i];boxes[i]=initial[level][i];placed[i]=0;beams[i]=rail[level][i];totalblocks+=boxes[i];}
}
int carry_tick(int input){
 if(phase)return phase;event=0;ticks++;int oldx=x,oldface=face,oldh=height(x),load=held,target=x+face;
 if(input&16){
  if(!held&&target>0&&target<W-1&&boxes[target]&&height(target)>=oldh&&height(target)<=oldh+1&&space(x,1)){
   if(placed[target]){placed[target]--;reclaims++;}boxes[target]--;held=1;lifts++;event=3;
  }else event=7;
 }else if(input&32){
  /* Gravity seats the released box immediately on the adjacent column. */
  if(held&&target>0&&target<W-1&&height(target)<=oldh&&height(target)<MAX_HEIGHT&&height(target)+1<=7-beams[target]){
   boxes[target]++;placed[target]++;held=0;places++;lastplace=target;event=4;
  }else event=7;
 }else if(input&4){
  if(height(target)==oldh+1&&space(target,held)){x=target;climbs++;event=5;}else event=7;
 }else if(input&8){face=-face;event=2;
 }else if((input&3)==1||(input&3)==2){
  face=(input&1)?-1:1;target=x+face;
  if(height(target)<=oldh&&space(target,held)){x=target;event=1;if(height(x)<oldh){falls+=oldh-height(x);event=6;}}
  else event=face!=oldface?2:7;
 }
 int changed=(oldx!=x||oldface!=face||load!=held);
 if(changed){moves++;started=1;if(load&&oldx!=x)carried++;}
 if(x==exitx){phase=1;score=1000-moves*10;if(score<100)score=100;return phase;}
 if(moves>=limit){phase=2;reason=1;return phase;}
 if(left>=0){if(left>0)left--;if(!left){phase=3;reason=2;return phase;}}
 return 0;
}
int carry_get(int i){
 if(i>=32&&i<48)return base[i-32];if(i>=48&&i<64)return boxes[i-48];if(i>=64&&i<80)return placed[i-64];if(i>=80&&i<96)return beams[i-80];
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;case 5:return left;case 6:return x;case 7:return face;case 8:return held;case 9:return height(x);case 10:return moves;case 11:return lifts;case 12:return places;case 13:return climbs;case 14:return falls;case 15:return exitx;case 16:return started;case 17:return score;case 18:return event;case 19:return reason;case 20:return limit;case 21:return lastplace;case 22:return reclaims;case 23:return carried;case 24:return totalblocks;case 25:return startx;
 default:return 0;
 }
}
#ifndef __wasm__
#include <stdio.h>
int main(void){char line[100];while(fgets(line,sizeof line,stdin)){int stage=0,shortmode=0,no_deadline=0,mask=0;char op=0;
 if(sscanf(line," %c",&op)!=1)continue;
 if(op=='B'){if(sscanf(line,"B %d %d %d",&stage,&shortmode,&no_deadline)!=3)return 2;carry_begin(stage,shortmode,no_deadline);}
 else if(op=='T'){if(sscanf(line,"T %d",&mask)!=1)return 2;carry_tick(mask);}else return 2;
 for(int i=0;i<96;i++)printf("%s%d",i?" ":"",carry_get(i));puts("");
 }return 0;}
#endif
