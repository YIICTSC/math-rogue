import {addIslandFoundingResident,isIslandFoundingResident} from './islandFoundingResidentModels';
import {addWaveEightResident,isWaveEightResidentKind} from './islandResidentWaveEightModels';
import {addWaveSevenResident,isWaveSevenResidentKind} from './islandResidentWaveSevenModels';
import {addWaveSixResident,isWaveSixResidentKind} from "./islandResidentWaveSixModels";
import {addWaveFiveResident,isWaveFiveResidentKind} from './islandResidentWaveFiveModels';
import {addWaveFourResident,isWaveFourResidentKind} from './islandResidentWaveFourModels';
import {addWaveThreeResident,isWaveThreeResidentKind} from './islandResidentWaveThreeModels';
import {addWaveTwoResident,isWaveTwoResidentKind} from './islandResidentWaveTwoModels';
import {addWaveOneResident,waveOneBodyColor} from './islandResidentWaveOneModels';
import type {IslandWaveOneResidentKind} from './islandResidentWaveOne';
import {addFacilityArchitecture,facilityFacade} from './islandFacilityArchitecture';
import {islandFacilityVisual} from './islandFacilityVisual';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

type Color=string|number;
export const islandHash=(raw:string)=>{
  let n=2166136261;
  for(let i=0;i<raw.length;i++)n=Math.imul(n^raw.charCodeAt(i),16777619);
  return (n>>>0)/4294967296;
};

