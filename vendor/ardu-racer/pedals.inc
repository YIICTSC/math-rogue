  if (cross_input_a())
  {
    gameState->player1.acceleration.force += FLOAT_TO_FIXP(0.01 * tFrameMs);
  }

  if (cross_input_b())
  {
    gameState->player1.acceleration.force -= FLOAT_TO_FIXP(0.004 * tFrameMs);
  }
