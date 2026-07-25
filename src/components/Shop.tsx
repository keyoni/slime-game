import { useEffect, useState } from 'react'
import { ITEMS, JOBS, RECIPES, SLIME_TYPES } from '../game/content'
import { useGame } from '../game/store'
import SlimeSprite from './SlimeSprite'

export default function Shop() {
  return (
    <div className="stack">
      <div className="grid two">
        <Shelf />
        <Staff />
      </div>
      <Requests />
      <div className="grid two">
        <Forge />
        <Market />
      </div>
      <Inventory />
    </div>
  )
}

function Shelf() {
  const stock = useGame((s) => s.stock)
  const shelfSlots = useGame((s) => s.shelfSlots)
  const unstockItem = useGame((s) => s.unstockItem)
  const upgradeShelf = useGame((s) => s.upgradeShelf)
  const gold = useGame((s) => s.gold)
  const salesLog = useGame((s) => s.salesLog)
  const priceMult = useGame((s) => s.priceMult)
  const saleIntervalMs = useGame((s) => s.saleIntervalMs)
  const nextSaleAt = useGame((s) => s.nextSaleAt)

  // re-render for the countdown
  const [, force] = useState(0)
  useEffect(() => {
    const i = setInterval(() => force((x) => x + 1), 1000)
    return () => clearInterval(i)
  }, [])

  const entries = Object.entries(stock)
  const shelfCost = shelfSlots * 25
  const nextIn = entries.length > 0 && nextSaleAt > 0 ? Math.max(0, Math.ceil((nextSaleAt - Date.now()) / 1000)) : null

  return (
    <div className="panel">
      <div className="row spread">
        <div className="section-title">🏪 Shop Shelf ({entries.length}/{shelfSlots} slots)</div>
        <button className="small" onClick={upgradeShelf} disabled={gold < shelfCost}>
          + Slot ({shelfCost}g)
        </button>
      </div>
      <p className="hint" style={{ marginBottom: 10 }}>
        Customers buy stocked items over time · price ×{priceMult().toFixed(2)} · a sale every ~{Math.round(saleIntervalMs() / 1000)}s
        {nextIn !== null ? ` · next in ${nextIn}s` : ''}
      </p>
      <div className="stack" style={{ marginBottom: 12 }}>
        {entries.length === 0 && <p className="hint">Shelf is empty — stock items from your inventory below!</p>}
        {entries.map(([id, qty]) => (
          <div className="item-row" key={id}>
            <span className="icon">{ITEMS[id].icon}</span>
            <span className="name">
              {ITEMS[id].name}{' '}
              <span className="hint">~{Math.round(ITEMS[id].value * priceMult())}g each</span>
            </span>
            <span className="qty">×{qty}</span>
            <button className="small" onClick={() => unstockItem(id, qty)}>Take back</button>
          </div>
        ))}
      </div>
      <div className="section-title">📜 Sales log</div>
      <div className="sales-log">
        {salesLog.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    </div>
  )
}

function Staff() {
  const slimes = useGame((s) => s.slimes)
  const assignJob = useGame((s) => s.assignJob)
  const employed = slimes.filter((s) => s.job)

  return (
    <div className="panel">
      <div className="section-title">👷 Slime Staff</div>
      <p className="hint" style={{ marginBottom: 10 }}>
        Assign jobs from the Ranch. ★ marks a slime's natural calling — they work 50% better at it.
        Staffed slimes can't join adventures.
      </p>
      <div className="stack">
        {employed.length === 0 && (
          <p className="hint">Nobody is working! Clerks speed up sales, Cleaners raise prices, Crafters run the forge.</p>
        )}
        {employed.map((s) => (
          <div className="item-row" key={s.id}>
            <SlimeSprite typeId={s.typeId} size={38} animate={false} />
            <span className="name">
              {s.name} <span className="hint">· {SLIME_TYPES[s.typeId].name} Lv.{s.level}</span>
            </span>
            <span className="tag">
              {JOBS[s.job!].icon} {JOBS[s.job!].name}
              {SLIME_TYPES[s.typeId].jobAffinity === s.job ? ' ★' : ''}
            </span>
            <button className="small" onClick={() => assignJob(s.id, null)}>Unassign</button>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12 }} className="stack">
        {Object.entries(JOBS).map(([id, j]) => (
          <div className="hint" key={id}>
            {j.icon} <b>{j.name}</b> — {j.desc}
          </div>
        ))}
      </div>
    </div>
  )
}

function Requests() {
  const requests = useGame((s) => s.requests)
  const inventory = useGame((s) => s.inventory)
  const fulfillRequest = useGame((s) => s.fulfillRequest)
  const dismissRequest = useGame((s) => s.dismissRequest)

  return (
    <div className="panel">
      <div className="section-title">📋 Customer Requests</div>
      <p className="hint" style={{ marginBottom: 10 }}>
        Special orders pay well above market price. New requests arrive over time.
      </p>
      <div className="stack">
        {requests.length === 0 && <p className="hint">No requests right now — a customer will wander in soon...</p>}
        {requests.map((r) => {
          const item = ITEMS[r.itemId]
          const have = inventory[r.itemId] ?? 0
          return (
            <div className="item-row" key={r.id}>
              <span className="icon">{item.icon}</span>
              <span className="name">
                &ldquo;I&rsquo;m looking for <b>{item.name} ×{r.qty}</b>!&rdquo;{' '}
                <span className="hint">(you have {have})</span>
              </span>
              <span className="tag new">💰 {r.reward}g</span>
              <button className="small primary" disabled={have < r.qty} onClick={() => fulfillRequest(r.id)}>
                Fulfill
              </button>
              <button className="small" onClick={() => dismissRequest(r.id)}>✕</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Forge() {
  const craft = useGame((s) => s.craft)
  const startCraft = useGame((s) => s.startCraft)
  const inventory = useGame((s) => s.inventory)
  const crafters = useGame((s) => s.slimes.filter((x) => x.job === 'crafter'))

  const [, force] = useState(0)
  useEffect(() => {
    const i = setInterval(() => force((x) => x + 1), 500)
    return () => clearInterval(i)
  }, [])

  const progress = craft ? 1 - Math.max(0, craft.doneAt - Date.now()) / craft.totalMs : 0
  const activeRecipe = craft ? RECIPES.find((r) => r.id === craft.recipeId) : null

  return (
    <div className="panel">
      <div className="section-title">⚒️ The Forge</div>
      {crafters.length === 0 && (
        <p className="hint" style={{ marginBottom: 10 }}>
          Assign a slime as Forge Crafter to craft goods. Fire-type slimes are natural crafters,
          and a crafter matching a recipe's element works 40% faster!
        </p>
      )}
      {activeRecipe && (
        <div style={{ marginBottom: 12 }}>
          <div className="row" style={{ marginBottom: 6 }}>
            <span>Crafting {ITEMS[activeRecipe.result].icon} {ITEMS[activeRecipe.result].name}...</span>
          </div>
          <div className="progress-bar">
            <div style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </div>
        </div>
      )}
      <div className="stack">
        {RECIPES.map((r) => {
          const canAfford = Object.entries(r.inputs).every(([item, qty]) => (inventory[item] ?? 0) >= qty)
          return (
            <div className="item-row" key={r.id}>
              <span className="icon">{ITEMS[r.result].icon}</span>
              <span className="name">
                {ITEMS[r.result].name} <span className="hint">({ITEMS[r.result].value}g)</span>
                <br />
                <span className="hint">
                  {Object.entries(r.inputs)
                    .map(([item, qty]) => `${ITEMS[item].icon}×${qty}`)
                    .join(' + ')}{' '}
                  · {r.seconds}s
                </span>
              </span>
              <button
                className="small primary"
                disabled={!canAfford || !!craft || crafters.length === 0}
                onClick={() => startCraft(r.id)}
              >
                Craft
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Market() {
  const gold = useGame((s) => s.gold)
  const buyItem = useGame((s) => s.buyItem)
  const buyEgg = useGame((s) => s.buyEgg)
  const upgradeCapacity = useGame((s) => s.upgradeCapacity)
  const slimes = useGame((s) => s.slimes)
  const capacity = useGame((s) => s.capacity)

  const purchasables = Object.values(ITEMS).filter((i) => i.buyPrice)
  const capCost = capacity * 30

  return (
    <div className="panel">
      <div className="section-title">🛒 Market</div>
      <div className="stack">
        {purchasables.map((i) => (
          <div className="item-row" key={i.id}>
            <span className="icon">{i.icon}</span>
            <span className="name">
              {i.name} <span className="hint">— {i.desc}</span>
            </span>
            <button className="small" disabled={gold < i.buyPrice!} onClick={() => buyItem(i.id)}>
              {i.buyPrice}g
            </button>
          </div>
        ))}
        <div className="item-row">
          <span className="icon">🥚</span>
          <span className="name">
            Slime Egg <span className="hint">— hatches a fresh Basic Slime</span>
          </span>
          <button
            className="small gold"
            disabled={gold < 40 || slimes.length >= capacity}
            onClick={buyEgg}
          >
            40g
          </button>
        </div>
        <div className="item-row">
          <span className="icon">🏡</span>
          <span className="name">
            Expand Ranch <span className="hint">— +1 slime capacity (now {capacity})</span>
          </span>
          <button className="small gold" disabled={gold < capCost} onClick={upgradeCapacity}>
            {capCost}g
          </button>
        </div>
      </div>
    </div>
  )
}

function Inventory() {
  const inventory = useGame((s) => s.inventory)
  const stockItem = useGame((s) => s.stockItem)
  const sellDirect = useGame((s) => s.sellDirect)
  const stock = useGame((s) => s.stock)
  const shelfSlots = useGame((s) => s.shelfSlots)
  const hatchGoldenEgg = useGame((s) => s.hatchGoldenEgg)
  const slimeCount = useGame((s) => s.slimes.length)
  const capacity = useGame((s) => s.capacity)

  const entries = Object.entries(inventory).filter(([, qty]) => qty > 0)
  const shelfFull = (id: string) => !(id in stock) && Object.keys(stock).length >= shelfSlots

  return (
    <div className="panel">
      <div className="section-title">🎒 Inventory</div>
      <p className="hint" style={{ marginBottom: 10 }}>
        Stock items on the shelf for full price over time, or quick-sell instantly for 50%.
      </p>
      <div className="stack">
        {entries.length === 0 && <p className="hint">Empty! Go on an adventure to gather loot.</p>}
        {entries.map(([id, qty]) => (
          <div className="item-row" key={id}>
            <span className="icon">{ITEMS[id].icon}</span>
            <span className="name">
              {ITEMS[id].name} <span className="hint">({ITEMS[id].value}g)</span>
            </span>
            <span className="qty">×{qty}</span>
            {id === 'golden_egg' && (
              <button
                className="small gold"
                disabled={slimeCount >= capacity}
                onClick={hatchGoldenEgg}
                title={slimeCount >= capacity ? 'Ranch is full!' : 'Hatch a Gold Slime!'}
              >
                🐣 Hatch
              </button>
            )}
            <button className="small primary" disabled={shelfFull(id)} onClick={() => stockItem(id, qty)}>
              Stock
            </button>
            <button className="small" onClick={() => sellDirect(id, 1)}>
              Quick-sell {Math.floor(ITEMS[id].value * 0.5)}g
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
