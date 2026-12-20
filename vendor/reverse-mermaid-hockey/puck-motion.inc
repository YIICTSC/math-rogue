void moveBall()
{
  if (ballMoves)
  {
    byte oldX = ball.x, oldY = ball.y;
    ball.x += ball.xSpeed;
    ball.y += ball.ySpeed;

    //IF BALL HITS LEFT WALL
    if (ball.x < 4)
    {
      sfx(sfxWall);
      ball.x = oldX;
      ball.xSpeed *= -1;
    }
    //IF BALL HITS RIGHT WALL
    if (ball.x + ball.width > WIDTH - 4 )
    {
      sfx(sfxWall);
      ball.x = oldX;
      if (!isSuperkicking) {
        ball.xSpeed *= -1;
      }
      else if (isSuperkicking) {
        isSuperkicking = false;
        randomizeBallDirection();
        if (ball.xSpeed > 0) ball.xSpeed *= -1;
      }
    }
    //IF BALL HITS TOP WALL
    if (ball.y < 4)
    {
      sfx(sfxWall);
      ball.y = oldY;
      ball.ySpeed *= -1;
    }
    //IF BALL HITS BOTTOM WALL
    if (ball.y + ball.height > HEIGHT )
    {
      sfx(sfxWall);
      ball.y = oldY;
      ball.ySpeed *= -1;
    }
  }

}
