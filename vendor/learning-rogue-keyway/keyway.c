/* Independent Learning Rogue linked-room platform puzzle; original rooms, geometry and art. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
typedef struct{int x,y,mask,count;} Room;
typedef struct{int a,b;} Door;
typedef struct{int room,x,y;} Key;
typedef struct{int roomCount,doorCount,keyCount,goal,goalY;Room rooms[9];Door doors[9];Key keys[9];} Network;
static const Network networks[9]={
 {5,4,3,4,52,{{0,0,1,1},{1,0,6,2},{0,-1,0,0},{-1,0,0,0},{-1,1,0,0}},{{0,1},{0,2},{0,3},{3,4}},{{0,64,52},{1,64,52},{1,64,24}}},
 {6,5,4,5,24,{{0,0,1,1},{0,1,2,1},{1,1,12,2},{-1,0,0,0},{1,0,0,0},{1,-1,0,0}},{{0,1},{1,2},{0,3},{0,4},{4,5}},{{0,28,39},{1,64,24},{2,64,52},{2,64,24}}},
 {6,6,4,5,52,{{0,0,1,1},{-1,0,2,1},{-1,-1,12,2},{0,1,0,0},{0,-1,0,0},{1,-1,0,0}},{{0,1},{1,2},{0,3},{0,4},{4,5},{2,4}},{{0,64,24},{1,100,39},{2,64,52},{2,64,24}}},
 {7,7,5,6,24,{{0,0,1,1},{0,-1,2,1},{-1,-1,12,2},{1,0,0,0},{-1,0,0,0},{-1,1,16,1},{0,1,0,0}},{{0,1},{1,2},{0,3},{0,4},{4,5},{5,6},{2,4}},{{0,100,39},{1,64,52},{2,64,52},{2,64,24},{5,64,52}}},
 {7,7,5,6,52,{{0,0,1,1},{1,0,2,1},{1,-1,12,2},{0,-1,0,0},{0,1,0,0},{-1,1,16,1},{-1,0,0,0}},{{0,1},{1,2},{0,3},{0,4},{4,5},{5,6},{2,3}},{{0,64,52},{1,28,39},{2,64,52},{2,64,24},{5,28,39}}},
 {8,7,6,7,24,{{0,0,1,1},{0,-1,2,1},{1,-1,4,1},{2,-1,56,3},{-1,0,0,0},{0,1,0,0},{1,1,0,0},{1,2,0,0}},{{0,1},{1,2},{2,3},{0,4},{0,5},{5,6},{6,7}},{{0,28,39},{1,64,24},{2,100,39},{3,64,52},{3,28,39},{3,64,24}}},
 {8,8,6,7,52,{{0,0,1,1},{-1,0,2,1},{-1,1,4,1},{0,1,56,3},{0,-1,0,0},{1,0,0,0},{1,1,0,0},{2,1,0,0}},{{0,1},{1,2},{2,3},{0,4},{0,5},{5,6},{6,7},{3,6}},{{0,64,24},{1,100,39},{2,64,52},{3,64,52},{3,28,39},{3,64,24}}},
 {9,9,7,8,24,{{0,0,1,1},{0,-1,2,1},{-1,-1,4,1},{-2,-1,56,3},{1,0,0,0},{-1,0,0,0},{-1,1,0,0},{0,1,64,1},{0,2,0,0}},{{0,1},{1,2},{2,3},{0,4},{0,5},{5,6},{6,7},{7,8},{2,5}},{{0,100,39},{1,64,52},{2,28,39},{3,64,52},{3,28,39},{3,64,24},{7,64,24}}},
 {5,4,3,4,52,{{0,0,1,1},{0,-1,6,2},{-1,0,0,0},{1,0,0,0},{1,1,0,0}},{{0,1},{0,2},{0,3},{3,4}},{{0,64,52},{1,64,52},{1,64,24}}}
};
static const Network *net;
static int stage,untimed,room,x,y,vy,ground,picked,opened,visited,phase,score,map,age,reason,transitions,blocked,jumps,lastDoor;
enum{L=1,R=2,U=4,D=8,A=16,B=32};
enum{FLOOR=52*16,MIDDLE=39*16,HIGH=24*16};
static unsigned count(unsigned n){unsigned s=0;for(;n;n&=n-1)s++;return s;}
static int inventory(void){return (int)count((unsigned)picked)-(int)count((unsigned)opened);}
static int absval(int n){return n<0?-n:n;}
static int other(int e,int r){return net->doors[e].a==r?net->doors[e].b:net->doors[e].b==r?net->doors[e].a:-1;}
static int direction(int a,int b){const Room *u=&net->rooms[a],*v=&net->rooms[b];if(v->x<u->x)return L;if(v->x>u->x)return R;if(v->y<u->y)return U;return D;}
static int door_at(int dir){for(int e=0;e<net->doorCount;e++){int r=other(e,room);if(r>=0&&direction(room,r)==dir)return e;}return -1;}
/* All authored rooms share traversable one-way ledges and a floor. Reachable
   open components therefore include every key in those rooms, even ones
   not yet physically collected. Enumerate future legal door purchases.
   Keys previously collected and doors opened never respawn or relock. */
