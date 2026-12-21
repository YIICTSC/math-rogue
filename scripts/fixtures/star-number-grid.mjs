// Authored proof oracle: deliberately separate from the shipping kernel.
export const StarGrid={
  "short": {
    "grid": "1200341221434321",
    "solve": "1234341221434321",
    "decisions": 2
  },
  "full": [
    {
      "grid": "4230314220141023",
      "solve": "4231314223141423",
      "decisions": 3
    },
    {
      "grid": "4310124324300120",
      "solve": "4312124324313124",
      "decisions": 4
    },
    {
      "grid": "4320123000133140",
      "solve": "4321123424133142",
      "decisions": 5
    },
    {
      "grid": "2031300403120240",
      "solve": "2431312443121243",
      "decisions": 6
    },
    {
      "grid": "0034030130002413",
      "solve": "1234432131422413",
      "decisions": 7
    },
    {
      "grid": "4003000134020034",
      "solve": "4123234134121234",
      "decisions": 8
    },
    {
      "grid": "1240000024300100",
      "solve": "1243431224313124",
      "decisions": 9
    },
    {
      "grid": "0100300000301024",
      "solve": "2143341242311324",
      "decisions": 10
    }
  ]
};
export function starGridSequence(goal,given,cursor,pencil=1){
 const sequence=[];
 for(let i=0;i<16;i++){
  if(given[i]!=='0') continue;
  while(cursor%4>i%4){sequence.push(1);cursor--;}
  while(cursor%4<i%4){sequence.push(2);cursor++;}
  while((cursor>>2)>(i>>2)){sequence.push(4);cursor-=4;}
  while((cursor>>2)<(i>>2)){sequence.push(8);cursor+=4;}
  while(pencil!==+goal[i]){sequence.push(16);pencil=(pencil+1)%5;}
  sequence.push(32);
 }
 return sequence;
}
