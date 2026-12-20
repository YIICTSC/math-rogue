  if (arduboy.pressed(RIGHT_BUTTON) && (player_x < X_MAX)) player_x++;
  if (arduboy.pressed(LEFT_BUTTON) && (player_x > 0)) player_x--;
  if (arduboy.pressed(DOWN_BUTTON) && (player_y < Y_MAX)) player_y++;
  if (arduboy.pressed(UP_BUTTON) && (player_y > Y_MIN)) player_y--;
