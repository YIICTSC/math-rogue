// Timings measured in the new 30 Hz courier engine, not upstream data.
export function steering(marks,tick,skip=new Set()){
 const i=marks.findIndex((m,j)=>m[1]!==3&&!skip.has(j)&&(m[3]-(m[1]===1?14:11))===tick);
 return i<0?0:marks[i][1]===1?32:16;
}
export function targets(marks){
 return marks.flatMap(([x,kind,done,at],i)=>kind===3?[]:[[at-(kind===1?14:11),kind===1?32:16,i,kind]]);
}
