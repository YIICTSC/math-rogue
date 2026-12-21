// Original schoolyard marble puzzle. No upstream code or data.
namespace {
enum { Left=1,Right=2,Up=4,Down=8,A=16,B=32,Stride=6 };
struct Room {const char* pattern;int entry,limit,count,goal[3];};
constexpr Room rooms[]={
 {"...s.....l.r...r...l.....r.....l.l.",3,3,2,{4,2}},
 {"..s.....l..l.....r.....l.r.......l.",2,4,2,{4,1}},
 {"....t....l..r....l....r...r...l.r..",4,4,2,{1,5}},
 {"..s.t.....r.r......l...l.r.......l.",2,5,3,{4,1,6}},
 {".t.s............l...l......l...l...",3,5,3,{4,2,0}},
 {"...t.s...l..r..l...l....r........r.",3,5,3,{0,4,6}},
 {"....s....t.....l.r....r...l.....r..",2,5,3,{0,2,5}},
 {".........s.t.....l.r......l...r....",4,5,3,{3,4,1}},
 {"...s.....t.....l..t.......r.....l..",3,4,3,{6,3,0}},
};
const Room* spec;
int phase,room,ticks,entry,row,col,balls,placed,score,evt,serial,ground,fallX,lastX,fallY,sub,via,strikes,held,turns;
bool flying;
char peg[35];
void sound(int e){evt=e;++serial;}
int clamp(int x){return x<0?0:x>6?6:x;}
int falling(){
 if(++sub<Stride)return 0;
 sub=0;
 if(++fallY<5){
  lastX=fallX;
  char& p=peg[fallY*7+fallX];const char type=p;
  if(type=='s'||type=='t'){p='c';++via;sound(3);}
  else if(type=='c'){++via;sound(4);}
  else if(type=='l'||type=='r')sound(2);
  fallX=clamp(fallX+(type=='s'||type=='l'?-1:type=='t'||type=='r'?1:0));
  return 0;
 }
 flying=false;ground=fallX;
 if(ground==spec->goal[placed]&&via){
  ++placed;sound(5);
  if(placed==spec->count){phase=1;score=108+27*placed+8*balls-6*strikes;sound(7);return 1;}
 }else{++strikes;sound(6);}
 if(!balls){phase=3;sound(9);return 2;}
 return 0;
}
}
extern "C" void marble_begin(int level,int trial,int host){
 room=trial?-1:(level>=0&&level<8?level:0);spec=&rooms[room+1];
 phase=placed=evt=serial=score=sub=via=strikes=held=turns=0;
 row=ground=fallY=-1;entry=col=fallX=lastX=spec->entry;
 flying=false;balls=spec->limit;ticks=trial?(host?-1:300):3600;
 for(int i=0;i<35;++i)peg[i]=spec->pattern[i];
}
extern "C" int marble_tick(int raw){
 if(!spec||phase)return 0;
 if(ticks>0&&!--ticks){phase=3;sound(9);return 2;}
 const int bits=raw&63;const bool pulse=raw&128;
 const int k=pulse?bits:bits&~held;held=pulse?0:bits;
 if(flying)return falling();
 if(k&A){
  --balls;flying=true;ground=fallY=-1;fallX=lastX=entry;sub=via=0;sound(1);return 0;
 }
 if(k&B){
  if(row>=0){
   char& p=peg[row*7+col];
   if(p=='s'||p=='t'){p=p=='s'?'t':'s';++turns;sound(8);}
   else if(p=='c')sound(4);
  }
  return 0;
 }
 if(k&Up){
  if(row>=0)--row;
  if(row<0)col=entry;
 }else if(k&Down){
  if(row<4)++row;
 }else if(k&Left){
  col=clamp(col-1);if(row<0)entry=col;
 }else if(k&Right){
  col=clamp(col+1);if(row<0)entry=col;
 }
 return 0;
}
extern "C" int marble_get(int n){
 if(!spec)return 0;
 switch(n){
 case 0:return phase;case 1:return room;case 2:return entry;case 3:return placed;case 4:return ticks;case 5:return balls;
 case 6:return evt;case 7:return serial;case 8:return score;case 9:return row;case 10:return col;case 11:return flying;case 12:return ground;
 case 13:return fallX;case 14:return fallY;case 15:return sub;case 16:return via;case 17:return strikes;case 18:return turns;
 case 19:return spec->count;case 20:return lastX;
 default:
  if(n>=24&&n<59){
   const char p=peg[n-24];return p=='l'?1:p=='r'?2:p=='s'?3:p=='t'?4:p=='c'?5:0;
  }
  if(n>=64&&n<67)return n-64<spec->count?spec->goal[n-64]:-1;
  return 0;
 }
}
