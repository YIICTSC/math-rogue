void handleInput()
{
    static bool wasNoroomSoundPlayed = false;
    bool rope_extended = false;
    
    if (ardu.pressed(LEFT_BUTTON)) game.moveChopper(DIRECTION_LEFT);
    else if (ardu.pressed(RIGHT_BUTTON)) game.moveChopper(DIRECTION_RIGHT); 
    
    if (ardu.pressed(DOWN_BUTTON) || ardu.pressed(A_BUTTON)) {
        rope_extended = game.commandRope(ROPE_EXTEND);
        if (!rope_extended && game.chopper.dudes_onboard >= CHOPPER_CAPACITY && !wasNoroomSoundPlayed) {
            sound.tones(sfx_noroom);
            wasNoroomSoundPlayed = true;
        }
    }
    else wasNoroomSoundPlayed = false;
    
    if (ardu.pressed(UP_BUTTON) || (ardu.pressed(A_BUTTON) && !rope_extended)) {
        game.commandRope(ROPE_RETRACT);
    }
}
