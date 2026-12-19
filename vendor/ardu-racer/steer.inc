  if (cross_input_left())
  {
    gameState->player1.rotation -= 0.003 * tFrameMs;
  }

  if (cross_input_right())
  {
    gameState->player1.rotation += 0.003 * tFrameMs;
  }

  if (gameState->player1.rotation < 0)
    gameState->player1.rotation = PI * 2;
  if (gameState->player1.rotation > PI * 2)
    gameState->player1.rotation = 0;
