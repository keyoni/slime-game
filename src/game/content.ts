// ---------- Elements & type chart ----------
export type ElementId = 'neutral' | 'fire' | 'aqua' | 'leaf' | 'rock'
export const FEED_ELEMENTS = ['fire', 'aqua', 'leaf', 'rock'] as const
export type FeedElement = (typeof FEED_ELEMENTS)[number]

// Cycle: fire > leaf > rock > aqua > fire
const STRONG: Record<string, string> = { fire: 'leaf', leaf: 'rock', rock: 'aqua', aqua: 'fire' }

export function effectiveness(atk: ElementId, defs: ElementId[]): number {
  if (atk === 'neutral' || defs.length === 0) return 1
  let total = 0
  for (const d of defs) {
    if (STRONG[atk] === d) total += 1.5
    else if (STRONG[d] === atk) total += 0.65
    else total += 1
  }
  return total / defs.length
}

// ---------- Traits ----------
export interface TraitDef {
  id: string
  name: string
  icon: string
  desc: string
}

export const TRAITS: Record<string, TraitDef> = {
  brave: { id: 'brave', name: 'Brave', icon: '⚔️', desc: '+15% attack in battle' },
  sturdy: { id: 'sturdy', name: 'Sturdy', icon: '🛡️', desc: '+15% max HP in battle' },
  swift: { id: 'swift', name: 'Swift', icon: '💨', desc: '+2 speed in battle' },
  clever: { id: 'clever', name: 'Clever', icon: '🎓', desc: '+25% XP earned' },
  charming: { id: 'charming', name: 'Charming', icon: '💖', desc: '+20% job effectiveness' },
  hungry: { id: 'hungry', name: 'Hungry', icon: '🍴', desc: 'Elemental food affinity counts double' },
}

export function randomTrait(): string {
  const ids = Object.keys(TRAITS)
  return ids[Math.floor(Math.random() * ids.length)]
}

// ---------- Jobs ----------
export type JobId = 'clerk' | 'cleaner' | 'crafter'
export const JOBS: Record<JobId, { name: string; icon: string; desc: string }> = {
  clerk: { name: 'Clerk', icon: '🛎️', desc: 'Sells shop stock faster' },
  cleaner: { name: 'Cleaner', icon: '🧽', desc: 'Sparkling shop = higher prices' },
  crafter: { name: 'Forge Crafter', icon: '⚒️', desc: 'Crafts goods from materials' },
}

// ---------- Skills & slime types ----------
export interface SkillDef {
  name: string
  mult: number
  element: ElementId
  cooldown: number
  heal?: boolean
}

export interface SlimeTypeDef {
  id: string
  name: string
  color: string
  color2: string
  element: ElementId
  defElements: ElementId[]
  baseHp: number
  baseAtk: number
  spd: number
  skill: SkillDef
  desc: string
  tier: number
  jobAffinity?: JobId
}

