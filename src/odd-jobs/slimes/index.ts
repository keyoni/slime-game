// The slime engine. The game imports everything from here.
//   types     the names and shapes of everything, start here
//   slime     one soft body: how it wobbles and how it is drawn
//   looks shapes inside tops faces    what a slime is made of
//   moves tricks feelings             how it behaves
//   cast jobs                         slimes that are ready to use
//   drawings props bram               things that are not slimes
//   math lines pen fx body            the tools underneath
export * from './types'
export { TAU, bell, clamp, hash, hold, lerp, mix, rnd, sm } from './math'
export { curve, oval, tube } from './lines'
export { Pen, put } from './pen'
export type { PenOptions, ShapeOptions, Sheet } from './pen'
export { CY, DARK } from './body'
export { COLS, MATS } from './looks'
export { SHAPES } from './shapes'
export { INSIDE, slosh } from './inside'
export { TOPS, crown0 } from './tops'
export { FEEL, leap } from './feelings'
export { FX } from './fx'
export { Slime } from './slime'
export { CAST } from './cast'
export { JOBS, Job } from './jobs'
export { DRAW, MID, POT, THING, piece, pot } from './drawings'
export { PROPS } from './props'
export { drawBram, idlePose, walkPose, STRIDE } from './bram'
export type { BramPose } from './bram'
