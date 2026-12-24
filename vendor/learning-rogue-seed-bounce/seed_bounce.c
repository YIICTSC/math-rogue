/* Independent Learning Rogue seed relay. No upstream expression or code. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
enum{L=1,R=2,U=4,D=8,A=16,B=32};
typedef struct{int active,id,hop,t,d;} Seed;
static Seed seed[4];
static const int quotas[9]={3,3,4,4,5,5,6,6,2};
static const int periods[9]={30,29,28,28,27,27,26,26,30};
static const int gaps[9]={42,41,39,39,37,37,36,36,42};
static const int rough[9][3]={{84,54,0},{82,52,0},{86,50,0},{82,46,0},{86,58,32},{84,56,30},{88,60,34},{86,56,28},{0,0,0}};
static int stage,untimed,phase,mode,net,age,misses,delivered,quota,hits,deliveredHits,spawned,active,peak,score,nextSpawn;
static int cartX,cartV,basket,cargo,cartDelivered,roughMask,passed,loaded,reason,lastCatch,lastDrop,shipAge;
static int absval(int x){return x<0?-x:x;}
static int clamp(int x,int a,int b){return x<a?a:x>b?b:x;}
void seed_begin(int level,int trial,int hostUntimed){
 stage=trial?8:level>=0&&level<8?level:0;untimed=!!hostUntimed;quota=quotas[stage];
 phase=mode=age=misses=delivered=hits=deliveredHits=spawned=active=peak=score=cartV=basket=cargo=cartDelivered=roughMask=passed=loaded=reason=lastCatch=lastDrop=shipAge=0;
 net=32;cartX=110;nextSpawn=1;
 for(int i=0;i<4;i++){seed[i].active=seed[i].id=seed[i].hop=seed[i].t=seed[i].d=0;}
}
static void fail_if(void){if(misses>=3){phase=2;reason=1;}}
static void begin_cart(void){mode=1;cartX=110;cartV=0;basket=delivered;cargo=0;loaded=0;roughMask=passed=shipAge=0;}
static void relay(int held){
 int l=!!(held&(L|B)),r=!!(held&(R|A));net=clamp(net+(r-l)*4,18,110);
 if(age>=nextSpawn){
  if(delivered+active<quota){
   for(int j=0;j<4;j++)if(!seed[j].active){
    seed[j].active=1;seed[j].id=++spawned;seed[j].hop=0;seed[j].t=0;seed[j].d=periods[stage];active++;if(active>peak)peak=active;
    nextSpawn=age+gaps[stage];break;
   }
  }else nextSpawn=age+1;
 }
 for(int i=0;i<4&&!phase;i++){
  Seed *s=&seed[i];if(!s->active)continue;s->t++;
  if(s->t<s->d)continue;
  if(s->hop<3){
   int target=32+32*s->hop;
   if(absval(net-target)<=10){
    hits++;lastCatch=s->id;s->hop++;s->t=0;s->d=s->hop==3?18:periods[stage];
   }else{s->active=0;active--;misses++;lastDrop=s->id;fail_if();}
  }else{
   delivered++;deliveredHits+=3;s->active=0;active--;
  }
 }
 if(!phase&&delivered==quota&&active==0){
  if(stage==8){phase=1;score=250-20*misses;}
  else begin_cart();
 }
}
static void cart(int held,int edge){
 shipAge++;
 if(!loaded){if(edge&A){cargo=basket;basket=0;loaded=1;}return;}
 if((edge&A)&&cartX<=16&&cargo>0){
  cartDelivered=cargo;cargo=0;phase=1;score=100*cartDelivered+25*delivered+20*stage-30*misses;if(score<10)score=10;return;
 }
 int direction=!!(held&R)-!!(held&L),brake=!!(held&B);
 if(brake)cartV=direction;
 else if(direction)cartV=clamp(cartV+direction,-4,4);
 else if(cartV)cartV+=cartV>0?-1:1;
 int old=cartX,speed=absval(cartV);cartX=clamp(cartX+cartV,12,110);
 for(int j=0;j<3&&!phase;j++){
  int z=rough[stage][j];if(!z)continue;
  if((old>z&&cartX<=z)||(old<z&&cartX>=z)){
   passed|=1<<j;
   if(!brake&&speed>1&&!(roughMask&(1<<j))){
    roughMask|=1<<j;cargo--;misses++;lastDrop=-1-j;fail_if();
   }
  }
 }
 if(cartX==12||cartX==110)cartV=0;
}
int seed_tick(int held,int edge){
 if(phase)return phase;
 age++;
 if(!mode)relay(held);else cart(held,edge);
 return phase;
}
int seed_get(int k){
 if(k>=32&&k<52){const Seed *s=&seed[(k-32)/5];switch((k-32)%5){case 0:return s->active;case 1:return s->id;case 2:return s->hop;case 3:return s->t;default:return s->d;}}
 switch(k){
 case 0:return phase;case 1:return mode;case 2:return net;case 3:return age;case 4:return misses;
 case 5:return delivered;case 6:return quota;case 7:return hits;case 8:return deliveredHits;case 9:return spawned;case 10:return active;case 11:return peak;
 case 12:return score;case 13:return -1;case 14:return untimed;case 15:return stage;case 16:return cartX;case 17:return cartV;case 18:return basket;case 19:return cargo;
 case 20:return cartDelivered;case 21:return roughMask;case 22:return passed;case 23:return loaded;case 24:return reason;case 25:return nextSpawn;case 26:return lastCatch;case 27:return lastDrop;
 case 28:return shipAge;case 29:return rough[stage][0];case 30:return rough[stage][1];case 31:return rough[stage][2];default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<52;k++)printf("%d%c",seed_get(k),k==51?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;seed_begin(a,b,c);}else if(op==1){if(scanf("%d%d",&a,&b)!=2)return 2;seed_tick(a,b);}else return 2;emit();}return 0;}
#endif
