byte contoleer_rijen() {
 control = 0;                                         // bij 1 zijn er complete rijen gezien
 memset (vol,0,sizeof(vol));                          // reset
 for (x = 0; x < 8; x++) {                            // doorloop alle rijen op x as
  vol2 = 0;                                           // reset teller
  for (y = 0; y < 8; y++) {                           // doorloop alle overige y posities
  if (bord[x][y] != 0) {vol2++;}                      // als hier een tegel ligt: teller +1
  }
  if (vol2 == 8){vol[x] = 1; control = 1;}            // als hele rij vol zit: sla x nr op
 }
 for (y = 0; y < 8; y++) {                            // doorloop alle rijen op x as
  vol2 = 0;                                           // reset teller
  for (x = 0; x < 8; x++) {                           // doorloop alle overige y posities
  if (bord[x][y] != 0) {vol2++;}                      // als hier een tegel ligt, teller +1
  }
  if (vol2 == 8){vol[y+8] = 1; control = 1;}          // als hele rij vol zit: sla y nr op
 }
 return control;
}
