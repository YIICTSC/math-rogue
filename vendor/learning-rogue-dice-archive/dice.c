/* Original numbered-cube archive puzzle. No upstream game data or code. */
#if defined(__wasm__)
/* Freestanding compiler may lower zero-initialization to this intrinsic. */
void *memset(void *p,int value,__SIZE_TYPE__ n){volatile unsigned char *d=(volatile unsigned char*)p;for(__SIZE_TYPE__ i=0;i<n;i++)d[i]=(unsigned char)value;return p;}
#endif
#define R 5
#define N 8
static const int boards[8][R][N]={
 {{6,5,12,0,0,0,0,0},{4,3,2,0,0,0,0,0},{1,11,10,0,0,0,0,0},{9,8,7,0,0,0,0,0},{0,0,0,0,0,0,0,0}},
 {{6,5,12,0,0,0,0,0},{4,3,2,0,0,0,0,0},{1,0,0,0,0,0,0,0},{11,10,9,0,0,0,0,0},{8,7,0,0,0,0,0,0}},
 {{6,5,4,11,0,0,0,0},{12,10,0,0,0,0,0,0},{3,2,7,0,0,0,0,0},{1,0,0,0,0,0,0,0},{9,8,0,0,0,0,0,0}},
 {{12,11,4,0,0,0,0,0},{6,5,3,0,0,0,0,0},{10,9,8,0,0,0,0,0},{2,1,0,0,0,0,0,0},{7,0,0,0,0,0,0,0}},
 {{6,5,4,12,11,10,0,0},{3,2,1,0,0,0,0,0},{9,8,7,0,0,0,0,0},{0,0,0,0,0,0,0,0},{0,0,0,0,0,0,0,0}},
 {{6,5,12,11,0,0,0,0},{4,3,10,9,0,0,0,0},{2,1,8,7,0,0,0,0},{0,0,0,0,0,0,0,0},{0,0,0,0,0,0,0,0}},
 {{6,5,4,9,0,0,0,0},{12,11,10,3,0,0,0,0},{2,7,0,0,0,0,0,0},{1,0,0,0,0,0,0,0},{8,0,0,0,0,0,0,0}},
 {{2,10,12,0,0,0,0,0},{11,0,0,0,0,0,0,0},{4,5,1,0,0,0,0,0},{8,9,3,0,0,0,0,0},{6,7,0,0,0,0,0,0}}
};
static const int sizes[8][R]={
 {3,3,3,3,0},
 {3,3,1,3,2},
 {4,2,3,1,2},
 {3,3,3,2,1},
 {6,3,3,0,0},
 {4,4,4,0,0},
 {4,4,2,1,1},
 {3,1,3,3,2}
};
static const int limits[8]={14,16,18,20,22,24,24,30};
static int pile[R][N],size[R],mark[R],held[N];
static int temp_pile[R][N],temp_size[R],temp_mark[R],temp_ready[R],temp_moves,temp_mixed;
static int phase,ticks,level,trial,untimed,left,row,col,load,source,sourcepos,moves,limit,pickups,cancels,rejects,started,score,event,reason,mixed,from,to,lastcollapse,resumed,badarchive,badmismatch,badcapacity;
static int pop(int m){return (m&1)+((m>>1)&1);}
static int color(int v){return v>6;}
static int rank(int v){return (v-1)%6+1;}
static int fits(int first,int last){return color(first)==color(last)&&rank(last)==rank(first)+1;}
static int archives(void){int n=0;for(int i=0;i<R;i++)n+=pop(mark[i]);return n;}
static int active(void){int n=load;for(int i=0;i<R;i++)n+=size[i];return n;}
/* 0 valid; 1 sealed archive, 2 rank/class mismatch, 3 display capacity, 4 same shelf. */
static int why(int dest,int count,int head,int origin){
 if(dest==origin)return 4;
 if(size[dest]+pop(mark[dest])+count>N)return 3;
 if(!size[dest])return mark[dest]?1:0;
 return fits(head,pile[dest][size[dest]-1])?0:2;
}
static int legal(void){int n=0;
 if(load){for(int j=0;j<R;j++)if(!why(j,load,held[0],source))n++;return n;}
 for(int i=0;i<R;i++)for(int p=0;p<size[i];p++)for(int j=0;j<R;j++)if(!why(j,size[i]-p,pile[i][p],i))n++;
 return n;
}
static int complete_at(const int *a,int n,int p){if(p+6>n||rank(a[p])!=6)return 0;const int c=color(a[p]);for(int k=0;k<6;k++)if(color(a[p+k])!=c||rank(a[p+k])!=6-k)return 0;return 1<<c;}
static void collapse(int i){
 lastcollapse=0;
 for(int p=0;p+6<=size[i];p++){int bit=complete_at(pile[i],size[i],p);if(!bit)continue;
  mark[i]|=bit;lastcollapse|=bit;
  for(int k=p;k+6<size[i];k++)pile[i][k]=pile[i][k+6];
  size[i]-=6;for(int k=size[i];k<N;k++)pile[i][k]=0;p=-1;
 }
}
static void cursor(void){if(load)col=size[row];else if(!size[row])col=0;else if(col>=size[row])col=size[row]-1;if(col<0)col=0;}
void dice_begin(int stage,int shortmode,int no_deadline){
 level=(stage>=0&&stage<8)?stage:0;trial=shortmode!=0;untimed=no_deadline!=0;left=trial&&!untimed?375:-1;limit=limits[level];
 phase=ticks=row=col=load=moves=pickups=cancels=rejects=started=score=event=reason=mixed=lastcollapse=resumed=badarchive=badmismatch=badcapacity=0;
 source=sourcepos=from=to=-1;
 for(int i=0;i<R;i++){size[i]=sizes[level][i];mark[i]=0;temp_ready[i]=0;for(int k=0;k<N;k++)pile[i][k]=boards[level][i][k];}
 for(int k=0;k<N;k++)held[k]=0;
}
int dice_tick(int input){
 if(phase)return phase;
 event=0;ticks++;
 if(input&16){
  if(!load){if(size[row]){source=row;sourcepos=col;load=size[row]-col;for(int k=0;k<load;k++){held[k]=pile[row][col+k];pile[row][col+k]=0;}size[row]=col;pickups++;started=1;event=2;cursor();}}
  else{int fail=why(row,load,held[0],source);
   if(fail){rejects++;event=6;if(fail==1)badarchive++;else if(fail==2)badmismatch++;else if(fail==3)badcapacity++;}
   else{
    int out=0;for(int k=1;k<load;k++)if(!fits(held[k],held[k-1]))out=1;if(out)mixed++;
    from=source;to=row;for(int k=0;k<load;k++){pile[row][size[row]++]=held[k];held[k]=0;}
    load=0;source=sourcepos=-1;moves++;collapse(row);event=lastcollapse?4:3;col=size[row]-1;cursor();
    if(archives()==2){phase=1;score=1000-25*moves;if(score<100)score=100;return phase;}
    if(!legal()){phase=2;reason=1;return phase;}
    if(moves>=limit){phase=2;reason=2;return phase;}
   }
  }
 }else if(input&32){
  if(load){row=source;col=sourcepos;for(int k=0;k<load;k++){pile[row][size[row]++]=held[k];held[k]=0;}load=0;source=sourcepos=-1;cancels++;event=5;cursor();}
 }else if((input&12)==4||(input&12)==8){int old=row;row+=(input&4)?-1:1;if(row<0)row=0;if(row>=R)row=R-1;cursor();if(row!=old)event=1;}
 else if(!load&&((input&3)==1||(input&3)==2)){int old=col;col+=(input&1)?-1:1;cursor();if(col!=old)event=1;}
 if(left>=0){if(left>0)left--;if(!left){phase=3;reason=3;return phase;}}
 return 0;
}
/* Durable checkpoint input: only a committed, conserved, incomplete shelf state
   can be restored. The transient held prefix is intentionally not serialized. */
