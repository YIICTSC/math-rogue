// OBONO's MIT-licensed coordinate transforms/placement geometry, copied unchanged.
// Source: obono/ArduboyWorks@d4b1f041789dcd1d71907654e4025d613b4ab420 chiemagari/puzzle.cpp.
// pieceRot is rule lookup, not a bitmap or a piece layout. No original art, levels or gallery.
static const int8_t pieceRot[8][16] = {
    { 0x0, 0x1, 0x2, 0x3,  0x4, 0x5, 0x6, 0x7,  0x8, 0x9, 0xA, 0xB,  0xC, 0xD, 0xE, 0xF },
    { 0x0, 0x2, 0x4, 0x1,  0x3, 0xA, 0x9, 0x8,  0x5, 0x6, 0x7, 0xD,  0xB, 0xE, 0xC, 0xF },
    { 0x0, 0x4, 0x3, 0x2,  0x1, 0x7, 0x6, 0x5,  0xA, 0x9, 0x8, 0xE,  0xD, 0xC, 0xB, 0xF },
    { 0x0, 0x3, 0x1, 0x4,  0x2, 0x8, 0x9, 0xA,  0x7, 0x6, 0x5, 0xC,  0xE, 0xB, 0xD, 0xF },
    { 0x0, 0x3, 0x4, 0x1,  0x2, 0x7, 0x6, 0x5,  0x8, 0x9, 0xA, 0xE,  0xC, 0xD, 0xB, 0xF },
    { 0x0, 0x1, 0x3, 0x2,  0x4, 0x8, 0x9, 0xA,  0x5, 0x6, 0x7, 0xC,  0xB, 0xE, 0xD, 0xF },
    { 0x0, 0x2, 0x1, 0x4,  0x3, 0x5, 0x6, 0x7,  0xA, 0x9, 0x8, 0xB,  0xD, 0xC, 0xE, 0xF },
    { 0x0, 0x4, 0x2, 0x3,  0x1, 0xA, 0x9, 0x8,  0x7, 0x6, 0x5, 0xD,  0xE, 0xB, 0xC, 0xF },
};

static bool execPiece(int8_t idx, bool (*f)(int8_t, int8_t, int8_t, int8_t))
{
    bool    ret = false;
    PIECE_T *p = &pieceAry[idx];

    int8_t xStart, xEnd, yStart, yEnd;
    if (idx < 3) {
        xStart = -3; xEnd = 4;
        yStart = -1; yEnd = 0;
    } else {
        xStart = -1; xEnd = 2;
        yStart = -1; yEnd = 2;
    }
    int8_t vx = abs(p->rot % 4 - 2) - 1;
    int8_t vy = abs(p->rot % 4 - 1) - 1;
    int8_t vh = (p->rot < 4) ? 1 : -1;
    int8_t const *pPiecePtn = piecePtn[idx];
    int8_t const *pPieceRot = pieceRot[p->rot];
    for (int8_t dy = yStart; dy <= yEnd; dy++) {
        for (int8_t dx = xStart; dx <= xEnd; dx++) {
            int8_t x = p->x + dx * vx + dy * vy * vh;
            int8_t y = p->y - dx * vy + dy * vx * vh;
            ret = f(idx, x, y, pgm_read_byte(pPieceRot + pgm_read_byte(pPiecePtn++))) || ret;
        }
    }
    return ret;
}

static bool putPiecePart(int8_t idx, int8_t x, int8_t y, int8_t c)
{
    bool ret = false;
    if (c > 0) {
        if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) {
            ret = true;
        } else {
            ret = (!board[y][x].isCorner && board[y][x].idx != EMPTY);
            board[y][x].idx = idx;
            board[y][x].isCorner = (c < 5);
        }
    }
    return ret;
}

static uint8_t rotatePiece(int8_t idx, uint8_t rot, int8_t vr)
{
    if (idx == 8) { // brown
        return 0;
    } else {
        return (rot + vr) & 3 | rot & 4;
    }
}

static uint8_t flipPiece(int8_t idx, uint8_t rot)
{
    if (idx == 2) { // purple
        return rot ^ ((~rot & 1) << 1);
    } else if (idx == 7) { // blue
        return 3 - rot;
    } else if (idx == 8) { // brown
        return 0;
    } else {
        return (4 - rot) & 3 | ~rot & 4;
    }
}
