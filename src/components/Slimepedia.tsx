import { HYBRIDS, SLIME_TYPES, TRAITS } from '../game/content'
import { useGame } from '../game/store'
import SlimeSprite from './SlimeSprite'

export default function Slimepedia() {
  const discovered = useGame((s) => s.discovered)
  const resetGame = useGame((s) => s.resetGame)
  const types = Object.values(SLIME_TYPES)

  const hint = (typeId: string): string => {
    if (typeId === 'gold') return 'A rare surprise from any combination... or hatch a certain egg.'
    if (typeId === 'prism') return 'Combine two different hybrid slimes...'
    const pair = Object.entries(HYBRIDS).find(([, hybrid]) => hybrid === typeId)?.[0]
    if (pair) {
      const [a, b] = pair.split('+')
      return `Try combining ${SLIME_TYPES[a].name} + ${SLIME_TYPES[b].name}!`
    }
    return 'Feed a Basic Slime the right elemental food...'
  }

  return (
    <div className="stack">
      <div className="panel">
        <div className="row spread">
          <div className="section-title">
            📖 Slimepedia ({discovered.length}/{types.length} discovered)
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', marginTop: 8 }}>
          {types.map((t) => {
            const known = discovered.includes(t.id)
            return (
              <div className={`pedia-card ${known ? '' : 'unknown'}`} key={t.id}>
                <div style={{ filter: known ? 'none' : 'brightness(0) opacity(0.6)' }}>
                  <SlimeSprite typeId={t.id} size={60} animate={known} />
                </div>
                <b>{known ? t.name : '???'}</b>
                <span className="desc">{known ? t.desc : hint(t.id)}</span>
                {known && (
                  <span className="hint" style={{ fontSize: '0.72rem' }}>
                    HP {t.baseHp} · ATK {t.baseAtk} · SPD {t.spd} · {t.skill.name}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="panel">
        <div className="section-title">🎭 Slime Traits</div>
        <p className="hint" style={{ marginBottom: 8 }}>
          Every slime is born with one personality trait:
        </p>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {Object.values(TRAITS).map((t) => (
            <div className="hint" key={t.id}>
              {t.icon} <b style={{ color: 'var(--text)' }}>{t.name}</b> — {t.desc}
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="row spread">
          <span className="hint">Progress saves automatically in your browser.</span>
          <button
            className="danger small"
            onClick={() => {
              if (confirm('Start a brand new game? Your current save will be erased.')) resetGame()
            }}
          >
            🗑️ Reset save
          </button>
        </div>
      </div>
    </div>
  )
}
