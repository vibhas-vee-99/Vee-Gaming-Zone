import type { Color, PieceSymbol } from 'chess.js'

const materials = {
  w: { edge: '#6c5138', dark: '#947048', mid: '#d6b482', light: '#fff2ce', glint: '#fffaf0' },
  b: { edge: '#101315', dark: '#252729', mid: '#505453', light: '#92968d', glint: '#c2c6ba' },
}

// All pieces share a camera angle, a turned base, and a light above the left shoulder.
function Figure({ type, side, prefix }: { type: PieceSymbol; side: Color; prefix: string }) {
  const material = materials[side]
  const carved = `url(#${prefix}-turned)`
  const round = `url(#${prefix}-round)`
  const top = `url(#${prefix}-top)`
  const foot = type === 'p' ? 14 : 18
  const shoulder = { p: 38, n: 45, r: 26, b: 32, q: 28, k: 27 }[type]
  const collar = type === 'p' ? 8 : 10
  const edge = side === 'b' ? `var(--chess-black-piece-edge, ${material.edge})` : material.edge
  return <g stroke={edge} strokeWidth=".85" strokeLinejoin="round">
    <ellipse cx="34" cy="57" rx={foot + 2} ry="4" fill="#241a10" opacity=".22" stroke="none" />
    <path d={`M${32-foot} 51 Q32 45 ${32+foot} 51 L${33+foot} 55 Q${34+foot} 59 32 60 Q${30-foot} 59 ${31-foot} 55Z`} fill={carved} />
    <ellipse cx="32" cy="51.8" rx={foot} ry="4.3" fill={top} />
    <path d={`M${32-collar} ${shoulder} Q32 ${shoulder-3} ${32+collar} ${shoulder} C37 ${shoulder+7} 38 45 ${30+foot} 49 Q${33+foot} 54 32 55 Q${31-foot} 54 ${34-foot} 49 C26 45 27 ${shoulder+7} ${32-collar} ${shoulder}Z`} fill={carved} />
    <path d={`M${32-collar} ${shoulder-3} Q32 ${shoulder-6} ${32+collar} ${shoulder-3} L${33+collar} ${shoulder} Q32 ${shoulder+5} ${31-collar} ${shoulder}Z`} fill={carved} />
    {type === 'p' && <circle cx="32" cy="27" r="9" fill={round} />}
    {type === 'r' && <>
      <path d="M19 13 25 12 26 17 29 17 29 11 35 11 35 17 39 17 40 12 46 13 44 23 41 26 Q32 30 23 26 L20 23Z" fill={carved} />
      <path d="M21 22 Q32 26 44 22" fill="none" stroke={material.light} />
    </>}
    {type === 'b' && <>
      <path d="M31 9 C29 15 20 20 22 26 Q23 31 32 32 Q43 31 43 24 Q43 19 38 15 L32 22 35 13Z" fill={round} />
      <circle cx="31.5" cy="9" r="3.3" fill={round} />
    </>}
    {type === 'q' && <>
      <path d="M17 13 25 19 25 9 31 17 34 7 37 18 44 10 42 20 48 14 42 25 Q33 30 23 25Z" fill={carved} />
      {[[17,13],[25,9],[34,7],[44,10],[48,14]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="2.1" fill={round} />)}
      <ellipse cx="32.5" cy="25" rx="10" ry="2.6" fill={top} />
    </>}
    {type === 'k' && <>
      <path d="M22 18 Q24 14 32 15 Q39 14 42 18 L39 24 Q32 28 25 24Z" fill={round} />
      <path d="M30 3 35 3 35 7 40 7 40 11 35 11 35 17 30 17 30 11 25 11 25 7 30 7Z" fill={carved} />
    </>}
    {type === 'n' && <>
      <path d="M19 42 C21 36 30 32 31 25 L24 29 Q21 31 18 28 L14 25 18 20 23 15 24 9 29 12 34 7 35 13 Q46 18 47 32 L45 43 Q33 48 19 42Z" fill={carved} />
      <path d="M35 14 Q43 21 43 34 M31 25 Q33 32 26 38 M21 26 18 25" fill="none" stroke={material.dark} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M23 18 28 16 25 20Z" fill={material.edge} />
      <circle cx="24.9" cy="17.8" r=".65" fill={material.glint} stroke="none" />
    </>}
    <path d={`M${34-foot} 55.2 Q32 60 ${30+foot} 55.2`} stroke={material.light} opacity=".75" fill="none" />
  </g>
}

export function ChessPieceDefinitions({ id }: { id: string }) {
  return <svg aria-hidden="true" className="pointer-events-none absolute size-0" focusable="false">
    <defs>{(['w', 'b'] as const).map(side => {
      const m = materials[side]
      const prefix = id + side
      return <g key={side}>
        <linearGradient id={prefix + '-turned'}>
          <stop stopColor={m.dark} /><stop offset=".23" stopColor={m.light} /><stop offset=".34" stopColor={m.glint} />
          <stop offset=".52" stopColor={m.mid} /><stop offset=".83" stopColor={m.dark} /><stop offset="1" stopColor={m.mid} />
        </linearGradient>
        <radialGradient id={prefix + '-round'} cx=".32" cy=".26" r=".81">
          <stop stopColor={m.glint} /><stop offset=".32" stopColor={m.light} /><stop offset=".78" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </radialGradient>
        <linearGradient id={prefix + '-top'} x2="1" y2="1">
          <stop stopColor={m.glint} /><stop offset=".6" stopColor={m.mid} /><stop offset="1" stopColor={m.dark} />
        </linearGradient>
        {(['p','n','b','r','q','k'] as const).map(type => <symbol id={prefix + type} key={type} viewBox="0 0 64 64">
          <Figure type={type} side={side} prefix={prefix} />
        </symbol>)}
      </g>
    })}</defs>
  </svg>
}
