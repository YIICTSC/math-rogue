bool validateMove(byte x, byte y) {
    if(x < 0 || x > MAX_X) {
        return false;
    }
    if(y < 0 || y > MAX_Y) {
        return false;
    }
    if(checkOccupiedBlocks(x,y)) {
        return false;
    }
    if(checkOccupiedHazards(x,y)) {
        return false;
    }
    if(x == keyX && y == keyY && goalLocked) {
        return false;
    }
    if(x == goalX && y == goalY) {
        return false;
    }

    return true;
}
