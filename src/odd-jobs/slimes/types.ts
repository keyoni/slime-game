// The words the slime engine is written in. A slime is a SlimeSpec: one choice from each list of names below.
// To add a part, add its name here; TypeScript then points at the list that still needs it.
import type { BodyName } from './blender'
import type { Pen } from './pen'
import type { Slime } from './slime'

/** A point: x, y, and often a third number. On an outline, 1 makes it a corner; on a body, it is how much it faces you. */
export interface Pt extends Array<number> {
  /** On a tube: how far along it is, 0 to 1. */
  t?: number
  /** On Bram: how much it faces you, -1 to 1. */
  v?: number
  /** On Bram: the middle of the patch it is the edge of. */
  m?: Pt
}
/** One lump of a body: x, y, half width, half height, and how far it reaches for the lumps near it. */
export type Lump = number[]

// ---- the names ---------------------------------------------------------------------------------
export type ShapeName =
  | 'gumdrop'
  | 'flan'
  | 'tall'
  | 'egg'
  | 'cube'
  | 'mound'
  | 'ball'
  | 'puddle'
  | 'foam'
  | 'spikes'
  | 'twin'
  | 'rock'
  | 'cup'
export type MatName = 'jelly' | 'clear' | 'goo' | 'pudding' | 'dough' | 'foam' | 'stone' | 'metal'
export type ColorName =
  | 'berry'
  | 'custard'
  | 'swamp'
  | 'amethyst'
  | 'soda'
  | 'ink'
  | 'tomato'
  | 'orange'
  | 'mint'
  | 'glass'
  | 'moss'
  | 'coal'
  | 'night'
  | 'tar'
  | 'honey'
  | 'cream'
  | 'rose'
  | 'pearl'
  | 'candle'
export type InsideName =
  'none' | 'bubbles' | 'fruit' | 'fish' | 'bones' | 'pockets' | 'babies' | 'stars' | 'bee' | 'eggs'
export type TopName =
  'none' | 'caramel' | 'frog' | 'crystals' | 'crown' | 'sprout' | 'mushrooms' | 'cherry' | 'sword' | 'wick'
export type MoveName = 'hop' | 'bounce' | 'plop' | 'ooze' | 'glide' | 'tick' | 'jitter' | 'float'
export type TrickName =
  | 'melt'
  | 'stretch'
  | 'spin'
  | 'burp'
  | 'toss'
  | 'baby'
  | 'grow'
  | 'bristle'
  | 'pop'
  | 'twinkle'
  | 'frog'
  | 'flare'
  | 'split'
  | 'hide'
  | 'wink'
  | 'tumble'
export type FeelName = 'happy' | 'sad' | 'angry' | 'scared' | 'curious' | 'sleepy' | 'proud' | 'shy'
export type EyeName =
  | 'none'
  | 'happy'
  | 'closed'
  | 'bean'
  | 'shiny'
  | 'odd'
  | 'one'
  | 'slit'
  | 'lidded'
  | 'cross'
  | 'wide'
  | 'many'
  | 'stalk'
  | 'skull'
export type MouthName =
  | 'none'
  | 'smile'
  | 'tiny'
  | 'flat'
  | 'frown'
  | 'cat'
  | 'smirk'
  | 'grin'
  | 'tooth'
  | 'fangs'
  | 'gape'
  | 'drool'
  | 'teeth'
export type FleckName = 'dust' | 'bubble' | 'drop' | 'flame' | 'steam' | 'water'

// ---- a slime, written down -----------------------------------------------------------------------
/** Where a face sits: h height share, gap between the eyes, es eye size, mv mouth below the eyes, mw mouth width, a angle. */
export interface FaceSpec {
  h: number
  gap: number
  es: number
  mv: number
  mw: number
  a?: number
  rf?: number
}
export interface SlimeSpec {
  id?: string
  name?: string
  line?: string
  /** Its own model in the Blender file. Without one it gets the plain body for its shape. */
  body?: BodyName
  shape: ShapeName
  mat: MatName
  /** Only to wear something else than its model does. */
  col?: ColorName
  inside: InsideName
  top: TopName
  eyes: EyeName
  mouth: MouthName
  move: MoveName
  trick: TrickName
  feel?: FeelName
  /** Height and half width, when the model's own do not suit. */
  H?: number
  R?: number
  /** How much bigger than usual. */
  size?: number
  /** How much stiffer than its material. */
  firm?: number
  face?: Partial<FaceSpec>
  blush?: 1
  trickOnPoke?: 1
  gem?: ColorName
  /** For two in one: the other half's color and face. */
  col2?: ColorName
  other?: { eyes: EyeName; mouth: MouthName }
  riders?: SlimeSpec[]
}

// ---- the parts ---------------------------------------------------------------------------------
/** Main color, shade, and the light that gathers inside. */
export type Palette = string[]
/** How a material looks. Comes from Blender. body: how solid, tint: how much the insides are covered, cut: how deep the shade goes. */
export interface Look {
  body: number
  tint: number
  cut: number
  glow: number
  far: number
  /** 0 for none, 1 a little, 2 a lot, and its color. */
  shine: number
  hl: string
  deepA: number
  glowA: number
}
/** And how it wobbles. k: springiness, c: how fast it calms, soft: how hard it splats. */
export interface Mat extends Look {
  k: number
  c: number
  soft: number
}
type Paint = (S: Slime, pen: Pen) => void
export interface Shape {
  label: string
  /** Square when seen from above. */
  sq?: 1
  /** The widest it may bulge. */
  cap?: number
  /** Keeps its points: how many times to smooth the outline. */
  sharp?: number
  /** The whole outline at once, or the lumps that melt into one, or lumps on top of the usual ones. */
  hull?(S: Slime): Pt[]
  lumps?(S: Slime, E: Lump[]): void
  more?(S: Slime, E: Lump[]): void
  behind?: Paint
  clip?: Paint
  skin?: Paint
  lines?: Paint
  front?: Paint
  after?: Paint
}
export interface Inside {
  label: string
  draw?: Paint
  /** Above the color, so it looks close to the surface. */
  over?: Paint
  /** Outside the body altogether. */
  out?: Paint
}
export interface Top {
  label: string
  /** Called twice: side -1 is behind the body, 1 is in front. */
  draw(S: Slime, pen: Pen, side: number): void
  skin?: Paint
}
/** Told how much ground is covered, left to right and near to far. */
export type Roam = (dx: number, dz: number) => void
export interface Move {
  (S: Slime, dt: number, roam: Roam | null): void
  label: string
  /** Seconds for one go. */
  T?: number
  up?: number
}
/** u is 0 to 1 through the trick, d is how many seconds it takes. */
export interface Trick {
  label: string
  d: number
  /** Stays where it is while doing it. */
  still?: 1
  mouth?: MouthName
  start?(S: Slime): void
  run(S: Slime, u: number, dt: number): void
}
/** s taller(+) or flatter(-), x lean, c how much the tip curls over, tilt, b bulge at a height (0 bottom, 1 top). */
export interface Pose {
  s: number
  x: number
  c: number
  tilt: number
  b: ((h: number) => number) | null
}
/** T seconds for one loop, q is where in the loop. */
export interface Feel {
  label: string
  T: number
  pace: number
  lift: number
  walk: { s: number; x?: number; c?: number; b?: 1 }
  run(S: Slime, q: number, p: Pose): void
}
/** A small thing that flies off: t seconds old out of d, r big, g pulled down. */
export interface Fleck {
  x: number
  y: number
  vx: number
  vy: number
  t: number
  d: number
  r: number
  g?: number
  kind: FleckName
}
