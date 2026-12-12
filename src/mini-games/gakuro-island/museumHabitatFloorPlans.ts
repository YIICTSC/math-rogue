// The habitat floor data deliberately imports neither museumLayout nor the catalogs:
// collision, room renderer and the exhibit arrays can share it without import cycles.
type ZoneSide='west'|'east';
type ZoneLabel=readonly [string,string,string];
const zone=(id:string,label:ZoneLabel,side:ZoneSide,rowStart:number,z:number,depth:number,color:string,accent:string,stationIds:readonly string[])=>({
 id,label,x:side==='west'?-1.82:5.20,z,width:4.62,depth,color,accent,stationIds,side,rowStart,
});
const wide={width:12.1,left:-2.05,entry:{x:4,z:6},northWalkInset:.35,crossAisle:4.535};
const long={...wide,depth:11.85,top:-4.85};
const longRows=[5.4,3.67,1.23,-.50,-2.23,-3.96] as const;
const shortRows=[5.40,3.67,1.94,.21] as const;
const columns={west:[1.85,-.65],east:[6.15,8.65]} as const;

export const HABITAT_EXPANDED_FLOORS={
 fish:{...long,zones:[
  zone('river-run',['川の流れ','Flowing rivers','かわの ながれ'],'west',0,.55,5.58,'#d6eadf','#3b7267',
   ['freshwater','river-shapes','river-fins','river-adaptations','river-surface-and-depth','connected-river','waterline-waterfall']),
  zone('pond-and-channel',['池と水路','Ponds and channels','いけと すいろ'],'west',3,-4.60,4.78,'#e4edcc','#617342',
   ['pond-fins-and-color','pond-bodies-and-depth','sheltered-river','survey-channel','platform-bridge']),
  zone('coast-and-estuary',['海岸と河口','Coasts and estuaries','かいがんと かこう'],'east',0,.55,5.58,'#d6e9eb','#3b7184',
   ['saltwater','coastal-shapes','coastal-reef-and-tidal','connected-coast','sheltered-coast','survey-estuary','waterline-rockpool']),
  zone('open-sea',['広がる海','Open ocean','ひろがる うみ'],'east',3,-4.60,4.78,'#dfe2f0','#596388',
   ['ocean-silhouettes','ocean-adaptations','platform-pier']),
 ]},
 insect:{...long,zones:[
  zone('stone-edge',['岩場と石の下','Rocks and ground cover','いわばと いしの した'],'west',0,.55,5.58,'#f0e2d0','#805d44',
   ['rocks','rocks-shapes','rocks-wave9','rocks-wave10','rocks-wave11','edge-life-wave15']),
  zone('wetland-meadow',['水辺と草地','Wetlands and meadows','みずべと くさち'],'west',3,-4.60,4.78,'#d6e9df','#3b7460',
   ['wetland-wave14','aquatic-connections-wave16','habitat-comparisons-wave17','adapted-forms-wave18','tools-of-insects-wave15']),
  zone('flowering-edges',['花と翅','Flowers and wings','はなと はね'],'east',0,.55,5.58,'#f0dfeb','#8a526e',
   ['flowers','flowers-flight','flowers-wave9','flowers-wave10','flowers-wave11','wings-and-colors-wave16']),
  zone('woodland',['木と林の虫','Trees and woodland insects','きと はやしの むし'],'east',3,-4.60,4.78,'#e7ebce','#5a7048',
   ['trees','trees-shapes','trees-wave9','trees-wave10','trees-wave11','adaptations-wave14']),
 ]},
 sea:{...wide,depth:8.4,top:-1.4,zones:[
  zone('tide-pools',['海辺と潮だまり','Shore and tide pools','うみべと しおだまり'],'west',0,3.02,3.10,'#f3e6d1','#826344',
   ['shore','tidal-margins','inshore-shells']),
  zone('shallow-rocks',['浅瀬の岩と砂','Shallow rocks and sand','あさせの いわと すな'],'west',2,-.42,3.05,'#d9ebe4','#427466',
   ['shore-microhabitats','coast-shields-and-shells']),
  zone('reef-meadow',['海草と岩礁','Seagrass and reefs','かいそうと がんしょう'],'east',0,3.02,3.10,'#daeaf0','#407787',
   ['rocky-reef','marine-meadows','reef-crowns-and-homes','seabed-forms']),
  zone('seafloor-open-water',['海底と沖の海','Seafloor and open water','かいていと おきの うみ'],'east',2,-.42,3.05,'#dfe5f3','#536b93',
   ['sea-floor','sandy-bottom-habitats','open-ocean-light-and-lattice']),
 ]},
} as const;
export type ExpandedHabitatRoom=keyof typeof HABITAT_EXPANDED_FLOORS;

export function habitatExpandedStationPoint(room:ExpandedHabitatRoom,id:string){
 const zone=HABITAT_EXPANDED_FLOORS[room].zones.find(z=>z.stationIds.includes(id));
 // The two fish basins keep their authentic wall-side alignment and paired guide.
 if(!zone||id.startsWith('waterline-'))return;
 const index=zone.stationIds.indexOf(id),rows=room==='sea'?shortRows:longRows;
 return {x:columns[zone.side][index%2],z:rows[zone.rowStart+Math.floor(index/2)]};
}
