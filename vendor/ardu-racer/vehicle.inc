  gameState->player1.X += xVec2(gameState->player1.acceleration.force, FLOAT_TO_FIXP(gameState->player1.rotation));
  gameState->player1.Y += yVec2(gameState->player1.acceleration.force, FLOAT_TO_FIXP(gameState->player1.rotation));

  int x = FIXP_TO_INT(gameState->player1.X);
  int y = FIXP_TO_INT(gameState->player1.Y);

  bool collision = false;
  if (x > 640)
  {
    gameState->player1.X = FLOAT_TO_FIXP(640.0f);
    collision = true;
  }
  else if (x < 0)
  {
    gameState->player1.X = INT_TO_FIXP(0);
    collision = true;
  }

  if (y > 640)
  {
    gameState->player1.Y = FLOAT_TO_FIXP(640.0f);
    collision = true;
  }
  else if (y < 0)
  {
    gameState->player1.Y = INT_TO_FIXP(0);
    collision = true;
  }

  // Side Hard wall collisions
  if (collision)
  {
    if (gameState->player1.acceleration.force > 0)
      gameState->player1.acceleration.force -= FLOAT_TO_FIXP(0.01 * tFrameMs);
    if (gameState->player1.acceleration.force < 0)
      gameState->player1.acceleration.force += FLOAT_TO_FIXP(0.01 * tFrameMs);
  }

  // Max Speed
  if (gameState->player1.acceleration.force > FLOAT_TO_FIXP(5.0f))
    gameState->player1.acceleration.force = FLOAT_TO_FIXP(5.0f);
  else if (gameState->player1.acceleration.force < FLOAT_TO_FIXP(-2.0f))
    gameState->player1.acceleration.force = FLOAT_TO_FIXP(-2.0f);

  // Drag
  if (gameState->player1.acceleration.force > 0)
  {
    gameState->player1.acceleration.force -= FLOAT_TO_FIXP(0.06f / 30.0f * tFrameMs);
    if (gameState->player1.acceleration.force < 0)
      gameState->player1.acceleration.force = 0;
  }
  else if (gameState->player1.acceleration.force < 0)
  {
    gameState->player1.acceleration.force += FLOAT_TO_FIXP(0.06f / 30.0f * tFrameMs);
    if (gameState->player1.acceleration.force > 0)
      gameState->player1.acceleration.force = 0;
  }

  // Off Road
  if (gameState->player1.offRoad)
  {
    if (gameState->player1.acceleration.force > FLOAT_TO_FIXP(1.5f))
    {
      gameState->player1.acceleration.force -= FLOAT_TO_FIXP(0.015f * tFrameMs);
    }
    else if (gameState->player1.acceleration.force < FLOAT_TO_FIXP(-1.5f))
    {
      gameState->player1.acceleration.force += FLOAT_TO_FIXP(0.015f * tFrameMs);
    }
  }
