import type { ClientModule, ClientPointerEvent } from 'claude-code'

import type { Spot } from '../types'
import { FRAMES, PALETTE } from './sprites'

// The region is part of the pet's whole range: `range` is all of it, in cells, and
// `origin` the column of it where the region starts. The region is as tall as the range.
// `isLively`: breathes, blinks and flicks an ear by itself. Without it nothing runs on a
// clock, and the pet is drawn only when it is touched or a turn starts or ends.
type Props = {
  isLively: boolean
  isWorking: boolean
  spot: Spot
  range: { columns: number; rows: number }
  origin: number
  columns: number
}

type Face = 'idle' | 'twitch' | 'blink'

// A press: where it began, where on the pet that was, and whether it has become a drag.
type Grip = { x: number; y: number; dx: number; dy: number; isDrag: boolean }

type State = {
  face: Face
  isLow: boolean
  dots: number
  isHovered: boolean
  wasWorking: boolean
  line: string
  taps: number
  spot: Spot
  grip: Grip | null
}

// The pet is some 130 boxes, so it is drawn only when it looks different.
const TICK_MS = 250
const SAY_MS = 3200
const WIDTH = 20
const HEIGHT = 11
const DRAG_CELLS = 0.7
// One pixel of the art, in cells: about 3 screen points a side.
const PX = 0.4
const PY = 0.17
const TOP = 2.6
const LEFT = 2
// Covers the hairline between neighbouring pixels.
const LAP = 0.04

const TAPS = ['嗯？怎么啦～', '今天也来看我了呀。', 'えへへ……', '要点歌吗？', '慢慢来，不急的。', '耳朵不可以摸啦！'] as const

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0))

const at = (event: ClientPointerEvent) => event.fine ?? { x: event.x + 0.5, y: event.y + 0.5 }

// A blink and a flick of the ear, a quarter and half a second long, every 7 seconds.
const faceAt = (tick: number): Face => {
  const beat = tick % 28

  return beat === 10 || beat === 25 ? 'blink' : beat === 17 || beat === 18 ? 'twitch' : 'idle'
}

const Pet: ClientModule<Props, State> = (props, surface) => {
  const { Box, Text } = surface.elements
  const state: State = surface.state ?? {
    face: 'idle',
    isLow: false,
    dots: 2,
    isHovered: false,
    wasWorking: props.isWorking,
    line: '',
    taps: 0,
    spot: props.spot,
    grip: null,
  }

  const { range, origin } = props
  const left = clamp(range.columns - WIDTH - state.spot.right - origin, props.columns - WIDTH)
  const top = clamp(range.rows - HEIGHT - state.spot.bottom, range.rows - HEIGHT)

  // Says a line, which goes away by itself. The timer runs that long and no longer.
  const say = (next: State) => {
    surface.setState(next)
    const stop = surface.every(SAY_MS, () => {
      const s = surface.state ?? state
      stop()

      if (s.taps === next.taps && s.line === next.line) {
        surface.setState({ ...s, line: '' })
      }
    })
  }

  if (surface.state === undefined) {
    let tick = 0

    if (props.isLively) {
      surface.every(TICK_MS, () => {
        const s = surface.state ?? state

        if (!surface.isWindowFocused || surface.isMotionReduced) {
          return
        }
        tick += 1
        const isPlain = s.line === '' && !s.isHovered && !s.wasWorking
        const face = isPlain ? faceAt(tick) : 'idle'
        const isLow = tick % 8 > 3
        const dots = 1 + (Math.floor(tick / 3) % 3)

        if (face !== s.face || isLow !== s.isLow || (s.wasWorking && dots !== s.dots)) {
          surface.setState({ ...s, face, isLow, dots })
        }
      })
    }
    surface.setState(state)
  } else if (state.wasWorking !== props.isWorking) {
    const next = { ...state, wasWorking: props.isWorking, line: props.isWorking ? '' : '做好啦～' }

    if (props.isWorking) {
      surface.setState(next)
    } else {
      say(next)
    }
  }

  // Set on each call, so it reads where this drawing stands.
  surface.onPointer(event => {
    const s = surface.state ?? state
    const { x, y } = at(event)
    const isOnPet =
      event.type !== 'leave' &&
      x >= left + LEFT &&
      x <= left + WIDTH - LEFT &&
      y >= top + TOP &&
      y <= top + HEIGHT

    if (event.type === 'down' && isOnPet) {
      surface.setState({ ...s, grip: { x, y, dx: x - left, dy: y - top, isDrag: false } })
    } else if (event.type === 'move' && s.grip !== null) {
      const { grip } = s
      const isDrag = grip.isDrag || Math.hypot(x - grip.x, (y - grip.y) * 2) > DRAG_CELLS

      if (isDrag) {
        const spot = {
          right: range.columns - WIDTH - origin - clamp(x - grip.dx, props.columns - WIDTH),
          bottom: range.rows - HEIGHT - clamp(y - grip.dy, range.rows - HEIGHT),
        }
        surface.setState({ ...s, spot, grip: { ...grip, isDrag } })
      }
    } else if (event.type === 'up' && s.grip !== null) {
      if (s.grip.isDrag) {
        surface.post(s.spot)
      }
      const line = s.grip.isDrag ? '就待在这里吧～' : (TAPS[s.taps % TAPS.length] ?? '')
      say({ ...s, grip: null, line, taps: s.taps + 1 })
    } else if (s.grip === null && isOnPet !== s.isHovered) {
      surface.setState({ ...s, isHovered: isOnPet })
    }
  })

  const isHeld = state.grip?.isDrag === true
  const line = isHeld ? '哇，飞起来了！' : state.line !== '' ? state.line : props.isWorking ? '嗯' + '…'.repeat(state.dots) : ''
  const isHappy = isHeld || state.line !== '' || state.isHovered
  const frame = FRAMES[isHappy ? 'happy' : props.isWorking ? 'work' : state.face]

  return (
    <Box width={props.columns} height={range.rows}>
      <Box position="absolute" left={left} top={top} width={WIDTH} height={HEIGHT}>
      {frame.map(([x, y, width, height, color]) => (
        <Box
          position="absolute"
          left={LEFT + x * PX}
          top={TOP + (state.isLow ? PY : 0) + y * PY}
          width={width * PX + LAP}
          height={height * PY + LAP}
          backgroundColor={PALETTE[color]}
        />
      ))}
      {line === '' ? null : (
        <Box position="absolute" top={0} left={0} width={WIDTH} justifyContent="center">
          <Box backgroundColor="#1d1540" borderStyle="round" borderColor="#f3a5c4" paddingX={1}>
            <Text color="#f6f0f8" wrap="truncate-end">
              {line}
            </Text>
          </Box>
        </Box>
      )}
      </Box>
    </Box>
  )
}

export default Pet
