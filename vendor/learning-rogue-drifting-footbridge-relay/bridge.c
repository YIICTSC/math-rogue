/* Original fictional paper-float observation table. Integer world coordinates. */
enum {
 PHASE,AGE,TRIAL,STAGE,VARIANT,SECTION,LANE,X,Y,ACTIVE,FRONT,ACTIVETICKS,
 HOP,FROMX,FROMY,TOX,TOY,TARGETLANE,HOPDIR,BUFFER,PREV,QUAL,
 MARKS,MARKCOUNT,SCORE,ATTACH,OFFSET,TRAVEL,CARRIED,FROMRIDE,FROMFLOW,FROMTRAVEL,OPPOSITE,SECTIONOPP,
 P0,P1,P2,V0,V1,V2,W0,W1,W2,DX0,DX1,DX2,
 ARMED,LIFE,MAXLIFE,OCCUPIED,SUNK,SINKS,SINKLANDING,
 REASON,HOPS,BUFFERED,IGNORED,CLEARED,USED,LANDINGS,BANKS,MISSED,DUP,REJECT,BLOCKED,
 PADL,PADR,FRONTSPEED,LASTLAND,NOTICE,NF
};
static int g[NF];
enum {L=1,R=2,U=4,D=8,A=16,B=32,T=18};
static int abs_i(int z){return z<0?-z:z;}
static int clamp(int z,int lo,int hi){return z<lo?lo:z>hi?hi:z;}
static int sign(int z){return z<0?-1:z>0?1:0;}
static int direction(int edge){if(edge&U)return U;if(edge&D)return D;if(edge&L)return L;if(edge&R)return R;return 0;}
static int base_lane(void){return 4*g[SECTION];}
static int layout(void){return g[TRIAL]?g[VARIANT]:g[STAGE];}
static void fail(int reason){g[PHASE]=2;g[REASON]=reason;g[ATTACH]=-1;g[HOP]=0;g[BUFFER]=0;}
static void configure(int sec){
 const int centers[8]={60,65,62,67,59,66,61,63};
 const int i=layout(),flip=((i+sec)&1)?-1:1,b=(centers[i]+(sec?((i&1)?-3:3):0))*8;
 const int v0=flip*(3+(i&1)),v1=-flip*(3+((i+1)&1)),v2=flip*(3+(i%3==2));
 g[SECTION]=sec;g[ACTIVE]=0;g[FRONT]=4*sec*256-96;g[FRONTSPEED]=2+(i%3==2);
 g[ATTACH]=-1;g[OFFSET]=g[TRAVEL]=g[FROMTRAVEL]=g[SECTIONOPP]=0;g[FROMRIDE]=-1;g[FROMFLOW]=0;
 g[V0]=v0;g[V1]=v1;g[V2]=v2;
 g[W0]=(12+i%3)*8;g[W1]=(12+(i+sec)%3)*8;g[W2]=(13+(i+1)%3)*8;
 g[P0]=b-v0*T;g[P1]=b+v0*10-v1*(2*T+10);g[P2]=b+v0*10+v1*8-v2*(3*T+18);
 for(int j=0;j<3;j++){int w=g[W0+j];g[P0+j]=clamp(g[P0+j],w+32,992-w);g[DX0+j]=0;}
 g[ARMED]=g[OCCUPIED]=g[SUNK]=0;g[MAXLIFE]=g[LIFE]=74+((i+sec)%4)*5;
 g[PADL]=b-22*8;g[PADR]=b+22*8;
}
void bridge_begin(int trial,int stage,int variant){
 for(int i=0;i<NF;i++)g[i]=0;
 g[TRIAL]=!!trial;g[STAGE]=stage&7;g[VARIANT]=variant&7;
 g[ATTACH]=g[FROMRIDE]=g[LASTLAND]=-1;
 configure(0);g[X]=(g[PADL]+g[PADR])/2;
}
static void move_supports(void){
 g[ACTIVETICKS]++;g[FRONT]+=g[FRONTSPEED];
 for(int j=0;j<3;j++){
  int p=g[P0+j],v=g[V0+j],w=g[W0+j],lo=w+32,hi=992-w,next=p+v;
  if(next<lo){next=lo+(lo-next);g[V0+j]=abs_i(v);}
  else if(next>hi){next=hi-(next-hi);g[V0+j]=-abs_i(v);}
  g[P0+j]=next;g[DX0+j]=next-p;
 }
 if(g[ATTACH]>=0){
  const int j=g[ATTACH],delta=g[DX0+j];g[X]+=delta;g[TRAVEL]+=abs_i(delta);g[CARRIED]+=abs_i(delta);
  if(j==1)g[OCCUPIED]++;
 }
 if(g[ARMED]&&!g[SUNK]){
  if(--g[LIFE]<=0){g[LIFE]=0;g[SUNK]=1;g[SINKS]++;if(g[ATTACH]==1)fail(2);}
 }
}
static void hop_start(int d){
 const int base=base_lane(),lane=g[LANE],newlane=lane+(d==U)-(d==D);
 const int xx=clamp(g[X]+(d==R?96:d==L?-96:0),32,992);
 if(newlane<base||newlane>base+4||(xx==g[X]&&newlane==lane)){g[BLOCKED]++;return;}
 g[FROMRIDE]=g[ATTACH];g[FROMFLOW]=g[ATTACH]>=0?sign(g[V0+g[ATTACH]]):0;
 g[FROMTRAVEL]=g[TRAVEL];g[ATTACH]=-1;g[OFFSET]=g[TRAVEL]=0;
 g[FROMX]=g[X];g[FROMY]=g[Y];g[TOX]=xx;g[TOY]=newlane*256;g[TARGETLANE]=newlane;
 g[HOP]=T;g[HOPDIR]=d;g[HOPS]++;
 if(lane!=base||newlane!=base){g[ACTIVE]=1;g[QUAL]=1;}
}
static void record(void){
 const int bit=1<<g[SECTION];
 if(g[ATTACH]!=1||g[HOP]||g[SUNK]){g[REJECT]++;g[NOTICE]=2;return;}
 if(g[MARKS]&bit){g[DUP]++;g[NOTICE]=3;return;}
 if(!g[SECTIONOPP]||g[TRAVEL]<24){g[REJECT]++;g[NOTICE]=2;return;}
 g[MARKS]|=bit;g[MARKCOUNT]++;g[NOTICE]=1;
}
static void land(void){
 int lane=g[TARGETLANE],base=base_lane();
 g[LANE]=lane;g[LANDINGS]++;g[LASTLAND]=-1;
 if(lane==base){g[ACTIVE]=0;return;}
 if(lane==base+4){
  if(g[X]<g[PADL]||g[X]>g[PADR]){fail(4);return;}
  if(!(g[MARKS]&(1<<g[SECTION]))){fail(5);return;}
  g[BANKS]++;g[ACTIVE]=0;
  if(g[SECTION]==1){if(g[MARKS]==3){g[PHASE]=1;g[SCORE]=500+clamp(600-g[ACTIVETICKS],0,600)+10*g[STAGE];}else fail(5);return;}
  configure(1);return;
 }
 const int id=lane-base-1;g[LASTLAND]=id;
 if(id==1&&g[SUNK]){g[SINKLANDING]++;fail(2);return;}
 if(abs_i(g[X]-g[P0+id])>g[W0+id]){g[MISSED]++;fail(1);return;}
 g[ATTACH]=id;g[OFFSET]=g[X]-g[P0+id];g[TRAVEL]=0;
 if(id==1){
  if(g[FROMRIDE]>=0&&g[FROMRIDE]!=id&&g[FROMFLOW]!=0&&g[FROMFLOW]==-sign(g[V0+id])&&g[FROMTRAVEL]>=24){g[OPPOSITE]++;g[SECTIONOPP]=1;}
  g[ARMED]=1;
 }
}
void bridge_tick(int keys,int cut){
 if(g[PHASE])return;
 if(cut){g[PHASE]=3;g[REASON]=cut==1?6:7;g[BUFFER]=0;return;}
 g[AGE]++;int edge=keys&~g[PREV],d=direction(edge);g[PREV]=keys;
 if(g[ACTIVE])move_supports();else for(int j=0;j<3;j++)g[DX0+j]=0;
 if(g[PHASE])return;
 if((edge&B)&&g[BUFFER]){g[BUFFER]=0;g[CLEARED]++;}
 if(g[HOP]){
  if(edge&A)record();
  if(d){if(!g[BUFFER]){g[BUFFER]=d;g[BUFFERED]++;}else g[IGNORED]++;}
 }else{
  if(edge&A)record();
  if(g[BUFFER]){int q=g[BUFFER];g[BUFFER]=0;g[USED]++;if(d)g[IGNORED]++;hop_start(q);}
  else if(d)hop_start(d);
 }
 if(g[HOP]){
  int elapsed=T-(--g[HOP]);
  g[X]=g[FROMX]+(g[TOX]-g[FROMX])*elapsed/T;g[Y]=g[FROMY]+(g[TOY]-g[FROMY])*elapsed/T;
  if(!g[HOP])land();
 }
 if(!g[PHASE]&&g[ACTIVE]&&g[Y]<=g[FRONT])fail(3);
}
int bridge_get(int i){return i>=0&&i<NF?g[i]:0;}
#ifdef NATIVE_TRACE
#include <stdio.h>
int main(void){char op;int x,y,z;while(scanf(" %c",&op)==1){if(op=='b'){if(scanf("%d%d%d",&x,&y,&z)!=3)return 2;bridge_begin(x,y,z);}else if(op=='t'){if(scanf("%d%d",&x,&y)!=2)return 3;bridge_tick(x,y);}else return 4;for(int i=0;i<NF;i++)printf("%s%d",i?",":"",g[i]);puts("");}return 0;}
#endif
