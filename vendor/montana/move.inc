// verplaats de kaart onder de cursor positie en leg hem op zijn plaats
void verplaats() {
 tip = 1;                                             // reset controle hints geven
 card = spel[Cx][Cy];                                 // back-up kaart onder cursor
 if (card==1 || card==14 || card==27 || card==40) {   // ligt er een 2?
  for (y = 0; y < 4; y++){                            // doorloop alle kaarten 1e kolom
   if (spel[0][y] == 98) {                            // is dit een vrije plaats
    spel[0][y] = card;                                // verplaats kaart naar nieuwe positie
    spel[Cx][Cy] = 98;                                // wis kaart op oude positie
    y = 5;                                            // breek loep af
    tip = 0;                                          // reset controle hints geven
   }
  }
 }
 else {
  for (y = 0; y < 4; y++) {                           // doorloop alle rijen met kaarten
   for (x = 0; x < 12; x++) {                         // doorloop alle kolommen met kaarten
    if (spel[x][y] == card - 1) {                     // zoek de kaart die voor cursor komt
      if (spel[x + 1][y] == 98) {                     // is de plaats hierachter vrij?
        spel[x + 1][y] = card;                        // verplaats kaart naar nieuwe positie
        spel[Cx][Cy] = 98;                            // wis kaart op oude positie
        x = 13; y = 4;                                // breek loep af
        tip = 0;                                      // reset controle hints geven
      }
    }
   }
  }
 }
 game = 3;                                            // ga terug naar invoer toetsen
}
