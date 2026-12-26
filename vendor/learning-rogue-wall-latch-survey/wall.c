/* Independent fictional school wall observation course; original code. */
enum {PHASE,AGE,TRIAL,STAGE,VARIANT,MODE,X,Y,VX,VY,FUEL,MAXFUEL,READMASK,READINGS,SCORE,WALL,LATCHES,DEPARTS,DROPS,FLIGHTS,REJECT,DUP,CRAWL,BLOCK,LANDINGS,SAFE,QUAL,PREV,REASON,LW,RW,LTOP,LBOTTOM,RTOP,RBOTTOM,PADL,PADR,BAFFLEX,BAFFLEY,COOLDOWN,CHAIN,FIRST,NOTICE,NF};
static int s[NF];
static int clamp(int z,int lo,int hi){return z<lo?lo:z>hi?hi:z;}
static int slow(int z,int n){return z<0?(z<-n?z+n:0):(z>n?z-n:0);}
static int dir(int bits,int neg,int pos){return !!(bits&pos)-!!(bits&neg);}
static int inside(int n,int lo,int hi){return n>=lo&&n<=hi;}
static void stop(int reason){s[PHASE]=2;s[REASON]=reason;s[MODE]=0;s[VX]=s[VY]=0;}
void wall_begin(int trial,int stage,int variant){
 for(int i=0;i<NF;i++)s[i]=0;
 s[TRIAL]=!!trial;s[STAGE]=stage&7;s[VARIANT]=variant&7;
 const int v=trial?s[VARIANT]:s[STAGE];
 /* Authored independent course geometry. Both marked wall strips have different elevation. */
 const int left[8]={12,16,10,18,14,20,11,17},right[8]={112,110,116,108,114,106,115,111};
 const int lt[8]={29,30,27,31,25,28,26,32},rt[8]={33,27,32,26,31,30,28,27};
 const int pad[8]={55,51,58,53,57,50,54,56},fin[8]={62,71,54,65,57,68,60,73};
 s[LW]=left[v];s[RW]=right[v];s[LTOP]=lt[v];s[LBOTTOM]=lt[v]+12;
 s[RTOP]=rt[v];s[RBOTTOM]=rt[v]+12;s[PADL]=pad[v];s[PADR]=pad[v]+19;
 s[BAFFLEX]=fin[v];s[BAFFLEY]=17+(v%4)*2;s[X]=(s[PADL]+9)*8;s[Y]=53*8;
 s[MAXFUEL]=s[FUEL]=trial?330+v*6:410-v*7;
}
void wall_tick(int keys,int cut){
 if(s[PHASE])return;
 if(cut){s[PHASE]=3;s[REASON]=cut==1?3:4;return;}
 s[AGE]++;int edge=keys&~s[PREV];s[PREV]=keys;
 if(s[COOLDOWN]>0)s[COOLDOWN]--;
 const int h=dir(keys,1,2),v=dir(keys,4,8);
 if(s[MODE]==3){
  s[VX]=s[VY]=0;
  if(keys&12)s[CRAWL]++;
  if(edge&16){
   int side=s[WALL],flag=side<0?1:2;
   if(s[READMASK]&flag){s[DUP]++;s[NOTICE]=3;}
   else if(!s[READMASK]||(s[CHAIN]>=3&&side!=s[FIRST])){
    if(!s[READMASK]){s[FIRST]=side;s[CHAIN]=1;}
    s[READMASK]|=flag;s[READINGS]++;s[NOTICE]=1;
   }else{s[REJECT]++;s[NOTICE]=2;}
  }
  if(edge&32){
   int side=s[WALL],away=-side;s[MODE]=1;s[WALL]=0;s[COOLDOWN]=14;
   if(keys&8){s[DROPS]++;s[X]+=away*24;s[VX]=away*6;s[VY]=12;}
   else{s[DEPARTS]++;s[X]+=away*16;s[VX]=away*20;s[VY]=-15;if(s[CHAIN]==1&&side==s[FIRST])s[CHAIN]=2;}
  }
  return;
 }
 if(edge&16){s[REJECT]++;s[NOTICE]=2;}
 if(s[MODE]==0){
  s[VX]=h*13;s[VY]=0;s[X]=clamp(s[X]+s[VX],(s[LW]+3)*8,(s[RW]-3)*8);
  if(edge&32){s[MODE]=1;s[VX]=h*14;s[VY]=-25;s[QUAL]=1;}
  return;
 }
 if(edge&32){
  if(s[MODE]==1&&s[FUEL]>0){s[MODE]=2;s[FLIGHTS]++;s[VY]=0;if(s[CHAIN]==2)s[CHAIN]=3;}
  else if(s[MODE]==2){s[MODE]=1;}
 }
 if(s[MODE]==2){
  if(--s[FUEL]<=0){s[FUEL]=0;stop(1);return;}
  s[VX]=h?h*14:slow(s[VX],1);
  s[VY]=v?v*9:slow(s[VY],2);
 }else{
  if(h)s[VX]=h*14;else s[VX]=slow(s[VX],1);
  s[VY]=clamp(s[VY]+1,-25,24);
 }
 const int oldx=s[X];int xx=s[X]+s[VX],yy=s[Y]+s[VY];
 if(yy<12*8){yy=12*8;if(s[VY]<0)s[VY]=0;}
 const int lo=(s[LW]+3)*8,hi=(s[RW]-3)*8,b=s[BAFFLEX]*8;
 /* Actual hanging divider: not a marked side wall. */
 const int under=(s[BAFFLEY]+3)*8;
 if(s[Y]>=under&&yy<under&&xx>b-24&&xx<b+24){yy=under;s[VY]=0;s[BLOCK]++;}
 if(yy<under&&((oldx<=b-24&&xx>b-24)||(oldx>=b+24&&xx<b+24))){
  xx=oldx<=b-24?b-24:b+24;s[VX]=0;s[BLOCK]++;
 }
 int side=xx<=lo?-1:xx>=hi?1:0;
 xx=clamp(xx,lo,hi);
 s[X]=xx;s[Y]=yy;
 if(yy>=53*8){
  s[Y]=53*8;s[MODE]=0;s[VX]=s[VY]=0;s[WALL]=0;s[LANDINGS]++;
  if(!inside(xx,s[PADL]*8,s[PADR]*8)){stop(2);return;}
  s[SAFE]++;
  if(s[READMASK]==3&&s[DEPARTS]>0&&s[FLIGHTS]>0&&s[CHAIN]>=3){
   s[PHASE]=1;s[SCORE]=200+2*s[FUEL]+10*s[STAGE];return;
  }
  return;
 }
 if(side){
  int top=side<0?s[LTOP]:s[RTOP],bottom=side<0?s[LBOTTOM]:s[RBOTTOM];
  if(!s[COOLDOWN]&&inside(yy,top*8,bottom*8)){
   s[MODE]=3;s[WALL]=side;s[VX]=s[VY]=0;s[LATCHES]++;s[NOTICE]=0;return;
  }
  s[VX]=0;
 }
}
int wall_get(int i){return i>=0&&i<NF?s[i]:0;}
#ifdef NATIVE_TRACE
#include <stdio.h>
int main(void){char op;int x,y,z;while(scanf(" %c",&op)==1){if(op=='b'){if(scanf("%d%d%d",&x,&y,&z)!=3)return 2;wall_begin(x,y,z);}else if(op=='t'){if(scanf("%d%d",&x,&y)!=2)return 3;wall_tick(x,y);}else return 4;for(int i=0;i<NF;i++)printf("%s%d",i?",":"",s[i]);puts("");}return 0;}
#endif
