void faceMove(byte face) {
    // Player is not adjacent, move randomly
    byte possibleX[9] = {0};
    byte possibleY[9] = {0};
    bool movePossible[9] = {0};

    // Populate adjacent spaces
    int c = 0; // Count tiles
    for(int x=-1; x<2; x++) {
        for(int y=-1; y<2; y++) {
            possibleX[c] = facesX[face] + x;
            possibleY[c] = facesY[face] + y;
            movePossible[c] = validateMove(possibleX[c],possibleY[c]);
            c++;
        }
    }

    // Move to a random valid position
    int roll = random(9);
        for(byte i=0; i<FACE_RETRY; i++) {
            if(movePossible[roll]) {
                facesX[face] = possibleX[roll];
                facesY[face] = possibleY[roll];
                break;
            } else {
                roll = random(9);
            }
        }
}
