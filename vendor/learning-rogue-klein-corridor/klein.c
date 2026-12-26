/* Independently authored fictional Klein-surface trail. No upstream engine or assets. */
#define W 14
#define H 8
#define L 1
#define R 2
#define U 4
#define D 8
#define A 16
#define B 32
#define RESET 64
#define MAX_BODY 24
#define COUNT 9
typedef struct {int sx,sy,dir,need,budget,speed,total,obs;int stars[5],blocks[8];} Course;
static const Course courses[COUNT]={
  {11,1,2,1,42,10,3,3,{84,56,61},{43,77,94}},
  {2,5,1,1,45,10,3,4,{41,83,79},{38,89,45,62}},
  {10,3,2,1,52,9,4,5,{56,98,14,20},{67,23,40,57,74}},
  {3,6,1,1,54,9,4,6,{27,97,92,8},{18,35,52,25,59,76}},
  {9,1,2,2,66,8,5,7,{84,0,8,78,28},{30,47,64,20,37,54,71}},
  {4,2,1,2,68,8,5,8,{83,13,4,74,41},{59,76,93,15,49,66,22,39}},
  {11,6,2,2,68,7,5,8,{14,70,77,7,98},{88,44,61,78,17,34,51,68}},
  {1,1,1,2,70,7,5,8,{97,41,35,91,27},{22,73,29,46,63,80,19,53}},
  {11,2,2,1,36,11,3,8,{70,42,46},{17,34,51,68,85,24,58,75}}
};
static int st,shortGame,host,phase,mode,age,dir,nextDir,stepAge,steps,mirror,normal,orient,collected,len,reason,guide,score,hx,hy,lastX,lastY;
static int body[MAX_BODY]; /* ordered from newest head to tail */
static int dx(int d){return d==L?-1:d==R?1:0;}
static int dy(int d){return d==U?-1:d==D?1:0;}
static int opposite(int d){return d==L?R:d==R?L:d==U?D:U;}
static int isdir(int d){return d==L||d==R||d==U||d==D;}
static int cell(int x,int y){return y*W+x;}
static int points(void){int rem=courses[st].budget-steps;return 100*collected+20*mirror+5*normal+(rem>0?rem:0);}
static int lose(int why){phase=2;reason=why;score=points();return phase;}
void klein_begin(int stage,int isShort,int hostDeadline){
 st=isShort?8:(stage>=0&&stage<8?stage:0);shortGame=!!isShort;host=!!hostDeadline;
 phase=mode=age=stepAge=steps=mirror=normal=orient=collected=reason=score=0;
 guide=1;len=3;dir=nextDir=courses[st].dir;hx=lastX=courses[st].sx;hy=lastY=courses[st].sy;
 for(int i=0;i<MAX_BODY;i++)body[i]=-1;
 for(int i=0;i<len;i++)body[i]=cell(hx-i*dx(dir),hy-i*dy(dir));
}
int klein_tick(int held,int edge){
 (void)held;
 if(phase)return phase;
 if(edge&RESET){nextDir=dir;return 0;}
 age++;
 if(shortGame&&!host&&age>=1200)return lose(4);
 if(edge&B)guide=!guide;
 if(!mode){if(edge&A)mode=1;return 0;}
 /* Buffer one legal screen-relative heading. Do not let two inputs turn 180° in one cell. */
 for(int k=L;k<=D;k*=2){if((edge&k)&&isdir(k)&&k!=opposite(dir)){nextDir=k;break;}}
 if(++stepAge<courses[st].speed)return 0;
 stepAge=0;dir=nextDir;lastX=hx;lastY=hy;
 int x=hx+dx(dir),y=hy+dy(dir),flip=0,wrap=0;
 /* Identify one opposite edge pair normally, the other in reversed order. */
 if(x<0||x>=W){x=x<0?W-1:0;y=H-1-y;flip=1;}
 if(y<0||y>=H){y=y<0?H-1:0;wrap=1;}
 int id=cell(x,y),grow=collected<courses[st].total&&id==courses[st].stars[collected];
 steps++;
 for(int i=0;i<courses[st].obs;i++)if(courses[st].blocks[i]==id)return lose(2);
 /* When not growing, the departing tail is available. */
 for(int i=0;i<len-(grow?0:1);i++)if(body[i]==id)return lose(1);
 if(grow){if(len>=MAX_BODY)return lose(1);len++;collected++;}
 for(int i=len-1;i>0;i--)body[i]=body[i-1];
 body[0]=id;hx=x;hy=y;
 if(flip){mirror++;orient^=1;}
 if(wrap)normal++;
 score=points();
 if(collected==courses[st].total&&mirror>=courses[st].need){phase=1;return phase;}
 if(steps>=courses[st].budget)return lose(3);
 return 0;
}
int klein_get(int i){
 const Course*c=&courses[st];
 switch(i){
 case 0:return phase;case 1:return age;case 2:return mode;case 3:return dir;case 4:return nextDir;
 case 5:return stepAge;case 6:return steps;case 7:return mirror;case 8:return normal;case 9:return orient;
 case 10:return hx;case 11:return hy;case 12:return lastX;case 13:return lastY;case 14:return collected;case 15:return len;
 case 16:return collected<c->total?c->stars[collected]:-1;case 17:return c->total;case 18:return c->need;case 19:return c->budget;
 case 20:return c->speed;case 21:return c->obs;case 22:return score;case 23:return reason;case 24:return st;case 25:return shortGame;case 26:return host;case 27:return guide;
 default:if(i>=32&&i<32+MAX_BODY)return i-32<len?body[i-32]:-1;if(i>=64&&i<72)return i-64<c->obs?c->blocks[i-64]:-1;return -1;
 }
}