export const SLIME_TYPES: Record<string, SlimeTypeDef> = {
  basic: {
    id: 'basic', name: 'Basic Slime', color: '#7ed957', color2: '#4caf50',
    element: 'neutral', defElements: [], baseHp: 24, baseAtk: 5, spd: 8, tier: 0,
    skill: { name: 'Big Bounce', mult: 1.35, element: 'neutral', cooldown: 2 },
    desc: 'A cheerful blob of pure potential. Feed it elemental foods to shape its destiny.',
  },
  fire: {
    id: 'fire', name: 'Fire Slime', color: '#ff7043', color2: '#e64a19',
    element: 'fire', defElements: ['fire'], baseHp: 24, baseAtk: 7, spd: 9, tier: 1,
    skill: { name: 'Flame Burst', mult: 1.7, element: 'fire', cooldown: 2 },
    desc: 'Runs hot. Loves the forge — a natural crafter.', jobAffinity: 'crafter',
  },
  aqua: {
    id: 'aqua', name: 'Aqua Slime', color: '#4fc3f7', color2: '#0288d1',
    element: 'aqua', defElements: ['aqua'], baseHp: 26, baseAtk: 6, spd: 10, tier: 1,
    skill: { name: 'Tide Splash', mult: 1.6, element: 'aqua', cooldown: 2 },
    desc: 'Leaves everything it touches sparkling clean.', jobAffinity: 'cleaner',
  },
  leaf: {
    id: 'leaf', name: 'Leaf Slime', color: '#9ccc65', color2: '#558b2f',
    element: 'leaf', defElements: ['leaf'], baseHp: 26, baseAtk: 5, spd: 8, tier: 1,
    skill: { name: 'Healing Bloom', mult: 0, element: 'leaf', cooldown: 3, heal: true },
    desc: 'Friendly and chatty — customers adore it.', jobAffinity: 'clerk',
  },
  rock: {
    id: 'rock', name: 'Rock Slime', color: '#a1887f', color2: '#5d4037',
    element: 'rock', defElements: ['rock'], baseHp: 34, baseAtk: 6, spd: 5, tier: 1,
    skill: { name: 'Boulder Bash', mult: 1.85, element: 'rock', cooldown: 3 },
    desc: 'Sturdy and dependable. Basically a bouncy pebble.',
  },
  steam: {
    id: 'steam', name: 'Steam Slime', color: '#e1bee7', color2: '#8e24aa',
    element: 'fire', defElements: ['fire', 'aqua'], baseHp: 28, baseAtk: 8, spd: 12, tier: 2,
    skill: { name: 'Scalding Jet', mult: 1.7, element: 'fire', cooldown: 2 },
    desc: 'Fire + Aqua. Hisses softly when happy.',
  },
  magma: {
    id: 'magma', name: 'Magma Slime', color: '#ff5722', color2: '#3e2723',
    element: 'fire', defElements: ['fire', 'rock'], baseHp: 36, baseAtk: 9, spd: 6, tier: 2,
    skill: { name: 'Eruption', mult: 1.95, element: 'fire', cooldown: 3 },
    desc: 'Fire + Rock. Do not put on wooden shelves.', jobAffinity: 'crafter',
  },
  bloom: {
    id: 'bloom', name: 'Bloom Slime', color: '#f48fb1', color2: '#c2185b',
    element: 'leaf', defElements: ['leaf', 'aqua'], baseHp: 30, baseAtk: 6, spd: 9, tier: 2,
    skill: { name: 'Petal Shower', mult: 0, element: 'leaf', cooldown: 2, heal: true },
    desc: 'Leaf + Aqua. Smells like spring mornings.', jobAffinity: 'clerk',
  },
  crystal: {
    id: 'crystal', name: 'Crystal Slime', color: '#80deea', color2: '#00838f',
    element: 'rock', defElements: ['rock', 'aqua'], baseHp: 32, baseAtk: 8, spd: 7, tier: 2,
    skill: { name: 'Shard Storm', mult: 1.8, element: 'rock', cooldown: 2 },
    desc: 'Rock + Aqua. Refracts light beautifully — great for window displays.', jobAffinity: 'cleaner',
  },
  moss: {
    id: 'moss', name: 'Moss Slime', color: '#8bc34a', color2: '#33691e',
    element: 'leaf', defElements: ['leaf', 'rock'], baseHp: 38, baseAtk: 6, spd: 5, tier: 2,
    skill: { name: 'Spore Slam', mult: 1.75, element: 'leaf', cooldown: 3 },
    desc: 'Leaf + Rock. Ancient, patient, extremely soft.',
  },
  gold: {
    id: 'gold', name: 'Gold Slime', color: '#ffd54f', color2: '#ff8f00',
    element: 'neutral', defElements: ['rock'], baseHp: 30, baseAtk: 8, spd: 11, tier: 3,
    skill: { name: 'Coin Barrage', mult: 1.8, element: 'neutral', cooldown: 2 },
    desc: 'Extremely rare. Customers buy anything it recommends.', jobAffinity: 'clerk',
  },
  prism: {
    id: 'prism', name: 'Prism Slime', color: '#f8f8ff', color2: '#b39ddb',
    element: 'neutral', defElements: [], baseHp: 34, baseAtk: 10, spd: 11, tier: 3,
    skill: { name: 'Prismatic Ray', mult: 1.9, element: 'neutral', cooldown: 2 },
    desc: 'A living rainbow, born from two hybrids merging. Master of every trade.',
  },
}

