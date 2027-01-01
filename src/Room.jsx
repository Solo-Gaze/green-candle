import Grit from './Grit.jsx'
import { LOAN } from './engine.js'

// Always a dark room. As the debt falls, the rain stops and the sky warms.
const LOOKS = {
  heavy: { wall: ['#17333b', '#081317'], sky: ['#060a1c', '#1c2750'], palm: '#03050f', desk: '#4a2818', desk2: '#170c07', door: '#3a1e13', glow: 0.5, lights: 5 },
  half: { wall: ['#1f4248', '#0b1a1e'], sky: ['#241a44', '#c0654a'], palm: '#0f0818', desk: '#593120', desk2: '#1c0f09', door: '#472617', glow: 0.34, lights: 8 },
  clear: { wall: ['#2c5a58', '#10282a'], sky: ['#35608a', '#f0b877'], palm: '#0d2a1c', desk: '#6d3e26', desk2: '#24130b', door: '#5a301c', glow: 0.2, lights: 0 },
}
export const roomState = (debt) => (debt > 200000 ? 'heavy' : debt > 0 ? 'half' : 'clear')

const BARS = [[632, 400, 30, 1], [660, 380, 34, 1], [688, 372, 22, 0], [716, 384, 40, 0], [744, 366, 42, 1], [772, 338, 38, 1], [800, 330, 24, 0], [828, 344, 30, 0], [856, 318, 44, 1], [884, 288, 40, 1], [912, 282, 22, 0], [940, 262, 40, 1]]

// Town lights through the window, out of focus.
const TOWN = [[150, 418, '#ffb648'], [214, 436, '#ff8a5c'], [300, 424, '#ffd27a'], [366, 440, '#35c98a'], [436, 420, '#ffb648'], [184, 448, '#8fd0ff'], [262, 410, '#ffd27a'], [402, 404, '#ff8a5c']]

// Where each thing on the desk is, for the mouse. The same actions are buttons in the bar at the top.
const SPOTS = { letter: [200, 560, 225, 150], phone: [436, 612, 106, 88], computer: [586, 212, 428, 410], book: [1140, 614, 234, 100] }

/**
 * The room, seen from the chair, at night. The green candle grows as the debt falls, and lights more of the room.
 * focus: 'desk', 'candle' (only the candle is lit) or 'none' (out of focus).
 */
