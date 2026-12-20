// Grow costs outward until stable. If `side` is a unit, its foes block movement.
void relax(uint8_t limit, uint8_t side, uint8_t x0, uint8_t x1, uint8_t y0, uint8_t y1) {
  bool changed = true;
  while (changed) {
    changed = false;
    for (uint8_t y = y0; y <= y1; y++)
      for (uint8_t x = x0; x <= x1; x++) {
        uint8_t d = dcost(idx(x, y));
        if (d == UNREACH) continue;
        for (uint8_t k = 0; k < 4; k++) {
          int8_t nx = x + (k == 0) - (k == 1), ny = y + (k == 2) - (k == 3);
          if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
          uint8_t cost = tCost(terrainAt(nx, ny));
          if (cost == NO_PASS) continue;
          if (side != NONE) {
            uint8_t o = unitAt(nx, ny);
            if (o != NONE && isEnemy(o) != isEnemy(side)) continue;
          }
          uint16_t n = idx(nx, ny);
          uint8_t nd = d + cost;
          if (nd <= limit && nd < dcost(n)) { dist[n] = (dist[n] & 0x80) | nd; changed = true; }
        }
      }
  }
}
