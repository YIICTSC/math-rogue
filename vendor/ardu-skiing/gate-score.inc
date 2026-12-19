// controleer of je door de vlaggen bent gegaan zonder een poortje te raken
void bereken_score() {
 if (z == 63) {                                      // onderste regel?
  if (score2 == 7) 
   {score++;}
 else {score--;}
  if (score > 99) {score = 99;}                      // is score > 99 maak score 99
  if (score < -99) {score = -99;}                    // is score < -99 maak score -99
 }
}
