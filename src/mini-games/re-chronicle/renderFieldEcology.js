/** Four local field species, drawn as new silhouettes, not only palette swaps. */
export function drawLocalForm(form,h){
 const {poly,dot,line,k,c,clock}=h, dark=0x252638,light=0xfff1d8;
 if(form==='rimeLace'){const wing=2*Math.sin(clock*.14);
   poly([[-2,-19],[-16,-27-wing],[-21,-16],[-13,-9],[-4,-12]],c);
   poly([[1,-19],[14,-31+wing],[23,-19],[18,-10],[3,-13]],c);
   line(-18,-17,-6,-16,1,light);line(6,-15,16,-22,1,light);poly([[-3,-19],[1,-24],[5,-18],[1,-7]],dark);dot(2,-20,2,light);
 }else if(form==='marbleHare'){poly([[-17,-7],[-12,-19],[-1,-24],[8,-19],[15,-12],[17,-6],[2,-1]],c);
  poly([[1,-21],[-12,-26],[-15,-34],[-3,-31],[6,-20]],dark);poly([[6,-21],[11,-35],[19,-34],[14,-20]],c);
  line(-10,-11,-1,-18,2,light);line(-1,-18,3,-12,2,light);line(-14,-5,-20,-2,3,light);line(6,-3,16,-2,2,light);dot(11,-13,2,dark);
 }else if(form==='lensCrab'){poly([[-18,-6],[-15,-18],[-5,-31],[9,-27],[14,-12],[11,-5]],c);
  poly([[-12,-18],[-3,-27],[6,-23],[4,-13],[-6,-10]],dark);
  line(-5,-15,2,-22,2,light);line(6,-22,12,-35,3,c);line(9,-12,19,-19,3,c);dot(12,-11,3,light);
  for(const a of [-10,-3,4])line(a,-6,a-5+k,-1,2,light);
 }else if(form==='flyMask'){poly([[-12,-12],[-11,-22],[11,-22],[13,-13],[5,-7],[0,-8],[-5,-7]],c);
  poly([[-7,-17],[-2,-15],[-7,-13]],dark);poly([[3,-16],[9,-18],[8,-13]],dark);
  line(-8,-21,-17,-29,2,light);line(7,-22,12,-31,2,light);line(-5,-7,-10-k,-2,3,c);line(4,-7,10+k,-2,3,c);
 }else return false;return true;
}