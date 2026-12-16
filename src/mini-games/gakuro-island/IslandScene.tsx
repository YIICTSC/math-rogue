import {COTTAGE_ROOF_COLOR} from './islandCottageExterior';
import {waveEightBodyColor} from './islandResidentWaveEightModels';
import {waveSevenBodyColor} from './islandResidentWaveSevenModels';
import {waveSixBodyColor} from "./islandResidentWaveSixModels";
import {waveFiveBodyColor} from './islandResidentWaveFiveModels';
import {waveFourBodyColor} from './islandResidentWaveFourModels';
import {waveThreeBodyColor} from './islandResidentWaveThreeModels';
import {waveTwoBodyColor} from './islandResidentWaveTwoModels';
import {waveOneBodyColor} from './islandResidentWaveOneModels';
import type {IslandReward} from './islandActionFeedback';
import {createIslandFieldWorkClock} from './islandFieldWorkMotion';
import {IslandRewardBubble} from './IslandRewardBubble';
import {drawIslandFieldStation2d} from './islandFieldStationView';
import {HAIR_TONES} from './islandSalonData';
import {useWearableDesign} from './useIslandWearableDesign';
import {drawWearableDesign2d,drawWearablePattern2d} from './islandWearableDesign2d';
import {LOOKS} from './islandClothesData';
import {drawIslandCraftLook} from './IslandCraftLookIcon';
import {SCARVES} from './islandTailorData';
import {islandFacilityVisual} from './islandFacilityVisual';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import {drawIslandWaterfallMark} from './islandWaterfallMap';
import {drawIslandSeasonalPickup2d} from './islandSeasonalPickupVisual';
import {isPatternPath,pathPattern,pathRotation,patternBase} from './islandPathPatterns';
import {stampPathInlay} from './islandPathInlayCanvas';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {drawHighlandMapCell,drawHighlandMapRamp,highlandVisualCells,highlandVisualEdges,highlandVisualRamp} from './islandHighlandVisual';
import {drawOutdoorFixture2d,outdoorVisualFixtures} from './islandOutdoorVisual';
import {islandPondVisualCells} from './islandPondGeometry3d';
import {createIslandScene3d} from './islandScene3d';
import {drawIslandDesignFlag2d,islandDesignFlagAnchor} from './islandDesignFlagVisual';
import {islandSceneLodgeCenter,islandSceneVisitorTile,type IslandSceneProps} from './islandSceneTypes';
import {assetUrl} from '../../utils/assetPaths';
import {islandAvatar} from './islandHeroes';
import './islandScene.css';

export type {IslandSceneProps} from './islandSceneTypes';

