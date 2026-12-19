/** Chamber coordinates are schematic, not promised future floors. Unknown room IDs get
 * unique coordinates so future authored rooms can ship without overflowing an atlas. */
const authored:Record<string,readonly [number,number]>={
 echoTypeRain:[-10,0],echoGaugeWell:[-9,0],echoWaxRidge:[-8,-1],
 mistMarketApproach:[-5,-5],awningCrossing:[-6,-6],rainCistern:[-6,-4],clothSailRoof:[-7,-6],teaLanternCourt:[-7,-4],rooftopMarketExchange:[-8,-5],
 mooringArrival:[-9,-5],compassQuay:[-9,-4],halyardSpire:[-10,-5],ballastHold:[-10,-3],chartCabin:[-11,-4],severedDrydock:[-11,-3],starwakeExchange:[-12,-4],
 atriumCrossing:[-12,-3],arcMinute:[-13,-3],lampwaterChannel:[-12,-2],canopyPennants:[-10,-2],turntableLoft:[-13,-1],crossingArchive:[-12,-1],bellHomeLanding:[-11,0],
 hall:[1,0],court:[2,0],basement:[2,1],cavern:[2,2],tree:[1,2],library:[0,2],
 elcion:[0,3],clocktower:[1,3],temple:[2,3],tidalVault:[3,3],furnace:[3,4],
 kiln:[3,5],furnaceWarden:[2,5],permafrost:[2,6],frostSpire:[1,6],observatory:[0,6],
 gravityGallery:[0,7],boundaryCastle:[1,7],twinGate:[2,7],memoryEnd:[3,7],
 rememberedClassroom:[3,8],echoBelfry:[3,9],resonanceWalk:[4,9],
 resonanceShaft:[4,8],resonanceCistern:[5,9],resonanceGallery:[5,8],
 tideMarkFlume:[6,8],siltShaft:[6,7],lanternMine:[7,7],oreWeir:[7,8],
 rainGaugeDock:[6,9],countertideLock:[6,10],spillwayCistern:[7,10],bellmouthDrain:[7,9],saltglassBasin:[8,9],
 mirrorFoyer:[0,1],velvetWings:[-1,0],trapdoorCellar:[-1,2],goboBridge:[-2,1],flyLoft:[-2,0],whisperBox:[-3,1],afterimageStage:[-3,0],
 backstageFoundry:[-3,-1],papercutRun:[-2,-2],weftShaft:[-4,-2],diePressHall:[-1,-2],enamelArchive:[0,-2],shadowKiln:[-1,-3],
 duskBindery:[-1,-4],marbledStacks:[-2,-5],foreEdgePanorama:[-3,-5],bookliftWell:[0,-5],vellumArcade:[-4,-5],marginaliaStudy:[-4,-4],vesperIndex:[-5,-4],
 snowglassPost:[-1,5],rimeRibbon:[-2,5],driftHollow:[-2,4],crystalSwitchback:[-3,4],kiteViaduct:[-3,5],thawMarket:[-4,5],summitRelay:[-1,6],
 cloudseedPorch:[-5,5],fogglassFernery:[-6,6],trellisChimney:[-6,4],cisternCanopy:[-7,5],blossomGantry:[-8,5],sunwheelBed:[-8,4],windseedLoft:[-8,3],
 starwindApron:[-8,2],lensGarden:[-7,2],gustBellwell:[-6,2],signalBattery:[-7,3],starwindLantern:[-5,2],skywatchLedge:[-4,2],
 assayRail:[7,6],bellowsChasm:[8,6],oreBalance:[8,7],graftTerrace:[9,7],canopyExchange:[9,8],
};
export type AtlasPoint={x:number;y:number};
export type AtlasEdge={id:string;from:string;to:string};
/** Physical level dimensions are compressed to map scale; long halls read wide
 * and shafts read tall, while large and small rooms retain touchable labels. */
