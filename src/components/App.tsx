import { useEffect, useState } from 'react'
import { useGame } from '../game/store'
import Ranch from './Ranch'
import Shop from './Shop'
import Adventure from './Adventure'
import Slimepedia from './Slimepedia'

type Tab = 'ranch' | 'shop' | 'adventure' | 'pedia'

const TABS: { id: Tab; label: string }[] = [
  { id: 'ranch', label: '🏡 Ranch' },
  { id: 'shop', label: '🏪 Shop' },
  { id: 'adventure', label: '⚔️ Adventure' },
  { id: 'pedia', label: '📖 Slimepedia' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('ranch')
  const gold = useGame((s) => s.gold)
  const slimeCount = useGame((s) => s.slimes.length)
  const capacity = useGame((s) => s.capacity)
  const battle = useGame((s) => s.battle)
  const expeditionResult = useGame((s) => s.expeditionResult)
  const tick = useGame((s) => s.tick)

  useEffect(() => {
    const interval = setInterval(() => useGame.getState().tick(), 400)
    return () => clearInterval(interval)
  }, [tick])

  // pull the player into the adventure tab if a battle is in progress
  useEffect(() => {
    if (battle) setTab('adventure')
  }, [battle !== null])

  return (
    <div>
      <div className="header">
        <h1>🫧 Slime Shop</h1>
        <div className="row">
          <span className="tag">🏡 {slimeCount}/{capacity} slimes</span>
          <span className="gold-count">🪙 {gold}</span>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'adventure' && (battle || expeditionResult) ? ' ❗' : ''}
          </button>
        ))}
      </div>

      {tab === 'ranch' && <Ranch />}
      {tab === 'shop' && <Shop />}
      {tab === 'adventure' && <Adventure />}
      {tab === 'pedia' && <Slimepedia />}
    </div>
  )
}
