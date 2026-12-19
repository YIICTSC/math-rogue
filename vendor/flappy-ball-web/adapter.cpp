// Browser/native adapter for the pinned BSD-3-Clause FlappyBall source.
using byte = unsigned char;
using boolean = bool;
constexpr int WIDTH=128, HEIGHT=64;
constexpr byte UP_BUTTON=1, DOWN_BUTTON=2, LEFT_BUTTON=4, RIGHT_BUTTON=8, A_BUTTON=16, B_BUTTON=32;
constexpr int NOTE_C1=0;
constexpr int point=1, intro=2;
static unsigned short frames;
static unsigned long rng;
static byte input, cue;
static bool muted;

// The AVR Arduino range overload reduces an avr-libc Park–Miller draw modulo
// the range. Implement the recurrence directly (no Arduino/libc imports).
static long random(long low, long high) {
  if (low>=high) return low;
  rng=static_cast<unsigned long>((static_cast<unsigned long long>(rng)*16807ull)%2147483647u);
  return low+static_cast<long>(rng % static_cast<unsigned long>(high-low));
}
struct ArduboyShim {
  byte buttonsState() const { return input; }
  bool everyXFrames(byte n) const { return frames%n==0; }
  void setCursor(int,int) const {}
  void print(unsigned int) const {}
} arduboy;

struct SoundShim {
  byte current=0; // protect the original "flap only if silent" gate
  bool playing() const { return current>0; }
  void noTone() { current=0; }
  void tones(int id) {
    if(muted)return;
    if(id==point){cue|=2;current=9;}
    else if(id==intro){cue|=8;current=30;}
  }
  // No original audio notes or arrays are reproduced. Signal an original
  // visual/audio presentation cue, preserving the source suppression window.
  void tone(int, int ms) {
    if(muted)return;
    cue|=1;current=static_cast<byte>((ms*30+999)/1000);
  }
} sound;

#include "../flappy-ball/FlappyBall-model.inc"

static void drawFloor(){}
static void drawInfo(){}
static void drawPipes(){}
static void drawFloaty(){
  // Source line 316–317, the model's visible wing animation state.
  ballFlapper--;
  if (ballFlapper < 0) { ballFlapper = BALL_RADIUS; }
}
static void tickOriginal(){
#include "../flappy-ball/FlappyBall-tick.inc"
}
static void retryOriginal(){
#include "../flappy-ball/FlappyBall-retry.inc"
  ballYprev=BALL_Y_START;
}

enum : byte { ALIVE, HIT, FALLING, WAIT_RETRY, RELEASE_RETRY };
static byte ending, waitFrames, soundRelease;

extern "C" void fb_boot(unsigned int seed, int silence){
  rng=seed%2147483647u; if(!rng) rng=1;
  input=cue=0;muted=silence!=0;sound.current=0;
  frames=0;
  gameHighScore=gameScore=0;
  gameScoreX=gameScoreY=0;ballFlapper=BALL_RADIUS;
  ending=ALIVE;waitFrames=0;soundRelease=0;
  retryOriginal();
  ballYi=BALL_Y_START;ballV=0;ballFrame=0;cue=0;sound.current=0;
}

extern "C" void fb_tick(int mask){
  input=static_cast<byte>(mask)&63; cue=0;
  if (sound.current) --sound.current;
  if (gameState==2) {
    // The licensed sketch uses delay() and busy-waits around the hit,
    // falling animation and retry. Yield one 30Hz host frame instead.
    if(ending==HIT){
      if(waitFrames){--waitFrames;return;}
      startFalling();ending=FALLING;
    }
    if(ending==FALLING){
      if(ballY+BALL_RADIUS<HEIGHT-1){
        moveFloaty();drawFloaty();++frames;return;
      }
      ending=WAIT_RETRY;waitFrames=30;
      return;
    }
    if(ending==WAIT_RETRY){
      if(waitFrames){--waitFrames;return;}
      if(jumpPressed())ending=RELEASE_RETRY;
      return;
    }
    if(ending==RELEASE_RETRY&&!input){
      retryOriginal();ending=ALIVE;
    }
    return;
  }
  // LEFT is the original sound toggle. Match its release requirement
  // without blocking the browser event loop or repeatedly toggling it.
  if(soundRelease){
    if(!input)soundRelease=0;
    return;
  }
  if(input&LEFT_BUTTON){
    muted=!muted;
    sound.noTone();
    if(!muted)cue|=16;
    soundRelease=1;
    return;
  }
  ++frames;
  tickOriginal();
  // The original Arduino AVR uses a 16-bit unsigned score.
  gameScore&=0xffffu;
  if(gameState==2){
    if(gameScore>gameHighScore)gameHighScore=gameScore;
    ending=HIT;waitFrames=3;if(!muted)cue|=4;
  }
}

extern "C" int fb_read(int i){
  if(i>=13&&i<=20){const int row=(i-13)&1, index=(i-13)/2;
    return pipes[row][index];}
  switch(i){
  case 0:return gameState;
  case 1:return ballY;
  case 2:return ballYprev;
  case 3:return ballV;
  case 4:return gameScore;
  case 5:return gameHighScore;
  case 6:return pipeGap;
  case 7:return static_cast<int>(pipeReduceCount);
  case 8:return ending;
  case 9:return BALL_X;
  case 10:return muted;
  case 11:return cue;
  case 12:return frames;
  case 21:return ballFlapper;
  case 22:return gameScoreRiser;
  case 23:return ballFrame;
  case 24:return gameScoreX;
  case 25:return gameScoreY;
  default:return 0;
  }
}
