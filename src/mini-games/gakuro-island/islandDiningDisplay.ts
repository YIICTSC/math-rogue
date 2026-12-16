// A view-only value: no save fields, costs, hours, or serving logic.
export function diningDisplay(open:boolean,served:number,menu:number){
 return Number(open)+2*Math.max(0,Math.min(3,Math.trunc(served)))+8*Math.max(0,Math.trunc(menu));
}
export function decodeDiningDisplay(code:number){
 return {open:(code&1)===1,served:(code>>1)&3,menu:code>>3};
}
