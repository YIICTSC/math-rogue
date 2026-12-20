export const lunarMarks=tape=>tape.split(';').filter(Boolean).map(line=>line.split(',').map(Number));
export function lunarInput({at,x,speed,lift,marks}){
 let mask=x<13?2:x>14?1:0;
 const next=marks.find(([goal,,status])=>status===0&&goal>=at-32);
 if(!next)return mask;
 const [goal,type]=next,dist=goal-at;
 if(type===2||type===1){
  if(!lift&&dist>4&&dist<=speed*(type===2?13:11))return mask|32;
  if(type===1&&lift>=7&&Math.abs(dist)<=24)return mask|16;
 }else if(lift<=3&&Math.abs(dist)<=22&&(type!==3||speed<=5))return mask|16;
 return mask;
}
