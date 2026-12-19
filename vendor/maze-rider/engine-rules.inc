bool GameEngine::Move(){
//array[width * row + col]

  if(arduboy.justPressed(UP_BUTTON)){
    return ((movable(floorArray[indexAbove(character.getIndex())]) || validMoveGate(floorArray[indexAbove(character.getIndex())], UPGATE)) && character.getY() >6 );
    
  }
  else if(arduboy.justPressed(DOWN_BUTTON)){
    return ((movable(floorArray[indexBelow(character.getIndex())]) || validMoveGate(floorArray[indexBelow(character.getIndex())], DOWNGATE)) && character.getY() < 51);
    
  } 
  else if(arduboy.justPressed(LEFT_BUTTON)){
    return ((movable(floorArray[character.getIndex()-1]) || validMoveGate(floorArray[(character.getIndex()-1)], LEFTGATE)) && character.getX() >= 1);
    
  }
      
  else if(arduboy.justPressed(RIGHT_BUTTON)){
    return ((movable(floorArray[character.getIndex()+1]) || validMoveGate(floorArray[(character.getIndex()+1)], RIGHTGATE)) && character.getX() <120 );
    
  }
      
  else{
    return false;
  }

}

void GameEngine::Update(){
  //unpackFloor();
  character.moveChar(Move());
  
    if(isButton(getCharAtCharacter()) && (character.didMoved())){
      character.setMoved(false);
      if(buttonPressed)
        buttonPressed = false;
      else 
        buttonPressed = true;
      gateOperation();
    }
  
  //testfloor();
  
  if(upStair(getCharAtCharacter()) && character.didMoved()){
    character.setMoved(false);
    --floorLevel;
    unpackFloor();
  }
  if(downStair(getCharAtCharacter()) && character.didMoved()){
    character.setMoved(false);
    ++floorLevel;
    unpackFloor();
  }

  getPart(isPart(getCharAtCharacter()));

  nextLevel();
  pause();

  writeOver();
  
}


char GameEngine::getCharAtCharacter(){
  return floorArray[character.getIndex()];
}

void GameEngine::getPart(Parts part){
  if(part != Parts::nothing)
    uniParts[static_cast<int>(part)] = true;
}

bool GameEngine::allParts(){
  if(uniParts[0] && uniParts[1] && uniParts[2] && uniParts[3] && uniParts[4] ) 
    return true;
  else
    return false;
}
void GameEngine::resetParts(){
  for(int x = 0;x<5; ++x){
    uniParts[x] = false;}
}

GameState GameEngine::getState(){
  return STATE;
}

void GameEngine::setState(GameState state){
  STATE = state; 
}
void GameEngine::pause(){

  if(arduboy.justPressed(A_BUTTON)){
      setState(GameState::MENU);
  }
  if(arduboy.justPressed(B_BUTTON)) {
      setState(GameState::MAZE);
  }
  if(arduboy.justPressed(B_BUTTON) && arduboy.justPressed(A_BUTTON)){
      character.newLevel();
      resetParts();
      floorLevel = 0;
      setState(GameState::SELECT);
  }
}
void GameEngine::nextLevel(){
  if(allParts() && level == MaxLevel-1){
    highscoreUpdate();
    STATE = GameState::SELECT;
    
  }
  else if(allParts()){
    highscoreUpdate();
    character.newLevel();
    resetParts();
    floorLevel = 0;
    //levelsCleared[level] = true;
    ++level;
    unpackFloor();
    setState(GameState::NEXTLEVEL);
  }

    
}
void GameEngine::unpackFloor(){
  hasButton = false;
  buttonPressed = false;
  for(uint8_t i = 0; i < 189; ++i){
    floorArray[i] = static_cast<char>(pgm_read_byte_near(&floors[level][floorLevel][i]));
    if (isButton(pgm_read_byte_near(&floors[level][floorLevel][i])))
      hasButton = true;
  }
}

void GameEngine::replaceChar(char part, char replacement){
  for(uint8_t i = 0; i < 189; ++i){
        if(floorArray[i] == part)
          floorArray[i] = replacement;
      }    
}

void GameEngine::gateOperation(){
  if(buttonPressed)
    replaceChar(static_cast<char>(pgm_read_byte_near(&CLOSEDGATE)), static_cast<char>(pgm_read_byte_near(&OPENGATE)));
   else
     replaceChar(static_cast<char>(pgm_read_byte_near(&OPENGATE)), static_cast<char>(pgm_read_byte_near(&CLOSEDGATE)));

   
    
}

void GameEngine::writeOver(){
// ~ index   [2]
// o index   [0]
// l index   [1]
// = index   [3]
// z index   [4]

  if(uniParts[0]){
      replaceChar(static_cast<char>(pgm_read_byte_near(&WHEEL)), static_cast<char>(pgm_read_byte_near(&OPENSPACE)));
  }
  if(uniParts[1])
    replaceChar(static_cast<char>(pgm_read_byte_near(&STEM)), static_cast<char>(pgm_read_byte_near(&OPENSPACE)));
  if(uniParts[2])
    replaceChar(static_cast<char>(pgm_read_byte_near(&SEAT)), static_cast<char>(pgm_read_byte_near(&OPENSPACE)));    
  if(uniParts[3])
    replaceChar(static_cast<char>(pgm_read_byte_near(&PEDDELS)), static_cast<char>(pgm_read_byte_near(&OPENSPACE))); 
  if(uniParts[4])
    replaceChar(static_cast<char>(pgm_read_byte_near(&CRANK)), static_cast<char>(pgm_read_byte_near(&OPENSPACE)));
}    
