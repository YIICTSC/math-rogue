#define BALLS 5

#define RACKETSIZE 8
#define RACKETLINE 47
#define SCRNWIDTH 30
#define SCRNHEIGHT 50

#define BLOCKWIDTH 3
#define BLOCKHEIGHT 2
#define BLOCKTOP 3
#define BLOCKBOTTOM 12
#define BLOCKLINES ((BLOCKBOTTOM-BLOCKTOP+1)/BLOCKHEIGHT)
#define NBLOCKS (BLOCKLINES*SCRNWIDTH/BLOCKWIDTH)
boolean sound_on = true;
boolean exist[NBLOCKS]; // exist[n] = true if the block n exists

void BlocksInit()
{
  int8_t i;
  
  for(i=0; i<NBLOCKS; i++) {
    exist[i] = true;
  }
}

uint8_t BlocksLeft()
{
  int8_t i;
  int8_t leftBlocks;
  
  leftBlocks = 0;
  for (i=0; i<NBLOCKS; i++){
    if (exist[i])
      leftBlocks++;
  }
  return leftBlocks;
}
int8_t BlocksFind(uint8_t x, uint8_t y)
{
  if (x > SCRNWIDTH) {
    return -1;
  }
  if ((y < BLOCKTOP) || (y > BLOCKBOTTOM)) {
    return -1;
  }
  
  uint8_t rows = SCRNWIDTH / BLOCKWIDTH;
  return (y - BLOCKTOP) / BLOCKHEIGHT * rows + x / BLOCKWIDTH;
}

int8_t BlocksHit(uint8_t x, uint8_t y, int8_t *vx, int8_t *vy)
{
  int8_t block;
  
  block = BlocksFind(x + *vx, y);
  if ((block >= 0) && exist[block]) {
    *vx = -*vx;
    return block;
  }
  
  block = BlocksFind(x, y + *vy);
  if ((block >= 0) && exist[block]) {
    *vy = -*vy;
    return block;
  }
  
  block = BlocksFind(x + *vx, y + *vy);
  if ((block >= 0) && exist[block]) {
    *vx = -*vx;
    *vy = -*vy;
    return block;
  }
  
  return -1;
}

struct Ball_t
{
  uint8_t x,y;
  int8_t vx,vy;
};

void BallInit(struct Ball_t *ball)
{
  ball->x = SCRNWIDTH - 1;
  ball->y = BLOCKBOTTOM + BLOCKHEIGHT;
  ball->vx = -1;
  ball->vy = 1;
}
enum GameStatus_t {
  GAME_LOST,
  GAME_ONGOING,
  GAME_RESTART,
  GAME_OVER
} gameStatus;

int16_t racket=(SCRNWIDTH-RACKETSIZE)>>1;
struct Ball_t ball;
int16_t score;
int8_t balls;
boolean demo_mode;

void game_initialize() {
  score = 0;
  balls = BALLS;
  print_score(SCORE_X, SCORE_Y, score);
  print_balls_left(LEFTBALLS_X, LEFTBALLS_Y, balls);
}

boolean game_restart()
{
  if ((ball.y > BLOCKBOTTOM) && (ball.vy >0)) {
    BlocksInit();
    BlocksDrawAll();
    return true;
  } else {
    return false;
  }
}

boolean game_ongoing()
{
  int8_t block;
  boolean blockErased;

  blockErased = false;
  do {
    block=BlocksHit(ball.x,ball.y,&ball.vx,&ball.vy);
    if (block >= 0) {
      exist[block] = false;
      BlocksEraseOne(block);
      blockErased = true;
      score += BLOCKLINES - block / (SCRNWIDTH/BLOCKWIDTH);
    }
  } while (block > 0); 
  return blockErased;
}

boolean game_new_ball()
{
  static uint8_t count = 0;
  if (count == 0) {
    count = 30;
  } else if (--count == 0) {
    BallInit(&ball);
    balls--;
    print_balls_left(LEFTBALLS_X, LEFTBALLS_Y, balls);
  }
  return (count == 0);
}