// hybrid lookup for combining: sorted "a+b" pair -> hybrid id
export const HYBRIDS: Record<string, string> = {
  'aqua+fire': 'steam',
  'fire+rock': 'magma',
  'aqua+leaf': 'bloom',
  'aqua+rock': 'crystal',
  'leaf+rock': 'moss',
}

export interface CombineOutcome { typeId: string; chance: number }

export function combineOutcomes(typeA: string, typeB: string): CombineOutcome[] {
  if (typeA === typeB) {
    return [
      { typeId: typeA, chance: 0.95 },
      { typeId: 'gold', chance: 0.05 },
    ]
  }
  const tierA = SLIME_TYPES[typeA].tier
  const tierB = SLIME_TYPES[typeB].tier
  if (tierA === 2 && tierB === 2) {
    return [
      { typeId: 'prism', chance: 0.25 },
      { typeId: typeA, chance: 0.36 },
      { typeId: typeB, chance: 0.36 },
      { typeId: 'gold', chance: 0.03 },
    ]
  }
  const key = [typeA, typeB].sort().join('+')
  const hybrid = HYBRIDS[key]
  if (hybrid) {
    return [
      { typeId: hybrid, chance: 0.57 },
      { typeId: typeA, chance: 0.2 },
      { typeId: typeB, chance: 0.2 },
      { typeId: 'gold', chance: 0.03 },
    ]
  }
  return [
    { typeId: typeA, chance: 0.485 },
    { typeId: typeB, chance: 0.485 },
    { typeId: 'gold', chance: 0.03 },
  ]
}

export function rollOutcome(outcomes: CombineOutcome[], rand: () => number = Math.random): string {
  let r = rand()
  for (const o of outcomes) {
    r -= o.chance
    if (r <= 0) return o.typeId
  }
  return outcomes[0].typeId
}

// ---------- Items ----------
export type ItemKind = 'food' | 'material' | 'good' | 'gear'

export interface GearStats {
  hp?: number
  atk?: number
  spd?: number
}

export interface ItemDef {
  id: string
  name: string
  icon: string
  kind: ItemKind
  value: number // base sell price in shop
  buyPrice?: number // purchasable in market if set
  feedElement?: FeedElement // foods: which affinity it nudges
  feedXp?: number
  gear?: GearStats // equippable on a slime
  desc: string
}

