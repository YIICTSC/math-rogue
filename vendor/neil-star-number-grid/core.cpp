// Original 4x4 Star Number Grid kernel. Upstream rules are reference only.
namespace {
constexpr int W=4, N=16, ROOMS=8;
constexpr char boards[ROOMS+1][N+1]={
 "4230314220141023",
 "4310124324300120",
 "4320123000133140",
 "2031300403120240",
 "0034030130002413",
 "4003000134020034",
 "1240000024300100",
 "0100300000301024",
 "1200341221434321"
};
int board[N],cell,room,shortGame,externalClock,remaining,pencil,phase,filled,warnings,score,event,serial,clash;
const char* clues;
int rect(int i){return (i>>3)*2+((i%W)>>1);}
int conflicts(int v){
 if(!v)return 0;
 int mask=0;
 for(int i=0;i<N;i++)if(i!=cell&&board[i]==v&&(i/W==cell/W||i%W==cell%W||rect(i)==rect(cell)))mask|=1<<i;
 return mask;
}
void emit(int e){event=e;serial++;}
}
extern "C" {
void grid_begin(int level,int mode,int hostClock){
 room=level>=0&&level<ROOMS?level:0;shortGame=mode!=0;externalClock=shortGame&&hostClock!=0;
 clues=boards[shortGame?ROOMS:room];filled=0;cell=0;
 for(int i=0;i<N;i++){board[i]=clues[i]-'0';filled+=board[i]!=0;}
 for(int i=0;i<N;i++)if(!board[i]){cell=i;break;}
 remaining=externalClock?-1:shortGame?300:2700;
 phase=event=serial=warnings=score=clash=0;pencil=1;
}
int grid_tick(int k){
 if(phase)return 0;
 if(remaining>0&&!--remaining){phase=3;emit(5);return -1;}
 int x=cell%W,y=cell/W;
 if(k&1){if(x)cell--;}
 else if(k&2){if(x<W-1)cell++;}
 else if(k&4){if(y)cell-=W;}
 else if(k&8){if(y<W-1)cell+=W;}
 else if(k&16){pencil=(pencil+1)%5;clash=0;return 0;}
 else if(k&32){
  if(clues[cell]!='0'){emit(6);return 0;}
  if(pencil==board[cell]){clash=0;return 0;}
  clash=conflicts(pencil);
  if(clash){warnings++;emit(2);return 0;}
  filled+=(pencil!=0)-(board[cell]!=0);
  board[cell]=pencil;
  if(filled==N){
   phase=1;score=100+(shortGame?0:room*20)-(warnings<10?warnings:10)*5;emit(3);return 1;
  }
  emit(pencil?1:4);return 0;
 }
 if(k&15)clash=0;
 return 0;
}
int grid_get(int i){
 switch(i){
  case 0:return phase;case 1:return room;case 2:return cell;case 3:return pencil;case 4:return remaining;
  case 5:return N-filled;case 6:return event;case 7:return serial;case 8:return score;case 9:return warnings;
  case 10:return clash;case 11:return conflicts(pencil);
  default:
   if(i>=16&&i<32)return board[i-16];
   if(i>=32&&i<48)return clues[i-32]!='0';
   return 0;
 }
}
}