boolean game_new_game()
{
  static boolean pressed_A = false;
  static boolean pressed_B = false;
  boolean result;

  demo_mode = arduboy.pressed(LEFT_BUTTON);
  if (arduboy.pressed(RIGHT_BUTTON)) {
    arduboy.setFrameRate(60);
  } else {
    arduboy.setFrameRate(30);
  }
  
  result = false;
  if (pressed_A && arduboy.notPressed(A_BUTTON)) {
    pressed_A = false;
    sound_on = true;
    result = true;
  } else if (!pressed_A && arduboy.pressed(A_BUTTON)) {
    pressed_A = true;
  }

  if(!result) {
    if (pressed_B && arduboy.notPressed(B_BUTTON)) {
      pressed_B = false;
      sound_on = false;
      result = true;
    } else if (!pressed_B && arduboy.pressed(B_BUTTON)) {
      pressed_B = true;
    }
  }
  
  return result;
}
boolean game_move_ball()
{
  boolean result = true;
  
  BallDraw(&ball, BLACK);
  ball.x += ball.vx;
  if (ball.x >= SCRNWIDTH - 1 || ball.x < 1) {
    ball.vx = -ball.vx;
    ToneWithMute(NOTE_G3,80);
  }
  ball.y += ball.vy;
  if (ball.y == RACKETLINE) {
    if (ball.x >= racket && ball.x <= racket+RACKETSIZE) {
      ball.vy = -ball.vy;
      ToneWithMute(NOTE_C2,80);
    }
  }
  if (ball.y == 0) {
    ball.vy = -ball.vy;
    ToneWithMute(NOTE_G2,80);
  }
  if (ball.y > SCRNHEIGHT) {
    ToneWithMute(NOTE_A1,200);
    result = false;
  }
  BallDraw(&ball, WHITE);

  return result;
}

void game_move_racket()
{
  RacketDraw(racket, BLACK);

  if (arduboy.pressed(DOWN_BUTTON)) {
    racket += 2;
    if (racket > SCRNWIDTH - RACKETSIZE) {
      racket = SCRNWIDTH - RACKETSIZE;
    }
  }
  if (arduboy.pressed(UP_BUTTON)) {
    if (racket > 0) {
      racket -= min(racket, 2);
    }
  }

  if(demo_mode) {
    racket = ball.x - (RACKETSIZE / 2);
    if (arduboy.pressed(A_BUTTON) || arduboy.pressed(B_BUTTON)) {
      demo_mode = false;
    }
  }
  
  racket=constrain(racket, 0, SCRNWIDTH-RACKETSIZE);
  RacketDraw(racket,WHITE);  
}
void loop()
{
  if (!(arduboy.nextFrame()))
    return;

  switch (gameStatus) {
    case GAME_RESTART:
      if (game_restart()) { // true when initialization is done
        gameStatus = GAME_ONGOING;
      }
      break;
      
    case GAME_ONGOING:
      if (game_ongoing()) { // true if the ball hits a block
        print_score(SCORE_X, SCORE_Y, score);
        ToneWithMute(NOTE_C3,40);
      }
      if (BlocksLeft() == 0) {
        gameStatus=GAME_RESTART;
      }
      break;
      
    case GAME_LOST:
      if (game_new_ball()) {
        if (balls > 0) {
          gameStatus = GAME_ONGOING;
        } else {
          print_game_over();
          gameStatus = GAME_OVER;
        }
      }
      break;
      
    case GAME_OVER:
      if (game_new_game()) { // true if A or B button is pushed
        gameStatus = GAME_RESTART;
        erase_game_over();
        game_initialize();
      }
  }

  if ((gameStatus == GAME_ONGOING) || (gameStatus == GAME_RESTART)) 
    if (!game_move_ball())
      gameStatus = GAME_LOST;
  game_move_racket();
  
  arduboy.display();
}
