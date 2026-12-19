#pragma once

struct Stats
{
  uint8_t hp;
  uint8_t hurt;
  uint8_t change;
  uint8_t changeAmount;
  uint32_t score;
  uint32_t maxReachedScore;

  void init()
  {
    hp = MAX_LIFE;
    hurt = 0;
    change = 0;
    score = 0;
    maxReachedScore = 0;
  }

  void incHP(uint8_t val)
  {
    hp = min(hp + val, MAX_LIFE);
    hurt = 0;
  }

  void decHP(uint8_t val)
  {
    if (hurt == 0)
    {
      hp = max(hp - val, 0);
      hurt = LIFE_INVINCIBILITY_FRAMES;
    }
  }

  uint8_t getHP()
  {
    return min(hp, MAX_LIFE);
  }

  void incScore(uint32_t val)
  {
    score = min(score + val, MAX_SCORE);
    if (score > maxReachedScore || score == maxReachedScore)
    {
      change = CHANGE_FRAMES;
      changeAmount = val;
    }
    maxReachedScore = score;
  }

  void decScore(uint32_t val)
  {
    if (val > score)
    {
      score = 0;
    }
    else
    {
      score = max(score - val, 0);
    }
  }

  uint32_t getScore()
  {
    return min(max(score, maxReachedScore), MAX_SCORE);
  }

