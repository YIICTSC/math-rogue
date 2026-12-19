#pragma once
// Browser-facing API shim authored for Learning Rogue. Not the Arduboy library.
using uint8_t=__UINT8_TYPE__;
using byte=uint8_t;
using int8_t=__INT8_TYPE__;
using uint16_t=__UINT16_TYPE__;
using int16_t=__INT16_TYPE__;
using uint32_t=__UINT32_TYPE__;
#define PROGMEM
#define pgm_read_byte(p) (0) // Presentation reads are discarded by this null output shim.
#define F(s) s
#define NULL nullptr
constexpr int WIDTH=128,HEIGHT=64,WHITE=1,BLACK=0;
constexpr int LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32;
template<class A,class B> constexpr auto min(A a,B b){return a<b?a:b;}
template<class A,class B> constexpr auto max(A a,B b){return a>b?a:b;}
constexpr int abs(int n){return n<0?-n:n;}
extern "C" double host_sin(double);
extern "C" double host_cos(double);
extern "C" double host_atan2(double,double);
#define sin host_sin
#define cos host_cos
#define atan2 host_atan2
inline uint32_t rngState=1;
inline uint32_t nextRandom(){rngState=rngState*1664525u+1013904223u;return rngState;}
inline int hopperRand(){return int(nextRandom()>>17);}
#define rand hopperRand
inline long random(long high){return high>0?long((nextRandom()>>8)%high):0;}
inline long random(long low,long high){return low+random(high-low);}
struct MyArduboy {
  struct {void stopScore(){}} tunes;
  int held=0,edge=0;
  uint8_t scratch[WIDTH*HEIGHT/8]{};
  bool buttonDown(int mask)const{return (edge&mask)!=0;}
  bool buttonPressed(int mask)const{return (held&mask)!=0;}
  void clear(){}
  void playScore2(const uint8_t*,int){}
  void drawBitmap(int,int,const uint8_t*,int,int,int){}
  void fillRect2(int,int,int,int,int){}
  void drawRect2(int,int,int,int,int){}
  void drawLine(int,int,int,int,int){}
  void printEx(int,int,const char*){}
  uint8_t* getBuffer(){ return scratch; }
};