static unsigned char seen[512];
static int possible_from(int mask){
 if(seen[mask])return 0;
 seen[mask]=1;
 int reachable=1<<room,old=0;
 while(reachable!=old){old=reachable;
  for(int e=0;e<net->doorCount;e++)if(mask&(1<<e)){
   int pair=(1<<net->doors[e].a)|(1<<net->doors[e].b);
   if(reachable&pair)reachable|=pair;
  }
 }
 if(reachable&(1<<net->goal))return 1;
 int allKeys=0;for(int r=0;r<net->roomCount;r++)if(reachable&(1<<r))allKeys|=net->rooms[r].mask;
 if(count((unsigned)allKeys)<=count((unsigned)mask))return 0;
 for(int e=0;e<net->doorCount;e++)if(!(mask&(1<<e))){
  int pair=(1<<net->doors[e].a)|(1<<net->doors[e].b);
  if((reachable&pair)&&possible_from(mask|(1<<e)))return 1;
 }
 return 0;
}
static int possible(void){for(int i=0;i<512;i++)seen[i]=0;return possible_from(opened);}
void keyway_begin(int level,int trial,int hostUntimed){
 stage=trial?8:level>=0&&level<8?level:0;net=&networks[stage];untimed=!!hostUntimed;
 room=0;x=56;y=FLOOR;vy=0;ground=1;picked=opened=phase=score=map=age=reason=transitions=blocked=jumps=0;visited=1;lastDoor=-1;
}
static void collect(void){
 for(int i=0;i<net->keyCount;i++){const Key *k=&net->keys[i];
  if(k->room==room&&!(picked&(1<<i))&&absval(x-k->x)<=4&&absval(y-k->y*16)<=4*16)picked|=1<<i;
 }
}
static void traverse(int dir){
 int e=door_at(dir);if(e<0)return;
 if(!(opened&(1<<e))){
  if(inventory()<=0){blocked=e+1;return;}
  opened|=1<<e;
 }
 int next=other(e,room);room=next;visited|=1<<room;lastDoor=e;transitions++;vy=0;ground=1;
 if(dir==L){x=114;y=FLOOR;}
 else if(dir==R){x=14;y=FLOOR;}
 else if(dir==U){x=78;y=HIGH;}
 else{x=50;y=HIGH;}
 /* Unsolvability is proved with all potentially reachable uncollected keys,
    not inferred from a momentary key count or elapsed time. */
 if(!possible()){phase=2;reason=1;}
}
int keyway_tick(int held,int edge){
 if(phase)return phase;
 age++;
 if(edge&B){map^=1;return 0;}
 if(map)return 0;
 blocked=0;
 if((held&L)&&!(held&R))x-=2;
 else if((held&R)&&!(held&L))x+=2;
 if(x<4)x=4;
 if(x>124)x=124;
 int onDown=(ground&&y==HIGH&&absval(x-78)<=6&&door_at(D)>=0);
 if((edge&D)&&ground&&y<FLOOR&&!onDown){y+=17;ground=0;vy=0;}
 if((edge&A)&&ground){vy=-112;ground=0;jumps++;}
 int old=y;vy+=10;y+=vy;ground=0;
 if(vy>=0){
  if(old<=HIGH&&y>=HIGH&&x>=40&&x<=88){y=HIGH;vy=0;ground=1;}
  else if(old<=MIDDLE&&y>=MIDDLE&&((x>=12&&x<=38)||(x>=90&&x<=116))){y=MIDDLE;vy=0;ground=1;}
  else if(y>=FLOOR){y=FLOOR;vy=0;ground=1;}
 }
 collect();
 if(y==FLOOR&&x==4&&(held&L))traverse(L);
 else if(y==FLOOR&&x==124&&(held&R))traverse(R);
 else if(y==HIGH&&ground&&(edge&U)&&absval(x-50)<=6)traverse(U);
 else if(y==HIGH&&ground&&(edge&D)&&absval(x-78)<=6)traverse(D);
 if(!phase&&room==net->goal&&absval(x-64)<=4&&absval(y-net->goalY*16)<=3*16){
  phase=1;score=300+25*(stage==8?1:stage)+5*inventory();
 }
 return phase;
}
int keyway_get(int k){
 if(!net)return -1;
 if(k>=32&&k<68){int r=(k-32)/4;if(r>=net->roomCount)return -1;const Room *m=&net->rooms[r];switch((k-32)%4){case 0:return m->x;case 1:return m->y;case 2:return m->mask;default:return m->count;}}
 if(k>=72&&k<99){int d=(k-72)/3;if(d>=net->doorCount)return -1;const Door *m=&net->doors[d];switch((k-72)%3){case 0:return m->a;case 1:return m->b;default:return direction(m->a,m->b);}}
 if(k>=104&&k<131){int i=(k-104)/3;if(i>=net->keyCount)return -1;const Key *m=&net->keys[i];switch((k-104)%3){case 0:return m->room;case 1:return m->x;default:return m->y;}}
 switch(k){
 case 0:return phase;case 1:return room;case 2:return x;case 3:return y;case 4:return vy;case 5:return ground;
 case 6:return inventory();case 7:return picked;case 8:return opened;case 9:return visited;case 10:return (int)count((unsigned)opened);
 case 11:return score;case 12:return -1;case 13:return untimed;case 14:return stage;case 15:return map;case 16:return age;
 case 17:return reason;case 18:return transitions;case 19:return blocked;case 20:return net->goal;case 21:return net->roomCount;
 case 22:return net->doorCount;case 23:return net->keyCount;case 24:return net->goalY;case 25:return jumps;case 26:return lastDoor;case 27:return (int)count((unsigned)picked);
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<28;k++)printf("%d%c",keyway_get(k),k==27?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;keyway_begin(a,b,c);}else if(op==1){if(scanf("%d%d",&a,&b)!=2)return 2;keyway_tick(a,b);}else return 2;emit();}return 0;}
#endif
