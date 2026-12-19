// The original MIT game core is included verbatim and used for every simulation step.
#include "../obono-hopper/game.cpp"
MyArduboy arduboy;
static int best=0;
uint8_t setLastScore(int s,uint32_t){ bool changed=s>best;if(changed)best=s;return changed?0:1; }
extern "C" void hopper_reset(uint32_t seed){
 rngState=seed;arduboy.held=arduboy.edge=0;initGame();drawGame();
}
extern "C" void hopper_tick(int input){
 const int keys=input&63;arduboy.edge=keys&~arduboy.held;arduboy.held=keys;
 updateGame();drawGame(); // Maintain the upstream draw pass's random consumption. IO is a null sink.
}
extern "C" int hopper_read(int index){
 switch(index){case 0:return state;case 1:return int(score);case 2:return int(level);case 3:return playerX;case 4:return playerY;
 case 5:return playerJump;case 6:return playerRotate;case 7:return int(gameFrames);case 8:return floorIdxFirst;case 9:return floorIdxLast;}
 if(index<10||index>=10+FLOORS_MANAGE*6)return 0;
 const int n=index-10; const FLOOR& f=floorAry[n/6];
 switch(n%6){case 0:return f.type;case 1:return f.pos;case 2:return f.x;case 3:return f.y;case 4:return f.z;default:return f.size;}
}
