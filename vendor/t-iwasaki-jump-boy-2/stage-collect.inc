        if (coin.qty == coin.norma2) {
          initKey();
        } else if (coin.qty == coin.norma1) {
          waitBall();
          enemyAppears();
          initSpring();
          activeEnemy();
        }
