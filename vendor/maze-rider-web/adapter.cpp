// Web harness around unedited, expressly MIT-licensed Maze-Rider rules.
using uint8_t=unsigned char;
using size_t=__SIZE_TYPE__;
#define PROGMEM
template<typename T> static uint8_t pgm_read_byte_near(const T*p){return *reinterpret_cast<const uint8_t*>(p);}
enum:uint8_t{UP_BUTTON=1,LEFT_BUTTON=2,DOWN_BUTTON=4,RIGHT_BUTTON=8,A_BUTTON=16,B_BUTTON=32};
static uint8_t edge=0;
struct DeviceButtons{bool justPressed(uint8_t key) const{return (edge&key)!=0;}};
static constexpr DeviceButtons arduboy{};
#include "../maze-rider/tile-symbols.inc"
#include "../maze-rider/grid-coordinates.inc"
#include "../maze-rider/character-class.inc"
#include "../maze-rider/character-rules.inc"
#include "../maze-rider/tile-interpreter.inc"
#include "courses.inc"

class GameEngine {
public:
 Character character{};
 uint8_t level=0,floorLevel=0;
 bool uniParts[5]{};
 char floorArray[190]{};
 GameState STATE=GameState::SELECT;
 bool hasButton=false,buttonPressed=false;
 uint8_t unlocked=0,clears=0,lastStage=0;
 int lastSteps=0,best[MaxLevel]{};
 bool won=false;
 bool Move();
 void Update();
 char getCharAtCharacter();
 void getPart(Parts);
 bool allParts();
 void resetParts();
 GameState getState();
 void setState(GameState);
 void pause();
 void nextLevel();
 void unpackFloor();
 void replaceChar(char,char);
 void gateOperation();
 void writeOver();
 void highscoreUpdate(){
   lastSteps=character.getSteps();lastStage=level;
   if(best[level]==0||best[level]>lastSteps)best[level]=lastSteps;
   if(level+1<MaxLevel&&unlocked<level+1)unlocked=level+1;
   if(level==MaxLevel-1)won=true;
   ++clears;
 }
};
#include "../maze-rider/engine-rules.inc"
// Use explicit placement initialization: no dynamic C++ constructors are
// attached to the exported browser functions in a freestanding WASM module.
void* operator new(size_t, void* p) noexcept{return p;}
#ifdef __wasm__
extern "C" void* memset(void* p,int v,size_t n){
 auto* b=static_cast<volatile uint8_t*>(p);for(size_t i=0;i<n;i++)b[i]=static_cast<uint8_t>(v);return p;
}
#endif
alignas(GameEngine) static unsigned char storage[sizeof(GameEngine)]{};
static GameEngine* engine=nullptr;
#define game (*engine)
static uint8_t previous;
static unsigned int ticks;

extern "C" void mr_boot(){
 engine=::new (storage) GameEngine{};
 ticks=0;previous=edge=0;
 game.character.newLevel();game.character.setMoved(false);
 game.resetParts();game.level=game.floorLevel=game.unlocked=game.clears=game.lastStage=0;
 game.lastSteps=0;game.won=false;
 for(int i=0;i<MaxLevel;i++)game.best[i]=0;
 game.setState(GameState::SELECT);
 game.unpackFloor();
}
extern "C" void mr_start(int stage){
 if(!engine||game.getState()!=GameState::SELECT||stage<0||stage>game.unlocked||stage>=MaxLevel)return;
 game.character.newLevel();game.character.setMoved(false);game.resetParts();
 game.level=static_cast<uint8_t>(stage);game.floorLevel=0;game.won=false;
 game.unpackFloor();game.setState(GameState::MAZE);
}
extern "C" void mr_tick(int mask){
 if(!engine)return;
 ++ticks;
 const auto now=static_cast<uint8_t>(mask)&63;
 const auto fresh=now&~previous;
 previous=now;
 // The Arduino check prioritized one direction but could then move in all
 // held directions. The web host serializes each edge before using it.
 const auto d=fresh&UP_BUTTON?UP_BUTTON:fresh&DOWN_BUTTON?DOWN_BUTTON:fresh&LEFT_BUTTON?LEFT_BUTTON:fresh&RIGHT_BUTTON?RIGHT_BUTTON:0;
 edge=static_cast<uint8_t>((fresh&48)|d);
 switch(game.getState()){
   case GameState::MAZE:game.Update();break;
   case GameState::MENU:game.pause();break;
   case GameState::NEXTLEVEL:if(edge&A_BUTTON)game.setState(GameState::MAZE);break;
   default:break;
 }
}
extern "C" int mr_read(int i){
 if(!engine)return 0;
 if(i>=24&&i<213)return game.floorArray[i-24];
 if(i>=214&&i<222)return game.best[i-214];
 switch(i){
 case 0:return static_cast<int>(game.STATE);case 1:return game.level;case 2:return game.floorLevel;
 case 3:return game.character.getIndex();case 4:return game.character.getSteps();
 case 5:{int p=0;for(int n=0;n<5;n++)if(game.uniParts[n])p|=1<<n;return p;}
 case 6:return game.buttonPressed;case 7:return game.unlocked;case 8:return game.clears;case 9:return game.lastSteps;
 case 10:return game.won;case 11:return static_cast<int>(ticks);case 12:return floorCounts[game.level];
 case 13:return game.lastStage;case 14:return MaxLevel;default:return 0;
 }
}
