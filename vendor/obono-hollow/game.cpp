// Ported gameplay from obono/ArduboyWorks, hollow/game.cpp at d4b1f041789dcd1d71907654e4025d613b4ab420.
// Copyright (c) 2016-2026 OBONO. MIT; see COPYING.txt in this directory.
// Upstream machine rendering, font, bitmap and audio arrays omitted. Audio calls replaced by cue IDs.
#include "hollow_web_support.h"

/*  Defines  */

#define PI 3.141592653589793

/*  Typedefs  */

typedef struct {
    uchar   top;
    uchar   bottom;
} COLUMN;

typedef struct {
    uchar   t;
    int8_t  base;
} DEBRIS;

/*  Local Functions  */

static bool isHollow(void);
static void setColumn(COLUMN &newColumn, uchar top, uchar bottom);
static void growColumn(COLUMN &newColumn, bool isSpace, COLUMN &lastColumn);
static int  calcDotY(int i);

static bool     isStart;
static bool     isOver;
static uint     score;
static uchar    scoreTop;
static bool     isHiscore;
static int      counter;
static uchar    caveOffset;  // 0...143
static int      cavePhase;   // 0...1023
static char     caveHollowCnt;
static int      caveLoopCnt;
static uchar    caveMaxGap;
static int      caveGap;
static int      caveBaseTop;
static int      caveBaseBottom;
static COLUMN   caveColumn[18];
static uchar    playerX;
static uchar    playerColumn;
static uchar    playerMove;  // 0...8
static bool     playerDir;   // false=left / true=right
static char     playerJump;  // -8...8
static DEBRIS   debris[144];

/*---------------------------------------------------------------------------*/

void initGame(void)
{
    isStart = true;
    isOver = false;
    counter = 120; // 2 secs
    score = 0;
    scoreTop = 0;

    caveOffset = 0;
    cavePhase = 0;
    caveHollowCnt = 0;
    caveLoopCnt = 0;
    caveMaxGap = 32;
    for (int i = 0; i < 9; i++) {
        setColumn(caveColumn[i], 32, 40);
    }
    for (int i = 9; i < 18; i++) {
        growColumn(caveColumn[i], isHollow(), caveColumn[i - 1]);
    }
    for (int i = 0; i < 144; i++) {
        debris[i].t = 0;
    }

    playerX = 0;
    playerColumn = 1;
    playerDir = true;
    playerMove = 0;
    playerJump = 0;
    arduboy.cue(0);
}

bool updateGame(void)
{
    if (isStart || isOver) {
        if (--counter == 0) isStart = false;
    }
    if (!isStart) {
        cavePhase = (cavePhase + 2 - isOver) % 1024;
    }
    if (cavePhase == 976) {
        arduboy.cue(2);
    }
    caveGap = (0.5 - cos(cavePhase * PI / 512.0) / 2.0) * caveMaxGap;
    caveBaseTop = -(caveGap + 1) / 2;
    caveBaseBottom = caveGap / 2;

    /*  Key handling  */
    if (isOver) {
        if (arduboy.buttonDown(A_BUTTON | B_BUTTON)) {
            initGame();
        }
    } else if (playerMove == 0) {
        int vx = 0;
        if (isStart) {
            vx = 1;
        } else {
            if (arduboy.buttonPressed(LEFT_BUTTON)) vx--;
            if (arduboy.buttonPressed(RIGHT_BUTTON)) vx++;
        }
        if (vx < 0) {
            playerDir = false;
            if (playerX == 0) vx = 0;
        } else if (vx > 0) {
            playerDir = true;
        }
        if (vx != 0) {
            int nextCol = mod(playerColumn + vx, 18);
            int nextGap = min(caveColumn[playerColumn].bottom, caveColumn[nextCol].bottom) -
                    max(caveColumn[playerColumn].top, caveColumn[nextCol].top);
            if (nextGap + caveGap >= 8) {
                playerJump = caveColumn[playerColumn].bottom - caveColumn[nextCol].bottom;
                playerColumn = nextCol;
                playerMove = 8;
                if (playerX + vx > 56) {
                    int growCol = caveOffset / 8;
                    growColumn(caveColumn[growCol], isHollow(), caveColumn[mod(growCol - 1, 18)]);
                    score++;
                }
                if (!isStart) {
                    arduboy.cue(3);
                }
            }
        }
    }

    /*  Move and scroll  */
    if (playerMove > 0) {
        playerMove--;
        playerX += playerDir * 2 - 1;
        if (playerX > 56) {
            playerX--;
            caveOffset = (caveOffset + 1) % 144;
        }
    }

    /*  Debris  */
    for (int i = 0, dy; i < 144; i++) {
        if ((i & 7) == 0) dy = caveColumn[i / 8].bottom + caveBaseBottom;
        if (debris[i].t > 0) {
            debris[i].t++;
            if (calcDotY(i) > dy) debris[i].t = 0;
        }
    }
    if (!isStart && rnd((cavePhase >> 6) + 1) == 0) {
        int pos = rnd(144);
        if (debris[pos].t == 0) {
            debris[pos].t = 1;
            debris[pos].base = caveColumn[pos / 8].top + caveBaseTop;
        }
    }

    /*  Judge game over  */
    if (!isStart && cavePhase == 0) {
        caveLoopCnt++;
        if (caveMaxGap < 255) caveMaxGap++;
        if (caveColumn[playerColumn].bottom - caveColumn[playerColumn].top < 4) {
            isOver = true;
            isHiscore = (setLastScore(score, caveLoopCnt * 512) == 0);
            counter = 480; // 8 secs
            arduboy.cue(1);
        }
    }

    /*  Score displaying  */
    if (playerX < 48 || isStart || isOver) {
        if (scoreTop > 0) scoreTop--;
    } else {
        if (scoreTop < 32) scoreTop++;
    }

    return (isOver && counter == 0);
}

static bool isHollow(void)
{
    if (caveHollowCnt-- < 0) {
        caveHollowCnt = (rand() + 32768) * score >> 22;
        return true;
    }
    return false;
}

static void setColumn(COLUMN &newColumn, uchar top, uchar bottom)
{
    newColumn.top = top;
    newColumn.bottom = bottom;
}

static void growColumn(COLUMN &newColumn, bool isSpace, COLUMN &lastColumn)
{
    int lastDiff = lastColumn.bottom - lastColumn.top;
    int curDiff = rnd(3);

    if (isSpace) curDiff = 8 - curDiff;
    int adjust = (lastColumn.bottom - 34) / 5;
    int change = rnd(17 - abs(curDiff - lastDiff) - abs(adjust)) - 8;
    if (curDiff > lastDiff) change += curDiff - lastDiff;
    if (adjust < 0) change -= adjust;
    int bottom = lastColumn.bottom + change;
    bottom = min(max(bottom, 16), 56);
    newColumn.top = bottom - curDiff;
    newColumn.bottom = bottom;
}

static int calcDotY(int i)
{
    return debris[i].base + (debris[i].t * debris[i].t >> 6);
}