export const ITEMS: Record<string, ItemDef> = {
  // foods
  goo_jelly: { id: 'goo_jelly', name: 'Goo Jelly', icon: '🍮', kind: 'food', value: 4, buyPrice: 8, feedXp: 16, desc: 'Slime comfort food. Lots of XP, no element.' },
  ember_pepper: { id: 'ember_pepper', name: 'Ember Pepper', icon: '🌶️', kind: 'food', value: 6, buyPrice: 12, feedElement: 'fire', feedXp: 8, desc: 'Spicy! Nudges a Basic Slime toward Fire.' },
  dew_berry: { id: 'dew_berry', name: 'Dew Berry', icon: '🫐', kind: 'food', value: 6, buyPrice: 12, feedElement: 'aqua', feedXp: 8, desc: 'Juicy. Nudges a Basic Slime toward Aqua.' },
  sun_greens: { id: 'sun_greens', name: 'Sun Greens', icon: '🥬', kind: 'food', value: 6, buyPrice: 12, feedElement: 'leaf', feedXp: 8, desc: 'Crunchy. Nudges a Basic Slime toward Leaf.' },
  rock_candy: { id: 'rock_candy', name: 'Rock Candy', icon: '🍬', kind: 'food', value: 6, buyPrice: 12, feedElement: 'rock', feedXp: 8, desc: 'Crunchier. Nudges a Basic Slime toward Rock.' },
  // materials (loot)
  slime_goo: { id: 'slime_goo', name: 'Slime Goo', icon: '🫧', kind: 'material', value: 3, desc: 'Sticky and versatile.' },
  leaf_fiber: { id: 'leaf_fiber', name: 'Leaf Fiber', icon: '🌿', kind: 'material', value: 5, desc: 'Strong green threads from meadow monsters.' },
  stone_chunk: { id: 'stone_chunk', name: 'Stone Chunk', icon: '🪨', kind: 'material', value: 6, desc: 'A dense chunk of cave rock.' },
  river_pearl: { id: 'river_pearl', name: 'River Pearl', icon: '🦪', kind: 'material', value: 10, desc: 'A lustrous pearl from the damp caves.' },
  ember_shard: { id: 'ember_shard', name: 'Ember Shard', icon: '🔥', kind: 'material', value: 8, desc: 'Still warm. Handle with tongs.' },
  crystal_dust: { id: 'crystal_dust', name: 'Crystal Dust', icon: '💠', kind: 'material', value: 14, desc: 'Rare glittering powder.' },
  boss_core: { id: 'boss_core', name: 'Boss Core', icon: '🔷', kind: 'material', value: 40, desc: 'A pulsing core dropped only by zone bosses. Key to the best gear.' },
  gold_nugget: { id: 'gold_nugget', name: 'Gold Nugget', icon: '🪙', kind: 'material', value: 22, desc: 'Shiny! From the Gilded Grotto.' },
  // crafted goods
  herbal_tonic: { id: 'herbal_tonic', name: 'Herbal Tonic', icon: '🧪', kind: 'good', value: 26, desc: 'Adventurers swear by it.' },
  stone_totem: { id: 'stone_totem', name: 'Stone Totem', icon: '🗿', kind: 'good', value: 30, desc: 'A lucky carving.' },
  fire_charm: { id: 'fire_charm', name: 'Fire Charm', icon: '🧿', kind: 'good', value: 38, desc: 'Keeps you warm on cold nights.' },
  pearl_ring: { id: 'pearl_ring', name: 'Pearl Ring', icon: '💍', kind: 'good', value: 48, desc: 'Elegant cave-pearl jewelry.' },
  lucky_crystal: { id: 'lucky_crystal', name: 'Lucky Crystal', icon: '🔮', kind: 'good', value: 70, desc: 'Said to grant one small wish.' },
  golden_egg: { id: 'golden_egg', name: 'Golden Egg', icon: '🥚', kind: 'good', value: 250, desc: 'Warm and glowing... Hatch it for a Gold Slime, or sell it for a fortune.' },
  // gear (equippable at the Ranch)
  ember_blade: { id: 'ember_blade', name: 'Ember Blade', icon: '🗡️', kind: 'gear', value: 60, gear: { atk: 4 }, desc: '+4 ATK. Forged from still-warm shards.' },
  pearl_shield: { id: 'pearl_shield', name: 'Pearl Shield', icon: '🛡️', kind: 'gear', value: 65, gear: { hp: 12 }, desc: '+12 HP. Smooth, iridescent, surprisingly tough.' },
  leaf_cloak: { id: 'leaf_cloak', name: 'Leaf Cloak', icon: '🧥', kind: 'gear', value: 55, gear: { hp: 6, atk: 2 }, desc: '+6 HP, +2 ATK. Woven meadow fibers.' },
  crystal_amulet: { id: 'crystal_amulet', name: 'Crystal Amulet', icon: '📿', kind: 'gear', value: 110, gear: { hp: 8, atk: 3, spd: 1 }, desc: '+8 HP, +3 ATK, +1 SPD. Hums faintly.' },
  royal_scepter: { id: 'royal_scepter', name: 'Royal Scepter', icon: '🪄', kind: 'gear', value: 220, gear: { hp: 10, atk: 6, spd: 2 }, desc: '+10 HP, +6 ATK, +2 SPD. Fit for a slime monarch.' },
}

// ---------- Crafting ----------
export interface RecipeDef {
  id: string
  result: string
  inputs: Record<string, number>
  seconds: number
  element: ElementId // matching crafter type element crafts 40% faster
}

