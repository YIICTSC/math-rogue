import React,{useEffect,useId,useRef} from 'react';
import {BookOpen,ChevronRight} from 'lucide-react';
import type {LanguageMode} from '../../types';

export default function CoordinateIntro({languageMode,onClose,review}:{
  languageMode:LanguageMode;onClose:()=>void;review:boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null),id=useId();
  const text=(ja:string,en:string,kana:string)=>languageMode==='HIRAGANA'?kana:languageMode==='ENGLISH'?en:ja;
  const axes=[
    {letter:'X',color:'#ffab96', ja:'横',en:'Across',kana:'よこ',
      hint:text('東へ1マスで +1、西へ1マスで −1。','One tile east is +1; west is −1.','ひがしへ 1 マスで +1、にしへ 1 マスで −1。')},
    {letter:'Y',color:'#c3e987',ja:'高さ',en:'Height',kana:'たかさ',
      hint:text('上へ1マスで +1、下へ1マスで −1。','One tile up is +1; down is −1.','うえへ 1 マスで +1、したへ 1 マスで −1。')},
    {letter:'Z',color:'#9bd8ff',ja:'奥行き',en:'Depth',kana:'おくゆき',
      hint:text('南へ1マスで +1、北へ1マスで −1。','One tile south is +1; north is −1.','みなみへ 1 マスで +1、きたへ 1 マスで −1。')},
  ];
  useEffect(()=>{if(!dialog.current?.open)dialog.current?.showModal();},[]);
  return <dialog ref={dialog} className="code-lab-sheet code-lab-chat-ready code-lab-coordinate-intro"
    aria-labelledby={id+'-title'} aria-describedby={id+'-summary'}
    onCancel={event=>{event.preventDefault();onClose();}} onKeyDown={event=>event.stopPropagation()}>
    <header><div>
      <span className="code-lab-coordinate-kicker"><BookOpen size={15}/>{text('座標のはじめの一歩','First steps with coordinates','ざひょうの はじめの いっぽ')}</span>
      <h2 id={id+'-title'}>{text('XYZは、場所を表す3つの数字','XYZ: Three numbers that tell you where','XYZ は、ばしょを あらわす 3 つの かず')}</h2>
    </div></header>
    <p id={id+'-summary'}>{text('床のマス目に「高さ」を足すと、空中の場所も表せます。数字はいつも X、Y、Z の順に読みます。','Start with a floor grid and add a height to locate a spot in the air. Read the numbers in X, Y, Z order.','ゆかの マスめに「たかさ」を たすと、そらの ばしょも あらわせるよ。X、Y、Z の じゅんに よもう。')}</p>
    <figure className="code-lab-coordinate-figure">
      <svg viewBox="0 0 330 175" aria-hidden="true" focusable="false">
        <path d="M117 107H271L225 153H71Z" fill="#244957" stroke="#557783"/>
        <path d="M98 126H252M80 144H234M145 107L99 153M173 107L127 153M201 107L155 153M229 107L183 153M257 107L211 153" stroke="#527480" opacity=".72"/>
        <path d="M117 107H281m-8-5 8 5-8 5" fill="none" stroke="#ffab96" strokeWidth="2.5"/>
        <path d="M117 107V26m-5 8 5-8 5 8" fill="none" stroke="#c3e987" strokeWidth="2.5"/>
        <path d="M117 107L62 162m2-9-2 9 9-2" fill="none" stroke="#9bd8ff" strokeWidth="2.5"/>
        <path d="M117 107h56" stroke="#ffab96" strokeWidth="4"/>
        <path d="M173 107V79" stroke="#c3e987" strokeWidth="3" strokeDasharray="4 3"/>
        <path d="M173 79l-18 18" stroke="#9bd8ff" strokeWidth="3" strokeDasharray="4 3"/>
        <path d="M155 97v28" stroke="#d0dfea" strokeWidth="1.5" strokeDasharray="3 3" opacity=".8"/>
        <circle cx="117" cy="107" r="3.5" fill="#fff3cd"/>
        <circle cx="155" cy="97" r="6" fill="#ffe298" stroke="#fff3cd" strokeWidth="2"/>
        <g fontFamily="system-ui,sans-serif" fontWeight="700" fontSize="16">
          <text x="290" y="113" fill="#ffab96">X</text><text x="109" y="19" fill="#c3e987">Y</text><text x="42" y="168" fill="#9bd8ff">Z</text>
        </g>
        <g fontFamily="system-ui,sans-serif" fontSize="12" fill="#e9f5fa">
          <text x="52" y="97">(0, 0, 0)</text><text x="166" y="55">(2, 1, 1)</text>
        </g>
        <path d="M195 59l-37 32" stroke="#ffe298" strokeWidth="1.2" fill="none"/>
      </svg>
      <figcaption>{text('黄色の点 (2, 1, 1) は、(0, 0, 0) から東へ2、上へ1、南へ1マス。','The yellow point (2, 1, 1) is two tiles east, one up and one south of (0, 0, 0).','きいろい てん (2, 1, 1) は、(0, 0, 0) から ひがしへ 2、うえへ 1、みなみへ 1 マス。')}</figcaption>
    </figure>
    <ul className="code-lab-coordinate-axes">{axes.map(axis=><li key={axis.letter}
      style={{'--axis-color':axis.color} as React.CSSProperties}><b>{axis.letter} · {text(axis.ja,axis.en,axis.kana)}</b><span>{axis.hint}</span></li>)}</ul>
    <p className="code-lab-coordinate-note">{text('見る向きやガクロイドの向きを変えても、同じ場所のXYZは変わりません。','A spot keeps the same XYZ even if you turn the camera or Gakuroid.','みる むきや ガクロイドの むきを かえても、おなじ ばしょの XYZ は かわらないよ。')}</p>
    <button autoFocus type="button" className="code-lab-run" onClick={onClose}>
      {review?text('教材に戻る','Back to the lesson','れんしゅうに もどる'):text('教材を始める','Start lesson','れんしゅうを はじめる')}<ChevronRight size={16}/>
    </button>
  </dialog>;
}
