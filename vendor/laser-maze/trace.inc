// teken laserstraal
void teken_laser(){
 lijn = 1;                                   // stel laserstraal in op rechte lijn
 for (x = 0; x < 5; x++){                    // loep loopt horizontaal door de posities
  for (y = 0; y < 5; y++){                   // loep loopt verticaal door de posities
    einde2[y][x] = 0;                        // wis de lijnenteller
    if (bezet[y][x] == 3){                   // is de vorige keer een doel geraakt?
     bezet[y][x] = 2;}                       // ja, wis de doel teller 
  }
 }
 doel2 = doel;                               // reset de doel teller
 stack_nr = 1;                               // reset stack nr. (1 is 1e plaats. 0 is klaar)
 stack[stack_nr][0] = Lx;                    // zet x startpositie laser op stack
 stack[stack_nr][1] = Ly;                    // zet y startpositie laser op stack
 stack[stack_nr][2] = spel[Ly][Lx] - 18;     // zet richting laserstraal op stack
 stack[stack_nr][3] = lijn;                  // zet soort laserstaal (recht/ punten) op stack
 while (stack_nr > 0) {                      // teken laser stralen tot stack leeg is
  einde = 0;                                 // reset einde laserstraal marker
  LSx = stack[stack_nr][0];                  // haal startpositie x laserstraal van stack
  LSy = stack[stack_nr][1];                  // haal startpositie y laserstraal van stack
  Lr = stack[stack_nr][2];                   // haal richting laserstraal van stack
  lijn = stack[stack_nr][3];                 // haal soort laserstraal van stack
  stack_nr--;                                // verlaag stackpointer met 1
  do {
    if (Lr == 0) {Rx = 0;  Ry = -1;}          // stel richting laser vast (= richting 0)
    if (Lr == 1) {Rx = 1;  Ry = 0;}           // stel richting laser vast (= richting 1)
    if (Lr == 2) {Rx = 0;  Ry = 1;}           // stel richting laser vast (= richting 2)
    if (Lr == 3) {Rx = -1; Ry = 0;}           // stel richting laser vast (= richting 3)
   LSx = LSx + Rx;                            // bereken nieuwe x positie
   LSy = LSy + Ry;                            // bereken nieuwe y positie
    if (LSx < 0 || LSx > 4) {einde = 1;}      // laserstraal buiten speelveld is einde
    if (LSy < 0 || LSy > 4) {einde = 1;}      // laserstraal buiten speelveld is einde
   if (einde == 0) {
    zoek = spel[LSy][LSx] * 4 + Lr;            // locatie laserstraal in opzoektabel
    nr0 = pgm_read_byte (&tabel[zoek][0]);
    nr1 = pgm_read_byte (&tabel[zoek][1]);
    nr2 = pgm_read_byte (&tabel[zoek][2]);
    nr3 = pgm_read_byte (&tabel[zoek][3]);
    nr4 = pgm_read_byte (&tabel[zoek][4]);
    nr5 = pgm_read_byte (&tabel[zoek][5]);
    if (nr1 > 0) {                            // moet er een horizontale lijn getekend worden
     for (z = 0; z < nr1; z = z + lijn)        // loep om lijn van pixels te tekenen
      {arduboy.drawPixel((LSx*12+47+nr0+z),(LSy*12+7));}  // teken een lijn van pixels
     einde2[LSy][LSx]++;                      // verhoog lijnen teller met 1
    }
    if (nr3 > 0) {                            // moet er een verticale lijn getekend worden?
     for (int z = 0; z < nr3; z = z + lijn)      // loep om lijn van pixels te tekenen
      {arduboy.drawPixel((LSx*12+53),(LSy*12+1+nr2+z));}  // teken een lijn van pixels
     einde2[LSy][LSx]++;                      // verhoog lijnen teller met 1
    }
    if (nr5 == 5 && lijn == 1) {              // moet er een ingekleurd doel komen?
     Sprites::drawSelfMasked((LSx*12+49),(LSy*12+3), pion, spel[LSy][LSx]+13); // print doel
      if (bezet[LSy][LSx] == 2) {             // kijk of dit doel nog niet geraakt is
       doel2--;                               // verlaag doel teller
       bezet[LSy][LSx] = 3;                   // noteer dat dit doe geraakt is
      }
    }
    if (nr5 == 6 && lijn == 2) {              // moet er een ingekleurd doel komen?
     Sprites::drawSelfMasked((LSx*12+49),(LSy*12+3), pion, spel[LSy][LSx]+13); // print doel
      if (bezet[LSy][LSx] == 2) {             // kijk of dit doel nog niet geraakt is
       doel2--;                               // verlaag doel teller
       bezet[LSy][LSx] = 3;                   // noteer dat dit doe geraakt is
      }
    }
   if (nr4 < 4){Lr = nr4;}                    // pas richting aan
   if (nr4 == 4) {einde = 1;}                 // indien obstakel einde laserstraal
   if (nr5 < 4) {                             // is er een halfdoorlatende spiegel?
    stack_nr++;                               // verhoog stack pointer met 1
    stack[stack_nr][0] = LSx;                 // zet x positie laser op stack
    stack[stack_nr][1] = LSy;                 // zet y positie laser op stack
    stack[stack_nr][2] = nr5;                 // zet richting laserstraal op stack
    stack[stack_nr][3] = lijn;                // set soort laserstraal op stack
     if(spel[LSy][LSx] > 6 && spel[LSy][LSx] < 9) { // staat hier een prisma?
      stack[stack_nr][3] = 2;}                // sla gestippelde laserstraal op
   }
    if(einde2[LSy][LSx] > 10) {einde = 1;}    // zit de laserstraal in een loep?
  }
  }
   while (einde == 0);                         // is einde laserstraal bereikt?
  }
}
