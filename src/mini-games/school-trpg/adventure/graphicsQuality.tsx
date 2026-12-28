import React, {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import type {Local} from './ui';

export type GraphicsQuality='low'|'standard'|'high';
export const FRONTIER_GRAPHICS_KEY='learning-rogue:frontier:graphics-quality:v1';
const valid=(v:unknown):v is GraphicsQuality=>v==='low'||v==='standard'||v==='high';
const initialQuality=():GraphicsQuality=>{
 try {const v=localStorage.getItem(FRONTIER_GRAPHICS_KEY);return valid(v)?v:'standard';}
 catch {return 'standard';}
};
const QualityContext=createContext<{quality:GraphicsQuality;setQuality:(q:GraphicsQuality)=>void}>({quality:'standard',setQuality:()=>{}});
export function FrontierGraphicsProvider({children}:{children:ReactNode}){
 const [quality,setQuality]=useState(initialQuality);
 useEffect(()=>{try{localStorage.setItem(FRONTIER_GRAPHICS_KEY,quality)}catch{/* Preference is optional. */}},[quality]);
 return <QualityContext.Provider value={{quality,setQuality}}>{children}</QualityContext.Provider>;
}
export const useFrontierGraphics=()=>useContext(QualityContext);
export function FrontierGraphicsSelector({t}:{t:Local}){
 const {quality,setQuality}=useFrontierGraphics();
 return <label className="sa-frontier-quality">
   <span>{t(['描画品質','Graphics quality','がしつ'])}</span>
   <select data-frontier-quality value={quality} onChange={e=>{const v=e.target.value;if(valid(v))setQuality(v)}}>
     <option value="low">{t(['低','Low','ひくい'])}</option>
     <option value="standard">{t(['標準','Standard','ひょうじゅん'])}</option>
     <option value="high">{t(['高','High','たかい'])}</option>
   </select>
 </label>;
}
