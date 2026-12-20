    // Advance Stage
    if(!goalLocked && playerX == goalX && playerY == goalY) {
        playerLevel = true;

    // Unlock Goal
    } else if(goalLocked && playerX == keyX && playerY == keyY) {
        goalLocked = false;

    // Move Faces
    } else {
        faceTurns();
    }