int dice_restore_begin(int m,int n){
 if(trial||m<1||m>=limit||n<0||n>m)return 0;
 temp_moves=m;temp_mixed=n;for(int i=0;i<R;i++)temp_ready[i]=0;return 1;
}
int dice_restore_row(int i,int mask,int len,int a,int b,int c,int d,int e,int f,int g,int h){
 if(i<0||i>=R||mask<0||mask>3||len<0||len>N||len+pop(mask)>N)return 0;
 const int q[N]={a,b,c,d,e,f,g,h};
 for(int k=0;k<N;k++)if((k<len&&(q[k]<1||q[k]>12))||(k>=len&&q[k]))return 0;
 temp_mark[i]=mask;temp_size[i]=len;temp_ready[i]=1;
 for(int k=0;k<N;k++)temp_pile[i][k]=q[k];return 1;
}
int dice_restore_finish(void){
 if(trial)return 0;int seen[13]={0};int ar=0;
 for(int i=0;i<R;i++){
  if(!temp_ready[i]||(ar&temp_mark[i]))return 0;ar|=temp_mark[i];
  for(int k=0;k<temp_size[i];k++){int v=temp_pile[i][k];if(++seen[v]!=1||complete_at(temp_pile[i],temp_size[i],k))return 0;}
 }
 if(ar==3)return 0;
 for(int v=1;v<=12;v++)if(seen[v]!=(!(ar&(1<<color(v)))))return 0;
 for(int i=0;i<R;i++){mark[i]=temp_mark[i];size[i]=temp_size[i];for(int k=0;k<N;k++)pile[i][k]=temp_pile[i][k];}
 if(!legal()){dice_begin(level,0,untimed);return 0;}
 moves=pickups=temp_moves;mixed=temp_mixed;started=1;row=col=0;cursor();resumed=1;return 1;
}
int dice_get(int i){
 if(i>=32&&i<37)return mark[i-32];if(i>=37&&i<42)return size[i-37];if(i>=42&&i<82)return pile[(i-42)/N][(i-42)%N];if(i>=82&&i<90)return held[i-82];
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;case 5:return left;case 6:return row;case 7:return col;case 8:return load;case 9:return source;case 10:return sourcepos;case 11:return moves;case 12:return limit;case 13:return archives();case 14:return pickups;case 15:return cancels;case 16:return rejects;case 17:return started;case 18:return score;case 19:return event;case 20:return reason;case 21:return mixed;case 22:return from;case 23:return to;case 24:return legal();case 25:return active();case 26:return lastcollapse;case 27:return resumed;case 28:return badarchive;case 29:return badmismatch;case 30:return badcapacity;default:return 0;
 }
}
#ifndef __wasm__
#include <stdio.h>
int main(void){char line[300];while(fgets(line,sizeof line,stdin)){char op=0;int a=0,b=0,c=0;
 if(sscanf(line," %c",&op)!=1)continue;
 if(op=='B'){if(sscanf(line,"B %d %d %d",&a,&b,&c)!=3)return 2;dice_begin(a,b,c);}
 else if(op=='T'){if(sscanf(line,"T %d",&a)!=1)return 2;dice_tick(a);}
 else if(op=='S'){if(sscanf(line,"S %d %d",&a,&b)!=2||!dice_restore_begin(a,b))return 2;}
 else if(op=='R'){int q[N]={0};if(sscanf(line,"R %d %d %d %d %d %d %d %d %d %d %d",&a,&b,&c,&q[0],&q[1],&q[2],&q[3],&q[4],&q[5],&q[6],&q[7])!=11||!dice_restore_row(a,b,c,q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7]))return 2;}
 else if(op=='F'){if(!dice_restore_finish())return 2;}else return 2;
 for(int i=0;i<96;i++)printf("%s%d",i?" ":"",dice_get(i));puts("");
 }return 0;}
#endif
