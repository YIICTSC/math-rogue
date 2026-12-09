import * as T from 'three';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from '../../src/mini-games/gakuro-island/islandIndoorAvatar';
import type {HairLook} from '../../src/mini-games/gakuro-island/islandSalonData';
const samples:(HairLook|undefined)[]=[
 undefined,{shape:'none',style:'undercut',tone:'teal',makeup:'tealLiner'},
 {shape:'none',style:'crownBraid',tone:'lavender',makeup:'stardust'},
 {shape:'none',style:'coilyRound',tone:'copper',makeup:'bronze'},
 {shape:'none',style:'twinBraids',tone:'bordeaux',makeup:'freckles'},
 {shape:'none',style:'sideTail',tone:'sakura',makeup:'classicRed'},
];
const width=330,height=240;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(width*3+20,height);renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();scene.background=new T.Color('#dcece3');
scene.add(new T.HemisphereLight(0xffffff,0xbdcdbd,2.15));
const key=new T.DirectionalLight(0xfff9ef,2.5);key.position.set(-2,4,3);scene.add(key);
const fill=new T.DirectionalLight(0xe7efff,.6);fill.position.set(3,2,-3);scene.add(fill);
const hero=createIslandIndoorAvatar(()=>{});scene.add(hero.root);hero.set('magic-minato');
for(let i=0;i<600&&hero.style!=='model';i++)await new Promise(r=>setTimeout(r,35));
if(hero.style!=='model')throw Error('Real hero was not loaded');
const height3d=hero.modelHeight,y=height3d*.79,half=height3d*.34,ratio=width/height;
const cam=new T.OrthographicCamera(-half*ratio,half*ratio,half,-half,.1,18);
cam.position.set(.69,y+.20,3.7);cam.lookAt(0,y,0);
hero.update(0,false,true);
const owner:IndoorAppearanceOwner={mode:'real',seed:'ribbon-river',createdAt:0};
for(let row=0;row<2;row++){
 for(let col=0;col<3;col++){
  const look=samples[row*3+col];hero.setOwner(look?{...owner,salonStyle:{version:1,revision:1,look}}:owner);
  if(look&&!hero.salonApplied)throw Error('Semantic replacement not available for '+look.style);
  renderer.setViewport(col*(width+10),0,width,height);renderer.setScissor(col*(width+10),0,width,height);renderer.setScissorTest(true);renderer.render(scene,cam);
 }
 const canvas=document.createElement('canvas');canvas.width=width*3+20;canvas.height=height;canvas.getContext('2d')!.drawImage(renderer.domElement,0,0);document.querySelector('#row'+row)!.append(canvas);
}
hero.dispose();renderer.dispose();document.body.dataset.ready='samples';
