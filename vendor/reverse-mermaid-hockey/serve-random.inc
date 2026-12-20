void randomizeBallDirection() {
  ball.xSpeed = 0;
  ball.ySpeed = 0;
  while (ball.xSpeed == 0) {
    ball.xSpeed = random(-3, 4);
  }
  while (ball.ySpeed == 0) {
    ball.ySpeed = random(-3, 4);
  }
}
