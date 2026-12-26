/* Original fixed-corridor archive; no upstream code or art. */
#include "envelope.h"
typedef struct {int c,r,h,p,q,z,s,b;} Course;
/* dimensions, hatch corner (0 TL,1 TR,2 BL,3 BR), labels, cart phase, stride, budget */
static const Course full[8]={
 {2,2,0,0,3,2,2,24},{3,2,1,0,4,4,2,32},
 {2,3,2,1,4,3,2,36},{4,2,0,1,6,6,2,42},
 {3,3,3,2,6,8,2,45},{4,3,1,0,11,7,3,58},
 {3,3,2,1,7,1,2,45},{4,3,3,3,8,9,2,62}};
static const int short_p[8]={1,0,4,2,5,3,1,4};
static const int short_q[8]={4,5,0,3,2,1,5,2};
static int phase,reason,stage,variant,cols,rows,pos,hatch,turn,cart_i,stride,budget,moves,faults,limit,age,accepted,qualified,hint,score,found,filed,returned,timed,label1,label2,kind,edge,unique,novel;
static uint32_t horizontal,vertical,revealed;
static int perimeter(int i){
 int n=2*(cols+rows);i=(i%n+n)%n;
 if(i<=cols)return i;
 i-=cols;if(i<=rows)return i*(cols+1)+cols;
 i-=rows;if(i<=cols)return rows*(cols+1)+cols-i;
 i-=cols;return (rows-i)*(cols+1);
}
static int bit(uint32_t m,int i){return (int)((m>>i)&1u);}
static int mask(int i){
 if(i<0||i>=cols*rows)return 0;
 int x=i%cols,y=i/cols;
 return bit(horizontal,y*cols+x)|(bit(vertical,y*(cols+1)+x+1)<<1)
  |(bit(horizontal,(y+1)*cols+x)<<2)|(bit(vertical,y*(cols+1)+x)<<3);
}
static int value(int i){if(!bit(revealed,i)||i>=cols*rows)return 0;return i==label1?1:i==label2?2:3;}
static int adjacent(int c){
 int x=pos%(cols+1),y=pos/(cols+1),cx=c%cols,cy=c/cols;
 return (x==cx||x==cx+1)&&(y==cy||y==cy+1);
}
static void reveal(void){
 for(int i=0;i<cols*rows;i++)if(mask(i)==15){
  revealed|=1u<<i;
  if(i==label1)found|=1;
  if(i==label2)found|=2;
 }
}
static void end(int p,int why){
 phase=p;reason=why;
 if(p==1)score=600+(budget-moves)*3+unique*4-faults*60;
}
void envelope_begin(int s,int small,unsigned seed,int clock){
 variant=(int)(seed&7u);stage=small?8:(s<0?0:s>7?7:s);
 Course c=small?(Course){3,2,0,short_p[variant],short_q[variant],(variant*3+2)%10,2,34}:full[stage];
 cols=c.c;rows=c.r;label1=c.p;label2=c.q;
 hatch=(c.h&2?rows*(cols+1):0)+(c.h&1?cols:0);pos=hatch;
 stride=c.s;budget=c.b;cart_i=c.z%(2*(cols+rows));
 if(perimeter(cart_i)==hatch)cart_i=(cart_i+1)%(2*(cols+rows));
 phase=reason=turn=moves=faults=age=accepted=qualified=hint=score=found=filed=returned=unique=novel=0;
 limit=3;kind=2;edge=-1;horizontal=vertical=revealed=0;
 timed=small&&clock;
}
int envelope_act(int k){
 if(phase)return 0;
 if(k==32){hint^=1;accepted++;return 1;}
 if(k==16){
  if(filed==3&&pos==hatch){returned=1;accepted++;end(1,0);return 1;}
  if((found&1)&&!(filed&1)&&adjacent(label1)){filed|=1;accepted++;return 1;}
  if((found&2)&&!(filed&2)&&adjacent(label2)){filed|=2;accepted++;return 1;}
  return 0;
 }
 int x=pos%(cols+1),y=pos/(cols+1),nx=x,ny=y;
 if(k==1)nx--;else if(k==2)nx++;else if(k==4)ny--;else if(k==8)ny++;else return 0;
 if(nx<0||nx>cols||ny<0||ny>rows)return 0;
 int old=pos,old_cart=perimeter(cart_i);pos=ny*(cols+1)+nx;
 if(ny==y){kind=0;edge=y*cols+(nx<x?nx:x);novel=!bit(horizontal,edge);horizontal|=1u<<edge;}
 else{kind=1;edge=(ny<y?ny:y)*(cols+1)+x;novel=!bit(vertical,edge);vertical|=1u<<edge;}
 unique+=novel;moves++;turn++;accepted++;qualified=1;reveal();
 if(turn%stride==0)cart_i=(cart_i+1)%(2*(cols+rows));
 int now_cart=perimeter(cart_i);
 if(pos==now_cart||(old==now_cart&&pos==old_cart))faults++;
 if(faults>=limit)end(2,1);
 else if(moves>=budget && !(pos==hatch&&filed==3))end(2,2);
 return 1;
}
int envelope_tick(void){
 if(!phase){if(age<2147483647)age++;if(timed&&age>=420)end(2,3);}
 return phase;
}
int envelope_get(int i){
 switch(i){
 case 0:return phase;case 1:return reason;case 2:return stage;case 3:return variant;
 case 4:return cols;case 5:return rows;case 6:return pos;case 7:return hatch;
 case 8:return perimeter(cart_i);case 9:return perimeter(cart_i+((turn+1)%stride==0));
 case 10:return moves;case 11:return budget;case 12:return faults;case 13:return limit;
 case 14:return found;case 15:return filed;case 16:return returned;case 17:return score;
 case 18:return age;case 19:return accepted;case 20:return qualified;case 21:return hint;
 case 22:return (int)horizontal;case 23:return (int)vertical;case 24:return (int)revealed;
 case 25:return unique;case 26:return kind;case 27:return edge;case 28:return novel;
 case 29:return stride;case 30:return turn;case 31:return pos%(cols+1);case 32:return pos/(cols+1);
 default:if(i>=33&&i<45)return mask(i-33);if(i>=45&&i<57)return value(i-45);return 0;
 }
}
