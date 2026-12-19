// Exact BSD Pawn Path rules plus a freestanding host and new campaign board data.
using uint8_t = unsigned char;
using uint32_t = unsigned int;
using size_t = __SIZE_TYPE__;
#define MAX_LEVEL 999
#define MAX_CHALLENGE_LEVEL 21
#define MAX_ADVANCE_LEVEL 15
#define MAX_LIFE 8
#define MAX_SCORE 9999
#define LIFE_INVINCIBILITY_FRAMES 10
#define CHANGE_FRAMES 20
#define CHALLENGE_MAP_X 13
#define CHALLENGE_MAP_Y 6
#define SQUARE_AMOUNT_WEIGHT 16
#define SQUARE_AMOUNT_HEIGHT 10
enum : uint8_t { UP_BUTTON=1, LEFT_BUTTON=2, DOWN_BUTTON=4, RIGHT_BUTTON=8 };

static uint32_t rng=1;
static uint8_t justKeys=0, cue=0;
// Source expects AVR's rand() interval; portable deterministic seed injection.
static int rand() {
  rng=static_cast<uint32_t>((static_cast<unsigned long long>(rng)*16807ull)%2147483647u);
  return static_cast<int>(rng&32767u);
}
template<typename A,typename B> constexpr auto min(A a,B b){return a<b?a:b;}
template<typename A,typename B> constexpr auto max(A a,B b){return a>b?a:b;}
struct Arduboy2Base {
 static bool justPressed(uint8_t k){return (justKeys&k)!=0;}
};
struct Utils {
 uint8_t mode;
 void koBeep(){cue|=1;} void okBeep(){cue|=2;}
 void fastBeep(){cue|=4;} void boundBeep(){cue|=8;} void levelUpBeep(){cue|=16;}
};

#include "../pawn-path/Stats-native-head.inc"
#include "../pawn-path/Stats-native-tick.inc"
};

#include "courses.inc"

class Dungeon {
public:
 size_t level=0;
 uint8_t map[SQUARE_AMOUNT_WEIGHT][SQUARE_AMOUNT_HEIGHT]{};
 uint8_t playerXPosition=0,playerYPosition=0,switchOffAmount=0,movementOrientation=0;
 bool hasMove=false;
 bool canContinue(){return switchOffAmount==0;}
 bool hasMoved(){return hasMove;}
 void reset(Stats *stats,uint8_t mode);
#include "../pawn-path/Dungeon-native.inc"
};
#include "../pawn-path/Actions-native.inc"

static constexpr int stageLimit(uint8_t mode){return mode==1?MAX_CHALLENGE_LEVEL:mode==2?MAX_ADVANCE_LEVEL:MAX_LEVEL;}
static uint32_t fallCount=0, enteredCount=0;
static uint8_t originalGen=0;

void Dungeon::reset(Stats *stats,uint8_t mode){
  if(level>=static_cast<size_t>(stageLimit(mode)))return;
  hasMove=false;
  if(mode==0){
    // A bounded loop replaces the sketch's recursive retries for <3 switches.
    // Each attempt calls exactly the licensed generation routines in order.
    for(int attempt=0;attempt<128;attempt++){
      clearMap();
      restorePlayerPosition();
      map[playerXPosition][playerYPosition]=3;
      walkerCircle();
      unfairMap(stats);
      unblockPathMap();
      fragilePathMap();
      if(switchOffAmount>=3){originalGen=1;return;}
    }
  }
  originalGen=0;clearMap();switchOffAmount=0;
  const auto &board=mode==1?classic[level]:mode==2?advance[level]:advance[0];
  for(uint8_t x=0;x<CHALLENGE_MAP_X;x++)for(uint8_t y=0;y<CHALLENGE_MAP_Y;y++){
    const char cell=board[y][x];
    switch(cell){
    case ' ':break;
    case 's':playerXPosition=x+2;playerYPosition=y+1;map[x+2][y+1]=2;break;
    case 'S':playerXPosition=x+2;playerYPosition=y+1;map[x+2][y+1]=9;break;
    case 'O':map[x+2][y+1]=7;++switchOffAmount;break;
    default:map[x+2][y+1]=static_cast<uint8_t>(cell-'0');break;
    }
  }
}

static Dungeon dungeon;
static Utils utils;
static Stats stats;
static Actions actions;
static uint8_t previousMask, result, lastAction;
extern "C" void pp_boot(int mode,uint32_t seed){
  rng=seed%2147483647u;if(!rng)rng=1;
  utils.mode=mode>=0&&mode<=2?static_cast<uint8_t>(mode):0;
  previousMask=result=lastAction=justKeys=cue=0;
  fallCount=enteredCount=0;dungeon.level=0;dungeon.movementOrientation=0;stats.init();
  dungeon.reset(&stats,utils.mode);
}
extern "C" void pp_tick(int mask){
  if(result)return;
  const auto directional=static_cast<uint8_t>(mask)&15;
  justKeys=directional&~previousMask;previousMask=directional;
  dungeon.hasMove=false;cue=0;
  lastAction=dungeon.movePlayer(&utils,&stats);
  if(dungeon.hasMove)++enteredCount;
  if(lastAction==1)++fallCount;
  actions.evaluateAction(&utils,&stats,&dungeon,lastAction);
  if(dungeon.level>=static_cast<size_t>(stageLimit(utils.mode)))result=1;
  else if(stats.getHP()<1)result=2;
  else stats.timeTick();
}
extern "C" int pp_read(int index){
  if(index>=20&&index<180){const int i=index-20;return dungeon.map[i%16][i/16];}
  switch(index){
  case 0:return utils.mode; case 1:return dungeon.level; case 2:return stats.getHP(); case 3:return stats.getScore();
  case 4:return dungeon.playerXPosition; case 5:return dungeon.playerYPosition; case 6:return dungeon.switchOffAmount;
  case 7:return result; case 8:return lastAction; case 9:return fallCount; case 10:return enteredCount;
  case 11:return stageLimit(utils.mode); case 12:return stats.hurt;case 13:return cue;case 14:return originalGen;
  case 15:return stats.score;case 16:return dungeon.movementOrientation;
  default:return 0;
  }
}
