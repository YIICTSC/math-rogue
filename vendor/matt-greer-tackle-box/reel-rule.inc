    if (frame % 30 == 0) {
        reelLevel = max(reelLevel - currentFish.pull, 0);
    }

    if (arduboy.justPressed(A_BUTTON)) {
        Sfx::menuTick();
        uint8_t playerPull = State::gameState.hasProPole ? 15 : 10;
        reelLevel = min(WIDTH - 2, reelLevel + playerPull);
    }
