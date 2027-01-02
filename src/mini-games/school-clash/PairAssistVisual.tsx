import {useEffect,useState} from 'react';
import {assetUrl} from '../../utils/assetPaths';
import {getComposedPairArt} from './PairComposedArt';
import {audioService} from '../../services/audioService';
import {ROSTER} from './engine';
import {pairPaths,pairProfile,pairSubtitle,type PairActor,type PairProfile} from './pairAssist';
export function pairImage(path:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Pair asset '+path));const url=assetUrl(path),resolved=new URL(url,location.href);if((resolved.protocol==='http:'||resolved.protocol==='https:')&&resolved.origin!==location.origin)im.crossOrigin='anonymous';im.src=url;});}
/** Both images are required before the arena is unlocked. Audio is also fetched
 * and decoded on demand through the existing conversation lane; no generic voice substitute. */
export async function loadPairArtwork(p:PairProfile){if(p.composed)return getComposedPairArt(p);const paths=pairPaths(p);const [sheet,cutin]=await Promise.all([pairImage(paths.sheet),pairImage(paths.cutin)]);return {sheet,cutin};}
export async function loadPairAssets(hero:number,ally:number){const p=pairProfile(hero,ally);if(!p)throw Error('Invalid pair');const paths=pairPaths(p);
 const {sheet,cutin}=await loadPairArtwork(p);
 if(sheet.naturalWidth!==2048||sheet.naturalHeight!==768||cutin.naturalWidth<1000||cutin.naturalHeight<540)throw Error('Malformed pair artwork '+p.id);
 const audio=await Promise.all([paths.a,paths.b].map(async p=>{const r=await fetch(assetUrl(p));if(!r.ok)throw Error('Missing pair voice '+p);const b=await r.arrayBuffer();if(b.byteLength<1000||String.fromCharCode(...new Uint8Array(b,0,4))!=='OggS')throw Error('Invalid pair voice '+p);return true;}));
 return {p,sheet,cutin,audio};
}
export type PairCaption={p:PairProfile;line:0|1};
export class PairAssistVoice {
 private token=0;private playing=false;constructor(private show:(caption:PairCaption|null)=>void=()=>{}){}
 start(p:PairProfile){const id=++this.token;this.playing=true;const paths=pairPaths(p);audioService.stopSchoolClashVoice();this.show({p,line:0});
  void audioService.playSchoolClashVoice(paths.a,7).then(ok=>{if(id!==this.token||!ok)return false;this.show({p,line:1});return audioService.playSchoolClashVoice(paths.b,7);}).finally(()=>{if(id===this.token){this.playing=false;this.show(null);}});
 }
 stop(){++this.token;if(this.playing)audioService.stopSchoolClashVoice();this.playing=false;this.show(null);}
}
export function PairCutin({actor,lang,active=true}:{actor:PairActor;lang:number;active?:boolean}){
 const p=pairProfile(actor.hero,actor.ally),show=active&&actor.move==='assist'&&actor.age<20&&!!p;
 const [source,setSource]=useState<string|null>(null);useEffect(()=>{setSource(null);if(!p)return;let a=true;(p.composed?getComposedPairArt(p).then(art=>art.cutin):pairImage(pairPaths(p).cutin)).then(cutin=>{if(a)setSource(cutin.src)}).catch(()=>{});return()=>{a=false};},[p?.id]);
 if(!show||!source||!p)return null;
 return <div className="clash-pair-cutin" data-pair-cutin={p.id} data-pair-style={p.style} aria-hidden="true"><img src={source} alt=""/><div><small>DUO LINK</small><strong>{p.name[lang]}</strong></div></div>;
}

export function PairSubtitles({caption,lang}:{caption:PairCaption|null;lang:number}){if(!caption)return null;const {p,line}=caption,h=ROSTER[p.members[line]];return <div className="clash-pair-subtitle" data-pair-speaker={p.members[line]} data-pair-line={line} data-pair-language={lang} data-allow-japanese style={{borderColor:p.colors[line]}} role="status"><b>{[h.name,h.en,h.kana][lang]}</b><span>{pairSubtitle(p,line,lang)}</span></div>;}
