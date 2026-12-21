// Original nonviolent light-pulse stage game. No upstream implementation.
struct Room {int start,lamps[3],count,baffles[10],period;};
static constexpr Room rooms[]={
 {31,{34,14,16},3,{12,13,35,37,48,-1,-1,-1,-1,-1},12},
 {12,{32,36,16},3,{14,15,23,24,43,44,45,-1,-1,-1},12},
 {21,{24,46,26},3,{13,32,33,35,16,47,-1,-1,-1,-1},11},
 {22,{6,36,38},3,{13,14,24,34,44,27,28,-1,-1,-1},11},
 {11,{15,45,33},3,{23,24,26,36,46,41,42,-1,-1,-1},10},
 {41,{14,34,37},3,{23,33,43,25,26,27,28,-1,-1,-1},10},
 {12,{15,41,23},3,{24,33,34,36,27,18,-1,-1,-1,-1},9},
 {21,{45,5,38},3,{12,13,14,22,23,24,26,27,-1,-1},8},
 {31,{35,15,-1},2,{23,24,26,27,12,13,16,-1,-1,-1},13},
};
static int room,clock,cell,dir,offset,progress,attempts,phase,live,serial,event,points,external,tailA,tailB;
static int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
static void cue(int e){event=e;++serial;}
static void atSource(int loss){
 live=offset=progress=0;cell=rooms[room].start;dir=2;tailA=tailB=-1;cue(loss);
 if(--attempts==0)phase=2;
}
extern "C" void wire_begin(int stage,int trial,int host){
 room=trial?8:clamp(stage,0,7);external=trial&&host;clock=offset=progress=phase=live=serial=event=points=0;
 cell=rooms[room].start;dir=2;attempts=3;tailA=tailB=-1;
}
extern "C" int wire_tick(unsigned,unsigned press){
 if(phase)return phase;
 const Room& r=rooms[room];const int limit=room==8?360:810;
 if(!external&&clock>=limit){phase=3;cue(6);return phase;}
 ++clock;
 const unsigned d=press&15;
 if(d==1||d==2||d==4||d==8){
  if((int)d!=dir){dir=d;if(live)cue(1);}
 }
 if(live&&(press&32)){atSource(4);return phase;}
 if(!live){if(!(press&16))return 0;live=1;cue(2);}
 if(++offset<r.period)return 0;
 offset=0;
 const int x=cell%10+(dir==2)-(dir==1),y=cell/10+(dir==8)-(dir==4);
 if(x<0||x>=10||y<0||y>=5){atSource(5);return phase;}
 const int next=y*10+x;
 for(int i=0;i<10;++i)if(r.baffles[i]==next){atSource(5);return phase;}
 tailB=tailA;tailA=cell;cell=next;
 if(r.lamps[progress]==cell){
  ++progress;cue(3);
  if(progress==r.count){phase=1;points=100+40*attempts+clamp((limit-clock)/5,0,200);cue(7);}
 }
 return phase;
}
extern "C" int wire_get(int id){
 const Room& r=rooms[room];
 switch(id){
 case 0:return phase;case 1:return room;case 2:return clock;case 3:return cell;case 4:return dir;case 5:return live;
 case 6:return offset;case 7:return progress;case 8:return points;case 9:return serial;case 10:return event;
 case 11:return external?-1:clamp((room==8?360:810)-clock,0,810);case 12:return r.count;
 case 13:return attempts;case 14:return r.period;case 15:return r.start;case 16:return tailA;case 17:return tailB;
 default:if(id>=18&&id<=20)return r.lamps[id-18];if(id>=21&&id<=30)return r.baffles[id-21];return -1;
 }
}
