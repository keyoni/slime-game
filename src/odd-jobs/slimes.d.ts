// Loose types for the copied engine (slimes.js). The game's own files are the typed ones.
export type Pt = number[]
export interface PenLike {
  ctx: CanvasRenderingContext2D
  inn: number
  det: number
  shape(P: Pt[], o?: Record<string, unknown>): Pt[]
  stroke(P: Pt[], o?: Record<string, unknown>): void
  ink(P: Pt[], closed: boolean, o: Record<string, unknown>): void
  path(P: Pt[], dx?: number, dy?: number, open?: boolean): void
}
/** A small sheet placed somewhere on the canvas: draw on it as if it sat at 0,0. */
export interface Sheet {
  T(p: Pt): Pt
  shape(P: Pt[], o?: Record<string, unknown>): Pt[]
  poly(P: Pt[], o?: Record<string, unknown>): Pt[]
  line(P: Pt[], o?: Record<string, unknown>): void
}
export interface SlimeSpec { id?: string; name?: string; line?: string; shape: string; mat: string; col: string; [k: string]: unknown }
export class Slime {
  constructor(spec: SlimeSpec, seed?: number)
  sp: SlimeSpec; seed: number; t: number; x: number; y: number; vx: number; vy: number; vz: number
  yaw: number; dir: number | null; s: number; vs: number; H: number; R: number; go: number
  held: { x: number; y: number } | null
  fall: boolean; air: boolean; wow: number; feel: string | null; side: number; noface: boolean; act: unknown
  col: string[]; push: { s: number; x: number; c: number }; riders: Slime[]
  sl: { x: number; y: number; vx: number; vy: number }
  o: { x: number; z: number; b: number; vx: number; vz: number; vb: number }[]
  belly?: (S: Slime, pen: PenLike) => void
  at(h: number, a: number, rf?: number, sx?: number): Pt
  wide(h: number, b: number): number
  poke(dx: number, dy?: number): void
  puff(x: number, y: number, o?: Record<string, unknown>): void
  step(dt: number, roam: ((dx: number, dz: number) => void) | null): void
  draw(pen: PenLike, o?: { inner?: number; detail?: number }): void
  shadow(pen: PenLike): void
}
export const Pen: new (ctx: CanvasRenderingContext2D, o?: Record<string, unknown>) => PenLike
export const TAU: number, CY: number
export function lerp(a: number, b: number, t: number): number
export function clamp(x: number, a: number, b: number): number
export function sm(a: number, b: number, x: number): number
export function hash(i: number, j: number, s: number): number
export function rnd(i: number, s?: number): number
export function bell(u: number): number
export function hold(u: number): number
export function mix(a: string, b: string, t: number): string
export function curve(P: Pt[], closed?: boolean, step?: number): Pt[]
export function oval(x: number, y: number, rx: number, ry?: number, rot?: number, n?: number): Pt[]
export function put(pen: PenLike, x: number, y: number, rot?: number, k?: number, kx?: number): Sheet
export function slosh(S: Slime, p: Pt, f?: number): Pt
export function crown0(S: Slime): Pt
export function leap(S: Slime, up: number): void
export const COLS: Record<string, string[]>
export const TOPS: Record<string, { label: string; draw(S: Slime, pen: PenLike, side: number): void }>
export const FX: Record<string, (f: Record<string, number>, pen: PenLike, S: Slime | null) => void>
export const DRAW: Record<string, (q: Sheet, ...a: never[]) => void> & { coin(q: Sheet): void; star(q: Sheet, t: number): void }
export const THING: Record<string, (q: Sheet, t?: number) => void>
export const CAST: SlimeSpec[]
export const POT: Pt[][], MID: Pt[]
export function piece(pen: PenLike, i: number, x: number, y: number, r: number, col: string, k?: number): void
export function pot(pen: PenLike, x: number, y: number, col: string, gold: number, k?: number, r?: number): void
export const PROPS: Record<'sign' | 'cottage' | 'mushroom' | 'tree', (pen: PenLike, t: number, o: { lean: number; wind: number }) => void> & { tuft(pen: PenLike, x: number, y: number, k?: number): void; stone(pen: PenLike, x: number, y: number, rx: number, ry: number): void }
export function drawBram(pen: PenLike, pose: Record<string, unknown>, yaw: number): void
export function idlePose(t: number): Record<string, unknown>
