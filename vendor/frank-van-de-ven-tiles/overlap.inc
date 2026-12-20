byte past_tegel(){
 control = 0;                                        // bij 1 staat er iets onder de cursor
 for (x = 0; x < maat[keus][0]; x++){                // loep doorloopt alle x posities
  for (y = 0; y < maat[keus][1]; y++){               // loep doorloopt alle y posities
   if (vorm[keus*4+y][x] == 1){                      // ligt hier zichtbaar deel tegel?
    if (bord[x+Cx][y+Cy] != 8) {control++;}          // staat er iets onder verhoog control
   }
  }
 }
 if (control > 1) {control = 1;}                     // 1: er staat iets onder de cursortegel
 return control;
}
