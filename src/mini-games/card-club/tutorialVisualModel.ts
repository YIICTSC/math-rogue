import type {TutorialText} from './tutorialContent';

/** Read-only teaching diagrams, never live match state or secret opponent cards.
 * The card glyphs and chips are original renderings, not imported artwork. */
export type VisualKind='cards'|'flow'|'compare'|'score'|'fact'|'seats';
export type VisualTone='normal'|'focus'|'good'|'blocked';
export type VisualGlyph='>'|'='|'+'|'-';
type TokenBase={raw:string;tone:VisualTone};
export type VisualItem=TokenBase&({type:'card';card:string}|{type:'chip';text:TutorialText}|{type:'glyph';glyph:VisualGlyph});
export type VisualRow={label:TutorialText;items:readonly VisualItem[]};
export type VisualScene={kind:VisualKind;title:TutorialText;rows:readonly VisualRow[]};
export type VisualMap=Readonly<Record<string,Readonly<Record<string,VisualScene>>>>;
const tones={'+':'good','-':'blocked','*':'focus'} as const;
export function tr(s:string):TutorialText{
 const parts=s.split('|');
 if(parts.length!==3||parts.some(x=>!x.trim()))throw Error('Invalid tutorial diagram locale: '+s);
 return [parts[0],parts[1],parts[2]];
}
export function visualItem(raw:string):VisualItem{
 if(['>','=','+','-'].includes(raw))return {raw,tone:'normal',type:'glyph',glyph:raw as VisualGlyph};
 const key=raw[0] as keyof typeof tones;
 const tone=tones[key]??'normal',body=tone==='normal'?raw:raw.slice(1);
 if(body.startsWith('@'))return {raw,tone,type:'chip',text:tr(body.slice(1))};
 if(/^(?:[CDHS](?:A|[2-9]|10|J|Q|K)|BACK|JK)$/.test(body))return {raw,tone,type:'card',card:body};
 throw Error('Invalid tutorial visual item: '+raw);
}
export const r=(label:string,...items:string[]):VisualRow=>{
 if(!items.length||items.length>6)throw Error('Tutorial diagram row must have 1–6 items: '+label);
 return {label:tr(label),items:items.map(visualItem)};
};
export const v=(kind:VisualKind,title:string,...rows:VisualRow[]):VisualScene=>{
 if(!rows.length||rows.length>3)throw Error('Tutorial diagram must have 1–3 rows: '+title);
 return {kind,title:tr(title),rows};
};
