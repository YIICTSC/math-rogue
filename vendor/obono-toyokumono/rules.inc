// Gameplay function definitions copied unchanged from OBONO's MIT Toyokumono.
// OBONO / ArduboyWorks @ d4b1f041789dcd1d71907654e4025d613b4ab420 toyokumono/game.cpp
// No original data.h, sprites, sounds, original drawing functions, ROM or machine layer.
void initGame(void)
{
    gameFrames = 0;
    memset(clouds, 0, sizeof(clouds));
    memset(grounds, 0, sizeof(grounds));
    memset(flowers, 0, sizeof(flowers));
    memset(dots, 0, sizeof(dots));
    cloudIndex = 0;
    flowerIndex = 0;
    currentWind = targetWind = currentWindGap = targetWindGap = 0;
    windKeepFrames = CALM_FRAMES;

    if (isInstruction) {
        instructionPage = 0;
        state = STATE_INSTRUCTION;
    } else {
        lastScore = 0;
        score = 0;
        scoreY = 0;
        if (state != STATE_OVER) {
            playerX = (WIDTH / 2) << DECIMAL_BITS;
            playerY = 12 << DECIMAL_BITS;
            playerVx = playerVy = 0;
        }
        elements = 100;
        endureFrames = ENDURE_FRAMES_MAX;
        counter = 2 * FPS;
        state = STATE_START;
        ab.playScore(soundStart, SND_PRIO_START);
    }
    led.v = 0;
    isInvalid = true;
}

static void handleStart(void)
{
    updateDots();
    updatePlayer();
    if (--counter == 0) {
        record.playCount++;
        isRecordDirty = true;
        state = STATE_PLAYING;
    }
    isInvalid = true;
}

static void handlePlaying(void)
{
    gameFrames++;
    record.playFrames++;
    isRecordDirty = true;
    uint8_t cloudsCount = updateClouds();
    uint8_t plantsCount;
    isFast = false;
    for (uint8_t i = 0; i < 8; i++) {
        plantsCount = updateGrounds();
        if (elements > 0 || cloudsCount > 0) break;
        isFast = true;
    }
    updateFlowers();
    updateDots();
    updatePlayer();
    updateWind();

    if (elements == 0 && cloudsCount == 0 && plantsCount == 0) {
        /*  Game over  */
        isHiscore = enterScore(score);
        writeRecord();
        flashLed(8, 8, 8);
        overFrames = 0;
        state = STATE_OVER;
        ab.playScore(soundOver, SND_PRIO_OVER);
    } else if (ab.buttonDown(A_BUTTON)) {
        /*  Pause  */
        playSoundClick();
        clearMenuItems();
        addMenuItem(F("CONTINUE"), onContinue);
        addMenuItem(F("RESTART GAME"), onConfirmRetry);
        addMenuItem(F("BACK TO TITLE"), onConfirmQuit);
        setMenuCoords(19, 23, 89, 17, true, true);
        setMenuItemPos(0);
        writeRecord();
        state = STATE_MENU;
    }
    isInvalid = true;
}

static void handleOver(void)
{
    gameFrames++;
    updateGrounds();
    updateFlowers();
    updateDots();
    updatePlayer();
    overFrames++;
    if (overFrames >= FPS * 8) {
        isTitleAnimation = true;
        state = STATE_LEAVE;
    } else if (overFrames >= FPS) {
        if (ab.buttonDown(A_BUTTON)) {
            onQuit();
        } else if (ab.buttonDown(B_BUTTON)) {
            onRetry();
        }
    }
    isInvalid = true;
}

static uint8_t updateClouds(void)
{
    uint8_t ret = 0;
    for (CLOUD_T *p = clouds; p < &clouds[CLOUDS_MAX]; p++) {
        if (p->life == 0) continue;
        int16_t wind = currentWind + currentWindGap * (p->y - 12) / 12;
        p->x = loopWithinWidth(p->x + wind);
        p->life--;
        if (p->life < 120) {
            uint8_t gx = p->x >> DECIMAL_BITS;
            uint8_t groundIndex = gx >> 3, odd = gx & 7;
            wetGround(groundIndex, 8 - odd);
            if (odd > 0) wetGround(circulate(groundIndex, 1, GROUNDS_MAX), odd);
        }
        ret++;
    }
    return ret;
}

