type ActionGlyph = 'left'|'right'|'up'|'down'|'blade'|'staff'|'spear'|'jump'|'dash'|'spell'|'hand'|'swap'|'gear'|'dive';

export default function ChronicleActionIcon({glyph}:{glyph:ActionGlyph}){
  const theme=glyph==='spell'||glyph==='staff'||glyph==='spear'?'moon':glyph==='blade'||glyph==='dash'?'ember':'gold';
  const arrow=glyph==='left'||glyph==='right'||glyph==='up'||glyph==='down';
  return <svg viewBox="0 0 40 40" className="rc-action-icon" data-glyph={glyph} data-ink={theme} fill="none"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {arrow?<g transform={`rotate(${glyph==='down'?180:glyph==='left'?-90:glyph==='right'?90:0} 20 20)`}>
      <path className="rc-relief" d="M20 8 31 21h-7v11h-8V21H9Z"/>
      <path d="m14 20 6-7 6 7M20 16v11"/>
    </g>:glyph==='blade'?<>
      <path className="rc-relief" d="M12 26 28 7l6-1-2 6L15 29Z"/>
      <path d="m14 26 15-16m-17 9 9 9m-9-4-6 7 3 3 7-8m-11 8 2 2"/>
      <path className="rc-spark" d="M29 21h7m-3-3v6M9 12h4m-2-2v4"/>
    </>:glyph==='staff'?<>
      <path className="rc-relief" d="m7 32 17-18 3 3-17 18Z"/>
      <path className="rc-relief" d="m30 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
      <path d="m11 28 3 3m4-10 3 3"/>
      <path className="rc-spark" d="M34 20v6m-3-3h6m-23-9v5m-2.5-2.5h5"/>
    </>:glyph==='spear'?<>
      <path className="rc-relief" d="M5 33 25 14l3 3L9 36Z"/>
      <path className="rc-relief" d="m22 16 2-7 11-4-4 11-7 2Z"/>
      <path d="m26 14 6-6m-12 9 5 6m-13 3 3 3"/>
      <path className="rc-spark" d="M31 24h5m-1 4h3m-7 2h3"/>
    </>:glyph==='jump'?<>
      <circle className="rc-relief" cx="22" cy="10" r="4"/>
      <path className="rc-relief" d="m19 15 6 1 3-5 3 2-4 8-5 1 1 5 7 2-1 4-9-2-4-7-1 5-8 2-1-4 6-3 2-7Z"/>
      <path className="rc-spark" d="M11 9V4m-3 3 3-3 3 3m20 14v7m-2-5 2-2 2 2M11 35h17"/>
    </>:glyph==='dash'?<>
      <path className="rc-relief" d="M21 8 36 20 20 32l4-11H9l4-6h11Z"/>
      <path className="rc-spark" d="M4 12h10m-10 15h10m-8 5h6M2 20h5"/>
      <path d="m24 15 7 5-7 5"/>
    </>:glyph==='spell'?<>
      <path className="rc-relief" d="m19 7 10 5v14l-10 7-10-7V12Z"/>
      <path d="m19 13 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
      <path className="rc-spark" d="M31 6v7m-3.5-3.5h7M7 28v6m-3-3h6m22 0 2 3"/>
    </>:glyph==='hand'?<>
      <path className="rc-relief" d="M13 34 9 27 5 21c-1-2 2-4 3-2l4 4V11c0-3 4-3 4 0v9-12c0-2 4-2 4 0v12-9c0-2 4-2 4 0v10-5c0-2 4-2 4 0v9l-5 9Z"/>
      <path className="rc-spark" d="M32 11h5m-3-4v8m-27 0H4m2-7 2 3"/>
    </>:glyph==='swap'?<>
      <path className="rc-relief" d="M6 14h14V8l12 9-12 8v-5H6Zm28 12H20v-5l-12 8 12 8v-5h14Z"/>
      <path className="rc-spark" d="M6 7h7m15 28h6"/>
    </>:glyph==='gear'?<>
      <path className="rc-relief" d="M20 5c4 3 9 5 14 5v10c0 7-6 12-14 16-8-4-14-9-14-16V10c5 0 10-2 14-5Z"/>
      <path d="M20 12v16m-7-8h14m-14-7 3 3m11-3-3 3"/>
      <path className="rc-spark" d="M16 25l4 4 4-4"/>
    </>:<>
      <path className="rc-relief" d="M20 10c4 5 9 9 9 14a9 9 0 1 1-18 0c0-5 5-9 9-14Z"/>
      <path d="M14 24c0 4 2 5 4 6M5 15h6m19-3h5m-2-3v6M6 30h4m18 4h6"/>
    </>}
  </svg>;
}
