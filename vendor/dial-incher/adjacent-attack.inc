bool attackPlayer(byte face) {
    // Moves to attack adjacent player
    int distanceX = playerX - facesX[face];
    int distanceY = playerY - facesY[face];
    bool moved = false;

    if(abs(distanceX) < 2 && abs(distanceY) < 2) {
        moved = true;
        int roll = random(100);
        if(roll < faceAttack) {
            facesX[face] = playerX;
            facesY[face] = playerY;
            checkPlayerDeath();
        }
    }
    return moved;
}
