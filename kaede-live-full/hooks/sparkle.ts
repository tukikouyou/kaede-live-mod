import { abs, atan, cos, floor, fract, max, min, picture, px, shader, shapes, sin, size, smoothstep, time, vec2, vec4 } from 'claude-code/shader'

// Round stars that come and go at no set beat, played over the still scene.
const COUNT = 90

const hash = (a: number, b: number) => fract(sin(a * 12.9898 + b * 78.233 + 4.14) * 43758.547)

// Lit or out for the whole of one turn of the star's own clock.
const isLit = (star: number, turn: number) => (hash(star, turn + 20) > 0.45 ? 1 : 0)

const nothing = picture(() => vec4(0, 0, 0, 0))

const stars = shapes(
  { count: COUNT, cover: 0.05, draw: 'points', blend: 'over' },
  star => {
    const x = hash(star, 1) * size.x
    const down = hash(star, 2) * size.y * 0.78

    // Where scene.ts seats the portrait: 28.5% by 50% of the window, at its lower right.
    const unit = min((size.x * 0.285) / 1306, (size.y * 0.5) / 1330)
    const left = size.x * 0.995 - 1306 * unit
    const top = size.y * 0.94 - 1330 * unit
    const mx = x - (left + 653 * unit)
    const my = down - (top + 560 * unit)
    const isMoon = mx * mx + my * my < 520 * unit * (520 * unit)
    const isHair = x > left - 10 && down > top + 640 * unit
    const isDesk = down > top + 1140 * unit

    // Each star keeps its own clock of 2.5 to 8 seconds and fades over about one.
    const span = 2.5 + 5.5 * hash(star, 3)
    const clock = time / span + hash(star, 4) * 50
    const turn = floor(clock)
    const fade = smoothstep(0, 1 / span, fract(clock))
    const before = isLit(star, turn - 1)
    const light = before + (isLit(star, turn) - before) * fade

    const radius = 0.8 + 1.3 * hash(star, 5) * hash(star, 6)
    const across = (radius * 2 + 1) / max(px, 0.01)

    return {
      at: vec2((x / size.x) * 2 - 1, 1 - (down / size.y) * 2),
      size: min(max(across, 1), 64),
      a: light,
      b: radius,
      hide: isMoon || isHair || isDesk || light < 0.01,
    }
  },
  spot => {
    const cx = spot.coord.x - 0.5
    const cy = spot.coord.y - 0.5
    const reach = (spot.b.x * 2 + 1) * (cx * cx + cy * cy) ** 0.5
    const alpha = spot.a.x * 0.85 * (1 - smoothstep(spot.b.x - 0.4, spot.b.x + 0.5, reach))

    return vec4(alpha, alpha * 0.93, alpha * 0.96, alpha)
  },
)

// Sakura petals, and one maple leaf in every four, drifting down and to the left.
const falling = shapes(
  { count: 14, cover: 0.1, draw: 'points', blend: 'over' },
  leaf => {
    const span = 22 + 16 * hash(leaf, 31)
    const run = time / span + hash(leaf, 32) * 20
    const lap = floor(run)
    const way = fract(run)
    const sway = sin(time * (0.4 + 0.3 * hash(leaf, 33)) + leaf) * 0.02
    const x = hash(leaf, 40 + (lap - floor(lap / 50) * 50)) * 1.2 - way * 0.15 + sway
    const turn = time * (0.25 + 0.35 * hash(leaf, 34)) + leaf * 2.1
    const isMaple = leaf % 4 < 0.5 ? 1 : 0
    const radius = (isMaple > 0.5 ? 11 : 7) + 4 * hash(leaf, 35)
    const light = 0.75 * smoothstep(0, 0.12, way) * (1 - smoothstep(0.85, 1, way))

    return {
      at: vec2(x * 2 - 1, 1.1 - way * 2.1),
      size: min(max((radius * 2) / max(px, 0.01), 1), 64),
      a: vec4(cos(turn), sin(turn), isMaple, light),
      b: hash(leaf, 36),
    }
  },
  spot => {
    const cx = spot.coord.x * 2 - 1
    const cy = spot.coord.y * 2 - 1
    const x = cx * spot.a.x - cy * spot.a.y
    const y = cx * spot.a.y + cy * spot.a.x
    const isMaple = spot.a.z > 0.5
    const reach = (x * x + y * y) ** 0.5
    // A petal is a pinched oval; a leaf is five points round a center, with a stalk.
    const petal = 0.46 * (1 - y * y) * (1 - 0.3 * y) - abs(x)
    const points = 0.44 + 0.5 * (1 - abs(sin(atan(y, x + 0.0001) * 2.5 - 3.927))) - reach
    const stalk = y < 0 && y > -0.95 ? 0.11 - abs(x) : -1
    const edge = isMaple ? max(points, stalk) : petal
    const alpha = smoothstep(0, 0.12, edge) * spot.a.w
    const isLilac = spot.b.x > 0.6

    return isMaple
      ? vec4(alpha * 0.91, alpha * 0.44, alpha * 0.35, alpha)
      : vec4(alpha * (isLilac ? 0.76 : 0.96), alpha * (isLilac ? 0.65 : 0.7), alpha * (isLilac ? 0.93 : 0.8), alpha)
  },
)

export default shader({ fps: 60, passes: [nothing, stars, falling] })
