import { useMemo, useState } from 'react'
import {
  AFFINITY_TO_EVOLVE, FEED_ELEMENTS, ITEMS, JOBS, JobId, SLIME_TYPES, TRAITS,
  combineOutcomes, xpForNextLevel,
} from '../game/content'
import { Slime, useGame } from '../game/store'
import SlimeSprite from './SlimeSprite'

export default function Ranch() {
  const slimes = useGame((s) => s.slimes)
  const [feeding, setFeeding] = useState<string | null>(null)
  const [gearing, setGearing] = useState<string | null>(null)
  const [combining, setCombining] = useState(false)
  const isBusy = useGame((s) => s.isBusy)

  const lastCombineResult = useGame((s) => s.lastCombineResult)
  const freeCount = slimes.filter((s) => !s.job && !isBusy(s.id)).length

  return (
    <div className="stack">
      <div className="panel">
        <div className="row spread">
          <div className="section-title">🏡 Your Slimes</div>
          <div className="row">
            <button className="gold" onClick={() => setCombining(true)} disabled={freeCount < 2}>
              🔀 Combine Slimes
            </button>
          </div>
        </div>
        <p className="hint" style={{ marginBottom: 10 }}>
          Feed Basic Slimes elemental food {AFFINITY_TO_EVOLVE}× to evolve them. Combine two slimes to mix types — you might discover something rare!
        </p>
        <div className="grid slimes">
          {slimes.map((s) => (
            <SlimeCard
              key={s.id}
              slime={s}
              busy={isBusy(s.id)}
              onFeed={() => setFeeding(s.id)}
              onGear={() => setGearing(s.id)}
            />
          ))}
        </div>
      </div>

      {feeding && <FeedModal slimeId={feeding} onClose={() => setFeeding(null)} />}
      {gearing && <GearModal slimeId={gearing} onClose={() => setGearing(null)} />}
      {combining && <CombineModal onClose={() => setCombining(false)} />}
      {lastCombineResult && <RevealModal slimeId={lastCombineResult} />}
    </div>
  )
}