/** Convert many small clay-like parts to one color/normal buffer per model. */
export function createIslandModelFactory(low:boolean) {
  const ball=new T.SphereGeometry(1,low?9:14,low?6:9);
  const detail=new T.SphereGeometry(1,low?6:8,low?4:5);
  const cube=new RoundedBoxGeometry(1,1,1,low?1:2,.12);
  const cyl=new T.CylinderGeometry(.82,1,1,low?6:10,1);
  const cone=new T.ConeGeometry(1,1,low?6:10);
  const flat=new T.BoxGeometry(1,1,1);
  const roof=new T.BufferGeometry();
  const roofVertices=[
    -.5,0,.5, .5,0,.5, 0,.6,.5,
    .5,0,-.5, -.5,0,-.5, 0,.6,-.5,
    -.5,0,-.5, -.5,0,.5, 0,.6,.5, -.5,0,-.5,0,.6,.5,0,.6,-.5,
    .5,0,.5, .5,0,-.5, 0,.6,-.5, .5,0,.5,0,.6,-.5,0,.6,.5,
  ];
  roof.setAttribute('position',new T.Float32BufferAttribute(roofVertices,3));roof.computeVertexNormals();
  const primitives={ball,detail,cube,cyl,cone,flat,roof};
  type Shape=keyof typeof primitives;
  type Add=(shape:Shape,hex:Color,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx?:number,ry?:number,rz?:number)=>void;
  const bake=(build:(add:Add)=>void)=>{
    const p:number[]=[], c:number[]=[], n:number[]=[];
    const transform=new T.Matrix4(), normalMatrix=new T.Matrix3(), quat=new T.Quaternion(), rotation=new T.Euler();
    const vector=new T.Vector3(), normal=new T.Vector3(), offset=new T.Vector3(), size=new T.Vector3(), shade=new T.Color();
    build((shape,hex,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{
      const geom=primitives[shape], positions=geom.getAttribute('position'), normals=geom.getAttribute('normal');
      const index=geom.getIndex(), len=index?index.count:positions.count;
      quat.setFromEuler(rotation.set(rx,ry,rz));
      transform.compose(offset.set(x,y,z),quat,size.set(sx,sy,sz));normalMatrix.getNormalMatrix(transform);
      shade.set(hex);
      for(let i=0;i<len;i++){
        const a=index?index.getX(i):i;
        vector.fromBufferAttribute(positions,a).applyMatrix4(transform);p.push(vector.x,vector.y,vector.z);
        normal.fromBufferAttribute(normals,a).applyMatrix3(normalMatrix).normalize();n.push(normal.x,normal.y,normal.z);
        c.push(shade.r,shade.g,shade.b);
      }
    });
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geom.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geom.computeBoundingSphere();return geom;
  };
  const tree=(variant:number,season:string)=>bake(add=>{
    const autumn=/autumn|fall|秋/.test(season),winter=/winter|冬/.test(season),spring=/spring|春/.test(season);
    const palette=autumn?['#d07a53','#da8750','#f4a758']:winter?['#a9cdbf','#bcdac6','#e8eee4']:spring?['#64ad80','#7dbe83','#90d48d']:['#429584','#61ae80','#83c78b'];
    const bark='#9c6948', turn=variant*.48;
    add('cyl',bark,0,.40,0,.105,.8,.1,.01,0,.08);
    add('cyl',bark,-.085,.65,0,.043,.37,.045,0,0,-.63);
    add('ball',palette[0],-.21,1.02,-.02,.40,.41,.39,0,turn);
    add('ball',palette[1],.18,1.12,.01,.42,.45,.39,0,turn);
    add('ball',palette[2],.0,1.37,-.05,.36,.34,.37,0,turn);
    add('ball',palette[1],-.13,1.26,.27,.27,.28,.29);
    if(variant===1&&!winter)for(const [x,y,z] of [[-.34,1.1,.29],[.23,1.17,.30],[.22,1.4,-.12]])add('ball',autumn?'#ed315d':'#ffd268',x,y,z,.062,.072,.06);
  });
  const flower=(variant:number)=>bake(add=>{
    const stems='#397d55', petals=['#ff91a1','#f5cf6b','#b6a1e6','#fff5db'];
    for(const [dx,dz,hue] of [[-.12,.04,variant],[.12,-.10,(variant+1)%palettes],[.09,.17,variant]]){
      add('cyl',stems,dx,.14,dz,.016,.26,.016);
      add('ball','#72be73',dx-.035,.14,dz,.075,.032,.025,0,0,.42);
      for(let i=0;i<5;i++){
        const theta=i*Math.PI*2/5;
        add('ball',petals[hue],dx+Math.cos(theta)*.058,.29,dz+Math.sin(theta)*.058,.048,.026,.044);
      }
      add('ball','#f4a95d',dx,.312,dz,.037,.024,.037);
    }
  });
  const palettes=4;
  const shell=()=>bake(add=>{
    add('ball','#f1ae9e',0,.046,0,.142,.056,.128,0,.5);
    add('ball','#f8d3bd',0,.067,.005,.12,.056,.10,0,.5);
    for(const theta of [-.6,-.2,.2,.6])add('cube','#f1b39f',Math.sin(theta)*.065,.09,-.009,.014,.011,.14,0,theta);
  });
  const rock=(variant:number)=>bake(add=>{
    add('ball',variant===0?'#869caf':'#96a39e',-.055,.154,0,.285,.186,.24,.025,0,.31);
    add('ball','#acbac0',.14,.105,.10,.16,.13,.15,0,.6,.25);
    add('ball','#7ca483',-.12,.16,-.15,.15,.019,.085);
  });
  const sprout=()=>bake(add=>{
    add('ball','#81b975',-.045,.061,.02,.029,.095,.022,0,0,.44);
    add('ball','#a3ca77',.035,.077,.05,.031,.1,.02,0,0,-.4);
    add('ball','#659e79',.04,.046,-.032,.026,.067,.013,.4);
  });
  const nook=()=>bake(add=>{
    add('cyl','#a36946',0,.185,0,.24,.37,.225);
    add('cyl','#e5bb83',0,.377,0,.204,.026,.195);
    add('ball','#87553e',.02,.389,.008,.102,.008,.09);
    add('ball','#a1c289',.23,.083,0,.12,.089,.10);
    add('ball','#ffd681',.27,.157,.025,.084,.039,.07);
  });
  const structure=(kind:'house'|'shop'|'hall')=>bake(add=>{
    const isShop=kind==='shop', hall=kind==='hall', width=hall?1.24:1.09;
    const wall=isShop?'#f5db9b':hall?'#edd5bf':'#f6dbb5';
    const top=isShop?'#398b85':hall?'#766a9e':'#d27560';
    const trim=isShop?'#b4794e':hall?'#716483':'#a76c54';
    const glass='#82ccca', frame='#faf3d4', roofY=.95, face=.48;
    add('cube','#cfb38b',0,.09,0,width+.14,.18,1.10);
    add('cube',wall,0,.52,0,width,.87,.93);
    add('roof',top,0,roofY,0,width+.28,1,1.15);
    add('cube',trim,0,roofY-.025,0,width+.17,.067,1.09);
    add('cube',top,0,1.57,0,.066,.081,1.13);
    if(!isShop){
      add('cube','#a8736a',.26,1.39,-.22,.20,.43,.20);
      add('cube','#d8ab92',.26,1.61,-.22,.25,.083,.24);
    }
    // Front window, sill, fine muntins and shutters.
    const window=(x:number,y:number)=>{
      add('cube',frame,x,y,face,.26,.27,.065);
      add('flat',glass,x,y,face+.037,.19,.2,.016);
      add('flat',frame,x,y,face+.047,.025,.2,.018);
      add('flat',frame,x,y,face+.048,.19,.022,.017);
      add('flat',trim,x,y-.144,face+.032,.29,.038,.12);
      add('cube',top,x-.16,y,face+.018,.06,.24,.034);
      add('cube',top,x+.16,y,face+.018,.06,.24,.034);
    };
    window(-.3,.60);
    if(hall)window(.32,.60);
    const doorX=hall?0:.22;
    add('cube',trim,doorX,.34,face,.29,.54,.074);
    add('cube','#db9975',doorX,.36,face+.035,.235,.48,.036);
    add('ball','#ffde87',doorX+.065,.34,face+.063,.032,.031,.019);
    add('cube','#ddbf95',doorX,.06,face+.135,.42,.105,.25);
    // A side window is visible from the fixed diagonal camera.
    add('cube',frame,width/2,.64,-.17,.067,.27,.28);
    add('flat',glass,width/2+.043,.64,-.17,.022,.192,.205);
    add('flat',frame,width/2+.055,.64,-.17,.019,.20,.025);
    add('flat',frame,width/2+.056,.64,-.17,.019,.023,.20);
    if(isShop){
      const colors=['#589d88','#fcf0cb'];
      for(let i=0;i<7;i++)add('cube',colors[i%2],-.51+i*.17,.76,.59,.165,.058,.34,.14);
      add('cube','#8e634a',-.56,.32,.72,.048,.55,.046);
      add('cube','#8e634a',.56,.32,.72,.048,.55,.046);
      add('cube','#b67f52',.44,.18,.66,.21,.22,.195);
      add('cube','#edbf82',.44,.296,.66,.237,.042,.213);
      add('cube','#815b48',.44,.171,.771,.064,.049,.023);
    }
    if(hall){
      add('cube','#9d7d8f',-.45,.78,.48,.063,.55,.052);
      add('cube','#dba778',-.34,.95,.478,.23,.12,.05);
      add('cyl','#e6c7a0',-.43,1.35,-.16,.035,.65,.033);
      add('cube','#596f9d',-.31,1.58,-.16,.249,.14,.035);
      add('ball','#f7dc8f',-.31,1.58,-.135,.048,.048,.017);
      add('cube','#72577e',0,.83,.564,.34,.13,.058);
    }
    add('cube','#aa7d5c',-.41,.09,.61,.24,.14,.17);
    add('ball','#659d6b',-.41,.19,.62,.105,.068,.07);
    add('ball','#f5bd6d',-.42,.245,.625,.051,.043,.047);
  });
  const facility=(id:string)=>bake(add=>{
    const skin=islandFacilityVisual(id);if(!skin)return;
    const {wall,color,trim}=skin;
    const [width,h,profile]=facilityFacade(id)??[1.06,.91,'gable'];
    const glass=id==='facility-greenhouse';
    add('cube','#d7c9a5',0,.07,0,width+.13,.14,1.04);
    if(profile!=='open'){
      add('cube',glass?'#a7d8b7':wall,0,h/2+.065,0,width,h,.92);
      add('cube','#fbf0ce',0,.38,.49,.37,.70,.08);
      add('cube',trim,0,.38,.54,.29,.60,.045);
      add('ball','#fce38d',.075,.37,.566,.021,.019,.018);
      for(const sign of [-1,1]){
        const x=sign*width*.33;
        add('cube','#fcf4d9',x,.51,.465,.24,.34,.06);
        add('cube',glass?'#c9f0d9':'#8ec4c0',x,.51,.506,.174,.258,.015);
      }
    }
    if(profile==='gable')add('roof',color,0,h+.10,0,width+.17,.72,1.04);
    if(profile==='hip'){
      add('cone',color,0,h+.246,0,width*.62,.35,.62,0,Math.PI*.25);
      add('cube',color,0,h+.099,0,width+.15,.086,1.06);
    }
    if(profile==='flat'){
      add('cube',color,0,h+.105,0,width+.17,.16,1.07);
      add('cube',trim,0,h+.18,-.11,width+.09,.077,.81);
    }
    if(profile==='arched'||profile==='dome'){
      add('ball',glass?'#b7e8cf':color,0,h+.084,-.006,(width+.14)*.51,profile==='dome'?.45:.32,.53);
      if(glass)for(const x of [-.49,.49])add('cube',trim,x,h+.20,-.01,.038,.056,.72);
    }
    if(profile==='open'){
      for(const x of [-.43,.43])for(const z of [-.39,.39])add('cyl',trim,x,.49,z,.056,.78,.057);
      add('roof',color,0,.889,0,width+.19,.51,1.065);
    }
    add('cube',trim,0,h+.073,0,width+.13,.042,1.045);
    add('cube','#edcf9f',0,.039,.607,.40,.076,.22);
    addFacilityArchitecture(add,id,skin);
  });
  const plank=(dock=false)=>bake(add=>{
    for(let i=0;i<6;i++)add('cube',i%2?'#b28059':'#c69565',0,.12,.417-i/6,.99,.1,.161);
    for(const x of [-.44,.44]){
      add('cube','#946445',x,.235,0,.083,.072,.99);
      for(const z of [-.42,.42]){
        add('cube','#80583f',x,.15,z,.095,.33,.095);
        add('cube','#d1ab72',x,.334,z,.115,.045,.115);
      }
    }
    if(dock){
      add('cyl','#bb8962',-.37,.49,-.35,.073,.82,.073);
      add('cube','#487b82',-.187,.874,-.35,.35,.153,.055,0,0,-.08);
      add('cube','#f1d78c',-.165,.878,-.315,.22,.039,.024,0,0,-.08);
      add('cube','#a65f47',.43,.49,-.36,.142,.207,.139);
      add('cube','#f8d78b',.43,.519,-.277,.091,.111,.025);
      add('cyl','#c58246',-.26,.285,.23,.105,.19,.105);
    }
  });
  const actor=(kind:string,variant:number)=>bake(add=>{
    if(isIslandFoundingResident(kind)){addIslandFoundingResident(kind,add);return;}
    if(waveOneBodyColor(kind)){addWaveOneResident(kind as IslandWaveOneResidentKind,add);return;}
    if(isWaveTwoResidentKind(kind)){addWaveTwoResident(kind,add);return;}
    if(isWaveEightResidentKind(kind)){addWaveEightResident(kind,add);return;}
    if(isWaveSevenResidentKind(kind)){addWaveSevenResident(kind,add);return;}
    if(isWaveSixResidentKind(kind)){addWaveSixResident(kind,add);return;}
    if(isWaveFiveResidentKind(kind)){addWaveFiveResident(kind,add);return;}
    if(isWaveFourResidentKind(kind)){addWaveFourResident(kind,add);return;}
    if(isWaveThreeResidentKind(kind)){addWaveThreeResident(kind,add);return;}
    const colors=['#db815d','#67a6be','#e0b253','#a38bc5','#79aa79'], cloth=colors[variant%colors.length], human=kind==='player';
    const skin=human?'#f1b793':kind==='fox'?'#d78155':kind==='bear'?'#bc8f6d':kind==='bird'?'#ecd38c':'#e8d5ba';
    const cream='#f9e9cb', eyes='#332d46', blush='#da8f89';
    add('ball',cloth,0,.34,0,.227,.29,.175);
    add('ball','#6f5548',-.1,.075,.024,.092,.069,.147);
    add('ball','#6f5548',.1,.075,.024,.092,.069,.147);
    add('ball',skin,-.222,.34,.029,.076,.126,.073,0,0,-.24);
    add('ball',skin,.222,.34,.029,.076,.126,.073,0,0,.24);
    add('ball',skin,0,.698,.012,.274,.249,.237);
    if(human){
      add('ball','#56423f',-.024,.821,-.054,.268,.175,.222,0,0,.08);
      add('ball','#5d4740',-.116,.776,.155,.146,.075,.085,0,0,-.26);
      add('ball','#8bc5b2',-.13,.438,-.164,.116,.133,.076);
      add('ball','#eaca89',0,.37,.159,.072,.058,.029);
    }else if(kind==='rabbit'){
      add('ball',skin,-.127,.98,-.017,.082,.217,.059,0,0,.19);
      add('ball',skin,.127,.98,-.017,.082,.217,.059,0,0,-.19);
      add('ball','#ebb2a5',-.128,1,.025,.053,.157,.035,0,0,.19);
      add('ball','#ebb2a5',.128,1,.025,.053,.157,.035,0,0,-.19);
    }else if(kind==='fox'){
      add('cone',skin,-.155,.956,.007,.118,.33,.105,0,0,.22);
      add('cone',skin,.155,.956,.007,.118,.33,.105,0,0,-.22);
      add('ball',cream,0,.61,.16,.208,.112,.104);
      add('ball',skin,.13,.302,-.199,.109,.115,.25,0,.32);
      add('ball',cream,.22,.316,-.35,.083,.10,.10,0,.27);
    }else if(kind==='bird'){
      add('ball','#e8b050',0,.608,.244,.083,.058,.089);
      add('ball','#d89e59',.03,.89,.024,.085,.095,.063,0,0,-.41);
    }else{
      add('ball',skin,-.19,.88,-.02,.113,.115,.073);
      add('ball',skin,.19,.88,-.02,.113,.115,.073);
      add('ball',cream,0,.61,.166,.163,.104,.09);
    }
    for(const x of [-.093,.093]){
      add('ball',eyes,x,.725,.223,.021,.035,.019);
      add('ball','#ffffff',x-.004,.736,.236,.007,.009,.006);
      add('ball',blush,x*1.79,.657,.205,.04,.022,.015);
    }
    if(kind!=='bird')add('ball',human?'#cd7e6f':eyes,0,.624,.244,.035,.02,.017);
  });
  const cloud=()=>bake(add=>{
    add('ball','#fff5e6',-.75,0,0,1.35,.39,.57);
    add('ball','#ffffff',0,.25,0,1.25,.46,.69);
    add('ball','#fffaf3',.87,.02,.06,1.14,.37,.59);
  });
  return {tree,flower,shell,rock,sprout,nook,structure,facility,plank,actor,cloud,dispose:()=>Object.values(primitives).forEach(geometry=>geometry.dispose())};
}
