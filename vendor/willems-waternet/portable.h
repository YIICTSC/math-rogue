#pragma once
#include <stdint.h>
#include <stddef.h>
extern uint8_t startPos,boardWidth,boardHeight,boardSize;
constexpr uint8_t maxBoardSize=80;
extern unsigned char level[maxBoardSize];

void moveBlockDown(uint8_t aTile);
void moveBlockUp(uint8_t aTile);
void moveBlockRight(uint8_t aTile);
void moveBlockLeft(uint8_t aTile);
void rotateBlock(uint8_t aTile);
void updateConnected();
uint8_t isLevelDone();

void* waternet_move_bytes(void *dst,const void *src,size_t n);
#define memmove waternet_move_bytes
