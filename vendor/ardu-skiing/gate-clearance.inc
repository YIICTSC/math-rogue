 if (z == 18){score2 = 0;}                           // reset score2 teller
 if (z > c) {                                         // contr. of je tussen de vlaggen gaat
  if (x == x_old && verschil > -10 && verschil < 10) {val = 1;}  // L ski recht. raakt vlag
  if (x == x_old && verschil > -58 && verschil < -38) {val = 2;} // R ski recht. raakt vlag
  if (x < x_old && verschil > -14 && verschil < 12) {val = 1;}   // L ski links. raakt vlag
  if (x < x_old && verschil > -63 && verschil < -37) {val = 2;}  // R ski links. raakt vlag
  if (x > x_old && verschil > -11 && verschil < 15) {val = 1;}   // L ski rechts. raakt vlag
  if (x > x_old && verschil > -60 && verschil < -34) {val = 2;}  // R ski rechts. raakt vlag
  if (verschil < -12 && verschil > -36) {score2++;}  // ski's tussen vlagen? ja: 1 punt erbij
 }
