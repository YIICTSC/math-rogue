  //in advanced game mode, if the current suit == the card's
  //suit it gets a +1 power boost

  //If card(s) have abilities it will also affect their power
  if (game_mode == GAME_MODE_ADVANCED) {
    if (pCard.suit == current_suit) pCard.power++;
    //look at the opponent's card to see if it has an ability (if of a different suit)
    if ((cCard.ability > -1) && (cCard.suit != pCard.suit)) {
      if ((cCard.ability == ABILITY_MAGIC) || (cCard.ability == ABILITY_HUNT)) {
        pCard.power -= 2;
      } else {
        pCard.power --;
      }
    }

    if (cCard.suit == current_suit) cCard.power++;
    //look at the opponent's card to see if it has an ability (if of a different suit)
    if ((pCard.ability > -1) && (cCard.suit != pCard.suit)) {
      if ((pCard.ability == ABILITY_MAGIC) || (pCard.ability == ABILITY_HUNT)) {
        cCard.power -= 2;
      } else {
        cCard.power --;
      }
    }
  }

  if (pCard.power == cCard.power) {
    if (last_winner == PLAYER_P) {
      //player still wins
      PLAYER_P_score++;
      round_winner[round_count - 1] = PLAYER_P;
    } else {
      PLAYER_C_score++;
      round_winner[round_count - 1] = PLAYER_C;
    }
  } else {
    if (pCard.power > cCard.power) {
      last_winner = PLAYER_P;
      PLAYER_P_score++;
      round_winner[round_count - 1] = PLAYER_P;
    } else {
      last_winner = PLAYER_C;
      PLAYER_C_score++;
      round_winner[round_count - 1] = PLAYER_C;
    }
  }
