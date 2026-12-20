// All numbers, schedules, and map choices below are new Letterpress Paths data.
// Columns 0..7; shelves 0=upper and 1=lower, both ends solid.
struct Route{int goal,period,rest,offset,cross,doorDelay;};
static constexpr Route courses[]={
 {2,70,15,6,(1<<3)|(1<<5),3},
 {2,74,17,13,(1<<2)|(1<<5),17},
 {3,68,17,18,(1<<2)|(1<<4),8},
 {3,82,21,7,(1<<3)|(1<<6),29},
 {3,80,22,31,(1<<2)|(1<<5),35},
 {3,76,23,26,(1<<3)|(1<<5),19},
 {4,86,25,24,(1<<2)|(1<<4)|(1<<6),4},
 {4,82,27,20,(1<<3)|(1<<5),38},
 {2,70,14,11,(1<<3)|(1<<5),7}
};
