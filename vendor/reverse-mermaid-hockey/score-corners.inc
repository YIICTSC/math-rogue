void checkIfScored() {
  Rect rect;
  Point point;
  point.x = ball.x + 3; point.y = ball.y + 3;
  rect.width = 12; rect.height = 12;

  // the four corners: bit 0 = right side, bit 1 = bottom (the left corners are the AI's goals, the right ones are yours)
  for (byte i = 0; i < 4; i++)
  {
    rect.x = (i & 1) ? WIDTH - 12 : 0;
    rect.y = (i & 2) ? HEIGHT - 12 : 0;
    if (arduboy.collide(point, rect))
    {
      sfx(sfxScore);
      if (i & 1) playerScore ++;
      else AIScore ++;
      setupGame();
    }
  }
}