export const RECIPES: RecipeDef[] = [
  { id: 'r_tonic', result: 'herbal_tonic', inputs: { leaf_fiber: 3, slime_goo: 1 }, seconds: 30, element: 'leaf' },
  { id: 'r_totem', result: 'stone_totem', inputs: { stone_chunk: 3, slime_goo: 1 }, seconds: 35, element: 'rock' },
  { id: 'r_charm', result: 'fire_charm', inputs: { ember_shard: 3, slime_goo: 1 }, seconds: 40, element: 'fire' },
  { id: 'r_ring', result: 'pearl_ring', inputs: { river_pearl: 2, stone_chunk: 1 }, seconds: 50, element: 'aqua' },
  { id: 'r_crystal', result: 'lucky_crystal', inputs: { crystal_dust: 2, slime_goo: 2 }, seconds: 60, element: 'rock' },
  // gear recipes
  { id: 'r_blade', result: 'ember_blade', inputs: { ember_shard: 2, stone_chunk: 2 }, seconds: 45, element: 'fire' },
  { id: 'r_shield', result: 'pearl_shield', inputs: { river_pearl: 2, slime_goo: 2 }, seconds: 45, element: 'aqua' },
  { id: 'r_cloak', result: 'leaf_cloak', inputs: { leaf_fiber: 4, slime_goo: 1 }, seconds: 40, element: 'leaf' },
  { id: 'r_amulet', result: 'crystal_amulet', inputs: { crystal_dust: 2, boss_core: 1 }, seconds: 70, element: 'rock' },
  { id: 'r_scepter', result: 'royal_scepter', inputs: { boss_core: 2, gold_nugget: 3, crystal_dust: 1 }, seconds: 90, element: 'fire' },
]

// ---------- Monsters & zones ----------
export interface LootDrop { item: string; chance: number; qty: number }

export interface MonsterDef {
  id: string
  name: string
  emoji: string
  color: string
  hp: number
  atk: number
  spd: number
  element: ElementId
  defElements: ElementId[]
  gold: number
  xp: number
  loot: LootDrop[]
}

