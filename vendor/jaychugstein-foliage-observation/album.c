/* Original Learning Rogue picture observation rules. No original program, map, art or sound. */
#ifdef PHOTO_NATIVE
#include <stdio.h>
#endif
#define W 192
#define H 44
#define SCOUNT 3
#define MAXFILM 6
#define BASE 22
#define SUB 16
#define SHOT 17
#define N (BASE+SCOUNT*SUB+MAXFILM*SHOT)
enum { PHASE,STAGE,AGE,CAMX,CAMY,STILL,LASTMOVE,FILM,MAX,FCOUNT,MARKS,GOAL,THRESHOLD,SCORE,SHOTS,REVIEW,REVIEWINDEX,HOST,REASON,FLAGS,FLASH,MARKBITS };
enum { HX,HY,DIR,SHAPE,STATE,PROGRESS,CURIOSITY,GAZE,AGITATION,COOL,SX,SY,TOTAL,VISIBLE,QUAL,BEST };
static int f[N];
static const unsigned short masks[4][9]={
 {16,313,443,254,124,254,443,273,16},
 {28,62,99,123,511,510,252,120,16},
 {24,60,126,247,510,124,62,83,257},
 {16,124,214,471,254,108,254,130,257}
};
static const int layouts[9][3][4]={
 {{38,20,1,0},{130,28,-1,1},{0,0,0,0}},
 {{46,28,-1,1},{138,18,1,2},{0,0,0,0}},
 {{40,18,1,2},{144,28,-1,3},{0,0,0,0}},
 {{52,26,-1,3},{130,16,1,0},{0,0,0,0}},
 {{42,20,1,0},{96,28,-1,2},{154,18,1,1}},
 {{50,30,-1,1},{98,16,1,3},{148,28,-1,0}},
 {{38,16,1,3},{96,30,-1,0},{150,20,1,2}},
 {{50,20,-1,2},{102,16,1,1},{150,30,-1,3}},
 {{42,22,1,0},{132,28,-1,1},{0,0,0,0}}
};
static int clamp(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
static int ab(int a){return a<0?-a:a;}
static int count_for(int stage){return stage>=4&&stage<8?3:2;}
static int *subject(int i){return f+BASE+i*SUB;}
static int *album(int i){return f+BASE+SCOUNT*SUB+i*SHOT;}
static int pop(int a){int n=0;while(a){n+=a&1;a>>=1;}return n;}
int photo_mask(int shape,int x,int y){
 if(shape<0||shape>3||x<0||x>8||y<0||y>8)return 0;
 return (masks[shape][y]>>x)&1;
}
/* Dense patterned leaves conceal subjects, independent of their own silhouettes.
 * Each stage's original leaf pattern and all render coordinates come from here. */
int photo_foliage(int stage,int x,int y){
 if(stage<0||stage>8||x<0||x>=W||y<0||y>=H)return 0;
 for(int i=0;i<count_for(stage);i++){
  int dx=ab(x-layouts[stage][i][0]),dy=ab(y-layouts[stage][i][1]);
  if(dx<=7&&dy<=6){
   int v=(x*3+y*5+stage*2+i*7)%11;
   if((dx<=5&&dy<=4&&v!=0)||(dx+dy<=11&&v<7))return 1;
  }
 }
 /* Off-subject shrubs provide authentic changing foreground while scrolling. */
 if(y>=4&&y<=36&&((x>=12+stage&&x<=14+stage)||(x>=182+stage%3&&x<=184+stage%3))&&(x+y+stage)%5!=0)return 2;
 return 0;
}
/* Denominator is the entire subject mask, not the bounding box or on-screen part.
 * Return (total<<16)|visible. Renderer calls the identical mask/foliage predicates. */
int photo_measure(int stage,int shape,int sx,int sy,int cx,int cy){
 int total=0,visible=0;
 for(int y=0;y<9;y++)for(int x=0;x<9;x++)if(photo_mask(shape,x,y)){
  total++;int wx=sx+x-4,wy=sy+y-4;
  if(wx>=0&&wx<W&&wy>=0&&wy<H&&ab(wx-cx)<=18&&ab(wy-cy)<=12&&!photo_foliage(stage,wx,wy))visible++;
 }
 return total*65536+visible;
}
static void measure_all(void){
 for(int i=0;i<f[FCOUNT];i++){
  int *s=subject(i);
  int q=photo_measure(f[STAGE],s[SHAPE],s[SX],s[SY],f[CAMX],f[CAMY]);
  s[TOTAL]=q>>16;s[VISIBLE]=q&65535;s[QUAL]=s[TOTAL]?100*s[VISIBLE]/s[TOTAL]:0;
 }
}
int photo_get(int n){return n>=0&&n<N?f[n]:0;}
int photo_fields(void){return N;}
void photo_begin(int stage,int short_mode,int host){
 for(int i=0;i<N;i++)f[i]=0;
 stage=short_mode?8:clamp(stage,0,7);
 f[STAGE]=stage;f[CAMX]=24;f[CAMY]=22;f[HOST]=host!=0;f[FCOUNT]=count_for(stage);f[GOAL]=f[FCOUNT];
 f[MAX]=stage==8?4:(stage<4?5:6);f[FILM]=f[MAX];f[THRESHOLD]=stage==8?68:66+(stage%4)*3;
 for(int i=0;i<f[FCOUNT];i++){
  int *s=subject(i);s[HX]=layouts[stage][i][0];s[HY]=layouts[stage][i][1];s[DIR]=layouts[stage][i][2];s[SHAPE]=layouts[stage][i][3];s[SX]=s[HX];s[SY]=s[HY];
 }
 measure_all();
}
static void retreat(int *s){s[STATE]=3;s[CURIOSITY]=0;s[GAZE]=0;s[AGITATION]=0;}
static void update_subject(int i,int moved){
 int *s=subject(i);
 int near=ab(f[CAMX]-s[HX])<=24&&ab(f[CAMY]-s[HY])<=14;
 if(s[COOL])s[COOL]--;
 if(s[STATE]==0){
  if(moved)s[CURIOSITY]=0;
  else if(near&&!s[COOL])s[CURIOSITY]++;
  else if(s[CURIOSITY])s[CURIOSITY]--;
  if(s[CURIOSITY]>=6+(s[SHAPE]%3)+f[STAGE]%2){s[STATE]=1;s[PROGRESS]=0;s[AGITATION]=0;}
 }else if(s[STATE]==1){
  if(moved&&near)s[AGITATION]++;else s[AGITATION]=0;
  if(s[AGITATION]>=2)retreat(s);
  else {s[PROGRESS]=clamp(s[PROGRESS]+2,0,14);if(s[PROGRESS]==14){s[STATE]=2;s[GAZE]=0;s[AGITATION]=0;}}
 }else if(s[STATE]==2){
  if(moved&&near)s[AGITATION]++;else s[AGITATION]=0;
  int watched=ab(f[CAMX]-(s[HX]+s[DIR]*s[PROGRESS]))<=12&&ab(f[CAMY]-s[HY])<=8;
  if(watched&&!moved)s[GAZE]++;else if(s[GAZE])s[GAZE]--;
  if(s[AGITATION]>=3||s[GAZE]>=16+(s[SHAPE]%3)*2)retreat(s);
 }else{
  s[PROGRESS]=clamp(s[PROGRESS]-3,0,14);
  if(!s[PROGRESS]){s[STATE]=0;s[COOL]=10+s[SHAPE];s[CURIOSITY]=0;}
 }
 s[SX]=s[HX]+s[DIR]*s[PROGRESS];
 s[SY]=s[HY]+(s[STATE]==2?((f[AGE]/7+i)%3-1):0);
}
static void exposure(void){
 if(!f[FILM]||f[SHOTS]>=MAXFILM)return;
 int flags=0,old=f[MARKBITS];int *a=album(f[SHOTS]);
 a[0]=f[CAMX];a[1]=f[CAMY];
 for(int i=0;i<f[FCOUNT];i++){
  int *s=subject(i);int quality=s[QUAL];
  a[5+i]=quality;a[8+i]=s[VISIBLE];a[11+i*2]=s[SX];a[12+i*2]=s[SY];
  if(quality>s[BEST])s[BEST]=quality;
  if(quality>=f[THRESHOLD])flags|=1<<i;
  if((flags&(1<<i))&&!(old&(1<<i)))f[SCORE]+=100+quality*3;
 }
 f[FLAGS]=flags;f[MARKBITS]|=flags;f[MARKS]=pop(f[MARKBITS]);f[FILM]--;f[SHOTS]++;f[REVIEWINDEX]=f[SHOTS]-1;f[FLASH]=5;
 a[2]=flags;a[3]=flags&~old;a[4]=f[SCORE];
 if(f[MARKS]>=f[GOAL]){f[PHASE]=1;f[REASON]=0;}
 else if(!f[FILM]){f[PHASE]=2;f[REASON]=1;}
}
int photo_tick(int held,int edge){
 if(edge&64)return f[PHASE];
 if(f[PHASE]){if(edge&1)f[REVIEWINDEX]=clamp(f[REVIEWINDEX]-1,0,f[SHOTS]?f[SHOTS]-1:0);if(edge&2)f[REVIEWINDEX]=clamp(f[REVIEWINDEX]+1,0,f[SHOTS]?f[SHOTS]-1:0);return f[PHASE];}
 if(edge&16){f[REVIEW]=!f[REVIEW];f[REVIEWINDEX]=f[SHOTS]?f[SHOTS]-1:0;return 0;}
 if(f[REVIEW]){if(edge&1)f[REVIEWINDEX]=clamp(f[REVIEWINDEX]-1,0,f[SHOTS]?f[SHOTS]-1:0);if(edge&2)f[REVIEWINDEX]=clamp(f[REVIEWINDEX]+1,0,f[SHOTS]?f[SHOTS]-1:0);return 0;}
 f[AGE]++;if(f[FLASH])f[FLASH]--;
 int x=f[CAMX],y=f[CAMY],dx=((held&2)!=0)-((held&1)!=0),dy=((held&8)!=0)-((held&4)!=0);
 f[CAMX]=clamp(x+2*dx,18,W-19);f[CAMY]=clamp(y+2*dy,12,H-13);
 int moved=f[CAMX]!=x||f[CAMY]!=y;f[LASTMOVE]=moved;f[STILL]=moved?0:clamp(f[STILL]+1,0,999);
 for(int i=0;i<f[FCOUNT];i++)update_subject(i,moved);
 measure_all();
 if(edge&32)exposure();
 if(!f[PHASE]&&f[STAGE]==8&&!f[HOST]&&f[AGE]>=1500){f[PHASE]=2;f[REASON]=2;}
 return f[PHASE];
}
#ifdef PHOTO_NATIVE
static void dump(void){for(int i=0;i<N;i++)printf("%d%s",f[i],i+1==N?"\n":",");}
int main(void){char ch;int a,b,d,e,g,h;while(scanf(" %c",&ch)==1){
 if(ch=='B'){if(scanf("%d%d%d",&a,&b,&d)!=3)return 1;photo_begin(a,b,d);dump();}
 else if(ch=='T'){if(scanf("%d%d",&a,&b)!=2)return 1;photo_tick(a,b);dump();}
 else if(ch=='M'){if(scanf("%d%d%d%d%d%d",&a,&b,&d,&e,&g,&h)!=6)return 1;printf("%d\n",photo_measure(a,b,d,e,g,h));}
 else return 2;
}return 0;}
#endif
