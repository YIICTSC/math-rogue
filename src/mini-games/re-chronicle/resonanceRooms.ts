import type { Room } from './world.ts';

export type ResonanceRoomId='resonanceWalk'|'resonanceShaft'|'resonanceCistern'|'resonanceGallery';

/** Four hand-authored connecting floors. Moving platforms use the simulation's shared lift clock. */
export function makeResonanceRooms(classroomFloor: number): Record<ResonanceRoomId,Room> {
  return {
    resonanceWalk:{
      width:2448,height:420,floor:344,save:{x:185,y:344},platforms:[],
      oneWayPlatforms:[[270,311,140,12],[415,286,135,12],[535,256,170,12],[703,295,135,12],
        // A second balcony rises off the promenade and rejoins it at the eastern gate.
        [982,302,150,12],[1107,260,155,12],[1247,218,170,12],[1392,172,186,12],
        [1560,172,168,12],[1720,210,190,12],[1882,252,120,12],[1994,292,190,12]],
      passages:[
        {link:'resonanceGate',at:{x:90,y:344},to:'echoBelfry',spawn:{x:1117,y:300}},
        {link:'resonanceRise',at:{x:620,y:256},to:'resonanceShaft',spawn:{x:136,y:940}},
        {link:'resonanceDrain',at:{x:2320,y:344},to:'resonanceCistern',spawn:{x:148,y:366}},
      ],
    },
    resonanceShaft:{
      width:900,height:1008,floor:940,save:{x:171,y:940},platforms:[],
      oneWayPlatforms:[[170,890,145,12],[425,837,135,12],[182,783,142,12],[425,728,135,12],
        [182,674,142,12],[425,621,146,12],[525,565,195,12],[175,565,140,12],
        [420,514,140,12],[525,309,210,12],[181,463,118,12],[410,414,110,12],[183,365,110,12],[413,315,110,12],
        [185,265,111,12],[412,218,131,12],[523,178,138,12],[665,143,165,12]],
      movingPlatforms:[{from:{x:296,y:940},to:{x:296,y:175},width:119,period:510}],
      passages:[
        {link:'resonanceRise',at:{x:78,y:940},to:'resonanceWalk',spawn:{x:568,y:256}},
        {link:'resonanceUpper',at:{x:785,y:143},to:'resonanceGallery',spawn:{x:213,y:210}},
      ],
    },
    resonanceCistern:{
      width:1280,height:446,floor:366,save:{x:184,y:366},platforms:[],
      floorSegments:[[0,380],[516,306],[976,304]],
      oneWayPlatforms:[[385,332,118,12],[830,305,116,12],[424,399,66,12],[866,411,64,12]],
      passages:[
        {link:'resonanceDrain',at:{x:94,y:366},to:'resonanceWalk',spawn:{x:2250,y:344}},
        {link:'resonanceLower',at:{x:1160,y:366},to:'resonanceGallery',spawn:{x:135,y:412}},
      ],
    },
    resonanceGallery:{
      width:1060,height:480,floor:412,save:{x:574,y:412},platforms:[],
      oneWayPlatforms:[[85,210,164,12],[235,244,110,12],[325,280,113,12],[407,320,115,12],[490,366,120,12],
        [640,305,144,12],[737,254,137,12],[815,210,118,12]],
      passages:[
        {link:'resonanceLower',at:{x:80,y:412},to:'resonanceCistern',spawn:{x:1100,y:366}},
        {link:'resonanceUpper',at:{x:165,y:210},to:'resonanceShaft',spawn:{x:724,y:143}},
        {link:'resonanceReturn',at:{x:936,y:412},to:'rememberedClassroom',spawn:{x:1342,y:classroomFloor}},
      ],
    },
  };
}
