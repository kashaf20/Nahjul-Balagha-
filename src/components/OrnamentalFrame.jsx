import React, {useId} from 'react';

function Corner({className, gradient}) {
  return <svg className={`frame-corner ${className}`} viewBox="0 0 100 100" aria-hidden="true">
    <g fill={`url(#${gradient})`} stroke="#826023" strokeWidth=".8" strokeLinejoin="round">
      <path d="M3 97V3h94v5H12v89z"/>
      <path d="M16 77V16h61c-12 3-15 10-26 9-10-2-16 2-19 11-3 10-1 16-7 22-5 5-7 11-9 19z"/>
      <path d="M20 23c0 16 6 26 19 25 12-1 16-15 8-20-7-4-13 4-8 8 3 3 6-1 5-3 6 7-5 13-10 6-4-5-4-12 0-18-5 3-11 3-14 2z"/>
      <path d="M28 51c19 1 23-11 33-12 9-2 14 6 10 12-3 4-10 3-10-2 0-3 3-4 5-2-2-7-11-3-11 3 0 9 13 13 21 2-2 16-19 19-27 8-4-6-12-7-21-9z"/>
      <path d="M27 52c-2 15 6 17 10 25-10-2-20-11-10-25zm7-27c11-12 21-6 28-10-6 12-20 19-28 10z"/>
      <path d="M44 47c4-12 12-18 22-17-6 4-5 17-22 17zM21 21c-2-9 4-13 9-10-4 2-4 7-9 10z"/>
    </g>
    <path d="M17 66V17h49M13 88V13h75" fill="none" stroke="#f6df96" strokeWidth=".8"/>
    <circle cx="26" cy="26" r="3" fill="#f6e3a4" stroke="#8c6724" strokeWidth=".7"/>
  </svg>;
}

export default function OrnamentalFrame() {
  const gradient = `frame-gold-${useId().replace(/:/g,'')}`;
  return <div className="ornamental-frame" aria-hidden="true">
    <svg className="frame-definitions" width="0" height="0"><defs><linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8f631d"/><stop offset=".23" stopColor="#ecd183"/><stop offset=".5" stopColor="#b68c35"/><stop offset=".73" stopColor="#f6e2a2"/><stop offset="1" stopColor="#9b7024"/></linearGradient></defs></svg>
    <div className="frame-lines"/>
    {['north-west','north-east','south-west','south-east'].map(position=><Corner key={position} className={position} gradient={gradient}/>)}
    <span className="frame-jewel frame-jewel-top"/><span className="frame-jewel frame-jewel-bottom"/>
  </div>;
}
