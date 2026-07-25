import { SLIME_TYPES } from '../game/content'

interface Props {
  typeId: string
  size?: number
  animate?: boolean
}

/** Cute procedural SVG slime, colored + accessorized per type. */
export default function SlimeSprite({ typeId, size = 72, animate = true }: Props) {
  const t = SLIME_TYPES[typeId] ?? SLIME_TYPES.basic
  const gid = `g_${t.id}`
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={animate ? 'slime-bounce' : undefined}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={gid} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={t.color} />
          <stop offset="100%" stopColor={t.color2} />
        </radialGradient>
      </defs>
      {/* body */}
      <path
        d="M50 14 C26 14 12 44 12 64 C12 84 28 94 50 94 C72 94 88 84 88 64 C88 44 74 14 50 14 Z"
        fill={`url(#${gid})`}
        stroke={t.color2}
        strokeWidth="2"
      />
      {/* shine */}
      <ellipse cx="34" cy="34" rx="9" ry="13" fill="#ffffff" opacity="0.35" transform="rotate(-20 34 34)" />
      {/* eyes */}
      <circle cx="38" cy="58" r="5.5" fill="#26262b" />
      <circle cx="62" cy="58" r="5.5" fill="#26262b" />
      <circle cx="39.5" cy="56.5" r="1.8" fill="#fff" />
      <circle cx="63.5" cy="56.5" r="1.8" fill="#fff" />
      {/* mouth */}
      <path d="M44 70 Q50 76 56 70" stroke="#26262b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <circle cx="29" cy="66" r="4" fill="#ff8a80" opacity="0.45" />
      <circle cx="71" cy="66" r="4" fill="#ff8a80" opacity="0.45" />
      <Accessory typeId={t.id} />
    </svg>
  )
}

function Accessory({ typeId }: { typeId: string }) {
  switch (typeId) {
    case 'fire':
      return (
        <path d="M50 14 C46 6 48 0 52 -4 C52 2 58 2 58 -6 C62 0 60 10 54 15 Z" fill="#ffb300" stroke="#e64a19" strokeWidth="1.5" />
      )
    case 'aqua':
      return <path d="M50 12 C46 4 50 -2 50 -6 C50 -2 54 4 50 12 Z" fill="#81d4fa" stroke="#0288d1" strokeWidth="1.5" />
    case 'leaf':
      return (
        <g>
          <path d="M50 14 Q50 4 46 0" stroke="#33691e" strokeWidth="2.5" fill="none" />
          <ellipse cx="42" cy="-2" rx="8" ry="5" fill="#8bc34a" stroke="#33691e" strokeWidth="1.5" transform="rotate(-25 42 -2)" />
        </g>
      )
    case 'rock':
      return (
        <g fill="#6d4c41" opacity="0.85">
          <polygon points="30,30 38,26 36,36" />
          <polygon points="60,24 68,28 62,34" />
          <polygon points="46,84 54,82 52,90" />
        </g>
      )
    case 'steam':
      return (
        <g fill="#f3e5f5" opacity="0.9">
          <circle cx="42" cy="4" r="6" />
          <circle cx="56" cy="0" r="5" />
          <circle cx="66" cy="8" r="4" />
        </g>
      )
    case 'magma':
      return (
        <g stroke="#ffab00" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M30 40 L40 46 L34 54" />
          <path d="M68 38 L60 46 L68 52" />
          <path d="M48 26 L54 32" />
        </g>
      )
    case 'bloom':
      return (
        <g transform="translate(60 6)">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="0" cy="-8" rx="4.5" ry="7" fill="#f8bbd0" stroke="#c2185b" strokeWidth="1" transform={`rotate(${r})`} />
          ))}
          <circle r="4" fill="#ffd54f" />
        </g>
      )
    case 'crystal':
      return (
        <g fill="#b2ebf2" stroke="#00838f" strokeWidth="1.5">
          <polygon points="40,18 46,2 52,18" />
          <polygon points="56,16 62,6 66,18" />
        </g>
      )
    case 'moss':
      return (
        <g fill="#558b2f">
          <circle cx="34" cy="22" r="6" />
          <circle cx="48" cy="16" r="7" />
          <circle cx="63" cy="21" r="6" />
          <circle cx="26" cy="38" r="4" />
        </g>
      )
    case 'prism':
      return (
        <g fill="none" strokeWidth="4" strokeLinecap="round">
          <path d="M28 12 A26 26 0 0 1 72 12" stroke="#ef5350" />
          <path d="M32 16 A20 20 0 0 1 68 16" stroke="#ffd54f" />
          <path d="M36 20 A14 14 0 0 1 64 20" stroke="#4fc3f7" />
        </g>
      )
    case 'gold':
      return (
        <g>
          <polygon points="36,16 42,4 50,14 58,4 64,16" fill="#ffd54f" stroke="#ff8f00" strokeWidth="2" />
          <circle cx="42" cy="6" r="2.5" fill="#ff5252" />
          <circle cx="58" cy="6" r="2.5" fill="#40c4ff" />
        </g>
      )
    default:
      return null
  }
}
