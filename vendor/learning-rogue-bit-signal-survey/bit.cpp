// Learning Rogue original educational game; no upstream code or assets used.
#ifdef __wasm__
extern "C" void* memset(void* raw,int c,unsigned n){auto* p=(volatile unsigned char*)raw;while(n--)*p++=(unsigned char)c;return raw;}
#endif
using i32=int;
enum {LEFT=1,RIGHT=2,UP=4,DOWN=8,READ=16,HINT=32};
enum {AND=0,OR=1,XOR=2,LSH=3,RSH=4};
struct Puzzle {i32 op,a,b;};
// Independently authored mathematical exercises. None is an upstream level.
constexpr Puzzle trial[8]={{AND,29,21},{OR,8,6},{XOR,25,7},{LSH,3,1},{RSH,26,2},{AND,26,13},{OR,10,20},{XOR,11,22}};
constexpr Puzzle lessons[8][2]={
 {{AND,23,14},{AND,17,9}},
 {{OR,16,6},{OR,9,18}},
 {{XOR,19,10},{XOR,6,15}},
 {{LSH,5,1},{LSH,7,2}},
 {{RSH,27,1},{RSH,21,3}},
 {{AND,9,18},{OR,14,17}},
 {{LSH,11,5},{RSH,29,6}},
 {{XOR,31,8},{LSH,13,2}}
};
struct State {i32 mode,stage,seed,phase,reason,age,round,pos,answer,lane,energy,score,reads,misses,used,cue,hint,wrong;};
static State s;
static i32 clamp(i32 v,i32 hi){return v<0?0:v>hi?hi:v;}
static i32 total(){return s.mode==0?1:2;}
static Puzzle puzzle(){return s.mode==0?trial[s.stage]:lessons[s.stage][clamp(s.round,1)];}
static i32 eval(Puzzle p){
 switch(p.op){case AND:return p.a&p.b;case OR:return p.a|p.b;case XOR:return p.a^p.b;
 case LSH:return p.b>=5?0:(p.a<<p.b)&31;case RSH:return p.b>=5?0:p.a>>p.b;default:return 0;}
}
static i32 period(){return s.mode==0?58+(s.stage%3)*2:64-s.stage*2;}
static i32 cycle(){return s.age/period();}
static i32 x(){return 8+((s.age%period())*112)/period();}
static i32 top(){return (cycle()+s.stage+s.round)&1;}
static i32 window(){return x()>=76&&x()<=94;}
static i32 available(){return window()&&cycle()!=s.used;}
extern "C" {
void bit_begin(i32 mode,i32 stage,i32 seed){
 s={};s.mode=mode?1:0;s.seed=seed;
 s.stage=s.mode?clamp(stage,7):(i32)((unsigned)seed%8u);
 s.energy=3;s.used=-1;s.wrong=-1;
}
i32 bit_step(i32 key){
 if(s.phase)return 0;
 if(s.age<1000000000)++s.age;
 if(key&UP)s.lane=0;else if(key&DOWN)s.lane=1;
 else if(key&LEFT)s.lane=0;else if(key&RIGHT)s.lane=1;
 if(key&HINT)s.hint^=1;
 if(!(key&READ))return 0;
 // A sample can be read only where the moving tag overlaps the reader.
 if(window()&&s.used==cycle()){s.cue=5;return 0;}
 if(!available()){
  ++s.misses;--s.energy;s.cue=2;
  if(!s.energy){s.phase=2;s.reason=2;}
  return -1;
 }
 s.used=cycle();
 const i32 bit=top()^s.lane, expected=(eval(puzzle())>>s.pos)&1;
 s.answer|=bit<<s.pos;
 if(bit!=expected){
  s.wrong=bit;s.cue=3;s.phase=2;s.reason=1;return -1;
 }
 ++s.pos;++s.reads;s.score+=10;s.cue=1;
 if(s.pos==5){
  if(s.round+1==total()){s.phase=1;return 2;}
  ++s.round;s.pos=0;s.answer=0;s.cue=4;
 }
 return 1;
}
void bit_end(){if(!s.phase){s.phase=3;s.reason=3;}}
i32 bit_restore(i32 round,i32 pos,i32 answer,i32 lane,i32 energy,i32 age,i32 used,i32 hint){
 // Restore only valid checkpoint facts, not arbitrary terminal outcomes or score.
 if(s.mode!=1||s.phase||round<0||round>=2||pos<0||pos>=5||lane<0||lane>1||
 energy<1||energy>3||age<0||age>1000000000||used< -1||used>age/period()||hint<0||hint>1)return 0;
 const i32 mask=(1<<pos)-1, correct=eval(lessons[s.stage][round])&mask;
 if(answer!=correct||(round*5+pos>0&&used<0))return 0;
 s.round=round;s.pos=pos;s.answer=answer;s.lane=lane;s.energy=energy;s.age=age;s.used=used;
 s.hint=hint;s.reads=round*5+pos;s.score=s.reads*10;s.misses=3-energy;s.cue=0;return 1;
}
i32 bit_get(i32 k){
 const Puzzle p=puzzle();
 switch(k){
 case 0:return s.mode;case 1:return s.stage;case 2:return s.seed;case 3:return s.phase;case 4:return s.reason;
 case 5:return s.age;case 6:return s.round;case 7:return p.op;case 8:return p.a;case 9:return p.b;case 10:return eval(p);
 case 11:return s.pos;case 12:return s.answer;case 13:return s.lane;case 14:return s.energy;case 15:return s.score;
 case 16:return s.reads;case 17:return s.misses;case 18:return cycle();case 19:return x();
 case 20:return top();case 21:return top()^1;case 22:return available();case 23:return s.used;case 24:return s.cue;
 case 25:return s.hint;case 26:return total();case 27:return s.wrong;case 28:return period();case 29:return window();
 default:return -1;
 }
}
}
