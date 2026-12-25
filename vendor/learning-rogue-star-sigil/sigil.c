/* Newly authored 13x13 additive geometric printing puzzle.  No upstream implementation used. */
enum { L=1,R=2,U=4,D=8,A=16,B=32 };
enum { PHASE,AGE,STAGE,SHORT,HOST,MODE,SHAPE,SIZE,ROT,X,Y,INK,MAXINK,STAMPED,CORRECT,EXTRA,TOTAL,SCORE,REASON,COUNT,UNDO,PREVIEW_ADD,PREVIEW_EXTRA,PLACED_MASK };
enum { MOVE,FORM,SCALE,TURN,ERASE };
typedef struct {int shape,size,rot,x,y;} Part;
typedef unsigned int Mask;
static int f[24];
static Mask target[13],drawing[13],preview[13];
static Part history[8];
/* These original sets are editable only here. All use the same geometric raster rules. */
static const Part plan[9][4]={
 {{0,2,0,5,6},{2,2,0,8,6},{0,0,0,0,0},{0,0,0,0,0}},
 {{1,2,2,6,4},{3,3,0,6,7},{0,0,0,0,0},{0,0,0,0,0}},
 {{0,3,0,6,6},{3,3,1,6,6},{2,1,0,6,6},{0,0,0,0,0}},
 {{4,2,1,4,5},{1,2,3,8,7},{3,3,0,6,6},{0,0,0,0,0}},
 {{1,3,0,6,6},{1,3,2,6,6},{2,1,0,6,6},{0,0,0,0,0}},
 {{4,1,0,4,4},{4,2,2,8,4},{2,2,0,6,8},{3,3,1,6,6}},
 {{0,3,0,6,6},{1,2,1,6,5},{3,1,0,6,8},{4,1,2,7,7}},
 {{0,2,0,4,6},{0,2,0,8,6},{2,3,0,6,6},{3,3,0,6,6}},
 {{0,2,0,5,6},{1,3,1,9,6},{0,0,0,0,0},{0,0,0,0,0}}
};
static const int counts[9]={2,2,3,3,3,4,4,4,2};
static int absn(int x){return x<0?-x:x;}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static void zero(Mask *m){for(int i=0;i<13;i++)m[i]=0;}
static void pixel(Mask*m,int x,int y){if(x>=0&&x<13&&y>=0&&y<13)m[y]|=1u<<x;}
static void line(Mask*m,int ax,int ay,int bx,int by){
 int dx=absn(bx-ax),dy=-absn(by-ay),sx=ax<bx?1:-1,sy=ay<by?1:-1,err=dx+dy;
 for(;;){pixel(m,ax,ay);if(ax==bx&&ay==by)break;int t=2*err;if(t>=dy){err+=dy;ax+=sx;}if(t<=dx){err+=dx;ay+=sy;}}
}
static void point(Part p,int*x,int*y){for(int i=0;i<p.rot;i++){int a=*x;*x=-*y;*y=a;}*x+=p.x;*y+=p.y;}
static void segment(Mask*m,Part p,int ax,int ay,int bx,int by){point(p,&ax,&ay);point(p,&bx,&by);line(m,ax,ay,bx,by);}
static void paint(Mask*m,Part p){
 int r=p.size;
 switch(p.shape){
 case 0:segment(m,p,-r,-r,r,-r);segment(m,p,r,-r,r,r);segment(m,p,r,r,-r,r);segment(m,p,-r,r,-r,-r);break;
 case 1:segment(m,p,0,-r,r,r);segment(m,p,r,r,-r,r);segment(m,p,-r,r,0,-r);break;
 case 2:segment(m,p,0,-r,r,0);segment(m,p,r,0,0,r);segment(m,p,0,r,-r,0);segment(m,p,-r,0,0,-r);break;
 case 3:segment(m,p,-r,0,r,0);break;
 case 4:segment(m,p,-r,-r,-r,r);segment(m,p,-r,r,r,r);break;
 }
}
static int pop(Mask n){int sum=0;while(n){n&=n-1;sum++;}return sum;}
static Part draft(void){return (Part){f[SHAPE],f[SIZE],f[ROT],f[X],f[Y]};}
static void resetDraft(void){f[MODE]=MOVE;f[SHAPE]=0;f[SIZE]=2;f[ROT]=0;f[X]=f[Y]=6;}
static void recompute(void){
 zero(drawing);zero(preview);
 for(int i=0;i<f[STAMPED];i++)paint(drawing,history[i]);
 if(f[MODE]!=ERASE)paint(preview,draft());
 f[CORRECT]=f[EXTRA]=f[TOTAL]=f[PREVIEW_ADD]=f[PREVIEW_EXTRA]=0;
 Mask layers=0;
 for(int y=0;y<13;y++){
  f[CORRECT]+=pop(drawing[y]&target[y]);f[EXTRA]+=pop(drawing[y]&~target[y]);f[TOTAL]+=pop(target[y]);
  f[PREVIEW_ADD]+=pop(preview[y]&~drawing[y]);f[PREVIEW_EXTRA]+=pop(preview[y]&~target[y]);
  if(drawing[y])layers|=1u<<y;
 } f[PLACED_MASK]=(int)layers;
}
void sigil_begin(int stage,int trial,int host){
 for(int i=0;i<24;i++)f[i]=0;stage=max(0,min(7,stage));
 f[STAGE]=stage;f[SHORT]=!!trial;f[HOST]=!!host;
 const int p=trial?8:stage;zero(target);
 f[COUNT]=counts[p];f[INK]=f[MAXINK]=f[COUNT]+2;
 for(int i=0;i<f[COUNT];i++)paint(target,plan[p][i]);
 resetDraft();recompute();
}
int sigil_get(int i){
 if(i>=0&&i<24)return f[i];
 if(i>=32&&i<45)return (int)target[i-32];
 if(i>=48&&i<61)return (int)drawing[i-48];
 if(i>=64&&i<77)return (int)preview[i-64];
 return -1;
}
int sigil_tick(int held,int edge){
 if(f[PHASE])return f[PHASE];(void)held;edge&=63;f[AGE]++;
 if(edge&B)f[MODE]=(f[MODE]+1)%(f[STAMPED]?5:4);
 int inc=(edge&(R|U))?1:(edge&(L|D))?-1:0;
 if(f[MODE]==MOVE){
  if(edge&L)f[X]=max(3,f[X]-1);else if(edge&R)f[X]=min(9,f[X]+1);
  else if(edge&U)f[Y]=max(3,f[Y]-1);else if(edge&D)f[Y]=min(9,f[Y]+1);
 }else if(f[MODE]==FORM&&inc)f[SHAPE]=(f[SHAPE]+5+inc)%5;
 else if(f[MODE]==SCALE&&inc)f[SIZE]=max(1,min(3,f[SIZE]+inc));
 else if(f[MODE]==TURN&&inc)f[ROT]=(f[ROT]+4+inc)%4;
 if(edge&A){
  if(f[MODE]==ERASE&&f[STAMPED]){f[STAMPED]--;f[UNDO]++;f[INK]--;resetDraft();}
  else if(f[MODE]!=ERASE&&f[INK]>0&&f[STAMPED]<8){history[f[STAMPED]++]=draft();f[INK]--;resetDraft();}
 }
 recompute();
 if(f[STAMPED]&&f[CORRECT]==f[TOTAL]&&!f[EXTRA]){f[PHASE]=1;f[SCORE]=100+f[TOTAL]*7+f[INK]*50;return 1;}
 if(!f[INK]){f[PHASE]=2;f[REASON]=1;return 2;}
 return 0;
}
