// E2E utility: plan using the live save and move through the same keyboard path
// players can walk. Do not teleport or create a second fixture after saving.
export async function walkToIslandFacility(page,id,{target=null,adjacent=false,step=null,avoidHarbor=false}={}){
 const field=page.locator('[data-island-phase=field]');
 const found=await field.getAttribute('data-island-position');
 if(!found)throw Error('No current outside Island tile');
 const route=await page.evaluate(async({id,found,target,adjacent,avoidHarbor})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));
  if(!s)throw Error('Missing active Island fixture');
  const coords=found.split(',').map(Number);s.position={x:coords[0],z:coords[1]};
  const goal=target??e.islandFacilityDoor(e.getIslandForState(s),id);
  if(!goal)throw Error('Unknown Island civic building');
  const harbor=avoidHarbor?e.getIslandForState(s).entities.find(entity=>entity.id==='dock'):undefined;
  const key=p=>p.x+','+p.z,start=key(s.position);
  const arrived=p=>adjacent?Math.abs(p.x-goal.x)+Math.abs(p.z-goal.z)===1:key(p)===key(goal);
  let end;
  const q=[s.position],seen=new Map([[start,null]]);
  for(let j=0;j<q.length;j++){
   const p=q[j],k=key(p);if(arrived(p)){end=k;break;}
   for(const [label,dx,dz] of [['ArrowLeft',-1,0],['ArrowRight',1,0],['ArrowUp',0,-1],['ArrowDown',0,1]]){
    const next={x:p.x+dx,z:p.z+dz},n=key(next);
    // Stepping east into the dock from its approach enters the harbor.
    // For outdoor-only checks, take the other walkable shore route.
    if(harbor&&dx===1&&p.x===harbor.x-1&&p.z===harbor.z)continue;
    if(seen.has(n)||!e.canStepIslandSurface(s,p,next))continue;
    q.push(next);seen.set(n,[k,label]);
   }
  }
  if(!end)throw Error('Civic door not reachable');
  const result=[];
  for(let k=end;k!==start;){const [from,label]=seen.get(k);result.push([label,k]);k=from;}
  return result.reverse();
 },{id,found,target,adjacent,avoidHarbor});
 for(const [label,tile] of route){
  if(step)await step(label,tile);else await page.keyboard.press(label);
  await field.and(page.locator('[data-island-position="'+tile+'"]')).waitFor({timeout:5000});
 }
 return route.length;
}