export default function Room({ debt, monthsLeft, onOpen, glow, book = true, focus = 'desk' }) {
  const state = roomState(debt)
  const c = LOOKS[state]
  const paid = 1 - debt / LOAN
  const tall = 54 + paid * 120
  const papers = state === 'heavy' ? 9 : state === 'half' ? 4 : 0
  const candle = { x: 1092, y: 600 - tall, r: 620 + paid * 560, color: [1.5, 1.12, 0.72], flame: true }
  const light = focus === 'candle'
    ? { add: [0, 0, 0], lamps: [{ ...candle, r: candle.r * 0.8 }] }
    : { add: [0.13, 0.1, 0.11], lamps: [candle, { x: 800, y: 370, r: 560, color: [0.8, 0.95, 0.86] }] }
  return (
    <div className={`room ${focus}`} aria-hidden="true">
    <Grit light={light} middle={focus === 'candle' ? 1092 : undefined} still={focus === 'none'}>
    <svg width="1600" height="900" viewBox="0 0 1600 900">
      <defs>
        <linearGradient id="wall" x2="0" y2="1"><stop stopColor={c.wall[0]} /><stop offset="1" stopColor={c.wall[1]} /></linearGradient>
        <linearGradient id="sky" x2="0" y2="1"><stop stopColor={c.sky[0]} /><stop offset="1" stopColor={c.sky[1]} /></linearGradient>
        <linearGradient id="desk" x2="0" y2="1"><stop stopColor={c.desk} /><stop offset="1" stopColor={c.desk2} /></linearGradient>
        <radialGradient id="pool"><stop stopColor="#ffd98a" stopOpacity=".75" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <radialGradient id="screen"><stop stopColor="#9ff5e0" stopOpacity=".5" /><stop offset="1" stopColor="#9ff5e0" stopOpacity="0" /></radialGradient>
        <linearGradient id="steel"><stop stopColor="#8fa3ad" /><stop offset=".45" stopColor="#f2f7f8" /><stop offset="1" stopColor="#7d919b" /></linearGradient>
        <linearGradient id="wax"><stop stopColor="#0a8a50" /><stop offset=".6" stopColor="#1cc077" /><stop offset="1" stopColor="#5fe3a5" /></linearGradient>
        <clipPath id="pane"><rect x="118" y="112" width="354" height="356" /></clipPath>
      </defs>
      <rect width="1600" height="900" fill="url(#wall)" />
      <path d="M0 0H1600V46H0Z" fill="#000" opacity=".16" />

      {/* window */}
      <rect x="98" y="92" width="394" height="396" rx="4" fill="#9db3b0" opacity={state === 'heavy' ? 0.35 : 0.6} />
      <rect x="118" y="112" width="354" height="356" fill="url(#sky)" />
      <g clipPath="url(#pane)">
        {state === 'heavy' && <circle cx="392" cy="178" r="30" fill="#f6f1d2" />}
        {state === 'half' && <circle cx="330" cy="402" r="52" fill="#ffd27a" />}
        {state === 'clear' && <circle cx="170" cy="180" r="38" fill="#fff6c9" />}
        <path d="M118 430c60-40 120-10 180-30s120-10 180 10v70H118Z" fill={c.palm} opacity=".75" />
        <path d="M222 470c10-90 6-150 34-216l12 4c-24 66-16 130-24 212Z" fill={c.palm} />
        <g fill={c.palm}>
          <path d="M262 256c-40-46-92-44-124-8 40-16 84-14 124 8Z" /><path d="M262 256c-58-16-98 14-108 62 26-36 62-58 108-62Z" />
          <path d="M262 256c-10-52 18-88 64-98-30 26-50 56-64 98Z" /><path d="M262 256c44-40 92-32 118 6-38-14-78-18-118-6Z" />
          <path d="M262 256c54-4 86 30 88 78-20-38-48-66-88-78Z" /><path d="M262 256c-6 30-22 48-46 70 2-32 16-54 46-70Z" />
        </g>
        {TOWN.slice(0, c.lights).map(([x, y, fill]) => <circle key={x} cx={x} cy={y} r="11" fill={fill} opacity=".8" />)}
        {state === 'heavy' && (
          <g stroke="#b9c6f5" strokeWidth="2" opacity=".45">
            {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${120 + ((i * 53) % 370)} ${112 + ((i * 97) % 340)}l-9 34`} />)}
          </g>
        )}
      </g>
      <g stroke="#26333b" strokeWidth="7">{[177, 236, 295, 354, 413].map((x) => <path key={x} d={`M${x} 112V468`} />)}<path d="M118 290H472" /></g>
      <path d="M84 488H506V508H84Z" fill="#9db3b0" opacity={state === 'heavy' ? 0.35 : 0.6} />

      {/* door */}
      <g>
        <rect x="1236" y="96" width="284" height="520" fill="#00000030" />
        <rect x="1250" y="110" width="256" height="506" fill={c.door} />
        <path d="M1378 110V616" stroke="#00000055" strokeWidth="5" />
        {[1270, 1396].map((x) => [134, 372].map((y) => <rect key={x + y} x={x} y={y} width="92" height={y === 134 ? 212 : 200} fill="#000" opacity=".16" />))}
        <circle cx="1362" cy="372" r="9" fill="#e9b44c" /><circle cx="1394" cy="372" r="9" fill="#e9b44c" />
        {state === 'heavy' && <path d="M1250 606H1506V616H1250Z" fill="#ffd98a" />}
      </g>

      {/* calendar */}
      <g>
        <rect x="1078" y="122" width="116" height="150" fill="#b9c4bd" /><rect x="1078" y="122" width="116" height="36" fill="#c8102e" />
        <circle cx="1136" cy="118" r="6" fill="#26333b" />
        <text x="1136" y="236" textAnchor="middle" fontSize="72" fontWeight="800" fill="#17213f" fontFamily="monospace">{monthsLeft}</text>
      </g>

      {/* tube light */}
      <rect x="640" y="62" width="320" height="16" rx="8" fill="#4b5f62" /><rect x="626" y="58" width="20" height="26" fill="#3a4a4d" /><rect x="954" y="58" width="20" height="26" fill="#3a4a4d" />
      {state === 'heavy' && <ellipse cx="1060" cy="520" rx="420" ry="300" fill="url(#pool)" opacity=".55" />}

      {/* desk */}
      <path d="M0 592H1600V900H0Z" fill="url(#desk)" /><path d="M0 592H1600V602H0Z" fill="#fff" opacity=".14" />
      <g stroke="#000" opacity=".1" strokeWidth="3" fill="none"><path d="M0 680c300-16 500 20 800 4s600-10 800 6M0 790c260 18 620-20 900 0s500 10 700-6" /></g>

      {/* letters */}
      <g>
        {Array.from({ length: papers }, (_, i) => (
          <g key={i} transform={`translate(${212 + (i % 3) * 10} ${676 - i * 10}) rotate(${[-4, 3, -1, 5, -6, 2, -3, 4, -2][i]})`}>
            <path d="M0 0l34-34h150l-26 34Z" fill={i % 2 ? '#8f9c98' : '#b4beb8'} stroke="#66736f" />
            <path d="M48-24h60M42-16h84" stroke="#8a9aa5" strokeWidth="3" />
            {i % 3 === 0 && <path d="M134-26h28l-8 10h-28Z" fill="#c8102e" />}
          </g>
        ))}
        {papers === 0 && <g><path d="M250 690l10-66h70l10 66Z" fill="#c8102e" /><path d="M295 628c-50-30-56-74-36-104 26 24 36 60 36 104ZM295 628c44-20 62-58 50-96-30 20-46 54-50 96ZM295 628c-6-50 2-90 22-118 16 40 6 84-22 118Z" fill="#17945a" /></g>}
      </g>

      {/* phone */}
      <g>
        <path d="M446 690l22-62h62l-10 62Z" fill="#11162c" /><path d="M456 682l17-48h50l-8 48Z" fill="#4fd0c0" />
        <path d="M470 660h44M466 670h30" stroke="#0d3a45" strokeWidth="4" />
      </g>

      {/* monitor */}
      <ellipse cx="800" cy="480" rx="420" ry="280" fill="url(#screen)" opacity={c.glow} />
      <g>
        <path d="M760 520h80l14 84H746Z" fill="#222b45" /><path d="M690 604h220l14 18H676Z" fill="#161d33" />
        <rect x="586" y="212" width="428" height="318" rx="14" fill="#161d33" />
        <rect x="602" y="228" width="396" height="272" fill="#0d1a1e" /><rect x="602" y="228" width="396" height="24" fill="#1d3036" />
        <g stroke="#1d3238" strokeWidth="2">{[300, 350, 400, 450].map((y) => <path key={y} d={`M602 ${y}H998`} />)}</g>
        {BARS.map(([x, y, h, up]) => (
          <g key={x} fill={up ? '#35c98a' : '#ff7a66'}><rect x={x + 6} y={y - 12} width="3" height={h + 26} /><rect x={x} y={y} width="15" height={h} /></g>
        ))}
        <circle cx="800" cy="516" r="4" fill="#4fd0c0" />
      </g>
      <path d="M640 660h320l22 46H618Z" fill="#3b494c" /><path d="M640 660h320l4 9H636Z" fill="#5b6d70" />
      <g fill="#1f2b2e">{[0, 1, 2].map((r) => Array.from({ length: 13 }, (_, i) => <rect key={`${r}${i}`} x={646 - r * 5 + i * (23.6 + r * 0.8)} y={673 + r * 10} width="18" height="6" rx="1" />))}</g>

      {/* the red account book */}
      {book && <g>
        <path d="M1150 706l28-74h186l8 74Z" fill="#7a0a1d" /><path d="M1150 698l28-74h186l8 74Z" fill="#c8102e" />
        <path d="M1166 690l22-58h164l7 58Z" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="9 8" opacity=".85" />
        <path d="M1292 628c-6 24-6 44-4 66" stroke="#ffd44d" strokeWidth="5" fill="none" />
        <path d="M1216 654h60l-2 20h-64Z" fill="#fff" />
      </g>}

      {/* tea */}
      <g><ellipse cx="582" cy="708" rx="34" ry="8" fill="#00000040" /><path d="M554 640h56l-7 66h-42Z" fill="url(#steel)" /><ellipse cx="582" cy="640" rx="28" ry="7" fill="#7b4526" stroke="#eef4f4" strokeWidth="3" /></g>
      {/* the green candle */}
      <g>
        {state !== 'clear' && <ellipse cx="1092" cy={600 - tall} rx="120" ry="110" fill="url(#pool)" />}
        <ellipse cx="1092" cy="662" rx="46" ry="11" fill="#00000044" />
        <rect x="1087" y="634" width="10" height="20" fill="#26333b" />
        <path d="M1056 640h72l-8 20h-56Z" fill="url(#steel)" />
        <rect x="1072" y={640 - tall} width="40" height={tall} fill="url(#wax)" />
        <path d={`M1092 ${640 - tall}v-20`} stroke="#26333b" strokeWidth="5" />
        <path d={`M1092 ${586 - tall}c18 22 14 42 0 42s-18-20 0-42Z`} fill="#ffb92e" /><path d={`M1092 ${604 - tall}c8 10 7 22 0 22s-8-12 0-22Z`} fill="#fff6c9" />
      </g>
    </svg>
    </Grit>
    {onOpen && (
      <svg className="spots" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        {Object.entries(SPOTS).filter(([k]) => book || k !== 'book').map(([k, [x, y, width, height]]) => (
          <rect key={k} {...{ x, y, width, height }} className={glow === k ? 'next' : ''} onClick={() => onOpen(k)} />
        ))}
      </svg>
    )}
    </div>
  )
}
