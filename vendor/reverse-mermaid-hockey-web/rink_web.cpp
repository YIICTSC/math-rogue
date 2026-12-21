// New match/players and portable host. All motion and scoring includes are byte-for-byte MIT.
using byte=unsigned char;
static constexpr int WIDTH=128,HEIGHT=64;
struct Ball {byte x,y,width,height;signed char xSpeed,ySpeed;};
struct Rect {int x,y,width,height;};
struct Point{int x,y;};
struct RuleCollision {static bool collide(Point p,Rect r){
 return p.x>=r.x&&p.x<r.x+r.width&&p.y>=r.y&&p.y<r.y+r.height;
}};
static RuleCollision arduboy;
enum SoundCue{sfxScore,sfxWall};
static void sfx(SoundCue){} // model-only; no original audio, device or audiovisual timings.
static Ball ball;
static bool ballMoves,isSuperkicking;
static byte playerScore,AIScore;
static bool untimedTrial;
static int phase,trial,arena,frames,roundFrames,delayFrames,pressed,previous,meter,pX,pY,enemyY,goalSide,flash,touchSide;
static unsigned seed;
static int random(int a,int b){
 seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
 return a+static_cast<int>(seed%static_cast<unsigned>(b-a));
}
static void setupGame();
#include "../reverse-mermaid-hockey/serve-random.inc"
#include "../reverse-mermaid-hockey/score-corners.inc"
#include "../reverse-mermaid-hockey/puck-motion.inc"

static constexpr int courts=4;
static constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
static int sign(int x){return x<0?-1:x>0?1:0;}
static void setupGame(){
 ballMoves=false;isSuperkicking=false;roundFrames=0;meter=0;touchSide=0;
 pX=16;pY=20;enemyY=20;
 ball={60,25,8,8,0,0};
 randomizeBallDirection();  // preserved original nonzero direction generation
 if(arena==0){ball.xSpeed=-3;ball.ySpeed=2;}  // fixed representative faceoff, same in Rush and full warmup court
 else if(arena==1){ball.y=35;ball.xSpeed=-3;ball.ySpeed=-2;} // the lift of the mirrored exhibition
 else if(arena==2){ball.y=25;ball.xSpeed=-3;ball.ySpeed=2;}
 else {ball.y=ball.ySpeed<0?35:25;ball.xSpeed=-3;ball.ySpeed=ball.ySpeed<0?-2:2;}
}
static void init(int selected,bool practice,int scenarioSeed){
 arena=practice?0:selected;trial=practice;seed=scenarioSeed?static_cast<unsigned>(scenarioSeed):0xd25d94bu;
 frames=roundFrames=delayFrames=pressed=previous=phase=goalSide=flash=0;
 playerScore=AIScore=0;
 setupGame();
}
static void moveDefender(){
 // Authored opponent movement; advanced courts can cover more vertical angles.
 const int rate=arena==0?4:arena==1?3:arena==2?3:2;
 if(ball.xSpeed<0||ball.x<52||frames%rate!=0)return;
 const int dy=ball.y+3-(enemyY+12);
 const int range=arena==0?20:arena==1?16:arena==2?14:12;
 if(dy>1||dy< -1)enemyY=clamp(enemyY+sign(dy),range,40-range/2);
}
static int ricochet(int touch){
 return touch>6?3:touch< -6?-3:touch>1?1:touch< -1?-1:0;
}
static void deflect(){
 const int cx=ball.x+3,cy=ball.y+3;
 if(ball.xSpeed<0&&cx<=pX+16&&cx>=pX+7&&cy>=pY&&cy<pY+24){
   ball.xSpeed=clamp(1-ball.xSpeed,3,6);
   ball.ySpeed=ricochet(cy-(pY+12));
   const int charged=meter+10;meter=charged>20?20:charged;
   isSuperkicking=false;touchSide=1;
 }else if(ball.xSpeed>0&&cx>=96&&cx<105&&cy>=enemyY&&cy<enemyY+24){
   ball.xSpeed=-clamp(1+ball.xSpeed,3,6);
   ball.ySpeed=ricochet(cy-(enemyY+12));
   isSuperkicking=false;touchSide=-1;
 }
}
static void advance(int k){
 const int edge=(k&63)&~previous;previous=k&63;
 if(phase>=3)return;
 if(phase==2){
   if(edge&A)phase=ballMoves?1:0;
   return;
 }
 if((edge&A)&&!trial){phase=2;return;}
 if(delayFrames>0){--delayFrames;return;}
 if(flash>0)--flash;
 ++frames;
 const int playerOld=playerScore,enemyOld=AIScore;
 if(ballMoves){
   moveBall();
   moveDefender();
   if((edge&B)&&meter>=20&&ball.x+3>=pX+15&&ball.x+3<=pX+36&&ball.y+3>=pY+12&&ball.y+3<pY+24){
    meter=0;ball.xSpeed=10;ball.ySpeed=0;isSuperkicking=true;touchSide=2;
   }
   checkIfScored();
   if(playerScore!=playerOld||AIScore!=enemyOld){
     goalSide=playerScore!=playerOld?1:-1;flash=20;delayFrames=12;
     const int target=trial?1:4;
     phase=playerScore>=target?3:AIScore>=target?4:0;
     return;
   }
   deflect();
 }else{
   ++roundFrames;
   if((edge&B)||roundFrames>=120){ballMoves=true;phase=1;}
 }
 pX=clamp(pX+((k&RIGHT)?3:0)-((k&LEFT)?3:0),4,22);
 pY=clamp(pY+((k&DOWN)?3:0)-((k&UP)?3:0),4,36);
 if(trial&&!untimedTrial&&frames>=450&&phase==1)phase=4;
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(rh_start)(int i,int one,int seed0){if(i<0||i>=courts)return 0;init(i,one!=0,seed0);untimedTrial=one==2;return 1;}
API(rh_step)(int k){advance(k);return phase;}
API(rh_get)(int key){
 switch(key){
  case 0:return arena;case 1:return trial;case 2:return phase;case 3:return frames;case 4:return ball.x;case 5:return ball.y;
  case 6:return ball.xSpeed;case 7:return ball.ySpeed;case 8:return pX;case 9:return pY;case 10:return enemyY;
  case 11:return playerScore;case 12:return AIScore;case 13:return ballMoves;case 14:return meter;case 15:return flash?goalSide:0;
  case 16:return touchSide;case 17:return delayFrames;case 18:return courts;case 19:return roundFrames;
  default:return -1;
 }
}
