import { memo, useId } from 'react'
import Grit from './Grit.jsx'

const PEOPLE = {
  son: { skin: '#b9784c', shade: '#8f5433', hair: '#17141f', cloth: '#2f6fd0', cloth2: '#2455a5' },
  daughter: { skin: '#b9784c', shade: '#8f5433', hair: '#17141f', cloth: '#f2b01e', cloth2: '#cf8d08' },
  Mom: { skin: '#b3744b', shade: '#8a5032', hair: '#1f1924', cloth: '#a3195b', cloth2: '#78103f' },
  Dad: { skin: '#a5673f', shade: '#7d4828', hair: '#2b2730', cloth: '#dfe8ee', cloth2: '#b3c4cf' },
  Ravi: { skin: '#9c613d', shade: '#754426', hair: '#eef1f0', cloth: '#ffffff', cloth2: '#d3dde0' },
  Vicky: { skin: '#c08355', shade: '#955b37', hair: '#120f18', cloth: '#e2452f', cloth2: '#b22f1e' },
}

// The candle is to their left, so that side of the face is lit.
const LIGHT = { add: [0.34, 0.27, 0.27], lamps: [{ x: 330, y: 130, r: 420, color: [1.05, 0.88, 0.66] }] }

const HEAD = 'M92 122C92 74 118 52 150 52s58 22 58 70c0 46-26 86-58 86s-58-40-58-86Z'

function Back({ who, p }) {
  if (who === 'daughter')
    return <path d="M78 140C68 62 106 26 152 26s84 38 72 114c-2 44 2 70-6 104H84c-8-34-4-60-6-104Z" fill={p.hair} />
  if (who === 'Mom')
    return (
      <>
        <circle cx="206" cy="178" r="34" fill={p.hair} />
        <path d="M82 136C74 64 108 34 150 34s78 32 70 102c0 30 0 46-8 64H90c-8-18-8-34-8-64Z" fill={p.hair} />
      </>
    )
  if (who === 'Ravi') return null
  return <path d="M87 128C79 62 112 36 152 36c44 0 70 32 61 92Z" fill={p.hair} />
}

function Clothes({ who, p, id }) {
  const body = 'M14 340c2-66 46-92 102-104l34 22 34-22c56 12 100 38 102 104Z'
  return (
    <>
      <clipPath id={`${id}b`}><path d={body} /></clipPath>
      <path d={body} fill={p.cloth} />
      <g clipPath={`url(#${id}b)`}>
        {who === 'Dad' && (
          <g stroke="#6d8ea3" strokeWidth="2.5" opacity=".7">
            {[30, 58, 86, 114, 186, 214, 242, 270].map((x) => <path key={x} d={`M${x} 220V340`} />)}
            {[262, 290, 318].map((y) => <path key={y} d={`M0 ${y}H300`} />)}
          </g>
        )}
        {who === 'Mom' && (
          <>
            <path d="M176 226C120 262 70 300 40 346H-10V250C60 226 130 214 176 226Z" fill="#f2b01e" />
            <path d="M184 234C128 268 82 306 54 346" fill="none" stroke="#fff1c2" strokeWidth="5" strokeDasharray="3 7" />
          </>
        )}
        {who === 'Ravi' && <path d="M196 222c34 20 44 60 42 124h58V262c-26-24-60-34-100-40Z" fill="#c8102e" />}
        {who === 'Ravi' && <path d="M200 240c26 24 30 60 28 104" fill="none" stroke="#f2b01e" strokeWidth="6" />}
        {who === 'Vicky' && (
          <g fill="#ffd44d">
            {[[46, 300], [84, 268], [92, 322], [214, 270], [246, 306], [204, 326], [272, 336], [26, 336]].map(([x, y]) => (
              <path key={x} d={`M${x} ${y - 11}l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z`} />
            ))}
          </g>
        )}
        {who === 'daughter' && <path d="M104 236c10 40 82 40 92 0l12 4c-14 58-102 58-116 0Z" fill="#c8102e" />}
        {who === 'son' && <path d="M108 238c14 30 70 30 84 0l14 6c-20 44-92 44-112 0Z" fill="#f4f7fb" />}
        <path d="M0 220h96C76 262 70 300 72 340H0Z" fill={p.cloth2} opacity=".45" />
      </g>
      {(who === 'Dad' || who === 'Ravi' || who === 'Vicky') && (
        <path d="M150 262l-38-30-12 14 26 34Zm0 0 38-30 12 14-26 34Z" fill={p.cloth} stroke={p.cloth2} strokeWidth="3" />
      )}
      {who === 'Vicky' && <path d="M118 236c6 48 58 48 64 0" fill="none" stroke="#ffd44d" strokeWidth="5" />}
    </>
  )
}

