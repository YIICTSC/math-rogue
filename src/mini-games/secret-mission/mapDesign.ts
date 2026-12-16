import {MAPS, type Facility, type MapId, type MissionMap, type Rect} from './maps';

type Area = 'public'|'study'|'care'|'operations'|'service';
type Detail = 'class'|'office'|'science'|'music'|'work'|'shelves'|'clinic'|'comms'|'gym'|'entry'|'garden'|
  'bridge'|'engine'|'oxygen'|'cargo'|'window'|'grid'|'ritual'|'potion'|'circulation'|'cells'|'vault'|'canal';
type RoomDesign = readonly [Area,Detail];

const plans = {
  school:[
    ['study','class'],['public','office'],['public','office'],['study','science'],['study','music'],
    ['study','work'],['study','science'],['study','shelves'],['care','clinic'],['operations','comms'],
    ['public','gym'],['public','entry'],['public','garden'],['public','garden'],['service','work'],
  ],
  orbit:[
    ['operations','bridge'],['operations','comms'],['service','engine'],['service','oxygen'],['study','science'],
    ['care','clinic'],['service','cargo'],['public','window'],['service','grid'],
  ],
  magic:[
    ['study','shelves'],['study','science'],['care','potion'],['operations','ritual'],['study','ritual'],
    ['service','grid'],['public','circulation'],
  ],
  ruins:[
    ['public','entry'],['service','cells'],['operations','vault'],['service','work'],
    ['operations','ritual'],['service','canal'],['study','shelves'],
  ],
} satisfies Record<MapId,RoomDesign[]>;
const annex:RoomDesign[]=[
  ['operations','comms'],['study','science'],['public','garden'],['service','cargo'],['service','work'],['operations','comms'],
];

export const AREA_COLORS:Record<Area,string>={
  public:'#d0aa65',study:'#69b9b4',care:'#e98d91',operations:'#909bdf',service:'#78a898',
};
export const ROUTE_COLORS={main:'#dfb973',service:'#72b9a8'};
type Route = Rect & {kind:keyof typeof ROUTE_COLORS};

const designs=new WeakMap<MissionMap,ReturnType<typeof buildDesign>>();
export function missionDesign(map:MissionMap) {
  const cached=designs.get(map);
  if(cached)return cached;
  const next=buildDesign(map);
  designs.set(map,next);
  return next;
}

function buildDesign(map:MissionMap) {
  const {id,large}=map;
  const cols=large?Math.max(4,MAPS[id].cols):MAPS[id].cols,step=(map.w-3)/cols;
  const west=1.48,east=map.w-1.48,north=1.53,south=map.d-1.53;
  const cross=(z:number,kind:Route['kind'],width:number):Route=>({x:map.w/2,z,w:east-west,d:width,kind});
  const side=(x:number):Route=>({x,z:map.d/2,w:.12,d:south-north,kind:'service'});
  const routes=[
    side(west),side(east),cross(north,'service',.10),cross(south,'service',.10),
    ...Array.from({length:Math.ceil(map.facilities.length/cols)-1},(_,row)=>
      cross(1.5+(row+1)*step,row===0?'main':'service',row===0?.22:.12)),
  ];
  const rooms=map.facilities.map(f=>{
    const [area,detail]=(plans[id] as RoomDesign[])[f.id]??annex[f.id-MAPS[id].rooms.length]??['public','entry'];
    const gate=map.doors[f.id];
    const exits=[f.z-f.d/2,f.z+f.d/2].filter(z=>
      !map.walls.some(w=>Math.abs(w.z-z)<.02&&Math.abs(w.x-gate.x)<w.w/2),
    ).map(z=>({...gate,z}));
    return {area,detail,color:AREA_COLORS[area],exits,...roomDetail(f,detail)};
  });
  return {routes,rooms};
}

