import { mountFantasiaScene, type FantasiaRuntime } from '../../src/mini-games/gakuro-fantasia/fantasiaScene';
import { terrainHeight } from '../../src/mini-games/gakuro-fantasia/fantasiaEngine';

const host=document.querySelector<HTMLElement>('#field')!;
const state=document.querySelector('#status')!;
const test=window as Window&{fantasia?:FantasiaRuntime;terrainHeight:typeof terrainHeight};
test.terrainHeight=terrainHeight;
const params=new URLSearchParams(location.search);
test.fantasia=mountFantasiaScene(host, {
 initial:params.get('spot')==='ruin'?{x:31,z:-4,yaw:.58,pitch:-.13}:undefined,
 initialView:params.get('view')==='first'?'first':'third',
 onState(s){
  state.textContent='学ロファンタジア · '+({village:'辺境の村',woods:'深緑森林',ridge:'北の尾根',ruin:'忘れられた遺跡',field:'丘陵'})[s.location]+
  ' · '+(s.view==='third'?'三人称':'一人称')+' · '+s.position.x.toFixed(1)+', '+s.position.z.toFixed(1);
 },
});
document.querySelector('#dispose')?.addEventListener('click',()=>test.fantasia?.dispose());
