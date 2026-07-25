import { useEffect, useState } from 'react'
import { ITEMS, MONSTERS, SLIME_TYPES, ZONES } from '../game/content'
import { BattleUnit, currentUnit, slimePower } from '../game/combat'
import { useGame } from '../game/store'
import SlimeSprite from './SlimeSprite'

export default function Adventure() {
  const battle = useGame((s) => s.battle)
  if (battle) return <BattleScreen />
  return <ZoneSelect />
}

function ZoneSelect() {
  const slimes = useGame((s) => s.slimes)
  const unlockedZones = useGame((s) => s.unlockedZones)
  const unlockZone = useGame((s) => s.unlockZone)
  const beginBattle = useGame((s) => s.beginBattle)
  const sendExpedition = useGame((s) => s.sendExpedition)
  const gold = useGame((s) => s.gold)
  const zoneWins = useGame((s) => s.zoneWins)
  const defeatedBosses = useGame((s) => s.defeatedBosses)
  const expedition = useGame((s) => s.expedition)
  const isBusy = useGame((s) => s.isBusy)

  const [team, setTeam] = useState<string[]>([])
  const available = slimes.filter((s) => !s.job && !isBusy(s.id))
  const selected = team.filter((id) => available.some((s) => s.id === id))
  const teamPower = selected.reduce((sum, id) => {
    const s = slimes.find((x) => x.id === id)
    return sum + (s ? slimePower(s) : 0)
  }, 0)

  const toggle = (id: string) =>
    setTeam((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev,
    )

  return (
    <div className="stack">
      <ExpeditionStatus />
      <div className="panel">
        <div className="row spread">
          <div className="section-title">🎒 Pick your team (up to 3)</div>
          {selected.length > 0 && <span className="tag">💪 Team power: {teamPower}</span>}
        </div>
        <p className="hint" style={{ marginBottom: 10 }}>
          Type matchups: 🔥 Fire &gt; 🍃 Leaf &gt; 🪨 Rock &gt; 💧 Aqua &gt; 🔥 Fire. Staffed and away slimes can't come.
        </p>
        <div className="grid slimes">
          {available.map((s) => (
            <div
              key={s.id}
              className={`slime-card ${selected.includes(s.id) ? 'selected' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => toggle(s.id)}
            >
              <SlimeSprite typeId={s.typeId} size={54} animate={false} />
              <div className="slime-name">{s.name}</div>
              <div className="type-tag">
                {SLIME_TYPES[s.typeId].name} · Lv.{s.level}
                {s.gearId ? ` · ${ITEMS[s.gearId].icon}` : ''}
              </div>
            </div>
          ))}
          {available.length === 0 && <p className="hint">Everyone is working or away! Free someone up first.</p>}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {ZONES.map((zone) => {
          const unlocked = unlockedZones.includes(zone.id)
          const wins = zoneWins[zone.id] ?? 0
          const bossReady = wins >= zone.bossAfterWins
          const bossBeaten = defeatedBosses.includes(zone.id)
          const monsters = [...new Set(zone.encounters.flat())]
          const bossMonster = MONSTERS[zone.boss[0]]
          return (
            <div className="zone-card" key={zone.id} style={{ background: zone.gradient }}>
              <div className="row spread">
                <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  {zone.icon} {zone.name} {bossBeaten ? '🏆' : ''}
                </div>
                {unlocked && <span className="tag" style={{ color: '#fff' }}>{wins} wins</span>}
              </div>
              <div style={{ fontSize: '0.85rem' }}>{zone.desc}</div>
              <div style={{ fontSize: '1.3rem' }}>
                {monsters.map((m) => (
                  <span key={m} title={MONSTERS[m].name} style={{ marginRight: 6 }}>
                    {MONSTERS[m].emoji}
                  </span>
                ))}
              </div>
              {unlocked ? (
                <>
                  <div className="row">
                    <button
                      className="primary"
                      disabled={selected.length === 0}
                      onClick={() => beginBattle(zone.id, selected, 'manual')}
                    >
                      ⚔️ Fight
                    </button>
                    <button disabled={selected.length === 0} onClick={() => beginBattle(zone.id, selected, 'auto')}>
                      ⏩ Auto
                    </button>
                    <button
                      disabled={selected.length === 0 || !!expedition}
                      title={expedition ? 'An expedition is already out' : `Send the team away for ${Math.round(zone.expeditionMs / 60000)} min — they battle on their own`}
                      onClick={() => {
                        sendExpedition(zone.id, selected)
                        setTeam([])
                      }}
                    >
                      ⛺ Expedition ({Math.round(zone.expeditionMs / 60000)}m)
                    </button>
                  </div>
                  {bossReady && !bossBeaten && (
                    <button
                      className="danger"
                      disabled={selected.length === 0}
                      onClick={() => beginBattle(zone.id, selected, 'manual', true)}
                    >
                      {bossMonster.emoji} Challenge {bossMonster.name}!
                    </button>
                  )}
                  {bossReady && bossBeaten && (
                    <button
                      disabled={selected.length === 0}
                      onClick={() => beginBattle(zone.id, selected, 'manual', true)}
                    >
                      {bossMonster.emoji} Rematch {bossMonster.name}
                    </button>
                  )}
                  {!bossReady && (
                    <span className="hint" style={{ color: '#fff' }}>
                      👑 Boss unlocks after {zone.bossAfterWins} wins ({wins}/{zone.bossAfterWins})
                    </span>
                  )}
                </>
              ) : (
                <button className="gold" disabled={gold < zone.unlockCost} onClick={() => unlockZone(zone.id)}>
                  🔓 Unlock ({zone.unlockCost}g)
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ExpeditionStatus() {
  const expedition = useGame((s) => s.expedition)
  const expeditionResult = useGame((s) => s.expeditionResult)
  const collectExpedition = useGame((s) => s.collectExpedition)
  const slimes = useGame((s) => s.slimes)

  const [, force] = useState(0)
  useEffect(() => {
    const i = setInterval(() => force((x) => x + 1), 1000)
    return () => clearInterval(i)
  }, [])

  if (expeditionResult) {
    const zone = ZONES.find((z) => z.id === expeditionResult.zoneId)!
    return (
      <div className="panel" style={{ borderColor: 'var(--accent2)' }}>
        <div className="section-title">
          {expeditionResult.success ? '⛺ Expedition returned victorious!' : '⛺ Expedition returned empty-handed...'}
        </div>
        <div className="row" style={{ marginBottom: 10 }}>
          {expeditionResult.success ? (
            <>
              <span className="tag">🪙 +{expeditionResult.gold} gold</span>
              <span className="tag">📈 +{expeditionResult.xpEach} XP each</span>
              {Object.entries(expeditionResult.items).map(([id, qty]) => (
                <span className="tag" key={id}>
                  {ITEMS[id].icon} {ITEMS[id].name} ×{qty}
                </span>
              ))}
            </>
          ) : (
            <span className="hint">
              The {zone.name} was too dangerous this time. The team gained a little XP from the experience.
            </span>
          )}
        </div>
        <button className="primary" onClick={collectExpedition}>💰 Welcome them home</button>
      </div>
    )
  }

  if (expedition) {
    const zone = ZONES.find((z) => z.id === expedition.zoneId)!
    const remaining = Math.max(0, Math.ceil((expedition.doneAt - Date.now()) / 1000))
    const progress = 1 - Math.max(0, expedition.doneAt - Date.now()) / expedition.totalMs
    const names = expedition.slimeIds
      .map((id) => slimes.find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ')
    return (
      <div className="panel">
        <div className="section-title">⛺ Expedition to {zone.icon} {zone.name}</div>
        <p className="hint" style={{ marginBottom: 8 }}>
          {names} {expedition.slimeIds.length > 1 ? 'are' : 'is'} out adventuring — back in{' '}
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
        </p>
        <div className="progress-bar">
          <div style={{ width: `${Math.min(100, progress * 100)}%` }} />
        </div>
      </div>
    )
  }

  return null
}

function BattleScreen() {
  const battle = useGame((s) => s.battle)!
  const battleAction = useGame((s) => s.battleAction)
  const fleeBattle = useGame((s) => s.fleeBattle)
  const collectBattle = useGame((s) => s.collectBattle)
  const [pendingSkill, setPendingSkill] = useState(false)

  const zone = ZONES.find((z) => z.id === battle.zoneId)!
  const copy = JSON.parse(JSON.stringify(battle))
  const actor = battle.phase === 'active' ? currentUnit(copy) : null
  const myTurn = !!actor && actor.side === 'ally' && battle.mode === 'manual'
  const allies = battle.units.filter((u) => u.side === 'ally')
  const enemies = battle.units.filter((u) => u.side === 'enemy')

  const act = (kind: 'attack' | 'skill', targetUid: string) => {
    battleAction(kind, targetUid)
    setPendingSkill(false)
  }

  return (
    <div className="stack">
      {battle.boss && (
        <div className="panel" style={{ borderColor: 'var(--danger)', padding: '8px 16px' }}>
          <b>👑 BOSS BATTLE</b> <span className="hint">— defeat it for a guaranteed Boss Core!</span>
        </div>
      )}
      <div className="battlefield" style={{ background: zone.gradient }}>
        <div className="battle-side">
          {allies.map((u) => (
            <Unit key={u.uid} unit={u} isCurrent={actor?.uid === u.uid} />
          ))}
        </div>
        <div className="battle-side" style={{ alignItems: 'flex-end' }}>
          {enemies.map((u) => (
            <Unit
              key={u.uid}
              unit={u}
              isCurrent={actor?.uid === u.uid}
              targetable={myTurn && u.hp > 0}
              onClick={() => myTurn && u.hp > 0 && act(pendingSkill ? 'skill' : 'attack', u.uid)}
            />
          ))}
        </div>
      </div>

      <div className="panel">
        {battle.phase === 'active' && (
          <>
            {battle.mode === 'auto' ? (
              <div className="row spread">
                <span>⏩ Auto-battling... your slimes are handling it!</span>
                <button className="danger small" onClick={fleeBattle}>🏃 Flee</button>
              </div>
            ) : myTurn && actor ? (
              <div className="row spread">
                <div className="row">
                  <b>{actor.name}'s turn</b>
                  <span className="hint">
                    {pendingSkill ? `Click an enemy to use ${actor.skill.name}!` : 'Click an enemy to attack, or pick an action:'}
                  </span>
                </div>
                <div className="row">
                  {actor.skill.heal ? (
                    <button
                      className="primary small"
                      disabled={actor.cdLeft > 0}
                      onClick={() => battleAction('skill')}
                    >
                      💚 {actor.skill.name}{actor.cdLeft > 0 ? ` (${actor.cdLeft})` : ''}
                    </button>
                  ) : (
                    <button
                      className={`small ${pendingSkill ? 'gold' : 'primary'}`}
                      disabled={actor.cdLeft > 0}
                      onClick={() => setPendingSkill((p) => !p)}
                    >
                      ✨ {actor.skill.name}{actor.cdLeft > 0 ? ` (${actor.cdLeft})` : ''}
                    </button>
                  )}
                  <button className="small" onClick={() => battleAction('defend')}>🛡️ Defend</button>
                  <button className="danger small" onClick={fleeBattle}>🏃 Flee</button>
                </div>
              </div>
            ) : (
              <span className="hint">The enemy is moving...</span>
            )}
          </>
        )}

        {battle.phase !== 'active' && (
          <div className="stack">
            {battle.phase === 'won' && battle.rewards ? (
              <>
                <div className="section-title">
                  {battle.boss ? '👑 BOSS DEFEATED!' : '🎉 Victory!'}
                </div>
                <div className="row">
                  <span className="tag">🪙 +{battle.rewards.gold} gold</span>
                  <span className="tag">📈 +{battle.rewards.xp} team XP</span>
                  {Object.entries(battle.rewards.items).map(([id, qty]) => (
                    <span className="tag" key={id}>
                      {ITEMS[id].icon} {ITEMS[id].name} ×{qty}
                    </span>
                  ))}
                  {Object.keys(battle.rewards.items).length === 0 && <span className="tag">No item drops this time</span>}
                </div>
              </>
            ) : (
              <div className="section-title">😵 Defeat... the slimes roll home to rest. No harm done!</div>
            )}
            <button className="primary" onClick={collectBattle}>
              {battle.phase === 'won' ? '💰 Collect & return' : '🏡 Return home'}
            </button>
          </div>
        )}
      </div>

      <div className="battle-log">
        <div>
          {battle.log.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Unit({
  unit, isCurrent, targetable, onClick,
}: {
  unit: BattleUnit
  isCurrent?: boolean
  targetable?: boolean
  onClick?: () => void
}) {
  const pct = (unit.hp / unit.maxHp) * 100
  return (
    <div
      className={[
        'battle-unit',
        unit.hp <= 0 ? 'dead' : '',
        isCurrent ? 'current' : '',
        targetable ? 'targetable' : '',
      ].join(' ')}
      onClick={onClick}
    >
      {unit.typeId ? (
        <SlimeSprite typeId={unit.typeId} size={56} animate={unit.hp > 0} />
      ) : (
        <span className="monster-face">{unit.emoji}</span>
      )}
      <span className="unit-name">
        {unit.name} {unit.side === 'ally' ? `Lv.${unit.level}` : ''}
      </span>
      <div className="hp-bar" style={{ width: 100 }}>
        <div className={pct < 35 ? 'low' : ''} style={{ width: `${pct}%` }} />
      </div>
      <span className="hint" style={{ fontSize: '0.72rem' }}>
        {unit.hp}/{unit.maxHp}
        {unit.defending ? ' 🛡️' : ''}
      </span>
    </div>
  )
}
