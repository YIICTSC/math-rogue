// Byron Holldorf, BSD-3, Fast src/main.cpp at cf43d131005e367aebff92d60526fb412cd2ce0f.
// Narrow transfer: relative angles and the single/split/charge bands only.
#pragma once
namespace fast_author {
constexpr int angle(int rotation,int ringCenter){ return (rotation-ringCenter)&255; }
constexpr int band(int kind,int angle,int boost){
 constexpr int ship_size=5;
 if(kind==1&&(angle<96+ship_size||angle>256-ship_size))return -1;
 if(kind==2&&((angle<ship_size+7||angle>256-ship_size-7)||(angle<128+ship_size+7&&angle>128-ship_size-7)))return -1;
 if(kind==3&&(angle<ship_size+10||angle>256-ship_size-10))return boost+20>200?200:boost+20;
 return boost;
}
}
