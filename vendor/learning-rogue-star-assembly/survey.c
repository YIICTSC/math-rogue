/* Original Learning Rogue observation contest. No upstream game code or assets. */
typedef struct { int x,y,c,cd,rest; } Bot;
typedef struct { int x,y,state,tag; } Token;
static int phase,stage,age,px,py,carry,own,quota,assembly,ag,marks,mneed,pauses,pneed,charges,paused,integrity,initial,reason,score,mcd,gx,gy,gcd,noise,nrobots,nt,rd,gd,host,tagflash,ownflash,shortmode;
static Bot bots[2];
static Token token[12];
static const int qs[9]={3,3,4,4,4,5,5,6,3},as[9]={2,2,3,3,3,3,4,4,3},ns[9]={8,9,9,10,10,11,12,12,10};
static const int delays[9]={10,9,9,8,11,10,9,8,10},gdelays[9]={6,6,5,5,5,4,4,4,6};
static const int cells[9][12]={
 {19,81,38,70,42,86,63,35,84,22,77,88},
 {18,80,67,40,72,26,64,23,84,21,77,28},
 {33,64,51,40,72,84,20,68,26,82,17,88},
 {17,79,22,70,43,101,5,98,27,66,78,24},
 {63,21,82,70,41,102,50,38,27,79,17,99},
 {2,94,36,40,72,103,80,22,54,86,33,68},
 {77,18,96,70,42,86,34,8,99,28,65,52},
 {32,79,20,40,87,71,93,23,84,28,66,97},
 {19,81,38,70,42,86,63,35,84,22,77,88}
};
static int absval(int n){return n<0?-n:n;}
static int dist(int a,int b,int x,int y){return absval(a-x)+absval(b-y);}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int sign(int n){return n<0?-1:n>0?1:0;}
static int active(void){return assembly>=ag;}
static void drop(int t,int x,int y){if(t<0||t>=nt)return;token[t].x=x;token[t].y=y;token[t].state=0;}
static void walk(int *x,int *y,int a,int b,int bias){
 int dx=a-*x,dy=b-*y;if(dx&&(!dy||bias))*x+=sign(dx);else if(dy)*y+=sign(dy);
}
static void pick(void){
 if(carry>=0)return;
 for(int i=0;i<nt;i++)if(token[i].state==0&&token[i].x==px&&token[i].y==py){token[i].state=1;carry=i;return;}
}
static void unload(void){
 if(carry>=0&&px==1&&py==3){token[carry].state=4;carry=-1;own++;charges=min(3,charges+1);ownflash=10;}
}
static int nearest(int x,int y){
 int best=-1,d=1000;for(int i=0;i<nt;i++)if(token[i].state==0){int a=dist(x,y,token[i].x,token[i].y);if(a<d){d=a;best=i;}}return best;
}
static void recalc(void){score=max(0,100*own+25*marks+15*pauses+10*integrity-min(100,age/30));}
static int finish(int p,int r){phase=p;reason=r;recalc();return p;}
void survey_begin(int s,int trial,int h){
 stage=trial?8:max(0,min(7,s));shortmode=trial!=0;host=h!=0;phase=age=own=assembly=marks=pauses=charges=paused=reason=mcd=gcd=noise=tagflash=ownflash=0;
 px=1;py=3;carry=-1;gx=13;gy=3;quota=qs[stage];ag=as[stage];nt=ns[stage];rd=delays[stage];gd=gdelays[stage];mneed=1;pneed=stage==0?0:1;
 nrobots=(stage>=4&&stage<8)?2:1;integrity=initial=stage>=6&&stage<8?3:4;
 bots[0].x=10;bots[0].y=3;bots[0].c=-1;bots[0].cd=0;bots[0].rest=0;
 bots[1].x=12;bots[1].y=5;bots[1].c=-1;bots[1].cd=3;bots[1].rest=0;
 for(int i=0;i<12;i++){
  int c=cells[stage][i];token[i].x=c%15;token[i].y=c/15;token[i].tag=0;token[i].state=i<nt?0:-1;
 }
 recalc();
}
int survey_tick(int held,int edge){
 if(edge&64)return 0;
 if(phase)return phase;
 age++;
 if(mcd>0)mcd--;
 if(noise>0)noise--;
 if(tagflash>0)tagflash--;
 if(ownflash>0)ownflash--;
 if(paused>0)paused--;
 if(mcd==0){int mask=(held|edge)&15;
  if(mask){int oldx=px,oldy=py;if(mask&1)px=max(0,px-1);else if(mask&2)px=min(14,px+1);else if(mask&4)py=max(0,py-1);else if(mask&8)py=min(6,py+1);if(px!=oldx||py!=oldy)mcd=2;}
 }
 unload();pick();
 if((edge&16)&&!active()){
  for(int j=0;j<nrobots;j++)if(bots[j].c>=0&&dist(px,py,bots[j].x,bots[j].y)<=1){
   int t=bots[j].c;if(!token[t].tag){token[t].tag=1;marks++;}drop(t,bots[j].x,bots[j].y);bots[j].c=-1;bots[j].rest=12;bots[j].cd=rd;tagflash=12;break;
  }
 }
 pick();unload();
 if((edge&32)&&active()&&!paused&&charges>0){charges--;paused=27;pauses++;}
 if(!active()){
  for(int j=0;j<nrobots&&!active();j++){
   Bot *b=&bots[j];
   if(b->rest){b->rest--;continue;}
   if(b->cd){b->cd--;continue;}b->cd=rd-1;
   if(b->c>=0){
    walk(&b->x,&b->y,13,3,(j+age)&1);
    if(b->x==13&&b->y==3){token[b->c].state=5;b->c=-1;assembly++;if(active()){
      for(int k=0;k<nrobots;k++)if(bots[k].c>=0){drop(bots[k].c,bots[k].x,bots[k].y);bots[k].c=-1;}
      gx=13;gy=3;gcd=gd;
    }}
   }else{int t=nearest(b->x,b->y);if(t>=0){walk(&b->x,&b->y,token[t].x,token[t].y,(j+age)&1);if(b->x==token[t].x&&b->y==token[t].y){token[t].state=2+j;b->c=t;}}}
  }
 }
 if(active()&&!paused){
  if(gcd)gcd--;else{walk(&gx,&gy,max(3,px),py,age&1);gcd=gd-1;}
  if(px>2&&gx==px&&gy==py&&!noise){integrity--;noise=20;if(carry>=0){drop(carry,px,py);carry=-1;}}
 }
 if(integrity<=0)return finish(2,1);
 if(active()&&marks<mneed)return finish(2,2);
 int available=own;for(int i=0;i<nt;i++)if(token[i].state>=0&&token[i].state<4)available++;
 if(available<quota)return finish(2,3);
 if(own>=quota&&marks>=mneed&&pauses>=pneed)return finish(1,0);
 if(shortmode&&!host&&age>=1200)return finish(2,4);
 recalc();return 0;
}
int survey_get(int k){
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return age;case 3:return px;case 4:return py;case 5:return carry;case 6:return own;case 7:return quota;
 case 8:return assembly;case 9:return ag;case 10:return marks;case 11:return mneed;case 12:return pauses;case 13:return pneed;case 14:return charges;case 15:return paused;
 case 16:return integrity;case 17:return initial;case 18:return reason;case 19:return score;case 20:return mcd;case 21:return gx;case 22:return gy;case 23:return gcd;
 case 24:return noise;case 25:return nrobots;case 26:return nt;case 27:return rd;case 28:return gd;case 29:return host;case 30:return tagflash;case 31:return ownflash;
 default:break;
 }
 if(k>=32&&k<42){Bot*b=&bots[(k-32)/5];switch((k-32)%5){case 0:return b->x;case 1:return b->y;case 2:return b->c;case 3:return b->cd;default:return b->rest;}}
 if(k>=42&&k<90){Token*t=&token[(k-42)/4];switch((k-42)%4){case 0:return t->x;case 1:return t->y;case 2:return t->state;default:return t->tag;}}
 return -1;
}