type VisitorProjection={unit:number;x:number;z:number;width:number;height:number;ratio:number};
function IslandVisitorCanvas({source,projection,world,ponds,paused,presented}:{
 source:NonNullable<IslandSceneProps['getVisitorPoses']>;presented:IslandSceneProps['onVisitorPresented'];
 projection:Readonly<{current:VisitorProjection}>;
 world:IslandSceneProps['world'];
 ponds:IslandSceneProps['ponds'];
 paused?:boolean;
}){
 const ref=useRef<HTMLCanvasElement>(null),live=useRef({source,world,ponds,presented});
 live.current={source,world,ponds,presented};
 useEffect(()=>{
  const el=ref.current,ctx=el?.getContext('2d');
  if(!el||!ctx||paused)return;
  let disposed=false,frame=0,last=0,stamp='',loading=false;
  let drawing:typeof import('./islandVisitorVisual')|undefined;
  const run=(now:number)=>{
   if(disposed)return;
   frame=requestAnimationFrame(run);
   if(document.hidden||now-last<40)return;
   last=now;
   const {source,world,ponds,presented}=live.current,poses=source();
   if(poses.length&&!drawing&&!loading){
    loading=true;
    void import('./islandVisitorVisual').then(module=>{if(!disposed)drawing=module;}).catch(()=>{});
   }
   const {unit,x,z,width,height,ratio}=projection.current;
   const shown=drawing?.islandVisitorVisualPoses(poses).filter(p=>islandSceneVisitorTile(world,ponds,p.position.x,p.position.z))??[];
   const next=shown.length?[width,height,ratio,unit,x,z,...shown.flatMap(p=>[p.id,p.position.x,p.position.z,p.heading])].join(','):'';
   if(next===stamp){presented?.(shown[0]??null);return;}
   stamp=next;
   if(el.width!==Math.round(width*ratio))el.width=Math.round(width*ratio);
   if(el.height!==Math.round(height*ratio))el.height=Math.round(height*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
   if(!shown.length){delete el.dataset.islandVisitors;presented?.(null);return;}
   for(const pose of shown)drawing?.drawIslandVisitor2d(ctx,pose,x,z,unit);
   el.dataset.islandVisitors=String(shown.length);
   presented?.(shown[0]);
  };
  frame=requestAnimationFrame(run);
  const clear=()=>{if(document.hidden)live.current.presented?.(null);};
  document.addEventListener('visibilitychange',clear);
  return()=>{disposed=true;cancelAnimationFrame(frame);delete el.dataset.islandVisitors;
   document.removeEventListener('visibilitychange',clear);live.current.presented?.(null);};
 },[projection,paused]);
 return <canvas ref={ref} className="gi-scene-visitor-overlay" aria-hidden="true" hidden={paused}/>;
}

const ground={grass:'#95c382',sand:'#efd09d',sea:'#78bac6',river:'#7fc6c7',bridge:'#c08f61',plaza:'#dbb994',path:'#d1ae80'} as const;
function IslandFallback({world,state,conditions,residents,onTileSelect,fishingFloat,nearbyBug,oceanDive,fossilSites,farmPlots,homeSite,fieldStations,builtLodgeOrigin,laidPaths,pathCursor,ponds,channel,waterfall,outdoorFixtures,cottageExteriors,highlands,highlandRamp,seasonalPickups,getVisitorPoses,onVisitorPresented,paused,islandFlagPixels,wearableDesigns,reward}:IslandSceneProps&{reward?:IslandReward}){
  const rewardPosition=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null), size=useRef<VisitorProjection>({unit:1,x:0,z:0,width:1,height:1,ratio:1});
  const pondTiles=useMemo(()=>ponds?.length?new Map(islandPondVisualCells(world,ponds).map(p=>[p.x+','+p.z,p.sandy])):undefined,[world,ponds]);
  const fixtures=useMemo(()=>outdoorFixtures?.length?outdoorVisualFixtures(world,outdoorFixtures):undefined,[world,outdoorFixtures]);
  const heights=useMemo(()=>highlands?.length?highlandVisualCells(world,highlands):undefined,[world,highlands]);
  const ramp=heights?highlandVisualRamp(world,heights,highlandRamp):undefined;
  const lodge=islandSceneLodgeCenter(world,builtLodgeOrigin);
  const flagAnchor=useMemo(()=>islandDesignFlagAnchor(world),[world]);
  const avatar=islandAvatar(state.avatar);
  const [portrait,setPortrait]=useState<HTMLImageElement|null>(null);
  useEffect(()=>{
    setPortrait(null);
    if(avatar==='islander')return;
    const img=new Image();let canceled=false;
    img.onload=()=>{if(!canceled)setPortrait(img);};
    img.src=assetUrl('models/protagonists/'+avatar+'.png');
    return()=>{canceled=true;};
  },[avatar]);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');
    if(!el||!ctx)return;
    const draw=()=>{
      const width=Math.max(1,el.clientWidth),height=Math.max(1,el.clientHeight),ratio=Math.min(window.devicePixelRatio||1,1.5);
      el.width=Math.round(width*ratio);el.height=Math.round(height*ratio);ctx.scale(ratio,ratio);
      const unit=Math.max(10,Math.min(width/13,height/12)), x=width/2-(state.position.x+.5)*unit,z=height/2-(state.position.z+.5)*unit;
      size.current={unit,x,z,width,height,ratio};
      const bubble=rewardPosition.current;
      if(bubble){
        // Same tile-to-pixel projection as the player portrait/hat/canopy below.
        const swimming=Boolean(oceanDive?.submerged);
        const portraitLift=portrait?.naturalHeight ? 1.18+.5-.59 : .36;
        const lift=swimming ? .36 : Math.max(portraitLift,wearableDesigns?.umbrellaOpen ? 1.01 : 0,state.salonStyle?.look ? .86 : 0);
        const headX=x+(state.position.x+.5)*unit;
        const headY=z+(state.position.z+.5-lift)*unit;
        bubble.style.transform='translate3d('+headX.toFixed(1)+'px,'+Math.max(14,headY-6).toFixed(1)+'px,0)';
        bubble.style.visibility='visible';
      }
      const dark=conditions.hour<5||conditions.hour>=20;
      ctx.fillStyle=dark?'#426e91':ground.sea;ctx.fillRect(0,0,width,height);
      const channelCells=new Set(channel?.map(p=>p.x+','+p.z));
      for(const tile of world.tiles){
        const a=x+tile.x*unit,b=z+tile.z*unit;
        if(a+unit<0||a>width||b+unit<0||b>height)continue;
        const sandy=pondTiles?.get(tile.x+','+tile.z);
        if(sandy===undefined){
          ctx.fillStyle=channelCells.has(tile.x+','+tile.z)?(dark?'#427b85':'#4aaaaf'):tile.terrain==='sea'&&dark?'#426e91':ground[tile.terrain];ctx.fillRect(a,b,unit+.25,unit+.25);
          continue;
        }
        ctx.fillStyle=sandy?ground.sand:ground.grass;ctx.fillRect(a,b,unit+.25,unit+.25);
        const pondCircle=(r:number,color:string)=>{
          ctx.fillStyle=color;ctx.beginPath();ctx.arc(a+unit*.5,b+unit*.5,unit*r,0,Math.PI*2);ctx.fill();
        };
        pondCircle(.41,dark?'#826e60':'#ad9166');
        pondCircle(.33,dark?'#4f859b':ground.river);
      }
      if(waterfall)drawIslandWaterfallMark(ctx,waterfall,x+waterfall.x*unit,z+waterfall.z*unit,unit,unit);
      if(heights)for(const tile of heights.values())drawHighlandMapCell(ctx,x+tile.x*unit,z+tile.z*unit,unit,dark,highlandVisualEdges(heights,tile.x,tile.z));
      if(ramp)drawHighlandMapRamp(ctx,x+ramp.x*unit,z+ramp.z*unit,unit,dark,ramp);
      for(const p of cottageExteriors??[]){
        const a=x+p.x*unit,b=z+p.z*unit;
        ctx.fillStyle='#d8ba91';ctx.fillRect(a+.13*unit,b+.18*unit,.74*unit,.70*unit);
        ctx.fillStyle=COTTAGE_ROOF_COLOR[p.style];ctx.fillRect(a+.06*unit,b+.12*unit,.88*unit,.57*unit);
        ctx.fillStyle='#f1d69f';ctx.fillRect(a+.08*unit,b+.38*unit,.84*unit,.04*unit);
      }
      if(fixtures)for(const piece of fixtures)drawOutdoorFixture2d(ctx,piece,x,z,unit,dark);
      for(const path of laidPaths??[]){
        const a=x+(path.x+.05)*unit,b=z+(path.z+.05)*unit;
        if(a+.90*unit<0||a>width||b+.90*unit<0||b>height)continue;
        if(isPatternPath(path.style)){
          ctx.fillStyle=patternBase[path.style];ctx.fillRect(a,b,.90*unit,.90*unit);
          ctx.save();ctx.translate(a+.45*unit,b+.45*unit);ctx.rotate(-pathRotation(path.style,path.x,path.z));
          for(const {points,color} of pathPattern[path.style]){
            ctx.beginPath();points.forEach(([dx,dz],i)=>i?ctx.lineTo(dx*unit,dz*unit):ctx.moveTo(dx*unit,dz*unit));
            ctx.closePath();ctx.fillStyle=color;ctx.fill();
          }
          ctx.restore();stampPathInlay(ctx,path.design,a,b,.90*unit);continue;
        }
        ctx.fillStyle=path.style==='stone'?'#a4a9af':'#ad7c53';ctx.fillRect(a,b,.90*unit,.90*unit);
        ctx.strokeStyle=path.style==='stone'?'#757d82':'#70452c';ctx.lineWidth=Math.max(1,.055*unit);
        ctx.beginPath();
        if(path.style==='stone'){
          ctx.moveTo(a+.45*unit,b);ctx.lineTo(a+.45*unit,b+.90*unit);ctx.moveTo(a,b+.45*unit);ctx.lineTo(a+.90*unit,b+.45*unit);
        }else for(const row of [.225,.45,.675]){
          ctx.moveTo(a,b+row*unit);ctx.lineTo(a+.90*unit,b+row*unit);
        }
        ctx.stroke();stampPathInlay(ctx,path.design,a,b,.90*unit);
      }
      if(pathCursor){
        ctx.strokeStyle=pathCursor.valid?'#228e68':'#b9584c';ctx.lineWidth=Math.max(2,.10*unit);
        ctx.strokeRect(x+(pathCursor.x+.05)*unit,z+(pathCursor.z+.05)*unit,.90*unit,.90*unit);
      }
      if(lodge){
        // Canvas tile cells advance from their north-west corner, hence +.5.
        const a=x+(lodge.x+.5)*unit,b=z+(lodge.z+.5)*unit;
        const rect=(color:string,l:number,t:number,w:number,h:number)=>{
          ctx.fillStyle=color;ctx.fillRect(a+l*unit,b+t*unit,w*unit,h*unit);
        };
        rect(dark?'#aa9473':'#e7c48d',-.395,.405,.79,.59);
        rect(dark?'#798c78':'#e1d4a4',-1.28,-.80,2.56,1.29);
        rect(dark?'#478078':'#629f83',-.36,.27,.72,.28);
        ctx.fillStyle=dark?'#365e67':'#5b9185';
        ctx.beginPath();
        for(const [i,[px,pz]] of [[-1.41,-.65],[-1.17,-.92],[1.17,-.92],[1.41,-.65],[1.41,.14],[1.16,.41],[-1.16,.41],[-1.41,.14]].entries()){
          if(i===0)ctx.moveTo(a+px*unit,b+pz*unit);else ctx.lineTo(a+px*unit,b+pz*unit);
        }
        ctx.closePath();ctx.fill();
        rect(dark?'#456b77':'#82aaa0',-.92,-.36,1.84,.12);
      }
      const dot=(at:{x:number;z:number},radius:number,fill:string)=>{
        ctx.beginPath();ctx.arc(x+(at.x+.5)*unit,z+(at.z+.5)*unit,radius*unit,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
      };
      for(const entity of world.entities){
        const gathered=state.gathered&&typeof state.gathered==='object'?state.gathered as Record<string,unknown>:{};
        if(entity.kind==='flower'&&Number(gathered[entity.id])===conditions.day)continue;
        if(entity.kind==='facility'){
          const m=islandFacilityVisual(entity.id),a=x+(entity.x+.5)*unit,b=z+(entity.z+.5)*unit,size=unit;
          ctx.fillStyle=m?.wall??'#f3dfae';ctx.fillRect(a-size*.49,b-size*.42,size*.98,size*.85);
          ctx.fillStyle=m?.color??'#7669a8';ctx.beginPath();ctx.moveTo(a-size*.58,b-size*.29);ctx.lineTo(a,b-size*.64);
          ctx.lineTo(a+size*.58,b-size*.29);ctx.closePath();ctx.fill();
          ctx.fillStyle=m?.trim??'#514977';ctx.fillRect(a-size*.14,b-size*.07,size*.28,size*.48);
          ctx.fillStyle='#f5e7b2';ctx.fillRect(a-size*.09,b+size*.345,size*.18,size*.07);
        }else if(entity.kind==='house'||entity.kind==='shop'||entity.kind==='hall'){
          ctx.fillStyle=entity.kind==='house'?'#c7745e':entity.kind==='shop'?'#398e8c':'#7b6c9e';
          ctx.fillRect(x+(entity.x+.15)*unit,z+(entity.z+.15)*unit,unit*.70,unit*.69);
        }else if(entity.kind!=='dock'){
          dot(entity,entity.kind==='tree'?.37:.19,entity.kind==='tree'?'#427b6b':entity.kind==='rock'?'#819aac':entity.item==='shell'?'#f6c4b0':'#efa1a9');
        }
      }
      if(flagAnchor&&islandFlagPixels)drawIslandDesignFlag2d(ctx,x+(flagAnchor.x+.5)*unit,z+(flagAnchor.z+.5)*unit,unit,islandFlagPixels);
      for(const resident of residents)dot(resident,.21,waveOneBodyColor(resident.kind)??waveTwoBodyColor(resident.kind)??waveThreeBodyColor(resident.kind)??waveFourBodyColor(resident.kind)??waveFiveBodyColor(resident.kind)??waveSixBodyColor(resident.kind)??waveSevenBodyColor(resident.kind)??waveEightBodyColor(resident.kind)??(resident.kind==='fox'?'#d08566':resident.kind==='rabbit'?'#e7d3ba':'#d4a475'));
      for(const plot of farmPlots??[]){
        const a=x+(plot.x+.10)*unit,b=z+(plot.z+.12)*unit;
        ctx.fillStyle=plot.wet?'#825947':'#aa7654';ctx.fillRect(a,b,.80*unit,.76*unit);
        const produce=plot.crop&&Object.hasOwn(CROP_CATALOG,plot.crop)?CROP_CATALOG[plot.crop as CropId]:undefined;
        if(plot.stage!=='empty')dot(plot,plot.stage==='ripe'?.24:.13,plot.stage==='ripe'?(produce?.color??'#edbf77'):'#83be80');
      }
      for(const site of fossilSites??[]){
        dot(site,.29,'#a75d3e');
        const a=x+(site.x+.5)*unit,b=z+(site.z+.5)*unit,d=.13*unit;
        ctx.beginPath();ctx.moveTo(a-d,b-d);ctx.lineTo(a+d,b+d);ctx.moveTo(a+d,b-d);ctx.lineTo(a-d,b+d);
        ctx.strokeStyle='#503422';ctx.lineWidth=Math.max(2,.09*unit);ctx.stroke();
      }
      for(const p of seasonalPickups??[])drawIslandSeasonalPickup2d(ctx,x+p.x*unit,z+p.z*unit,unit,p.kind);
      if(homeSite){
        const px=x+(homeSite.x+.5)*unit,pz=z+(homeSite.z+.5)*unit;
        ctx.fillStyle='#317761';ctx.beginPath();ctx.arc(px,pz,.27*unit,0,Math.PI*2);ctx.fill();
        // Outer line stays visible when the player stands on the exact entry centre.
        ctx.strokeStyle='#317761';ctx.lineWidth=.065*unit;ctx.beginPath();ctx.arc(px,pz,.405*unit,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle='#e6f8c1';ctx.beginPath();
        ctx.moveTo(px,pz-.15*unit);ctx.lineTo(px-.15*unit,pz+.12*unit);ctx.lineTo(px+.15*unit,pz+.12*unit);ctx.closePath();ctx.fill();
      }
      for(const station of fieldStations??[])drawIslandFieldStation2d(ctx,station.id,x+(station.x+.5)*unit,z+(station.z+.5)*unit,unit);
      if(oceanDive){
        for(const spot of oceanDive.spots){dot(spot,.26,'#d5f9ef');dot(spot,.17,'#63aeb8');dot({x:spot.x+.13,z:spot.z-.12},.07,'#e9fff6');}
      }
      if(nearbyBug){
        dot({x:nearbyBug.x+.22,z:nearbyBug.z+.12},.25,'#fff4cf');
        dot({x:nearbyBug.x+.22,z:nearbyBug.z+.12},.16,nearbyBug.color);
      }
      if(fishingFloat){
        ctx.beginPath();ctx.moveTo(x+(state.position.x+.5)*unit,z+(state.position.z+.5)*unit);ctx.lineTo(x+(fishingFloat.x+.5)*unit,z+(fishingFloat.z+.5)*unit);
        ctx.strokeStyle='#fff4d6';ctx.lineWidth=1.4;ctx.stroke();
        dot(fishingFloat,fishingFloat.biting?.29:.15,fishingFloat.biting?'#fff2a0':'#fb6259');
      }
      dot(state.position,.36,'#fff0a6');dot(state.position,.24,oceanDive?.submerged?'#0d7299':'#6d6db4');
      if(portrait&&portrait.naturalHeight&&!oceanDive?.submerged){
        const h=unit*1.18,w=Math.min(unit,portrait.naturalWidth/portrait.naturalHeight*h);
        ctx.drawImage(portrait,x+(state.position.x+.5)*unit-w/2,z+(state.position.z+.59)*unit-h,w,h);
      }
      const outfit=state.wardrobe?.wear;
      if(outfit&&!oceanDive?.submerged){
        const cx=x+(state.position.x+.5)*unit,cz=z+(state.position.z+.23)*unit;
        ctx.fillStyle=SCARVES[outfit].tone;ctx.strokeStyle=SCARVES[outfit].trim;ctx.lineWidth=Math.max(1,unit*.05);
        ctx.beginPath();ctx.moveTo(cx-unit*.24,cz);ctx.lineTo(cx+unit*.24,cz);ctx.lineTo(cx,cz+unit*.26);ctx.closePath();ctx.fill();ctx.stroke();
      }
      const look=state.clothesWardrobe?.wear;
      if(look&&!oceanDive?.submerged){
        const cx=x+(state.position.x+.50)*unit,cy=z+(state.position.z+.56)*unit;
        ctx.fillStyle=LOOKS[look].tone;ctx.strokeStyle=LOOKS[look].trim;ctx.lineWidth=Math.max(1,unit*.045);
        const left=cx+unit*(look==='satchel'?-.31:look==='apron'?-.18:.09),w=unit*(look==='apron'?.36:.23),h=unit*(look==='apron'?.26:.17);
        if(!drawIslandCraftLook(ctx,look,cx,cy,unit)){ctx.fillRect(left,cy,w,h);ctx.strokeRect(left,cy,w,h);}
        drawWearablePattern2d(ctx,wearableDesigns?.patterns[look],left,cy,w,h);
      }
      if(wearableDesigns?.umbrellaOpen&&!oceanDive?.submerged)drawWearableDesign2d(ctx,x+(state.position.x+.5)*unit,z+(state.position.z+.23)*unit,unit,undefined,true,wearableDesigns.patterns.umbrella);
      const hair=state.salonStyle?.look;
      if(hair&&!oceanDive?.submerged){
        const cx=x+(state.position.x+.69)*unit,cy=z+(state.position.z-.22)*unit;
        ctx.fillStyle=HAIR_TONES[hair.tone].hue;ctx.strokeStyle=HAIR_TONES[hair.tone].tip;ctx.lineWidth=Math.max(1,unit*.045);
        ctx.beginPath();ctx.ellipse(cx,cy,unit*(hair.shape==='band'?.22:.14),unit*.093,-.26,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    };
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):undefined;observer?.observe(el);draw();
    return()=>observer?.disconnect();
  },[world,state,residents,conditions,fishingFloat,nearbyBug,portrait,oceanDive,fossilSites,farmPlots,homeSite,fieldStations,builtLodgeOrigin,laidPaths,pathCursor,pondTiles,channel,waterfall,fixtures,cottageExteriors,heights,ramp,seasonalPickups,flagAnchor,islandFlagPixels,wearableDesigns,reward?.id]);
  return <><canvas className="gi-scene-canvas" data-island-path-inlays-2d={laidPaths?.filter(p=>p.design).length||undefined} data-island-design-flag-2d={flagAnchor&&islandFlagPixels?'posted':undefined} data-island-seasonal-2d={seasonalPickups?.length??0} data-island-lodge-2d={lodge&&[lodge.x,lodge.z].join(',')} data-island-pond-discs={pondTiles?.size||undefined} data-island-channel-2d={channel?.length||undefined} data-island-waterfall-2d={waterfall&&[waterfall.x,waterfall.z,waterfall.dx,waterfall.dz].join(",")} data-island-outdoor-2d={fixtures?.length||undefined} data-island-highland-access-style={ramp&&(ramp.style??"slope")} data-island-highland-ramp-2d={ramp&&[ramp.x,ramp.z,ramp.dx,ramp.dz].join(',')} data-island-highland-2d={heights?.size||undefined} ref={canvas} aria-hidden="true" onClick={event=>{
    if(!onTileSelect)return;
    const box=event.currentTarget.getBoundingClientRect(),{unit,x,z}=size.current;
    const a=Math.floor((event.clientX-box.left-x)/unit),b=Math.floor((event.clientY-box.top-z)/unit);
    if(a>=0&&b>=0&&a<world.width&&b<world.height)onTileSelect(a,b);
  }}/>
  {getVisitorPoses&&<IslandVisitorCanvas source={getVisitorPoses} presented={onVisitorPresented} projection={size} world={world} ponds={ponds} paused={paused}/>}
  {reward&&<div key={reward.id} ref={rewardPosition} className="gi-reward-anchor gi-reward-flat"><IslandRewardBubble reward={reward}/></div>}
  </>;
}

export default function IslandScene({reward,...current}:IslandSceneProps&{reward?:IslandReward}){
  const backdrop=useRef(current);
  if(!current.quietBackdrop)backdrop.current=current;
  // Menus, conversations, and Study don't need continuous outdoor drawing.
  // Keep the visible field and its context instead of rebuilding per interaction.
  // The field receives the latest committed scene when the overlay is closed.
  const {mode,seed,createdAt}=current.state;
  const wearableDesigns=useWearableDesign(mode&&seed&&createdAt!==undefined?{mode,seed,createdAt}:undefined);
  const props={...(current.quietBackdrop?{...backdrop.current,quietBackdrop:true,onTileSelect:undefined}:current),wearableDesigns};
  const host=useRef<HTMLDivElement>(null), labels=useRef<HTMLDivElement>(null),live=useRef(props);
  const rewardPosition=useRef<HTMLDivElement>(null);
  const liveReward=useRef(reward);liveReward.current=reward;
  const fieldWorkClock=useMemo(createIslandFieldWorkClock,[]);
  const [fallback,setFallback]=useState(false);
  live.current=props;
  useEffect(()=>{
    if(fallback||!host.current||!labels.current)return;
    try{return createIslandScene3d(host.current,labels.current,live.current,()=>live.current,()=>setFallback(true),
      ()=>rewardPosition.current,(now,blocked)=>fieldWorkClock(liveReward.current,now,blocked));}
    catch{
      host.current.replaceChildren();labels.current.replaceChildren();setFallback(true);
    }
  },[props.world,props.waterfall,props.lowQuality,props.conditions.season,fallback,fieldWorkClock]);
  const station=(id:'board'|'mail')=>{const p=props.fieldStations?.find(item=>item.id===id);return p?p.x+','+p.z:undefined;};
  return <div className="gi-scene" data-island-scene data-island-umbrella={!props.oceanDive?.submerged&&wearableDesigns.umbrellaOpen?'open':'closed'} data-island-home-anchor={props.homeSite?props.homeSite.x+','+props.homeSite.z:undefined} data-island-home-level={props.homeSite?.level}
    data-island-board-location={station('board')} data-island-mail-location={station('mail')}
    data-island-seasonal-count={props.seasonalPickups?.length??0} data-island-hair={props.state.salonStyle?.look?props.state.salonStyle.look.shape+"-"+props.state.salonStyle.look.tone:"none"} data-island-look={props.state.clothesWardrobe?.wear??'none'} data-island-wear={props.state.wardrobe?.wear??'none'} data-island-renderer={fallback?'2d':'webgl'} aria-label={props.label??'Island scenery'}>
    {fallback?<IslandFallback {...props} reward={reward}/>:<>
      <div ref={host} className="gi-scene-host"/>
      <div ref={labels} className="gi-scene-labels" aria-hidden="true"/>
    </>}
    {!fallback&&reward&&<div key={reward.id} ref={rewardPosition} className="gi-reward-anchor">
      <IslandRewardBubble reward={reward}/>
    </div>}
  </div>;
}