function Hair({ who, p }) {
  switch (who) {
    case 'son':
      return <path d="M86 124C76 62 112 30 156 30c46 0 70 36 58 96-4-18-8-32-20-42-26 12-60 8-82-4-12 10-18 26-20 46Z" fill={p.hair} />
    case 'daughter':
      return (
        <>
          <path d="M88 132c-4-50 24-84 62-86 38 2 66 36 62 86-8-32-30-54-62-68-32 14-54 36-62 68Z" fill={p.hair} />
          {[214, 238, 262, 286, 308].map((y, i) => <ellipse key={y} cx={226 - i * 2} cy={y} rx={17 - i * 1.6} ry="15" fill={p.hair} stroke="#38304a" strokeWidth="2" />)}
          <rect x="209" y="316" width="18" height="9" rx="4" fill="#c8102e" />
        </>
      )
    case 'Mom':
      return (
        <>
          <path d="M88 130c-4-50 24-82 62-84 38 2 66 34 62 84-8-30-30-50-62-64-32 14-54 34-62 64Z" fill={p.hair} />
          <path d="M150 66c-16 8-34 20-44 36M152 66c12 6 24 14 34 26" stroke="#8d8796" strokeWidth="3" fill="none" />
          <circle cx="150" cy="99" r="4.5" fill="#c8102e" />
          <circle cx="90" cy="152" r="5" fill="#ffd44d" /><circle cx="210" cy="152" r="5" fill="#ffd44d" />
        </>
      )
    case 'Dad':
      return (
        <>
          <path d="M88 122C80 66 112 38 152 38s70 30 60 84c-2-16-8-28-18-36-8-14-22-20-42-20s-36 8-44 22c-10 8-16 18-20 34Z" fill={p.hair} />
          <path d="M88 124c-2-18 2-32 12-42l6 10c-8 8-12 18-12 32ZM212 124c2-18-2-32-12-42l-6 10c8 8 12 18 12 32Z" fill="#9a98a3" />
        </>
      )
    case 'Ravi':
      return <path d="M86 138C76 118 80 92 96 80c-2 18 0 34 0 58ZM214 138c10-20 6-46-10-58 2 18 0 34 0 58Z" fill={p.hair} />
    default:
      return (
        <>
          <path d="M88 116C74 62 104 14 170 14c50 0 62 42 44 102-4-16-8-26-16-34-30 2-62-2-86-12-12 12-20 26-24 46Z" fill={p.hair} />
          <path d="M104 62C118 34 150 24 190 28" stroke="#3d3450" strokeWidth="5" fill="none" strokeLinecap="round" />
        </>
      )
  }
}

function Face({ who, mood, p }) {
  const ink = '#2a1620'
  const grey = who === 'Ravi' ? '#eef1f0' : p.hair
  const tilt = mood === 'worried' ? 7 : mood === 'happy' ? -2 : 0
  const lift = mood === 'happy' ? -5 : 0
  return (
    <>
      <g stroke={grey} strokeWidth="6" strokeLinecap="round" fill="none">
        <path d={`M114 ${110 + lift + tilt / 2}Q126 ${102 + lift} 139 ${108 + lift - tilt}`} />
        <path d={`M161 ${108 + lift - tilt}Q174 ${102 + lift} 186 ${110 + lift + tilt / 2}`} />
      </g>
      {mood === 'happy' ? (
        <path d="M116 130q11-12 22 0M162 130q11-12 22 0" stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none" />
      ) : (
        [127, 173].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="128" rx="11" ry="7.5" fill="#fff" />
            <circle cx={x + 1} cy="128" r="6" fill={ink} />
            <circle cx={x + 3} cy="126" r="1.8" fill="#fff" />
          </g>
        ))
      )}
      <path d="M150 130c3 10 9 18 6 23-3 4-9 4-13 2" stroke={p.shade} strokeWidth="4" strokeLinecap="round" fill="none" />
      {who === 'Vicky' && <path d="M100 160c8 34 28 48 50 48s42-14 50-48c-10 18-20 14-50 14s-40 4-50-14Z" fill="#241a24" opacity=".28" />}
      {mood === 'happy' ? (
        <path d="M128 172q22 26 44 0Z" fill="#fff" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      ) : (
        <path d={mood === 'worried' ? 'M134 184q16-11 32 0' : 'M134 178q16 7 32 0'} stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none" />
      )}
      {(who === 'Dad' || who === 'Ravi') && <path d="M150 162c-14-6-28 0-34 13 14 1 24-2 34-6 10 4 20 7 34 6-6-13-20-19-34-13Z" fill={grey} />}
      {who === 'Ravi' && (
        <g fill="#ffffff22" stroke="#2a2433" strokeWidth="4">
          <circle cx="126" cy="128" r="20" /><circle cx="174" cy="128" r="20" /><path d="M146 126h8M106 124l-14-4M194 124l14-4" />
        </g>
      )}
    </>
  )
}

export default memo(function Portrait({ who, mood = 'neutral' }) {
  const id = useId()
  const p = PEOPLE[who]
  return (
    <Grit className="portrait" light={LIGHT}><svg width="300" height="340" viewBox="0 0 300 340">
      <clipPath id={`${id}h`}><path d={HEAD} /></clipPath>
      <Back who={who} p={p} />
      <path d="M120 186h60v50c-16 30-44 30-60 0Z" fill={p.shade} />
      <Clothes who={who} p={p} id={id} />
      <ellipse cx="91" cy="134" rx="10" ry="16" fill={p.shade} /><ellipse cx="209" cy="134" rx="10" ry="16" fill={p.skin} />
      <path d={HEAD} fill={p.skin} />
      <path d="M80 40h54c-26 44-24 120 16 176H80Z" fill={p.shade} opacity=".38" clipPath={`url(#${id}h)`} />
      <Face who={who} mood={mood} p={p} />
      <Hair who={who} p={p} />
    </svg></Grit>
  )
})
