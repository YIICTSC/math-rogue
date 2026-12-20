  is_miss = false;
  int i = 0;
  for (i = 0; i < 16; i++)
  {
    int16_t x = pScroll - (i * 8);
    if (x < 0) {
      x = 128 + x;
    }
    x += 4;
    if (playerX - 4 <= x && x <= playerX + 12 && pSprings[i] > 0) {
      pSprings[i] -= 1;
      is_miss = false;
      break;
    }
  }
  if (i == 16) {
    is_miss = true;
  }

  // 全部なくなったらリセット
  int s = 0;
  for (int i = 0; i < 16; i++) {
    s += pSprings[i];
  }
  if (s == 0) {
    initSpring();
  }
