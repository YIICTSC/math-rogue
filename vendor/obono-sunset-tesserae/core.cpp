// Original six-by-six connected group puzzle. No upstream source is compiled.
namespace {
constexpr int W=6,N=36,ROOMS=8;
constexpr char chart[ROOMS+1][N+1]={
 "000000000000000000200000131000132000",
 "000000000000300000312000113000212000",
 "000000000000001000113200333200211100",
 "000000003100412200433200133200413300",
 "000000040240243210231210113220312210",
 "000000413140434420331410323420223130",
 "001400432224333222431434431442333243",
 "000020324423422422241431144313111111",
 "000000000000000000000000220000112000"
};
int a[N],prior[N],group[N],out[N],room,cursor,priorCursor,lifted,ticks,phase,move,priorMove,score,event,serial;
bool undoable,trial;
int flood(int start,int* visited){
 for(int i=0;i<N;i++)visited[i]=0;
 if(!a[start])return 0;
 int queue[N],len=1;
 queue[0]=start;visited[start]=1;
 for(int i=0;i<len;i++){
  int p=queue[i],x=p%W,y=p/W;
  int step[4]={x?p-1:-1,x<W-1?p+1:-1,y?p-W:-1,y<W-1?p+W:-1};
  for(int q:step)if(q>=0&&!visited[q]&&a[q]==a[start]){visited[q]=1;queue[len++]=q;}
 }
 return len;
}
void inspect(){lifted=flood(cursor,group);}
bool canPlay(){
 for(int y=0;y<W;y++)for(int x=0;x<W;x++){
  int n=y*W+x,c=a[n];
  if(c&&((x<W-1&&a[n+1]==c)||(y<W-1&&a[n+W]==c)))return true;
 }
 return false;
}
int occupied(){int n=0;for(int c:a)n+=c!=0;return n;}
void cue(int k){event=k;++serial;}
void pack(){
 for(int i=0;i<N;i++)out[i]=0;
 int dx=0;
 for(int x=0;x<W;x++){
  int yDst=W-1;
  for(int y=W-1;y>=0;y--)if(a[y*W+x])out[yDst--*W+dx]=a[y*W+x];
  if(yDst!=W-1)dx++;
 }
 for(int i=0;i<N;i++)a[i]=out[i];
}
}
extern "C" {
void sunset_begin(int level,int shortMode,int external){
 room=level>=0&&level<ROOMS?level:0;trial=shortMode!=0;
 const char* layout=chart[trial?ROOMS:room];
 for(int i=0;i<N;i++)a[i]=layout[i]-'0';
 cursor=0;for(int i=0;i<N;i++)if(a[i]){cursor=i;break;}
 undoable=false;phase=move=score=event=serial=0;
 ticks=trial?(external?-1:300):2700;inspect();
}
int sunset_tick(int k){
 if(phase==1||phase==3)return 0;
 if(ticks>0&&!--ticks){phase=3;cue(5);return -1;}
 if(k&32){
  if(undoable){for(int i=0;i<N;i++)a[i]=prior[i];cursor=priorCursor;move=priorMove;undoable=false;phase=0;inspect();cue(4);}
  return 0;
 }
 if(phase==2)return 0;
 int x=cursor%W,y=cursor/W;
 if(k&1){if(x)cursor--;}
 else if(k&2){if(x<W-1)cursor++;}
 else if(k&4){if(y)cursor-=W;}
 else if(k&8){if(y<W-1)cursor+=W;}
 else if(k&16){
  if(lifted<2){cue(2);return 0;}
  for(int i=0;i<N;i++)prior[i]=a[i];priorCursor=cursor;priorMove=move;undoable=true;
  for(int i=0;i<N;i++)if(group[i])a[i]=0;
  ++move;pack();inspect();
  if(!occupied()){phase=1;score=(trial?140:180+room*25)-move*9;cue(3);return 1;}
  if(!canPlay()){phase=2;cue(6);return 0;}
  cue(1);return 0;
 }
 if(k&15)inspect();
 return 0;
}
int sunset_get(int i){
 switch(i){
  case 0:return phase;case 1:return room;case 2:return cursor;case 3:return lifted;case 4:return ticks;
  case 5:return occupied();case 6:return event;case 7:return serial;case 8:return score;case 9:return move;case 10:return undoable;
  default:
   if(i>=16&&i<52)return a[i-16];
   if(i>=64&&i<100)return group[i-64];
   return 0;
 }
}
}