export const MONSTERS: Record<string, MonsterDef> = {
  snail: {
    id: 'snail', name: 'Grumpy Snail', emoji: '🐌', color: '#a5d6a7', hp: 18, atk: 4, spd: 3,
    element: 'leaf', defElements: ['leaf'], gold: 6, xp: 10,
    loot: [
      { item: 'slime_goo', chance: 0.8, qty: 1 },
      { item: 'leaf_fiber', chance: 0.6, qty: 1 },
      { item: 'sun_greens', chance: 0.25, qty: 1 },
    ],
  },
  mushroom: {
    id: 'mushroom', name: 'Wild Shroomling', emoji: '🍄', color: '#ef9a9a', hp: 22, atk: 5, spd: 6,
    element: 'leaf', defElements: ['leaf'], gold: 8, xp: 13,
    loot: [
      { item: 'leaf_fiber', chance: 0.8, qty: 1 },
      { item: 'dew_berry', chance: 0.25, qty: 1 },
      { item: 'slime_goo', chance: 0.5, qty: 1 },
    ],
  },
  wisp: {
    id: 'wisp', name: 'Meadow Wisp', emoji: '✨', color: '#fff59d', hp: 16, atk: 6, spd: 11,
    element: 'neutral', defElements: [], gold: 12, xp: 15,
    loot: [
      { item: 'slime_goo', chance: 0.9, qty: 2 },
      { item: 'goo_jelly', chance: 0.35, qty: 1 },
    ],
  },
  bat: {
    id: 'bat', name: 'Cave Bat', emoji: '🦇', color: '#b39ddb', hp: 24, atk: 7, spd: 12,
    element: 'neutral', defElements: [], gold: 12, xp: 17,
    loot: [
      { item: 'stone_chunk', chance: 0.5, qty: 1 },
      { item: 'slime_goo', chance: 0.6, qty: 1 },
    ],
  },
  crab: {
    id: 'crab', name: 'Rock Crab', emoji: '🦀', color: '#ffab91', hp: 34, atk: 7, spd: 4,
    element: 'rock', defElements: ['rock', 'aqua'], gold: 16, xp: 22,
    loot: [
      { item: 'stone_chunk', chance: 0.85, qty: 1 },
      { item: 'river_pearl', chance: 0.45, qty: 1 },
      { item: 'rock_candy', chance: 0.2, qty: 1 },
    ],
  },
  geode: {
    id: 'geode', name: 'Geode Golem', emoji: '👾', color: '#80cbc4', hp: 42, atk: 8, spd: 3,
    element: 'rock', defElements: ['rock'], gold: 24, xp: 30,
    loot: [
      { item: 'crystal_dust', chance: 0.6, qty: 1 },
      { item: 'stone_chunk', chance: 0.7, qty: 1 },
      { item: 'river_pearl', chance: 0.3, qty: 1 },
    ],
  },
  imp: {
    id: 'imp', name: 'Fire Imp', emoji: '👺', color: '#ff8a65', hp: 30, atk: 10, spd: 10,
    element: 'fire', defElements: ['fire'], gold: 22, xp: 28,
    loot: [
      { item: 'ember_shard', chance: 0.75, qty: 1 },
      { item: 'ember_pepper', chance: 0.3, qty: 1 },
    ],
  },
  beetle: {
    id: 'beetle', name: 'Lava Beetle', emoji: '🪲', color: '#ff7043', hp: 40, atk: 9, spd: 6,
    element: 'fire', defElements: ['fire', 'rock'], gold: 26, xp: 34,
    loot: [
      { item: 'ember_shard', chance: 0.85, qty: 1 },
      { item: 'stone_chunk', chance: 0.5, qty: 1 },
    ],
  },
  cinder: {
    id: 'cinder', name: 'Cinder Wolf', emoji: '🐺', color: '#ef5350', hp: 48, atk: 12, spd: 11,
    element: 'fire', defElements: ['fire'], gold: 40, xp: 48,
    loot: [
      { item: 'ember_shard', chance: 1, qty: 2 },
      { item: 'crystal_dust', chance: 0.35, qty: 1 },
      { item: 'goo_jelly', chance: 0.4, qty: 1 },
    ],
  },
  // Gilded Grotto
  mimic: {
    id: 'mimic', name: 'Coin Mimic', emoji: '🎁', color: '#ffd54f', hp: 45, atk: 12, spd: 8,
    element: 'neutral', defElements: [], gold: 45, xp: 40,
    loot: [
      { item: 'gold_nugget', chance: 0.7, qty: 1 },
      { item: 'goo_jelly', chance: 0.35, qty: 1 },
    ],
  },
  twisp: {
    id: 'twisp', name: 'Treasure Wisp', emoji: '💰', color: '#fff176', hp: 38, atk: 11, spd: 14,
    element: 'neutral', defElements: [], gold: 55, xp: 42,
    loot: [
      { item: 'gold_nugget', chance: 0.85, qty: 1 },
      { item: 'crystal_dust', chance: 0.4, qty: 1 },
    ],
  },
  gilded_golem: {
    id: 'gilded_golem', name: 'Gilded Golem', emoji: '🤖', color: '#ffe082', hp: 65, atk: 13, spd: 5,
    element: 'rock', defElements: ['rock'], gold: 60, xp: 55,
    loot: [
      { item: 'gold_nugget', chance: 1, qty: 2 },
      { item: 'stone_chunk', chance: 0.6, qty: 1 },
      { item: 'river_pearl', chance: 0.35, qty: 1 },
    ],
  },
  // Zone bosses
  boss_shroom: {
    id: 'boss_shroom', name: 'Mama Shroom', emoji: '🍄‍🟫', color: '#ef9a9a', hp: 95, atk: 10, spd: 6,
    element: 'leaf', defElements: ['leaf'], gold: 70, xp: 70,
    loot: [
      { item: 'boss_core', chance: 1, qty: 1 },
      { item: 'leaf_fiber', chance: 1, qty: 3 },
      { item: 'sun_greens', chance: 0.6, qty: 2 },
    ],
  },
  boss_titan: {
    id: 'boss_titan', name: 'Geode Titan', emoji: '🗿', color: '#80cbc4', hp: 140, atk: 14, spd: 4,
    element: 'rock', defElements: ['rock'], gold: 110, xp: 110,
    loot: [
      { item: 'boss_core', chance: 1, qty: 1 },
      { item: 'crystal_dust', chance: 1, qty: 2 },
      { item: 'river_pearl', chance: 0.7, qty: 2 },
    ],
  },
  boss_tyrant: {
    id: 'boss_tyrant', name: 'Magma Tyrant', emoji: '🐲', color: '#ff5722', hp: 190, atk: 18, spd: 9,
    element: 'fire', defElements: ['fire', 'rock'], gold: 180, xp: 170,
    loot: [
      { item: 'boss_core', chance: 1, qty: 2 },
      { item: 'ember_shard', chance: 1, qty: 3 },
      { item: 'crystal_dust', chance: 0.6, qty: 2 },
    ],
  },
  boss_king: {
    id: 'boss_king', name: 'The Hoard King', emoji: '👑', color: '#ffd54f', hp: 240, atk: 21, spd: 12,
    element: 'neutral', defElements: ['rock'], gold: 350, xp: 260,
    loot: [
      { item: 'boss_core', chance: 1, qty: 2 },
      { item: 'gold_nugget', chance: 1, qty: 4 },
      { item: 'golden_egg', chance: 0.4, qty: 1 },
    ],
  },
}

