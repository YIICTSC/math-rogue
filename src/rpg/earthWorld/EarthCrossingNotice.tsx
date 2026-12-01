import React from 'react';
import type {World} from '../engine';
import type {LanguageMode} from '../../types';
import {machineCarts,ridingCart} from '../machinery';
import {blockAt,playerHeight} from '../voxel';
import {earthColumn} from './atlasRuntime';
import {earthCrossingTraffic} from './atlasScenery';
import {sandboxText} from '../MachineryInspector';
export default function EarthCrossingNotice({world,selfId,languageMode}:{world:World;selfId:string;languageMode?:LanguageMode}){
 const player=world.players[selfId];
 if(world.earthProject?.designVersion!==1||!player||player.spectator||ridingCart(world,selfId))return null;
 const carts=machineCarts(world);
 if(!carts.length)return null;
 const lookup=(x:number,z:number)=>{
  const c=earthColumn(world,x,z);
  if(c?.chunk.track[c.index]&&blockAt(world,x,c.chunk.deck[c.index],z)!=='rail')return undefined;
  return c;
 };
 if(!earthCrossingTraffic(player.position3D?.x??player.x+.5,playerHeight(world,player),player.position3D?.z??player.y+.5,lookup,carts))return null;
 return <div role="status" className="rpg-earth-crossing-notice" style={{position:'absolute',top:8,left:'50%',transform:'translateX(-50%)',zIndex:5,pointerEvents:'none',maxWidth:'90%',padding:'6px 12px',borderRadius:8,background:'#443615',color:'#fff1ae',fontSize:13,textAlign:'center'}}>
  ⚠ {sandboxText(languageMode,'踏切注意：近くの線路に走行中の車両、または踏切内に停車中の車両がいます','Rail crossing: moving vehicle nearby or vehicle occupying the crossing','ふみきりちゅうい：ちかくのせんろをはしるのりものか、ふみきりのなかにとまっているのりものがいます')}
 </div>;
}
