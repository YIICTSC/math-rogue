  uint8_t movePlayer(Utils *utils, Stats *stats)
  {
    uint8_t value = 0;

    if (pressed(RIGHT_BUTTON))
    {
      movementOrientation = 0;
      value = move(1, 0);
    }

    if (pressed(LEFT_BUTTON))
    {
      movementOrientation = 1;
      value = move(-1, 0);
    }

    if (pressed(DOWN_BUTTON))
    {
      movementOrientation = 2;
      value = move(0, 1);
    }

    if (pressed(UP_BUTTON))
    {
      movementOrientation = 3;
      value = move(0, -1);
    }

    return value;
  }

  bool moveLeft()
  {
    if (playerXPosition - 1 > 1)
    {
      if (map[playerXPosition - 1][playerYPosition] == 0)
      {
        playerXPosition--;
        return true;
      }
    }
    return false;
  }

  bool moveRight()
  {
    if (playerXPosition + 1 < SQUARE_AMOUNT_WEIGHT - 2)
    {
      if (map[playerXPosition + 1][playerYPosition] == 0)
      {
        playerXPosition++;
        return true;
      }
    }
    return false;
  }

  bool moveTop()
  {
    if (playerYPosition - 1 > 0)
    {
      if (map[playerXPosition][playerYPosition - 1] == 0)
      {
        playerYPosition--;
        return true;
      }
    }
    return false;
  }

  bool moveDown()
  {
    if (playerYPosition + 1 < SQUARE_AMOUNT_HEIGHT - 2)
    {
      if (map[playerXPosition][playerYPosition + 1] == 0)
      {
        playerYPosition++;
        return true;
      }
    }
    return false;
  }

  uint8_t moveWalker()
  {
    uint8_t can_continue = 10;
    uint8_t move = 0;

    while (move == 0 && can_continue > 0)
    {
      switch (rand() % 4)
      {
      case 0:
        if (moveTop())
        {
          move = 1;
        }
        break;
      case 1:
        if (moveRight())
        {
          move = 2;
        }
        break;
      case 2:
        if (moveDown())
        {
          move = 3;
        }
        break;
      case 3:
        if (moveLeft())
        {
          move = 4;
        }
        break;
      }
      can_continue--;
    }
    return move;
  }

  void increaseLevel()
  {
    level++;
  }

  bool pressed(uint8_t button)
  {
    if (Arduboy2Base::justPressed(button))
    {
      return true;
    }
    return false;
  }

  void clearMap()
  {
    for (uint8_t i = 0; i < SQUARE_AMOUNT_WEIGHT; i++)
    {
      for (uint8_t j = 0; j < SQUARE_AMOUNT_HEIGHT; j++)
      {
        map[i][j] = 0;
      }
    }
  }

  void refreshMap()
  {
    for (uint8_t i = 0; i < SQUARE_AMOUNT_WEIGHT; i++)
    {
      for (uint8_t j = 0; j < SQUARE_AMOUNT_HEIGHT; j++)
      {
        if (map[i][j] == 1)
        {
          map[i][j] = 3;
        }
      }
    }
  }

  void unfairMap(Stats *stats)
  {
    if (stats->getHP() > 5)
    {
      for (uint8_t i = 0; i < SQUARE_AMOUNT_WEIGHT; i++)
      {
        for (uint8_t j = 0; j < SQUARE_AMOUNT_HEIGHT; j++)
        {
          if (map[i][j] == 4)
          {
            map[i][j] = 6;
          }
        }
      }
    }
  }

  void unblockPathMap()
  {
    for (uint8_t i = 1; i < SQUARE_AMOUNT_WEIGHT - 1; i++)
    {
      for (uint8_t j = 1; j < SQUARE_AMOUNT_HEIGHT - 1; j++)
      {
        uint8_t amount = 0;
        if (map[i - 1][j] == 0)
        {
          amount++;
        }
        if (map[i + 1][j] == 0)
        {
          amount++;
        }
        if (map[i][j - 1] == 0)
        {
          amount++;
        }
        if (map[i][j + 1] == 0)
        {
          amount++;
        }

        if (map[i][j] == 7 && amount == 2)
        {
          if (map[i - 1][j] == 0 && i > 2)
          {
            map[i - 1][j] = 2;
          }
          else if (map[i][j - 1] == 0 && j > 1)
          {
            map[i][j - 1] = 2;
          }
          else if (map[i + 1][j] == 0 && i < SQUARE_AMOUNT_WEIGHT - 3)
          {
            map[i + 1][j] = 2;
          }
          else if (map[i][j + 1] == 0 && j < SQUARE_AMOUNT_HEIGHT - 3)
          {
            map[i][j + 1] = 2;
          }
        }
      }
    }
  }

  void fragilePathMap()
  {
    for (uint8_t i = 1; i < SQUARE_AMOUNT_WEIGHT - 1; i++)
    {
      for (uint8_t j = 1; j < SQUARE_AMOUNT_HEIGHT - 1; j++)
      {
        if (map[i][j] == 3)
        {
          uint8_t amount = 0;
          if (map[i - 1][j] != 0)
          {
            amount++;
          }
          if (map[i + 1][j] != 0)
          {
            amount++;
          }
          if (map[i][j - 1] != 0)
          {
            amount++;
          }
          if (map[i][j + 1] != 0)
          {
            amount++;
          }

          if (amount == 3)
          {
            map[i][j] = 2;
          }
        }
      }
    }
  }

  uint8_t getWalkerCiclesByLevel()
  {
    switch (level)
    {
    case 0 ... 20:
      return 10;
    case 21 ... 40:
      return 15;
    case 41 ... 60:
      return 20;
    case 61 ... 80:
      return 25;
    case 81 ... 100:
      return 30;
    case 101 ... 200:
      return 35;
    case 201 ... 300:
      return 40;
    case 301 ... 400:
      return 45;
    case 401 ... 500:
      return 50;
    case 501 ... 600:
      return 55;
    case 601 ... 700:
      return 60;
    case 701 ... 800:
      return 65;
    case 801 ... 900:
      return 70;
    default:
      return 75;
    }
  }

  uint8_t getMaxAmountsByLevel()
  {
    switch (level)
    {
    case 0 ... 20:
      return 3;
    case 21 ... 40:
      return 5;
    case 41 ... 60:
      return 7;
    case 61 ... 80:
      return 10;
    case 81 ... 100:
      return 13;
    case 101 ... 200:
      return 16;
    default:
      return 19;
    }
  }

  void walkerCircle()
  {
    for (uint8_t i = 0; i < getWalkerCiclesByLevel(); i++)
    {
      if (i % 10 == 0)
      {
        restorePlayerPosition();
      }

      bool trap = false;
      switch (moveWalker())
      {
      case 1: // Top
        if (playerYPosition > 1 && map[playerXPosition][playerYPosition - 1] == 3)
        {
          trap = true;
        }
        break;
      case 2: // Right
        if (playerXPosition < SQUARE_AMOUNT_WEIGHT - 2 && map[playerXPosition + 1][playerYPosition] == 3)
        {
          trap = true;
        }
        break;
      case 3: // Bottom
        if (playerYPosition < SQUARE_AMOUNT_HEIGHT - 2 && map[playerXPosition][playerYPosition + 1] == 3)
        {
          trap = true;
        }
        break;
      case 4: // Left
        if (playerXPosition > 1 && map[playerXPosition - 1][playerYPosition] == 3)
        {
          trap = true;
        }
        break;
      }

      if (!trap)
      {
        map[playerXPosition][playerYPosition] = 3;
      }
      else
      {
        map[playerXPosition][playerYPosition] = 6;
      }
    }

    spawnObjects();
    restorePlayerPosition();
    if (map[playerXPosition][playerYPosition] != 3)
    {
      if (map[playerXPosition][playerYPosition] == 7)
      {
        switchOffAmount--;
      }
    }
    map[playerXPosition][playerYPosition] = 3;
  }

  void restorePlayerPosition()
  {
    playerXPosition = 6;
    playerYPosition = 3;
  }

  void spawnObjects()
  {
    if (level < MAX_LEVEL)
    {
      switchOffAmount = 0;
      for (uint8_t i = 0; i < (1 + rand() % getMaxAmountsByLevel()); i++)
      {
        if (rand() % 2 == 0)
        {
          spawnObject(6);
        }
        else
        {
          spawnObject(4 + (rand() % 2));
        }
      }

      for (uint8_t i = 0; i < getMaxAmountsByLevel(); i++)
      {
        if (spawnObject(7))
        {
          switchOffAmount++;
        }
      }
    }
  }

  bool spawnObject(uint8_t item)
  {
    switch (rand() % 4)
    {
    case 0:
      for (uint8_t i = 1; i < SQUARE_AMOUNT_WEIGHT - 1; i++)
      {
        for (uint8_t j = 1; j < SQUARE_AMOUNT_HEIGHT - 1; j++)
        {
          if (canSetItem(i, j))
          {
            map[i][j] = item;
            return true;
          }
        }
      }
      break;
    case 1:
      for (uint8_t i = 1; i < SQUARE_AMOUNT_WEIGHT - 1; i++)
      {
        for (uint8_t j = SQUARE_AMOUNT_HEIGHT - 2; j > 0; j--)
        {
          if (canSetItem(i, j))
          {
            map[i][j] = item;
            return true;
          }
        }
      }
      break;
    case 2:
      for (uint8_t i = SQUARE_AMOUNT_WEIGHT - 2; i > 0; i--)
      {
        for (uint8_t j = SQUARE_AMOUNT_HEIGHT - 2; j > 0; j--)
        {
          if (canSetItem(i, j))
          {
            map[i][j] = item;
            return true;
          }
        }
      }
      break;
    case 3:
      for (uint8_t i = SQUARE_AMOUNT_WEIGHT - 2; i > 0; i--)
      {
        for (uint8_t j = 0; j < SQUARE_AMOUNT_HEIGHT - 1; j++)
        {
          if (canSetItem(i, j))
          {
            map[i][j] = item;
            return true;
          }
        }
      }
      break;
    }

    return false;
  }

  bool canSetItem(uint8_t i, uint8_t j)
  {
    return (map[i][j] == 3 && map[i - 1][j] < 4 && map[i][j - 1] < 4 && map[i + 1][j] < 4 && map[i][j + 1] < 4);
  }

  uint8_t move(const int extX, const int extY)
  {
    uint8_t value = map[playerXPosition + extX][playerYPosition + extY];
    if (value > 0)
    {
      hasMove = true;

      if (map[playerXPosition][playerYPosition] == 3)
      {
        map[playerXPosition][playerYPosition] = 2;
      }
      else if (map[playerXPosition][playerYPosition] == 2)
      {
        map[playerXPosition][playerYPosition] = 1;
      }

      playerXPosition += extX;
      playerYPosition += extY;

      if (map[playerXPosition][playerYPosition] == 1)
      {
        return 1;
      }
      else if (map[playerXPosition][playerYPosition] == 4)
      {
        map[playerXPosition][playerYPosition] = 3;
        return 2;
      }
      else if (map[playerXPosition][playerYPosition] == 5)
      {
        refreshMap();
        return 3;
      }
      else if (map[playerXPosition][playerYPosition] == 6)
      {
        return 4;
      }
      else if (map[playerXPosition][playerYPosition] == 7)
      {
        switchOffAmount--;
        map[playerXPosition][playerYPosition] = 8;
        return 5;
      }
      else if (map[playerXPosition][playerYPosition] == 8)
      {
        switchOffAmount++;
        map[playerXPosition][playerYPosition] = 7;
        return 6;
      }
    }
    return 0;
  }