function SlimeCard({
  slime, busy, onFeed, onGear,
}: {
  slime: Slime
  busy: boolean
  onFeed: () => void
  onGear: () => void
}) {
  const assignJob = useGame((s) => s.assignJob)
  const renameSlime = useGame((s) => s.renameSlime)
  const t = SLIME_TYPES[slime.typeId]
  const trait = TRAITS[slime.trait]
  const need = xpForNextLevel(slime.level)

  return (
    <div className="slime-card" style={busy ? { opacity: 0.65 } : undefined}>
      {busy ? (
        <span className="job-tag">⛺ Away</span>
      ) : slime.job ? (
        <span className="job-tag">{JOBS[slime.job].icon} {JOBS[slime.job].name}</span>
      ) : null}
      <SlimeSprite typeId={slime.typeId} />
      <div
        className="slime-name"
        title="Click to rename"
        style={{ cursor: 'pointer' }}
        onClick={() => {
          const name = prompt('Rename slime:', slime.name)
          if (name?.trim()) renameSlime(slime.id, name.trim())
        }}
      >
        {slime.name}
      </div>
      <div className="type-tag">{t.name} · Lv.{slime.level}</div>
      {trait && (
        <div className="type-tag" title={trait.desc}>
          {trait.icon} {trait.name} · {slime.gearId ? `${ITEMS[slime.gearId].icon} ${ITEMS[slime.gearId].name}` : 'no gear'}
        </div>
      )}
      <div className="xp-bar" title={`XP ${slime.xp}/${need}`}>
        <div style={{ width: `${Math.min(100, (slime.xp / need) * 100)}%` }} />
      </div>
      {slime.typeId === 'basic' && (
        <div className="affinity-dots">
          {FEED_ELEMENTS.map((el) => (
            <span key={el}>
              {el === 'fire' ? '🔥' : el === 'aqua' ? '💧' : el === 'leaf' ? '🍃' : '🪨'}
              {slime.affinity[el]}/{AFFINITY_TO_EVOLVE}
            </span>
          ))}
        </div>
      )}
      <div className="row">
        <button className="small primary" onClick={onFeed} disabled={busy}>🍽️ Feed</button>
        <button className="small" onClick={onGear} disabled={busy}>🎽</button>
        <select
          value={slime.job ?? ''}
          disabled={busy}
          onChange={(e) => assignJob(slime.id, (e.target.value || null) as JobId | null)}
          style={{
            background: 'var(--panel)', color: 'var(--text)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '3px 6px', fontSize: '0.82rem',
          }}
        >
          <option value="">No job</option>
          {Object.entries(JOBS).map(([id, j]) => (
            <option key={id} value={id}>
              {j.icon} {j.name}{SLIME_TYPES[slime.typeId].jobAffinity === id ? ' ★' : ''}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function FeedModal({ slimeId, onClose }: { slimeId: string; onClose: () => void }) {
  const slime = useGame((s) => s.slimes.find((x) => x.id === slimeId))
  const inventory = useGame((s) => s.inventory)
  const feedSlime = useGame((s) => s.feedSlime)
  if (!slime) return null

  const foods = Object.values(ITEMS).filter((i) => i.kind === 'food' && (inventory[i.id] ?? 0) > 0)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row spread" style={{ marginBottom: 10 }}>
          <div className="section-title">🍽️ Feed {slime.name}</div>
          <button className="small" onClick={onClose}>✕ Done</button>
        </div>
        {slime.typeId === 'basic' ? (
          <p className="hint" style={{ marginBottom: 10 }}>
            Elemental foods build affinity — at {AFFINITY_TO_EVOLVE}, this Basic Slime evolves!
            {slime.trait === 'hungry' && ' 🍴 Hungry trait: affinity counts double!'}
          </p>
        ) : (
          <p className="hint" style={{ marginBottom: 10 }}>
            {slime.name} is already evolved — food now just grants XP.
          </p>
        )}
        <div className="stack">
          {foods.length === 0 && <p className="hint">No food! Buy some in the Shop's market, or find it on adventures.</p>}
          {foods.map((f) => (
            <div className="item-row" key={f.id}>
              <span className="icon">{f.icon}</span>
              <span className="name">
                {f.name} <span className="hint">— {f.desc}</span>
              </span>
              <span className="qty">×{inventory[f.id]}</span>
              <button className="small primary" onClick={() => feedSlime(slime.id, f.id)}>
                Feed
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function GearModal({ slimeId, onClose }: { slimeId: string; onClose: () => void }) {
  const slime = useGame((s) => s.slimes.find((x) => x.id === slimeId))
  const inventory = useGame((s) => s.inventory)
  const equipGear = useGame((s) => s.equipGear)
  const unequipGear = useGame((s) => s.unequipGear)
  if (!slime) return null

  const gear = Object.values(ITEMS).filter((i) => i.kind === 'gear' && (inventory[i.id] ?? 0) > 0)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row spread" style={{ marginBottom: 10 }}>
          <div className="section-title">🎽 Gear for {slime.name}</div>
          <button className="small" onClick={onClose}>✕ Done</button>
        </div>
        {slime.gearId ? (
          <div className="item-row" style={{ marginBottom: 10 }}>
            <span className="icon">{ITEMS[slime.gearId].icon}</span>
            <span className="name">
              Wearing {ITEMS[slime.gearId].name} <span className="hint">— {ITEMS[slime.gearId].desc}</span>
            </span>
            <button className="small" onClick={() => unequipGear(slime.id)}>Unequip</button>
          </div>
        ) : (
          <p className="hint" style={{ marginBottom: 10 }}>No gear equipped. Craft equipment at the Forge!</p>
        )}
        <div className="stack">
          {gear.length === 0 && <p className="hint">No gear in inventory. The Forge can craft blades, shields, cloaks and more.</p>}
          {gear.map((g) => (
            <div className="item-row" key={g.id}>
              <span className="icon">{g.icon}</span>
              <span className="name">
                {g.name} <span className="hint">— {g.desc}</span>
              </span>
              <span className="qty">×{inventory[g.id]}</span>
              <button className="small primary" disabled={slime.gearId === g.id} onClick={() => equipGear(slime.id, g.id)}>
                Equip
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function CombineModal({ onClose }: { onClose: () => void }) {
  const slimes = useGame((s) => s.slimes)
  const combineSlimes = useGame((s) => s.combineSlimes)
  const isBusy = useGame((s) => s.isBusy)
  const [picked, setPicked] = useState<string[]>([])

  const available = slimes.filter((s) => !s.job && !isBusy(s.id))
  const a = slimes.find((s) => s.id === picked[0])
  const b = slimes.find((s) => s.id === picked[1])

  const outcomes = useMemo(() => (a && b ? combineOutcomes(a.typeId, b.typeId) : null), [a?.typeId, b?.typeId])

  const toggle = (id: string) => {
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id],
    )
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row spread" style={{ marginBottom: 10 }}>
          <div className="section-title">🔀 Combine two slimes</div>
          <button className="small" onClick={onClose}>✕ Cancel</button>
        </div>
        <p className="hint" style={{ marginBottom: 10 }}>
          The two slimes merge into one — pick carefully! Combining two different hybrids can create something legendary...
        </p>
        <div className="grid slimes" style={{ marginBottom: 14 }}>
          {available.map((s) => (
            <div
              key={s.id}
              className={`slime-card ${picked.includes(s.id) ? 'selected' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => toggle(s.id)}
            >
              <SlimeSprite typeId={s.typeId} size={54} animate={false} />
              <div className="slime-name">{s.name}</div>
              <div className="type-tag">{SLIME_TYPES[s.typeId].name} · Lv.{s.level}</div>
            </div>
          ))}
        </div>
        {outcomes && a && b && (
          <div className="panel" style={{ background: 'var(--panel2)', marginBottom: 12 }}>
            <div className="section-title">Possible outcomes</div>
            <div className="stack">
              {outcomes.map((o) => (
                <div className="odds-row" key={o.typeId}>
                  <span className="pct">{Math.round(o.chance * 100)}%</span>
                  <SlimeSprite typeId={o.typeId} size={34} animate={false} />
                  <span>{SLIME_TYPES[o.typeId].name}</span>
                  {SLIME_TYPES[o.typeId].tier >= 2 && <span className="tag new">special</span>}
                </div>
              ))}
            </div>
          </div>
        )}
        <button
          className="gold"
          disabled={picked.length !== 2}
          onClick={() => {
            combineSlimes(picked[0], picked[1])
            onClose()
          }}
        >
          ✨ Combine!
        </button>
      </div>
    </div>
  )
}

function RevealModal({ slimeId }: { slimeId: string }) {
  const slime = useGame((s) => s.slimes.find((x) => x.id === slimeId))
  const clearCombineResult = useGame((s) => s.clearCombineResult)
  if (!slime) return null
  const t = SLIME_TYPES[slime.typeId]
  const trait = TRAITS[slime.trait]

  return (
    <div className="modal-backdrop" onClick={clearCombineResult}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
        <div className="reveal">
          <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>
            {t.tier >= 3 ? '🌟 INCREDIBLE!' : t.tier >= 2 ? '✨ A new blend!' : 'The goo settles...'}
          </div>
          <SlimeSprite typeId={slime.typeId} size={110} />
          <div>
            <b>{slime.name}</b> the <b>{t.name}</b> (Lv.{slime.level})
          </div>
          {trait && (
            <span className="tag">{trait.icon} {trait.name} — {trait.desc}</span>
          )}
          <p className="hint" style={{ textAlign: 'center' }}>{t.desc}</p>
          <button className="primary" onClick={clearCombineResult}>Welcome aboard! 🎉</button>
        </div>
      </div>
    </div>
  )
}