static void newCloud(int16_t x, int8_t y)
{
    CLOUD_T *p = &clouds[cloudIndex];
    p->x = loopWithinWidth(x - (IMG_CLOUD_W / 2 << DECIMAL_BITS));
    p->y = y - IMG_CLOUD_H / 2;
    p->life = CLOUD_LIFE_MAX;
    cloudIndex = (cloudIndex + 1) % CLOUDS_MAX;
    ab.playScore(soundCloud, SND_PRIO_CLOUD);
}

static void wetGround(uint8_t groundIndex, uint8_t n)
{
    GROUND_T *p = &grounds[groundIndex];
    addWithLimit(p->wet, n, GROUND_WET_MAX);
}

static uint8_t updateGrounds(void)
{
    uint8_t ret = 0;
    uint8_t dry = (gameFrames >= 18000) ? gameFrames / 3600 - 2 : 2; 
    for (uint8_t i = 0; i < GROUNDS_MAX; i++) {
        GROUND_T *p = &grounds[i];
        if (!isInstruction) subWithLimit(p->wet, dry, 0);
        uint8_t wetLevel = p->wet / 512; // 0~7
        if (p->growth == 0) {
            if (wetLevel == 3 || wetLevel == 4) {
                addWithLimit(p->power, PLANT_POWER_SPROUT, PLANT_POWER_MAX);
                if (p->power == PLANT_POWER_MAX) {
                    // Sprout
                    p->growth = 1;
                    p->life = PLANT_LIFE_MAX;
                    flashLed(0, 4, 0);
                    for (uint8_t j = 0; j < 8; j++) {
                        newDot(i * IMG_GROUND_W + 3, 60, random(91) - 45, -48 - random(49));
                    }
                    ab.playScore(soundSprout, SND_PRIO_SPROUT);
                }
            } else {
                p->power = 0;
            }
        } else if (p->power == 0) {
            // Decay
            subWithLimit(p->growth, PLANT_DECAY, 0);
        } else {
            if (wetLevel == 0 || wetLevel == 7) {
                p->power--;
                if (p->power == PLANT_POWER_FINE) {
                    // Damage
                    flashLed(2, 1, 0);
                    ab.playScore(soundDamage, SND_PRIO_DAMAGE);
                } else if (p->power == 0) {
                    // Wither
                    flashLed(6, 0, 0);
                    ab.playScore(soundWither, SND_PRIO_WITHER);
                }
            } else {
                if (p->power < PLANT_POWER_MAX) {
                    // Recover
                    addWithLimit(p->power, PLANT_POWER_RECOVER, PLANT_POWER_MAX);
                } else {
                    // Grow
                    if (wetLevel == 3 || wetLevel == 4) {
                        p->growth += 4;
                    } else if (wetLevel == 2 || wetLevel == 5) {
                        p->growth += 2;
                    } else if (wetLevel == 1 || wetLevel == 6) {
                        p->growth++;
                    }
                }
                p->life--;
                if (p->life == 0) {
                    if (p->power > PLANT_POWER_FINE) {
                        // Scatter flowers
                        uint8_t points = (p->growth >> (PLANT_HEIGHT_SHIFT + 2)) + 1;
                        score += points;
                        elements += points * 2;
                        int8_t x = i * IMG_GROUND_W;
                        int8_t y = 60 - (p->growth >> PLANT_HEIGHT_SHIFT);
                        for (uint8_t i = 0; i < points; i++) {
                            newFlower(x + 6 - (i & 1) * 6 - !i * 3, y);
                            y += 4;
                            flowerIndex = (flowerIndex + 1) % FLOWERS_MAX;
                        }
                        flashLed(4, 0, 8);
                        ab.playScore(soundScatter, SND_PRIO_SCATTER);
                    } else {
                        // Wither
                        flashLed(6, 0, 0);
                        ab.playScore(soundWither, SND_PRIO_WITHER);
                    }
                    p->power = 0;
                }
            }
        }
        if (p->growth > 0 && p->power > 0 || wetLevel >= 3) ret++;
    }
    return ret;
}

