// Original Echo Dial Receiver simulation. No upstream expression, graphics or assets.
namespace {
struct Channel {int hz,seed,offset,source,wave;};
constexpr Channel stations[9][5]={
 {{6,5,25,8,0},{8,4,67,23,1},{5,7,18,56,2},{9,5,35,3,0},{7,8,71,42,1}},
 {{7,6,37,6,1},{6,8,78,28,2},{9,5,45,45,0},{5,3,22,67,1},{8,6,64,11,2}},
 {{8,6,23,8,2},{5,7,70,24,0},{7,5,38,36,1},{6,5,80,59,2},{10,7,31,75,1}},
 {{9,7,28,16,2},{6,7,71,31,1},{8,5,35,42,0},{5,3,64,65,2},{7,6,24,76,0}},
 {{5,6,43,19,0},{8,5,68,75,1},{7,9,28,47,2},{9,4,75,31,2},{6,3,20,12,1}},
 {{8,6,50,15,1},{7,5,23,39,0},{10,8,37,42,2},{6,9,78,21,1},{5,4,28,65,0}},
 {{6,5,27,20,2},{9,7,73,39,0},{7,8,47,59,1},{5,8,20,77,2},{8,4,64,6,1}},
 {{9,5,22,8,0},{7,5,65,28,2},{6,5,49,36,1},{10,7,27,64,2},{8,6,68,83,0}},
 {{6,5,28,0,0},{8,6,57,17,1},{5,7,37,42,2}}
};
int stage,phase,ticks,freq,receiver,carrier,stock,progress,points,serial,event,limit,total,index,cycles,stable,noise,waitFor,dirWas,repeat;
constexpr int ab(int n){return n<0?-n:n;}
int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
const Channel& station(){return stations[stage][index];}
int drift(){return ((receiver-carrier+144)%96)-48;}
bool matched(){return freq==station().hz&&ab(drift())<=4;}
void tone(int k){event=k;++serial;}
void start(){
 index=progress<total?progress:total-1;const auto &s=station();
 freq=s.seed;carrier=s.source;receiver=(s.source+s.offset)%96;
 dirWas=repeat=cycles=stable=noise=0;
}
}
extern "C" void echo_begin(int level,int trial,int host){
 stage=trial?8:clamp(level,0,7);total=trial?3:5;limit=trial?(host?-1:360):780;
 phase=ticks=progress=points=serial=event=waitFor=0;stock=2;start();
}
extern "C" int echo_tick(int mask,int edge){
 if(phase)return phase;
 if(limit>=0&&ticks>=limit){phase=3;tone(6);return phase;}
 ++ticks;
 if(waitFor){if(!--waitFor)start();return phase;}
 const int dir=((mask&2)?1:0)-((mask&1)?1:0);
 if(dir!=dirWas||(edge&3))repeat=0;else if(dir)++repeat;
 dirWas=dir;
 if(dir&&repeat%8==0){freq=clamp(freq+dir*((mask&16)?1:3),2,12);tone(1);}
 const int adjust=(((mask&8)?1:0)-((mask&4)?1:0))*((mask&16)?1:8);
 const bool edgeSource=carrier+station().hz>=96;
 carrier=(carrier+station().hz)%96;
 receiver=(receiver+freq+adjust+96)%96;
 if(!(mask&32)){cycles=stable=noise=0;return phase;}
 if(!matched()){
  cycles=stable=0;
  if(++noise>=34){noise=0;stock--;tone(2);if(!stock)phase=2;}
  return phase;
 }
 noise=0;
 ++stable;
 if(edgeSource){cycles++;tone(3);}
 // An isolated wrap or a one-frame match cannot be called reception.
 if(cycles<2||stable<16)return phase;
 progress++;points+=200+30*stock;cycles=2;tone(progress>=total?5:4);
 if(progress>=total)phase=1;
 else waitFor=10;
 return phase;
}
extern "C" int echo_get(int k){
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return ticks;case 3:return freq;case 4:return station().hz;
 case 5:return progress;case 6:return receiver;case 7:return stock;case 8:return points;case 9:return serial;case 10:return event;
 case 11:return limit<0?-1:limit-ticks;case 12:return carrier;case 13:return drift();case 14:return matched();
 case 15:return cycles;case 16:return waitFor;case 17:return total;case 18:return stable;case 19:return noise;
 case 20:return index;case 21:return station().wave;
 default:return 0;
 }
}