type FloorMark = Rect & {tone:'accent'|'shade'|'chalk'};
type Fixture = Rect & {h:number; tone:'accent'|'shade'|'chalk'};
function roomDetail(room:Facility,detail:Detail){
  const {x,z,w,d}=room;
  const marks:FloorMark[]=[], fixtures:Fixture[]=[];
  const mark=(dx:number,dz:number,w:number,d:number,tone:FloorMark['tone']='accent')=>
    marks.push({x:x+dx,z:z+dz,w,d,tone});
  // Equipment hugs the existing side wall. Its physical footprint stays within
  // the wall's collision margin; the inset decals mark otherwise walkable floor.
  const wall=(side:-1|1,dz:number,d:number,h:number,tone:Fixture['tone']='shade')=>
    fixtures.push({x:x+side*(w/2-.11),z:z+dz,w:.19,d,h,tone});
  const pair=(d:number,h:number,tone?:Fixture['tone'])=>{
    wall(-1,-1.05,d,h,tone);wall(-1,1.05,d,h,tone);
  };
  switch(detail){
    case 'class':
      pair(1.55,1.13,'accent');
      for(const dz of [-.96,.18,1.32])mark(-1.78,dz,1.07,.42,'shade');
      break;
    case 'office': pair(1.43,.92);mark(1.7,0,1.44,2.5);break;
    case 'science': pair(1.84,1.28,'accent');wall(1,-.9,.86,1.57);
      for(const dz of [-.82,.92])mark(-1.57,dz,.76,1.1,'chalk');
      break;
    case 'music': wall(-1,0,4.2,1.18,'shade');
      for(let i=0;i<7;i++)mark(-2.1+i*.68,d/2-.83,.49,.58,i%2?'accent':'chalk');
      break;
    case 'work': pair(1.6,1.36);mark(-1.75,0,1.52,3.9,'shade');
      for(let i=0;i<5;i++)mark(-2+i*.24,2.1,.11,.37,'chalk');
      break;
    case 'shelves': pair(1.86,1.45);wall(1,-.55,3.7,1.26);
      mark(-1.53,.1,.79,4.3,'shade');break;
    case 'clinic': pair(1.82,1.12,'chalk');mark(1.6,0,.35,1.48);mark(1.6,0,1.35,.34);break;
    case 'comms': pair(1.65,1.31,'accent');wall(1,0,3.28,1.26,'shade');
      mark(-1.68,.08,.23,3.8,'chalk');break;
    case 'gym': wall(-1,0,2.7,1.17,'shade');mark(0,-1.97,5,.06,'chalk');mark(0,1.97,5,.06,'chalk');break;
    case 'entry': pair(1.52,1.09);mark(0,-1.8,1.45,.53,'shade');mark(0,1.72,1.7,.57,'shade');break;
    case 'garden': pair(1.75,.51,'accent');mark(-1.68,.16,1.3,3.9,'shade');mark(1.68,.16,1.3,3.9,'shade');break;
    case 'bridge': wall(-1,0,4.2,1.3,'accent');wall(1,0,3.7,1.15);
      for(const dx of [-1.65,1.65])mark(dx,-.15,1.07,2.3,'shade');break;
    case 'engine': pair(1.76,1.49,'accent');wall(1,0,3.5,1.38);
      for(const dx of [-1.65,1.65])mark(dx,0,.18,4.62,'chalk');break;
    case 'oxygen': pair(1.66,1.52,'accent');wall(1,0,3.6,1.52,'chalk');
      for(const dx of [-1.48,1.48])mark(dx,0,.42,3.6,'shade');break;
    case 'cargo': pair(1.65,1.26);for(const dz of [-1.1,1.1])for(const dx of [-1.83,1.83])mark(dx,dz,1.35,1.38);break;
    case 'window': wall(-1,0,4.7,1.2,'accent');mark(-1.74,0,.36,4.66,'chalk');break;
    case 'grid': pair(1.44,1.35,'accent');for(const dx of [-1.39,1.39])mark(dx,0,.13,4.7);break;
    case 'ritual': pair(1.2,1.17,'accent');for(const dx of [-1.7,1.7])for(const dz of [-1.65,1.65])mark(dx,dz,.32,.32,'chalk');break;
    case 'potion': pair(1.7,1.29,'accent');for(const dz of [-1.6,-.4,.8,2])mark(-1.7,dz,.46,.64);break;
    case 'circulation': pair(1.3,1.2,'accent');mark(-1.57,0,.5,4.1);mark(1.57,0,.5,4.1);break;
    case 'cells': wall(-1,0,4.7,1.42,'shade');wall(1,0,3.4,1.3,'shade');mark(-1.74,0,1.56,4.1,'shade');break;
    case 'vault': pair(1.63,1.37,'accent');mark(0,1.72,2.85,.65,'shade');break;
    case 'canal': wall(-1,0,4.65,.6,'accent');mark(-1.76,0,1.64,4.68);mark(-.83,0,.04,4.68,'chalk');break;
  }
  return {marks,fixtures};
}

export function paintMissionRoutes(ctx:CanvasRenderingContext2D,map:MissionMap,x:(n:number)=>number,z:(n:number)=>number) {
  const {routes}=missionDesign(map);
  for(const route of routes) {
    ctx.fillStyle=route.kind==='main'?'#7d7457':'#3c6d68';
    const w=Math.max(1,x(route.w)),d=Math.max(1,z(route.d));
    ctx.fillRect(x(route.x)-w/2,z(route.z)-d/2,w,d);
  }
}
