// What a slime is made of: its colors, and how its material looks and wobbles.
import type { MatName, ColorName, Palette, Mat } from './types'

export const COLS: Record<ColorName, Palette> = {
  berry: ['#e0668f', '#ab3f78', '#ffa3ac'],
  custard: ['#f8d98c', '#dfa757', '#fff0bd'],
  swamp: ['#94b54c', '#5d8142', '#d3e07c'],
  amethyst: ['#a98bdb', '#6f55ab', '#dcc3f7'],
  soda: ['#97d8d8', '#5aa8ba', '#dcf7ec'],
  ink: ['#4a6fb3', '#2f4a88', '#8db4e2'],
  tomato: ['#e4644a', '#ab3d41', '#ff9f74'],
  orange: ['#f0a04a', '#c96d36', '#ffd184'],
  mint: ['#86cfa6', '#4d9a88', '#c8f4c6'],
  glass: ['#b4e0de', '#74b5c4', '#e6faf0'],
  moss: ['#86a24f', '#577340', '#bccd6c'],
  coal: ['#f08a3c', '#cf4f34', '#ffd45e'],
  night: ['#41437f', '#27285a', '#7b78c8'],
  tar: ['#463f54', '#28223a', '#8a80b4'],
  honey: ['#f4b233', '#cb7a22', '#ffe070'],
  cream: ['#f7e3bb', '#d9a67c', '#fff6d8'],
  rose: ['#f2a9a0', '#c96f80', '#ffd8c4'],
  pearl: ['#e4dfec', '#aba0c6', '#ffffff'],
}

// body: how solid, tint: how much the insides are covered, k: springiness, c: how fast it calms, soft: how hard it splats
export const MATS: Record<MatName, Mat> = {
  jelly: { body: 0.93, tint: 0.42, cut: 0.36, glow: 0.42, far: 1, shine: 1, k: 3300, c: 3.2, soft: 1.15 },
  clear: { body: 0.72, tint: 0.2, cut: 0.24, glow: 0.45, far: 1, shine: 2, k: 4200, c: 4.5, soft: 0.8, deepA: 0.75 },
  goo: { body: 1, tint: 0.62, cut: 0.42, glow: 0.3, shine: 2, k: 1500, c: 5, soft: 1.35 },
  pudding: { body: 1, tint: 1, cut: 0.34, glow: 0, shine: 1, k: 2300, c: 1.9, soft: 0.8 },
  dough: { body: 1, tint: 1, cut: 0.36, glow: 0, k: 1700, c: 8, soft: 1.1 },
  foam: { body: 1, tint: 1, cut: 0.3, glow: 0.36, k: 5200, c: 4, soft: 0.9 },
  stone: { body: 1, tint: 1, cut: 0.3, glow: 0, k: 7000, c: 12, soft: 0.35 },
  metal: { body: 1, tint: 1, cut: 0.42, glow: 0.4, glowA: 0.9, shine: 2, hl: '#e8e2ff', k: 3600, c: 6, soft: 1 },
}
