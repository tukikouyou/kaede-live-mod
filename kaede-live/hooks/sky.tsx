import type { ClientModule } from 'claude-code'

type Props = { columns: number; rows: number; isBeside: boolean }

// Small round stars that come and go at no set beat, in the blank parts of the chat.
// They are drawn here and not in the backdrop: a backdrop that moves is redrawn whole,
// and the app stops one that is slow.
const TICK_MS = 500
const COUNT = 170
// The field the stars are strewn over, from the top right; a smaller window shows part of it.
const FIELD = { columns: 250, rows: 60 }

const hash = (a: number, b: number) => {
  const n = Math.sin(a * 12.9898 + b * 78.233 + 4.14) * 43758.547

  return n - Math.floor(n)
}

const STARS = Array.from({ length: COUNT }, (_, i) => ({
  id: i,
  right: 1 + hash(i, 1) * FIELD.columns,
  top: hash(i, 2) * FIELD.rows,
  // Each star's own clock, in ticks: 5 to 17, so 2.5 to 8.5 seconds a turn.
  span: 5 + Math.floor(hash(i, 3) * 13),
  phase: Math.floor(hash(i, 4) * 400),
  isBold: hash(i, 5) > 0.7,
}))

// Lit or out for the whole of one turn of the star's clock.
const isLit = (star: number, turn: number) => hash(star, turn + 20) > 0.45

const Sky: ClientModule<Props, number> = (props, surface) => {
  const { Box, Text } = surface.elements
  const tick = surface.state ?? 0

  if (surface.state === undefined) {
    surface.every(TICK_MS, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) {
        surface.setState((surface.state ?? 0) + 1)
      }
    })
    surface.setState(0)
  }

  // About where the portrait stands in the window: half its height, at the lower right.
  const height = props.rows + (props.isBeside ? 5 : 9)
  // The upper half alone: the module is not told the window's size, so it cannot
  // place the desk exactly, and a star must never land on it.
  const horizon = Math.min(props.rows * 0.5, props.rows - 16)
  const portrait = { columns: height * 1.2, top: height * 0.4 - 3 }

  return (
    <Box width={props.columns} height={props.rows}>
      {STARS.map(star => {
        const left = props.columns - star.right
        const clock = tick + star.phase
        const turn = Math.floor(clock / star.span)
        const now = isLit(star.id, turn)
        // One tick of half light on the way in and out.
        const isTurning = clock % star.span === 0 && now !== isLit(star.id, turn - 1)
        const isOut = left < 0 || star.top > horizon || !(now || isTurning)
        const isOnPortrait = star.right < portrait.columns && star.top > portrait.top

        if (isOut || isOnPortrait) {
          return null
        }

        const isCovered = surface.beneath.some(
          b =>
            left > b.x - 1.5 &&
            left < b.x + b.columns + 0.5 &&
            star.top > b.y - 1.2 &&
            star.top < b.y + b.rows + 0.2,
        )

        return isCovered ? null : (
          <Box position="absolute" left={left} top={star.top} width={1} height={1}>
            <Text bold={star.isBold} color={isTurning ? '#7d6f92' : '#ffe6f0'}>
              ·
            </Text>
          </Box>
        )
      })}
    </Box>
  )
}

export default Sky