export interface ZoneDef {
  id: string
  name: string
  icon: string
  desc: string
  gradient: string
  unlockCost: number
  encounters: string[][] // possible monster groups
  boss: string[] // boss encounter group
  bossAfterWins: number // zone wins required to challenge the boss
  difficulty: number // expedition difficulty rating
  expeditionMs: number // expedition duration
}

export const ZONES: ZoneDef[] = [
  {
    id: 'meadow', name: 'Sunny Meadow', icon: '🌼', unlockCost: 0,
    desc: 'Gentle hills full of gentle-ish critters. Leafy loot and snacks.',
    gradient: 'linear-gradient(160deg, #aed581, #66bb6a)',
    encounters: [
      ['snail', 'snail'],
      ['mushroom', 'snail'],
      ['wisp', 'mushroom'],
      ['mushroom', 'mushroom', 'snail'],
    ],
    boss: ['boss_shroom', 'mushroom'], bossAfterWins: 3,
    difficulty: 30, expeditionMs: 120_000,
  },
  {
    id: 'cave', name: 'Damp Caverns', icon: '🕳️', unlockCost: 150,
    desc: 'Echoey tunnels hiding pearls, crystals and crabby residents.',
    gradient: 'linear-gradient(160deg, #78909c, #455a64)',
    encounters: [
      ['bat', 'bat'],
      ['crab', 'bat'],
      ['crab', 'crab'],
      ['geode', 'bat', 'bat'],
    ],
    boss: ['boss_titan', 'bat'], bossAfterWins: 3,
    difficulty: 70, expeditionMs: 180_000,
  },
  {
    id: 'ridge', name: 'Ember Ridge', icon: '🌋', unlockCost: 400,
    desc: 'Scorched cliffs. Bring Aqua and Rock slimes... and sunscreen.',
    gradient: 'linear-gradient(160deg, #ff8a65, #bf360c)',
    encounters: [
      ['imp', 'imp'],
      ['beetle', 'imp'],
      ['beetle', 'beetle'],
      ['cinder', 'imp'],
    ],
    boss: ['boss_tyrant', 'imp'], bossAfterWins: 3,
    difficulty: 130, expeditionMs: 240_000,
  },
  {
    id: 'grotto', name: 'Gilded Grotto', icon: '💎', unlockCost: 900,
    desc: 'A glittering vault deep underground. Everything here bites — richly.',
    gradient: 'linear-gradient(160deg, #ffd54f, #8d6e63)',
    encounters: [
      ['mimic', 'twisp'],
      ['twisp', 'twisp'],
      ['gilded_golem', 'mimic'],
      ['gilded_golem', 'twisp', 'mimic'],
    ],
    boss: ['boss_king', 'mimic', 'mimic'], bossAfterWins: 4,
    difficulty: 200, expeditionMs: 300_000,
  },
]

// ---------- Leveling ----------
export function xpForNextLevel(level: number): number {
  return 20 + level * 15
}

export function slimeMaxHp(typeId: string, level: number): number {
  return SLIME_TYPES[typeId].baseHp + 7 * (level - 1)
}

export function slimeAtk(typeId: string, level: number): number {
  return SLIME_TYPES[typeId].baseAtk + 2 * (level - 1)
}

export const SLIME_NAMES = [
  'Blobby', 'Squish', 'Puddle', 'Wobble', 'Gloop', 'Bubbles', 'Mochi', 'Jelly',
  'Dewy', 'Boba', 'Plop', 'Goober', 'Splat', 'Nugget', 'Pudding', 'Drizzle',
  'Bounce', 'Glimmer', 'Soggy', 'Pip', 'Ooze', 'Munch', 'Taffy', 'Blip',
]

export const AFFINITY_TO_EVOLVE = 3
