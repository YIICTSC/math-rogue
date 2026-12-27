#include "specimen.h"
/* Independent school specimen game. No upstream code, boards or assets.
   A specimen has exactly one custody location: shelf cell, player, cart, filed.
   The sorting cart follows an adjacent closed path; deposits require genuine movement. */
enum{W=9,H=5,PLAYER=-1,CART=-2,FILED=-3};
enum{L=1,R=2,U=4,D=8,A=16,B=32};
typedef struct {int l,r,t,b,desk,s0,s1,start,dir,budget;int wall[5];} Room;
static const Room rooms[8]={
 {2,6,1,3,18,12,34,0,1,58,{256,0,48,0,1}},
 {1,5,0,3,26,2,33,3,-1,64,{0,12,192,0,16}},
 {3,7,1,4,18,15,37,7,1,64,{64,2,48,16,0}},
 {1,7,1,2,36,25,39,2,-1,70,{4,0,0,56,0}},
 {2,5,0,4,17,20,6,5,1,68,{1,8,8,64,0}},
 {1,6,2,4,8,42,11,6,-1,72,{32,32,0,28,0}},
 {3,7,0,3,0,3,42,11,1,70,{0,32,34,4,0}},
 {1,7,0,4,18,19,44,9,-1,76,{0,28,40,112,0}}
};
static const Room *g;
static int phase,reason,stage,variant,pos,track[30],count,index,turn,budget,loc[2],old[2],pickup[2],faults,everTaken,everRelocated,everRecovered,relocations,recoveries,cartSteps,lastDeposit,lastPickup,lastStolen,emptyContacts,event,accepted,qualified,age,timed,score,hint;
static int max(int a,int b){return a>b?a:b;}
static int wall(int p){return p<0||p>=W*H||((g->wall[p/W]>>(p%W))&1);}
static int custody(int state){for(int i=0;i<2;i++)if(loc[i]==state)return i;return -1;}
static int filedmask(void){return (loc[0]==FILED?1:0)|(loc[1]==FILED?2:0);}
static int nextindex(void){int n=index+g->dir;return n<0?count-1:n==count?0:n;}
static void end(int rs){phase=2;reason=rs;}
static void contact(void){
 if(pos==g->desk||pos!=track[index])return;
 int p=custody(PLAYER),c=custody(CART);
 if(p<0){emptyContacts++;return;}
 if(c>=0)return;
 /* Transfer this same ID, never add a new one. */
 loc[p]=CART;everTaken|=1<<p;faults++;cartSteps=0;lastStolen=p+1;event=3;
}
static void move_cart(void){
 const int was=custody(CART);index=nextindex();
 if(was>=0){
  cartSteps++;
  int slot=track[index],other=loc[1-was];
  /* Route's marked receiving shelves are the alternating track cells.
     Every actual route cell is accessible and has fixed adjacency. */
  if(cartSteps>=3&&index%2==0&&slot!=g->desk&&slot!=pickup[was]&&slot!=old[was]&&slot!=other){
   loc[was]=slot;everRelocated|=1<<was;relocations++;lastDeposit=slot;event=4;cartSteps=0;
  }
 }
 contact();
}
void specimen_begin(int st,int small,unsigned seed,int time){
 stage=small?8:(st<0?0:st>7?7:st);variant=small?(int)(seed&7u):stage;g=&rooms[variant];
 phase=reason=turn=faults=everTaken=everRelocated=everRecovered=relocations=recoveries=cartSteps=emptyContacts=event=accepted=qualified=age=score=hint=0;timed=time&&small;pos=g->desk;
 loc[0]=old[0]=g->s0;loc[1]=old[1]=g->s1;pickup[0]=pickup[1]=-1;lastDeposit=lastPickup=-1;lastStolen=0;
 budget=g->budget+(small?0:12);count=0;
 for(int x=g->l;x<=g->r;x++)track[count++]=g->t*W+x;
 for(int y=g->t+1;y<=g->b;y++)track[count++]=y*W+g->r;
 for(int x=g->r-1;x>=g->l;x--)track[count++]=g->b*W+x;
 for(int y=g->b-1;y>g->t;y--)track[count++]=y*W+g->l;
 index=g->start%count;
}
int specimen_act(int k){
 if(phase)return 0;
 int held=custody(PLAYER),np=pos,pick=-1,deliver=0;
 if(k==L){if(pos%W==0)return 0;np--;}
 else if(k==R){if(pos%W==W-1)return 0;np++;}
 else if(k==U){np-=W;}
 else if(k==D){np+=W;}
 else if(k==A){
  if(held>=0&&pos==g->desk)deliver=1;
  else if(held<0){for(int i=0;i<2;i++)if(loc[i]==pos){pick=i;break;}if(pick<0)return 0;}
  else return 0;
 }else if(k!=B)return 0;
 if(wall(np))return 0;
 event=0;hint=k==B;accepted++;turn++;
 if(k!=B)qualified=1;
 pos=np;
 if(deliver){loc[held]=FILED;event=5;}
 if(pick>=0){pickup[pick]=loc[pick];lastPickup=loc[pick];loc[pick]=PLAYER;event=1;
  if((everRelocated>>pick)&1){recoveries++;everRecovered|=1<<pick;event=2;}
 }
 contact();
 move_cart();
 if(filedmask()==3){phase=1;score=max(100,920-turn*5-faults*30+recoveries*8);return 1;}
 if(faults>=3){end(1);return 1;}
 if(turn>=budget){end(2);return 1;}
 return 1;
}
int specimen_tick(void){if(!phase){age++;if(timed&&age>=550)end(3);}return phase;}
int specimen_get(int i){
 switch(i){
 case SP_PHASE:return phase;case SP_REASON:return reason;case SP_STAGE:return stage;case SP_VARIANT:return variant;case SP_POS:return pos;case SP_DESK:return g->desk;case SP_CART:return track[index];case SP_NEXTCART:return track[nextindex()];case SP_TURN:return turn;case SP_BUDGET:return budget;case SP_FAULTS:return faults;case SP_LIMIT:return 3;
 case SP_LOC0:return loc[0];case SP_LOC1:return loc[1];case SP_HELD:return custody(PLAYER)+1;case SP_CARTHELD:return custody(CART)+1;case SP_FILED:return filedmask();
 case SP_THEFTS:return faults;case SP_RELOCATIONS:return relocations;case SP_RECOVERIES:return recoveries;case SP_RECOVEREDMASK:return everRecovered;case SP_RELOCATEDMASK:return everRelocated;case SP_TAKENMASK:return everTaken;case SP_CARTSTEPS:return cartSteps;case SP_LASTDEPOSIT:return lastDeposit;case SP_LASTPICKUP:return lastPickup;case SP_LASTSTOLEN:return lastStolen;case SP_PICKUPFROM:{int p=custody(CART);return p<0?-1:pickup[p];}
 case SP_OLD0:return old[0];case SP_OLD1:return old[1];case SP_EMPTYCONTACTS:return emptyContacts;case SP_EVENT:return event;case SP_ACCEPTED:return accepted;case SP_QUALIFIED:return qualified;case SP_AGE:return age;case SP_SCORE:return score;case SP_HINT:return hint;
 case SP_WALL0:case SP_WALL1:case SP_WALL2:case SP_WALL3:case SP_WALL4:return g->wall[i-SP_WALL0];
 case SP_PATH0:case SP_PATH1:case SP_PATH2:case SP_PATH3:case SP_PATH4:{int row=i-SP_PATH0,m=0;for(int j=0;j<count;j++)if(track[j]/W==row)m|=1<<(track[j]%W);return m;}
 case SP_START0:return g->s0;case SP_START1:return g->s1;case SP_TRACKINDEX:return index;case SP_TRACKLEN:return count;default:return 0;
 }
}
