// Small number helpers. u is usually 0 to 1 through something.

export const TAU = Math.PI * 2

export const RAD = Math.PI / 180

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))

/** Eases from 0 to 1 while x goes from a to b. */
export const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A steady random number, -1..1: the same three numbers always give the same one. */
export const hash = (i: number, j: number, s: number) => {
  let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1
}

/** Smooth noise, -1..1. */
export function noise(x: number, y: number, s = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v)
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), a), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b)
}

/** Like hash, but 0..1. */
export const rnd = (i: number, s = 1) => hash(i, 7, s) * 0.5 + 0.5

/** Up and down again: 0, 1, 0. */
export const bell = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u))

/** Quickly up, stay, then down. */
export const hold = (u: number) => (u <= 0 || u >= 1 ? 0 : sm(0, 0.16, u) * (1 - sm(0.76, 1, u)))

export const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

/** A color t of the way from a to b. Colors are written #rrggbb. */
export const mix = (a: string, b: string, t: number) => {
  const p = hex(a),
    q = hex(b)
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
