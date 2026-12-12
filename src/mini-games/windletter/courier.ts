import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Pilot} from './island';

// The courier faces local +Z. Bake rigid costume details together per moving joint.
export function courier(scene:T.Scene){
  function joint(parent:T.Object3D,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const root=joint(scene),body=joint(root,0,.79),head=joint(body,0,.91);
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide});
  const batches=new Map<T.Group,T.BufferGeometry[]>();
  const ink='#201931',hair='#43233a',shine='#763b38',skin='#ffbc86',red='#ed3126',gold='#ffb433',cream='#fff1c3',teal='#037782',navy='#102f49',leather='#71322a';
  function add(g:T.Group,c:string,source:T.BufferGeometry,x:number,y:number,z:number,roll=0){
    const geo=source.index?source.toNonIndexed():source;
    if(source!==geo)source.dispose();
    geo.deleteAttribute('uv');geo.rotateZ(roll);geo.translate(x,y,z);
    const color=new T.Color(c),rgb=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    if(!batches.has(g))batches.set(g,[]);
    batches.get(g)!.push(geo);
  }
  function oval(g:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
    add(g,c,new T.SphereGeometry(1,20,14).scale(w,h,d),x,y,z,r);
  }
  function block(g:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
    add(g,c,new RoundedBoxGeometry(w,h,d,2,.05),x,y,z,r);
  }
  function line(g:T.Group,c:string,r:number,...points:number[][]){
    add(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z))),10,r,7,false),0,0,0);
  }
  oval(head,hair,0,.045,-.09,.514,.52,.46);
  oval(head,skin,0,-.042,.055,.446,.432,.418);
  const bangs=joint(head,0,.29,0);
  const eyes=joint(head,0,-.102,.425);
  for(const s of [-1,1]){
    oval(head,skin,s*.438,-.12,.014,.085,.112,.075);
    oval(head,gold,s*.49,-.216,.058,.035,.05,.034);
    oval(head,'#fa8770',s*.266,-.205,.351,.071,.031,.022,s*.2);
    oval(eyes,ink,s*.176,0,.006,.069,.103,.032);
    oval(eyes,'#04848c',s*.176,-.022,.024,.055,.078,.022);
    oval(eyes,ink,s*.174,.013,.04,.043,.067,.013);
    oval(eyes,'#ffffff',s*.176-.022,.044,.055,.022,.024,.012);
    oval(eyes,'#96ffff',s*.176+.014,-.057,.043,.02,.012,.009);
    line(eyes,ink,.014,[s*.11,.053,.025],[s*.18,.098,.015],[s*.26,.08,-.015]);
    oval(head,hair,s*.184,.068,.433,.084,.017,.022,s*.12);
    oval(head,hair,s*.404,.009,.216,.087,.25,.109,s*.12);
    for(let k=0;k<3;k++)oval(head,k===1?hair:ink,s*(.405-k*.09),-.17,-.21,.114,.26,.125,s*(.34+k*.11));
  }
  line(head,'#942f35',.011,[-.083,-.284,.394],[0,-.304,.39],[.086,-.28,.394]);
  for(let i=-3;i<=3;i++){
    const x=i*.112;
    oval(bangs,i%2?hair:'#53293a',x,-.08+.052*Math.cos(i*2),.422-x*x,.105,.206,.085,-.36+i*.14);
  }
  // Turquoise flight cap with a leather goggle band and twin glass lenses.
  oval(head,teal,0,.315,-.044,.57,.368,.538);
  oval(head,navy,0,.292,-.037,.586,.164,.551);
  oval(head,leather,0,.324,-.025,.596,.114,.556);
  oval(head,gold,0,.676,-.04,.073,.035,.072);
  block(head,gold,0,.36,.535,.2,.052,.045);
  for(const s of [-1,1]){
    const x=s*.211;
    oval(head,ink,x,.37,.505,.201,.195,.084);
    oval(head,gold,x,.375,.532,.184,.177,.079);
    oval(head,navy,x,.375,.559,.155,.148,.074);
    oval(head,'#179fb5',x,.35,.59,.131,.11,.057);
    oval(head,'#bdffff',x-.048,.41,.647,.025,.077,.009,-.66);
    oval(head,cream,x+.063,.327,.647,.018,.025,.009);
    oval(head,gold,s*.566,.3,.025,.046,.085,.091);
  }
  for(let i=0;i<3;i++)oval(head,i===1?gold:cream,.536+i*.05,.553-i*.085,.087,.061,.256-i*.029,.04,-.48-i*.3);
  oval(body,navy,0,.24,0,.326,.412,.24);
  add(body,teal,new T.CylinderGeometry(.277,.39,.55,20),0,.17,0);
  add(body,gold,new T.CylinderGeometry(.39,.394,.041,20),0,-.095,0);
  block(body,leather,0,.232,.31,.084,.67,.044,-.81);
  oval(body,red,0,.558,0,.423,.142,.395);
  oval(body,'#ff5a29',0,.626,0,.408,.097,.366,.07);
  oval(body,gold,.17,.506,.37,.079,.079,.03);
  // Mail flap, envelope stitching, seal and brass buckles.
  block(body,leather,0,.18,-.352,.639,.511,.221);
  block(body,'#ce6531',0,.273,-.459,.645,.29,.07);
  for(const s of [-1,1]){
    line(body,cream,.014,[s*.287,.376,-.498],[0,.21,-.502]);
    block(body,gold,s*.23,.027,-.473,.071,.071,.032);
  }
  oval(body,red,0,.216,-.512,.078,.078,.025);
  oval(body,gold,0,.216,-.535,.04,.04,.011);
  const limbs=[-1,1].map(s=>{
    const arm=joint(body,s*.358,.387,0),leg=joint(body,s*.166,-.058,0);
    oval(arm,teal,0,-.126,0,.136,.22,.15);
    oval(arm,cream,0,-.307,0,.113,.154,.114);
    oval(arm,leather,0,-.465,0,.112,.124,.11);
    oval(arm,gold,0,-.389,0,.121,.034,.119);
    oval(leg,navy,0,-.146,0,.141,.227,.144);
    block(leg,leather,0,-.47,0,.244,.371,.252);
    block(leg,'#ad5131',0,-.334,0,.268,.103,.264);
    block(leg,leather,0,-.635,.058,.263,.174,.369);
    block(leg,ink,0,-.7,.058,.268,.06,.376);
    return {s,leg,arm};
  });
  const tails=[-1,1].map(s=>{
    const g=joint(body,s*.285,.563,-.225);
    for(let i=0;i<7;i++)oval(g,i===5?gold:red,s*i*.095,0,-i*.127,.117,.04,.14,.1);
    return g;
  });
  const sails=[-1,1].map(s=>{
    const sail=joint(root,0,2.99,0);
    const tip=[3.35*s,-.56,-.84],nose=[0,0,1.16];
    let prev=nose;
    for(let i=1;i<=7;i++){
      const a=i/7,next=[s*3.35*a,-.56*a+.21*Math.sin(a*Math.PI),1.16-2*a];
      const end=[0,-.28,-.72];
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([...prev,...next,...end],3));geo.computeVertexNormals();
      add(sail,i===1?teal:i===2||i===7?red:i===3?gold:cream,geo,0,0,0);
      prev=next;
    }
    line(sail,leather,.032,nose,[s*1.675,-.07,.16],tip);
    line(sail,gold,.025,tip,[0,-.28,-.72]);
    line(sail,navy,.018,[s*.66,-1.43,.04],[s*2.17,-.21,-.14]);
    return {s,sail};
  });
  for(const [group,pieces] of batches){
    group.add(new T.Mesh(mergeGeometries(pieces),paint));
    pieces.forEach(p=>p.dispose());
  }
  return (p:Pilot,t:number,move:number,face:number,portrait:boolean)=>{
    const flying=p.fly||p.wind,run=!p.air&&move>0,phase=t*13;
    root.position.set(p.x,p.y,p.z);
    root.rotation.y=portrait?-.39+.09*Math.sin(t):Math.PI-face;
    body.position.y=.79+(run?.088*Math.abs(Math.sin(phase)):.016*Math.sin(t*3));
    body.rotation.x=flying?.26:run?.14:0;
    head.rotation.set(-.055+.025*Math.cos(t*2),portrait?.23+.07*Math.sin(t):0,.04*Math.sin(t*1.8));
    bangs.rotation.x=.032*Math.sin(5*t)+(flying?.1:0);
    eyes.scale.y=Math.min(1,Math.abs(t%3.8-2)*13+.055);
    for(const {s,leg,arm} of limbs){
      leg.rotation.x=p.air?.49+s*.29:Math.sin(phase)*move*s*.77;
      arm.rotation.x=p.air?0:-leg.rotation.x*.91;
      arm.rotation.z=s*(flying?2.45:p.air?1.13:.18);
    }
    tails.forEach((tail,i)=>{tail.rotation.x=(run||flying?.08:-.65)+.17*Math.sin(t*6+i);tail.rotation.y=.23*Math.sin(t*4+i);});
    for(const {s,sail} of sails){sail.visible=flying;sail.rotation.z=s*.035*Math.sin(t*5);}
  };
}
