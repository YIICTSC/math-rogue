// MIT, OBONO. See the unabridged COPYING.txt beside this file.
// Original unchanged steering function, pinned game.cpp deb79c9e…
// https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/knightmove/game.cpp
static void steerKnight(int8_t vd)
{
    do {
        knightDir = circulate(knightDir, vd, 8);
        knightVx = pgm_read_byte(velocityTable + knightDir * 2);
        knightVy = pgm_read_byte(velocityTable + knightDir * 2 + 1);
    } while (knightX + knightVx < 0 || knightX + knightVx >= FIELD_W ||
             knightY + knightVy < 0 || knightY + knightVy >= FIELD_H);
}

