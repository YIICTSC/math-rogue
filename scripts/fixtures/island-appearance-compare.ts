import * as T from 'three';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from '../../src/mini-games/gakuro-island/islandIndoorAvatar';
const width=460,height=490,render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
render.setSize(width*2+10,height);render.outputColorSpace=T.SRGBColorSpace;
document.querySelector('#views')!.append(render.domElement);
const scene=new T.Scene();scene.background=new T.Color('#e5f1e6');
scene.add(new T.HemisphereLight(0xffffff,0xb4c8b4,2.15));
const sun=new T.DirectionalLight(0xffffff,2.65);sun.position.set(-2,4,3);scene.add(sun);
const fill=new T.DirectionalLight(0xdfe8fd,.65);fill.position.set(3,2,-3);scene.add(fill);
const params=new URLSearchParams(location.search), salon=params.get('mode')==='salon',isAkari=salon;
document.querySelector('#headline')!.textContent=salon?'星宮あかり｜美容室の変更前後':'白石 湊｜衣装の変更前後';
document.querySelector('#before')!.textContent=salon?'変更前｜元の髪・メイクなし':'変更前｜通常の服';
document.querySelector('#after')!.textContent=salon?'変更後｜夜空色のボブ＋ローズチーク':'変更後｜夏祭りのはっぴ';
if(!salon){const base=new T.Mesh(new T.CircleGeometry(.62,64),new T.MeshStandardMaterial({color:'#a3bca4',roughness:1}));base.rotation.x=-Math.PI/2;base.position.y=.004;scene.add(base);}
const hero=createIslandIndoorAvatar(()=>{});scene.add(hero.root);
const owner:IndoorAppearanceOwner={mode:'real',seed:'ribbon-river',createdAt:0};
hero.setOwner(owner);hero.set(isAkari?'magic-akari':'magic-minato');
for(let i=0;i<300&&hero.style!=='model';i++)await new Promise(r=>setTimeout(r,40));
if(hero.style!=='model')throw Error('No real avatar model: '+hero.style);
const h=hero.modelHeight,y=salon?h*.59:h*.49,d=salon?.37:.73;
const camera=new T.OrthographicCamera(-h*d*.94,h*d*.94,h*d,-h*d,.1,20);camera.position.set(.72,y+(salon?.32:.65),3.7);camera.lookAt(0,y,0);camera.updateProjectionMatrix();
hero.update(0,false,true);
for(let k=0;k<2;k++){
 hero.setOwner(k===0?owner:salon?{...owner,salonStyle:{version:1,revision:1,look:{shape:'none',style:'bob',tone:'night',makeup:'rose'}}}:{...owner,clothesWardrobe:{version:1,revision:1,owned:['festivalHappi'],wear:'festivalHappi'}});
 if(k&&salon&&!hero.salonApplied)throw Error('Semantic salon not applied');
 render.setViewport(k*(width+10),0,width,height);render.setScissor(k*(width+10),0,width,height);render.setScissorTest(true);render.render(scene,camera);
}
document.body.dataset.ready='model';
