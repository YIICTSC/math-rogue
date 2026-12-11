export const AMP_MODELS=['off','glass','tweed','stack','bass'] as const;
export const AMP_CABINETS=['open','combo','stack','bass'] as const;
export type AmpModel=typeof AMP_MODELS[number];
export type AmpCabinet=typeof AMP_CABINETS[number];
export const AMP_CONTROLS=['gain','bass','mid','treble','master'] as const;
export type AmpControl=typeof AMP_CONTROLS[number];
export type AmpRig=Record<AmpControl,number>&{model:AmpModel;cabinet:AmpCabinet};
export const DEFAULT_AMP_RIG:AmpRig={model:'off',cabinet:'open',gain:.4,bass:.5,mid:.5,treble:.5,master:.60};
export function normalizeAmpRig(value?:Partial<AmpRig>):AmpRig{
 const dial=(key:AmpControl)=>typeof value?.[key]==='number'&&Number.isFinite(value[key])?Math.min(1,Math.max(0,value[key])):DEFAULT_AMP_RIG[key];
 return {
  model:AMP_MODELS.find(key=>key===value?.model)??'off',
  cabinet:AMP_CABINETS.find(key=>key===value?.cabinet)??'open',
  gain:dial('gain'),bass:dial('bass'),mid:dial('mid'),treble:dial('treble'),master:dial('master'),
 };
}

export function connectAmpRig(ctx:BaseAudioContext,source:AudioNode,rig:AmpRig,own:<T extends AudioNode>(node:T)=>T){
 const profiles={
  glass:[1.7,135,900,3800],tweed:[4.6,112,680,2700],stack:[9.0,93,870,3200],bass:[3.0,45,390,2000],
 } as const;
 const speakers={
  open:[72,1120,5200,2.0],combo:[105,930,4250,3.5],stack:[84,1170,3750,4.5],bass:[37,550,2920,4.2],
 } as const;
 if(rig.model==='off')return source;
 const [gain,low,mid,high]=profiles[rig.model];
 const [roll,bump,cut,boost]=speakers[rig.cabinet];
 const eq=(type:BiquadFilterType,f:number,db=0,q=.7)=>{
  const node=own(ctx.createBiquadFilter());node.type=type;node.frequency.value=f;node.gain.value=db;node.Q.value=q;return node;
 };
 const pre=eq('highpass',rig.model==='bass'?29:64);
 const lowEQ=eq('lowshelf',low,(rig.bass-.5)*24);
 const midEQ=eq('peaking',mid,(rig.mid-.5)*20);
 const trebleEQ=eq('highshelf',high,(rig.treble-.5)*24);
 const grit=own(ctx.createWaveShaper());
 const saturation=.70+gain*rig.gain;
 // Asymmetric clipping is useful on the warm models; remove its DC offset immediately below.
 const bias=rig.model==='tweed'?.11:0,offset=Math.tanh(bias);
 grit.curve=Float32Array.from({length:4097},(_,i)=>(Math.tanh((i/2048-1)*saturation+bias)-offset)*.75);
 grit.oversample='2x';
 const post=eq('highpass',roll), speaker=eq('peaking',bump,boost,1.15), tone=eq('lowpass',cut);
 const master=own(ctx.createGain());master.gain.value=rig.master*1.38;
 source.connect(pre).connect(lowEQ).connect(grit).connect(midEQ).connect(trebleEQ).connect(post).connect(speaker).connect(tone).connect(master);
 return master;
}
