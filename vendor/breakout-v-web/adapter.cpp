// Original host adapter. Includes the verbatim author rules; no board support.
using int8_t=__INT8_TYPE__;
using uint8_t=__UINT8_TYPE__;
using int16_t=__INT16_TYPE__;
using boolean=bool;
static constexpr int UP_BUTTON=1,DOWN_BUTTON=2,RIGHT_BUTTON=4,LEFT_BUTTON=8,A_BUTTON=16,B_BUTTON=32;
static constexpr int BLACK=0,WHITE=1,SCORE_X=0,SCORE_Y=0,LEFTBALLS_X=0,LEFTBALLS_Y=0;
// SFX events only. Original pitches, duration/melody and playback aren't used.
static constexpr int NOTE_A1=1,NOTE_C2=2,NOTE_G2=4,NOTE_C3=8,NOTE_G3=16;
static int min(int a,int b){return a<b?a:b;}
static int constrain(int a,int l,int h){return a<l?l:a>h?h:a;}
struct Device{
  int buttons=0,fps=30;
  boolean pressed(int b){return (buttons&b)!=0;}
  boolean notPressed(int b){return !pressed(b);}
  void setFrameRate(int n){fps=n;}
  boolean nextFrame(){return true;}
  void display(){}
};
static Device arduboy;
static int cues=0,waves=0;
static void ToneWithMute(unsigned,unsigned long);
static void print_score(int16_t,int16_t,int16_t){}
static void print_balls_left(int16_t,int16_t,int8_t){}
static void erase_game_over(){}
static void print_game_over(){}
static void BlocksDrawAll(){}
static void BlocksEraseOne(int8_t){}
static void BallDraw(const void*,uint8_t){}
static void RacketDraw(int16_t,uint8_t){}

namespace session {
#include "Breakout-v.safe.inc"
}
static void ToneWithMute(unsigned flag,unsigned long){if(session::sound_on)cues|=int(flag);}

extern "C" void bv_tick(int buttons) {
  using namespace session;
  const auto prior=gameStatus;
  const int bricksBefore=prior==GAME_ONGOING?BlocksLeft():0;
  arduboy.buttons=buttons&63;cues=0;
  loop();
  if(bricksBefore && !BlocksLeft())++waves;
  if(prior==GAME_OVER && gameStatus!=GAME_OVER)waves=0;
}
extern "C" int bv_read(int index) {
  using namespace session;
  switch(index){
  case 0:return gameStatus;
  case 1:return ball.x;
  case 2:return ball.y;
  case 3:return ball.vx;
  case 4:return ball.vy;
  case 5:return racket;
  case 6:return score;
  case 7:return balls;
  case 8:return arduboy.fps;
  case 9:return demo_mode;
  case 10:return sound_on;
  case 11:return waves;
  case 12:return cues;
  case 13:return BlocksLeft();
  default:return index>=14 && index<14+NBLOCKS ? exist[index-14] : 0;
  }
}
extern "C" void bv_boot() {
  // Boot is called once per new browser instance (not between continuous boards).
  using namespace session;
  arduboy.buttons=0;arduboy.fps=30;cues=0;waves=0;
  gameStatus=GAME_OVER;BallInit(&ball);score=0;balls=0;racket=(SCRNWIDTH-RACKETSIZE)>>1;
  demo_mode=false;sound_on=true;
  for(int i=0;i<NBLOCKS+1;i++)exist[i]=false;
}