export function chamberSize(width:number,height:number){
 const unit=360, profile=Math.min(1,6.3/(width/unit),3.5/(height/unit));
 return {w:Math.max(2.65,width/unit*profile),h:Math.max(1.45,height/unit*profile)};
}
// x/y are half-cells. A one-cell buffer on both sides gives corridors space to turn.
export function atlasLayout(ids:readonly string[],visible:readonly string[],edges:readonly AtlasEdge[]){
 const places=new Map<string,AtlasPoint>();let extra=0;
 for(const id of ids){const p=authored[id]??[extra%10,11+Math.floor(extra++/10)];
   if(visible.includes(id))places.set(id,{x:p[0]*8+4,y:p[1]*5+3});
 }
 const ps=[...places.values()],lowX=Math.min(0,...ps.map(p=>p.x-4)),lowY=Math.min(0,...ps.map(p=>p.y-3));
 const highX=Math.max(8,...ps.map(p=>p.x+4)),highY=Math.max(6,...ps.map(p=>p.y+3));
 const stride=highX-lowX+1,area=stride*(highY-lowY+1);
 const index=(p:AtlasPoint)=>(p.y-lowY)*stride+p.x-lowX;
 const point=(i:number)=>({x:(i%stride)+lowX,y:Math.floor(i/stride)+lowY});
 // Route between room doors, never through another cell/room. Distinct doors between
 // two chambers favor a different corridor; shared tiles are rendered as crossings.
 const wall=new Int16Array(area).fill(-1), owners=new Map<string,number>();
 [...places].forEach(([id,p],i)=>{owners.set(id,i);for(let x=p.x-2;x<=p.x+2;x++)wall[index({x,y:p.y})]=i;});
 const worn=new Uint8Array(area);
 const paths=new Map<string,AtlasPoint[]>();
 for(const edge of edges){const a=places.get(edge.from),b=places.get(edge.to);if(!a||!b)continue;
   const ai=index(a),bi=index(b),from=owners.get(edge.from)!,to=owners.get(edge.to)!;
   const came=new Int32Array(area).fill(-1),cost=new Float64Array(area).fill(Infinity);
   const open:{i:number;f:number}[]=[{i:ai,f:0}];cost[ai]=0;
   while(open.length){let k=0;for(let n=1;n<open.length;n++)if(open[n].f<open[k].f)k=n;
     const i=open[k].i;open[k]=open[open.length-1];open.pop();if(i===bi)break;
     const v=point(i);
     for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
       const x=v.x+dx,y=v.y+dy;if(x<lowX||x>highX||y<lowY||y>highY)continue;
       const j=index({x,y});if(wall[j]!==-1&&wall[j]!==from&&wall[j]!==to)continue;
       const g=cost[i]+1+(wall[j]===-1?Math.min(4,worn[j])*3:0);
       if(g>=cost[j])continue;
       cost[j]=g;came[j]=i;open.push({i:j,f:g+Math.abs(x-b.x)+Math.abs(y-b.y)});
     }
   }
   if(came[bi]===-1)continue;
   const raw:AtlasPoint[]=[];for(let j=bi;j!==-1;j=came[j]){raw.push(point(j));if(wall[j]===-1)worn[j]++;}
   raw.reverse();const line=raw.filter((p,i)=>!i||i===raw.length-1||
       (p.x-raw[i-1].x)!==(raw[i+1].x-p.x)||(p.y-raw[i-1].y)!==(raw[i+1].y-p.y));
   paths.set(edge.id,line);
 }
 const drawn=[...ps,...[...paths.values()].flat()];
 const x=Math.max(lowX,Math.min(...drawn.map(p=>p.x))-3),y=Math.max(lowY,Math.min(...drawn.map(p=>p.y))-2);
 const width=drawn.length?Math.max(8,Math.max(...drawn.map(p=>p.x))+3-x):8;
 const height=drawn.length?Math.max(6,Math.max(...drawn.map(p=>p.y))+2-y):6;
 return {places,paths,box:{x:drawn.length?x:0,y:drawn.length?y:0,width,height}};
}
