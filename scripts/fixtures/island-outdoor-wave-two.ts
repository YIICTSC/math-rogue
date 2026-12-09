import * as T from 'three';
import {OUTDOOR_THEME_WAVE_TWO} from '../../src/mini-games/gakuro-island/islandOutdoorThemeWaveTwo';
import {createOutdoorFixturesView} from '../../src/mini-games/gakuro-island/islandOutdoorScene3d';
import type {IslandSceneWorld} from '../../src/mini-games/gakuro-island/islandSceneTypes';
import type {IslandOutdoorFixtureId} from '../../src/mini-games/gakuro-island/islandOutdoorTopology';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
const w=235,h=185;
renderer.setSize(w,h);renderer.outputColorSpace=T.SRGBColorSpace;
const world={width:1,height:1,tiles:[{x:0,z:0,terrain:'grass'}]} as unknown as IslandSceneWorld;
const camera=new T.OrthographicCamera(-1.12,1.12,.92,-.92,.1,30);
camera.position.set(2.1,1.88,3.08);camera.lookAt(0,.55,0);
for(const [fixture,item] of Object.entries(OUTDOOR_THEME_WAVE_TWO)){
 const card=document.createElement('div');card.className='prop';
 const label=document.createElement('div');label.className='name';label.textContent=item.name[0];
 const copy=document.createElement('canvas');copy.width=w;copy.height=h;card.append(copy,label);
 const scene=new T.Scene();scene.background=new T.Color('#e0eee6');scene.add(new T.HemisphereLight(0xffffff,0xa8c2ad,2.0));
 const sun=new T.DirectionalLight(0xfff6dd,2.3);sun.position.set(-2,6,3);scene.add(sun);
 const base=new T.Mesh(new T.CircleGeometry(.61,40),new T.MeshStandardMaterial({color:'#b8cdbc'}));base.rotation.x=-Math.PI/2;scene.add(base);
 const fixtures=createOutdoorFixturesView(scene,card,world,false);
 fixtures.update([{x:0,z:0,fixture:fixture as IslandOutdoorFixtureId,rotation:0}]);
 if(card.dataset.islandOutdoorThemed!==fixture)throw Error('Not rendered: '+fixture);
 renderer.render(scene,camera);copy.getContext('2d')!.drawImage(renderer.domElement,0,0);
 fixtures.dispose();base.geometry.dispose();base.material.dispose();document.querySelector('#gallery')!.appendChild(card);
}
renderer.dispose();document.body.dataset.ready='12';