static void updateFlowers(void)
{
    for (FLYING_T *p = flowers; p < &flowers[FLOWERS_MAX]; p++) {
        if (p->y <= 0) continue;
        p->x = loopWithinWidth(p->x + p->vx);
        p->y += p->vy;
        subWithLimit(p->vy, 1, -128);
    }
}

static void newFlower(int8_t x, int8_t y)
{
    FLYING_T *p = &flowers[flowerIndex];
    p->x = loopWithinWidth((x * 2 + 1) << (DECIMAL_BITS - 1));
    p->y = y << DECIMAL_BITS;
    p->vx = random(33) - 16;
    p->vy = random(17) - 8;
    flowerIndex = (flowerIndex + 1) % FLOWERS_MAX;
}

static void updatePlayer(void)
{
    /*  Move  */
    playerVx = playerVx * 7 / 8;
    playerVy = playerVy * 7 / 8;
    if (ab.buttonPressed(LEFT_BUTTON))  playerVx -= PLAYER_ACCEL;
    if (ab.buttonPressed(RIGHT_BUTTON)) playerVx += PLAYER_ACCEL;
    if (ab.buttonPressed(UP_BUTTON))    playerVy -= PLAYER_ACCEL;
    if (ab.buttonPressed(DOWN_BUTTON))  playerVy += PLAYER_ACCEL;
    playerX = loopWithinWidth(playerX + playerVx);
    playerY += playerVy;
    playerY = clamp(playerY, 0, ((PLAYER_Y_MAX + 1) << DECIMAL_BITS) - 1);
    playerImgIndex = 4 - (playerVy < -PLAYER_ACCEL) * 3 - (playerVx < -PLAYER_ACCEL)
                       + (playerVy >  PLAYER_ACCEL) * 3 + (playerVx >  PLAYER_ACCEL);
    if (elements > 0 && random(16) == 0) {
        newDot((playerX >> DECIMAL_BITS) + random(6) - 3,
               (playerY >> DECIMAL_BITS) + random(3) + 1, 90, currentWind);
    }
    if (state != STATE_PLAYING) return;

    /*  Summon a cloud  */
    if (endureFrames > 0) endureFrames--;
    if (elements > 0 && (ab.buttonDown(B_BUTTON) || endureFrames == 0) && clouds[cloudIndex].life == 0) {
        newCloud(playerX, playerY >> DECIMAL_BITS);
        elements--;
        uint8_t endureNext = (elements < 220) ? 120 - elements / 2 : 10;
        addWithLimit(endureFrames, endureNext, ENDURE_FRAMES_MAX);
    }
    if (elements <= 10 && gameFrames % (FPS / 2) == 0 || elements <= 20 && gameFrames % FPS == 0) {
        ab.playScore(soundWarn, SND_PRIO_WARN);
    }
}

static void updateWind(void)
{
    int16_t diff = targetWind - currentWind;
    if (diff != 0) currentWind += (diff > 0) ? 1 : -1;
    diff = targetWindGap - currentWindGap;
    if (diff != 0) currentWindGap += (diff > 0) ? 1 : -1;
    if (--windKeepFrames <= 0) {
        int8_t range = min((gameFrames - 1500) >> 8, 120);
        targetWind = random(range * 2 + 1) - range;
        if (range > 16) {
            range = (range - 16) / 2;
            targetWindGap = random(range * 2 + 1) - range;
        } else {
            targetWindGap = 0;
        }
        uint16_t minFrames = max(360 - (gameFrames >> 6), 60);
        windKeepFrames = random(600 - minFrames) + minFrames;
    }
}

static void flashLed(uint8_t r, uint8_t g, uint8_t b)
{
    led.r = r;
    led.g = g;
    led.b = b;
    led.v = 15;
}

static void onContinue(void)
{
    playSoundClick();
    state = STATE_PLAYING;
    isInvalid = true;
}

static void onConfirmRetry(void)
{
    int16_t y = getMenuItemPos() * 6 + 25;
    setConfirmMenu(y, onRetry, onContinue);
}

static void onRetry(void)
{
    initGame();
}

static void onConfirmQuit(void)
{
    int16_t y = getMenuItemPos() * 6 + 25;
    setConfirmMenu(y, onQuit, onContinue);
}

static void onQuit(void)
{
    playSoundClick();
    state = STATE_LEAVE;
}
