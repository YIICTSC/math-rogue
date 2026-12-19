// Freestanding browser adapter for the exact MIT Rooftop Rescue game classes.
using int8_t=signed char;
using uint8_t=unsigned char;
using int16_t=short;
using uint16_t=unsigned short;
using uint32_t=unsigned int;
using size_t=__SIZE_TYPE__;

template<typename A,typename B> constexpr auto min(A a,B b){return a<b?a:b;}
template<typename A,typename B> constexpr auto max(A a,B b){return a>b?a:b;}
static constexpr double abs(double x){return x<0?-x:x;}
static constexpr double fabs(double x){return abs(x);}
static double round(double x){return x<0?static_cast<int>(x-.5):static_cast<int>(x+.5);}
static float sqrt(float x){return __builtin_sqrtf(x);}

// Game-space trigonometry only. Import-free range reduction and a polynomial
// give enough precision to retain integer-pixel motion and animations.
static double sin(double x){
  constexpr double pi=3.14159265358979323846;
  const auto cycles=static_cast<int>(x/(2*pi)); x-=cycles*(2*pi);
  if(x>pi)x-=2*pi;else if(x<-pi)x+=2*pi;
  if(x>pi/2)x=pi-x;else if(x<-pi/2)x=-pi-x;
  const double p=x*x;
  return x*(1+p*(-1.0/6+p*(1.0/120+p*(-1.0/5040+p*(1.0/362880+p*(-1.0/39916800+p/6227020800.0))))));
}
static double cos(double x){return sin(x+1.57079632679489661923);}

static uint32_t randomState=1;
static void seedRandom(uint32_t seed){randomState=seed%2147483647u;if(!randomState)randomState=1;}
static int rand(){
 randomState=static_cast<uint32_t>((static_cast<unsigned long long>(randomState)*16807ull)%2147483647u);
 return randomState&32767u;
}

#include "../rooftop-rescue/classes.h"

enum : uint8_t { UP_BUTTON=1,LEFT_BUTTON=2,DOWN_BUTTON=4,RIGHT_BUTTON=8,A_BUTTON=16,B_BUTTON=32 };
static uint8_t currentMask=0,lastMask=0,audioCue=0;
// Value-initialize the global so freestanding WASM exports need no dynamic C++ constructor.
static constinit Game game{};
static constexpr int sfx_noroom=1;
static struct DeviceInput {bool pressed(uint8_t mask) const{return (currentMask&mask)!=0;}} ardu;
static struct CueSink {void tones(int cue){audioCue=cue;}} sound;
#include "../rooftop-rescue/handle-input.inc"

static uint32_t nextSeed=1,frame=0;
static uint16_t scene=0;
static uint8_t event=0;
static bool finished=false;
static void title(){
 game.buildings.init();
 game.setState(Game::TITLE);
 scene=0;
}
extern "C" void rr_boot(uint32_t seed,int best){
 nextSeed=seed;seedRandom(seed);frame=0;
 currentMask=lastMask=event=audioCue=0;
 finished=false;
 game.hiscore=static_cast<uint16_t>(best<0?0:best>65535?65535:best);
 game.score=0;
 game.buildings.next_free=0;
 // Exact gameplay anchors from setup() and the numeric frame dimensions.
 // No bitmap bytes or drawing code is compiled.
 game.buildings.add(7,44);game.buildings.add(29,52);game.buildings.add(52,40);
 game.buildings.add(75,49);game.buildings.add(105,28);
 game.chopper.active=false;game.chopper.rope.init();game.ufo.active=false;
 game.dudes.init();title();
}
extern "C" void rr_start(){
 if(game.state!=Game::TITLE)return;
 finished=false;
 game.setState(Game::FOREPLAY);
 scene=0;
}
extern "C" void rr_end(){
 if(game.state==Game::PLAYING){
   game.setState(Game::GAMEOVER);
   finished=true;
   if(game.score>game.hiscore)game.hiscore=game.score;
 }
}
extern "C" void rr_tick(int mask){
 currentMask=static_cast<uint8_t>(mask)&63;
 const uint8_t fresh=currentMask&~lastMask;
 lastMask=currentMask;frame++;event=audioCue=0;
 if(game.state==Game::TITLE){if(fresh&A_BUTTON)rr_start();return;}
 if(game.state==Game::FOREPLAY){
    if(scene++>60){
       // The original seeds from potentially user-dependent hardware frame
       // timing. The host supplies that setup entropy or a fixed trial seed.
       seedRandom(nextSeed);
       game.setState(Game::PLAYING);
       game.chopper.moveTo(game.stops[game.chopper.current_stop]);
       game.chopper.timeout=90;
    }
    return;
 }
 if(game.state<=Game::PLAYING&&(!game.chopper.rope.moving||game.chopper.timeout==0))handleInput();
 event=static_cast<uint8_t>(game.update());
 if(game.state>=Game::GAMEOVER_WAIT||game.chopper.exploding){
    finished=true;
    if(game.score>game.hiscore)game.hiscore=game.score;
 }
 if(event==Game::END_GAME){nextSeed=static_cast<uint32_t>(rand()+1);title();}
}
extern "C" int rr_read(int i){
 if(i>=32&&i<62){
   const int rel=i-32;const auto &b=game.buildings.items[rel/6];
   switch(rel%6){case 0:return b.x;case 1:return b.y;case 2:return b.offset_y;case 3:return b.state;case 4:return b.fire_counter;default:return b.dude_count;}
 }
 if(i>=64&&i<144){
   const int rel=i-64;const auto &d=game.dudes.items[rel/5];
   if(!d.active)return 0;
   switch(rel%5){case 0:return d.active;case 1:return d.global_x+d.local_x;case 2:return d.global_y;
      case 3:return d.state;default:return d.building?d.building-game.buildings.items:0;}
 }
 const auto &c=game.chopper;
 switch(i){
 case 0:return game.state;case 1:return game.score;case 2:return game.hiscore;case 3:return game.level;
 case 4:return frame;case 5:return c.x;case 6:return c.y;case 7:return c.target_x;case 8:return c.current_stop;
 case 9:return c.moving;case 10:return c.active;case 11:return c.exploding;case 12:return c.rope.x;case 13:return c.rope.y;
 case 14:return static_cast<int>(c.rope.length*2);case 15:return static_cast<int>(c.rope.target_length*2);
 case 16:return c.rope.moving;case 17:return c.rope.occupied;case 18:return c.dudes_onboard;case 19:return c.timeout;
 case 20:return game.ufo.active;case 21:return game.ufo.x;case 22:return game.ufo.y;case 23:return event;
 case 24:return scene;case 25:return game.newdude_timer;case 26:return game.gameover_counter;
 case 27:return audioCue;case 28:return finished;case 29:return game.dude_grabbed;case 30:return c.counter;
 default:return 0;
 }
}
