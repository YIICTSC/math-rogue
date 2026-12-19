#include <stddef.h>
#include <stdint.h>

// Portable input/audio/event glue. The original fixed-step simulation is below.
namespace {
enum STATE_T:uint8_t {STATE_INIT,STATE_START,STATE_PLAYING,STATE_OVER,STATE_MENU,STATE_INSTRUCTION,STATE_LEAVE};
enum Key:uint8_t {LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32};
enum Cue:uint8_t {SND_PRIO_START,SND_PRIO_CLOUD,SND_PRIO_SPROUT,SND_PRIO_DAMAGE,SND_PRIO_WITHER,SND_PRIO_SCATTER,SND_PRIO_WARN,SND_PRIO_OVER};
constexpr int soundStart=0,soundCloud=0,soundSprout=0,soundDamage=0,soundWither=0,soundScatter=0,soundWarn=0,soundOver=0;
constexpr int WIDTH=128,FPS=60,DECIMAL_BITS=6;
constexpr int IMG_CLOUD_W=8,IMG_CLOUD_H=6,IMG_GROUND_W=8,DOTS_MAX=32;
#define CLOUDS_MAX          16
#define GROUNDS_MAX         16
#define FLOWERS_MAX         32
#define PLAYER_Y_MAX        24
#define PLAYER_ACCEL        (1 << (DECIMAL_BITS - 2))
#define ELEMENT_INITIAL     100
#define CLOUD_LIFE_MAX      180
#define GROUND_WET_MAX      4095
#define PLANT_LIFE_MAX      1800
#define PLANT_POWER_MAX     360
#define PLANT_POWER_FINE    240
#define PLANT_POWER_SPROUT  2
#define PLANT_POWER_RECOVER 6
#define PLANT_DECAY         256
#define PLANT_HEIGHT_SHIFT  8
#define CALM_FRAMES         1800
#define ENDURE_FRAMES_MAX   180
#define clamp(n, lo, hi)         max(min((n),(hi)),(lo))
#define circulate(n,v,m)        (((n)+(v)+(m))%(m))
#define addWithLimit(n,v,lim)    (n=((n)<(lim)-(v))?(n)+(v):(lim))
#define subWithLimit(n,v,lim)    (n=((n)>(lim)+(v))?(n)-(v):(lim))
#define loopWithinWidth(x)       ((x)&((WIDTH<<DECIMAL_BITS)-1))
#define F(s) (s)
int min(int a,int b){return a<b?a:b;}
int max(int a,int b){return a>b?a:b;}
typedef struct{int16_t x;int8_t y;uint8_t life;} CLOUD_T;
typedef struct{uint16_t wet,life,growth,power;} GROUND_T;
typedef struct{int16_t x,y;int8_t vx,vy;} FLYING_T;
typedef struct{uint8_t r:4,g:4,b:4,v:4;} LED_T;
static STATE_T state=STATE_INIT;
static CLOUD_T clouds[CLOUDS_MAX];
static GROUND_T grounds[GROUNDS_MAX];
static FLYING_T flowers[FLOWERS_MAX],dots[DOTS_MAX];
static LED_T led;
static int16_t playerX,playerY,playerVx,playerVy,windKeepFrames;
static uint16_t score,elements,gameFrames,overFrames,lastScore,best;
static int8_t currentWind,targetWind,currentWindGap,targetWindGap,scoreY;
static uint8_t endureFrames,cloudIndex,flowerIndex,playerImgIndex,instructionPage,counter;
static bool isFast,isHiscore,isInvalid,isTitleAnimation,isRecordDirty,isInstruction;
struct Record{uint32_t playFrames;uint16_t playCount;};Record record;
uint32_t seed=1,randomState=1,totalTicks=0;
uint8_t held=0,edges=0,cue=0;
void* portableSet(void* buffer,int v,size_t n){
    auto *data=static_cast<unsigned char*>(buffer);
    for(size_t i=0;i<n;i++)data[i]=static_cast<unsigned char>(v);
    return buffer;
}
#define memset portableSet
int random(int n){
    if(n<=0)return 0;
    randomState^=randomState<<13;randomState^=randomState>>17;randomState^=randomState<<5;
    return int(randomState%uint32_t(n));
}
struct Controls{
    bool buttonPressed(uint8_t mask){return bool(held&mask);}
    bool buttonDown(uint8_t mask){return bool(edges&mask);}
    void playScore(int,Cue c){cue|=uint8_t(1u<<c);}
} ab;
void updateDots(){} // Omit original cosmetic dot raster and motions.
void newDot(int8_t,int8_t,int8_t,int8_t){}
bool enterScore(uint16_t n){if(n<=best)return false;best=n;return true;}
void writeRecord(){}
void playSoundClick(){}
using MenuFn=void(*)();
MenuFn items[3]={};uint8_t size=0,pos=0,repeat=0,confirm=0;
void clearMenuItems(){size=0;confirm=0;}
void addMenuItem(const char*,MenuFn f){if(size<3)items[size++]=f;}
int8_t getMenuItemPos(){return pos;}
void setMenuCoords(int8_t,int8_t,int8_t,int8_t,bool,bool){}
void setMenuItemPos(int8_t p){pos=p;}
static void onContinue();
static void onRetry();
static void onQuit();
void setConfirmMenu(int8_t,MenuFn yes,MenuFn no){
    confirm=yes==onRetry?1:2;size=2;pos=1;items[0]=yes;items[1]=no;
}
void menuTick(){
    const uint8_t vertical=held&(UP_BUTTON|DOWN_BUTTON);
    if(!vertical)repeat=0;
    else if(++repeat>=24)repeat=18;
    if(size&&vertical&&(repeat==1||repeat==18)){
        const int change=((held&DOWN_BUTTON)!=0)-((held&UP_BUTTON)!=0);
        pos=uint8_t(circulate(pos,change,size));
    }
    // Original pause confirmation selects via B; A was AVR sound toggle.
    // On this no-audio kernel A does not change UI-owned mute preferences.
    if((edges&B_BUTTON)&&size&&items[pos])items[pos]();
}
static void handleStart();
static void handlePlaying();
static void handleOver();
static uint8_t updateClouds();
static uint8_t updateGrounds();
static void newCloud(int16_t,int8_t);
static void wetGround(uint8_t,uint8_t);
static void updateFlowers();
static void newFlower(int8_t,int8_t);
static void updatePlayer();
static void updateWind();
static void flashLed(uint8_t,uint8_t,uint8_t);
static void onConfirmRetry();
static void onConfirmQuit();
#include "rules.inc"
}
extern "C" void toyokumono_reset(uint32_t value){
    seed=value?value:1;randomState=seed;totalTicks=0;held=edges=cue=0;best=0;record={};
    isInstruction=false;state=STATE_INIT;isInvalid=true;isTitleAnimation=false;isRecordDirty=false;
    score=elements=gameFrames=overFrames=counter=0;scoreY=0;currentWind=0;windKeepFrames=0;
    playerX=(WIDTH/2)<<DECIMAL_BITS;playerY=12<<DECIMAL_BITS;playerVx=playerVy=0;playerImgIndex=4;
    isFast=isHiscore=false;cloudIndex=flowerIndex=0;repeat=confirm=size=pos=0;endureFrames=0;
    memset(clouds,0,sizeof(clouds));memset(grounds,0,sizeof(grounds));memset(flowers,0,sizeof(flowers));
}
extern "C" void toyokumono_restore_best(uint32_t n){if(state==STATE_INIT)best=uint16_t(n>65535?65535:n);}
extern "C" void toyokumono_tick(int keys){
    const uint8_t next=uint8_t(keys&63);edges=next&~held;held=next;cue=0;totalTicks++;
    switch(state){
        case STATE_INIT: if(edges&(A_BUTTON|B_BUTTON)){randomState=seed;initGame();}break;
        case STATE_START:handleStart();break;
        case STATE_PLAYING:handlePlaying();break;
        case STATE_OVER:handleOver();break;
        case STATE_MENU:menuTick();break;
        case STATE_LEAVE:state=STATE_INIT;break;
        default:state=STATE_INIT;break;
    }
    if(state!=STATE_MENU){
        const int x=playerX>>DECIMAL_BITS,y=playerY>>DECIMAL_BITS;
        if(state==STATE_PLAYING&&y<16&&(x<36||x>=92)){if(scoreY>-6)scoreY--;}
        else if(scoreY<0)scoreY++;
        if(led.v>0)led.v--;
    }
}
extern "C" int toyokumono_read(int index){
    switch(index){
        case 0:return state;case 1:return score;case 2:return elements;case 3:return playerX;case 4:return playerY;
        case 5:return playerVx;case 6:return playerVy;case 7:return gameFrames;case 8:return currentWind;case 9:return endureFrames;
        case 10:{int n=0;for(const auto& g:grounds)if(g.growth&&g.power)n++;return n;}
        case 11:return best;case 12:return cue;case 13:{int n=0;for(const auto& c:clouds)if(c.life)n++;return n;}
        case 14:return scoreY;case 15:return counter;case 16:return currentWindGap;case 17:return isFast;
        case 18:return pos;case 19:return confirm;case 20:return isHiscore;case 21:return int(totalTicks);
    }
    if(index>=32&&index<96){
        const auto& g=grounds[(index-32)/4];
        const int field=(index-32)%4;return field==0?g.wet:field==1?g.growth:field==2?g.life:g.power;
    }
    if(index>=96&&index<144){
        const auto& c=clouds[(index-96)/3];
        const int field=(index-96)%3;return field==0?c.x:field==1?c.y:c.life;
    }
    if(index>=144&&index<208){
        const auto& f=flowers[(index-144)/2];
        return ((index-144)%2)?f.y:f.x;
    }
    return 0;
}
