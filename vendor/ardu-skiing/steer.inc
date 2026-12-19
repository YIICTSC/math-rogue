// lees invoer knoppen en verplaats speler
void invoer() {
 if (arduboy.pressed(LEFT_BUTTON)) {                 // wordt er op de linker knop gedrukt?
   x = x - 4;                                        // verplaats speler 2 px naar links
   if (x < 14) {x = 14;}                             // zorg dat speler binnen piste blijft
 }
 if (arduboy.pressed(RIGHT_BUTTON)){                 // wordt er op de rechter knop gedrukt?
  x = x + 4;                                         // verplaats speler 2 px naar rechts
  if (x > veld - 14) {x = veld - 14;}                // zorg dat speler binnen piste blijft
 }
}
