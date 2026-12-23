import type { ClientModule, ClientPointerEvent } from 'claude-code'

import type { Spot } from '../types'
import { FRAMES, PALETTE } from './sprites'

type Props = { isWorking: boolean; columns: number; rows: number; spot: Spot | null }

// A press: where on the pet it began, and whether it has moved far enough to be a drag.
type Grip = { x: number; y: number; dx: number; dy: number; isDrag: boolean }

type State = {
  tick: number
  isHovered: boolean
  wasWorking: boolean
  line: string
  // The tick the line and the happy face last until.
  until: number
  taps: number
  spot: Spot
  grip: Grip | null
}

const TICK_MS = 500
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

const Pet: ClientModule<Props, State> = (props, surface) => {
  const { Box, Text } = surface.elements
  const state: State = surface.state ?? {
    tick: 0,
    isHovered: false,
    wasWorking: props.isWorking,
    line: '',
    until: 0,
    taps: 0,
    spot: props.spot ?? { right: 0, bottom: 0 },
    grip: null,
  }
  const left = clamp(props.columns - WIDTH - state.spot.right, props.columns - WIDTH)
  const top = clamp(props.rows - HEIGHT - state.spot.bottom, props.rows - HEIGHT)

  if (surface.state === undefined) {
    surface.every(TICK_MS, () => {
      const s = surface.state ?? state

      if (surface.isWindowFocused) {
        surface.setState({ ...s, tick: s.tick + 1 })
      }
    })
    surface.setState(state)
  } else if (state.wasWorking !== props.isWorking) {
    surface.setState({
      ...state,
      wasWorking: props.isWorking,
      line: props.isWorking ? '' : '做好啦～',
      until: props.isWorking ? 0 : state.tick + 8,
    })
  }

  // Set on each call, so it reads this drawing's place and range.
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
          right: clamp(props.columns - WIDTH - (x - grip.dx), props.columns - WIDTH),
          bottom: clamp(props.rows - HEIGHT - (y - grip.dy), props.rows - HEIGHT),
        }
        surface.setState({ ...s, spot, grip: { ...grip, isDrag } })
      }
    } else if (event.type === 'up' && s.grip !== null) {
      if (s.grip.isDrag) {
        surface.post(s.spot)
        surface.setState({ ...s, grip: null, line: '就待在这里吧～', until: s.tick + 5 })
      } else {
        const line = TAPS[s.taps % TAPS.length] ?? ''
        surface.setState({ ...s, grip: null, line, until: s.tick + 7, taps: s.taps + 1 })
      }
    } else if (s.grip === null && isOnPet !== s.isHovered) {
      surface.setState({ ...s, isHovered: isOnPet })
    }
  })

  const { tick } = state
  const isHeld = state.grip?.isDrag === true
  const isTalking = !isHeld && tick < state.until
  const isStill = surface.isMotionReduced
  const beat = tick % 14
  const frame =
    isHeld || isTalking || state.isHovered
      ? FRAMES.happy
      : !isStill && beat === 9
        ? FRAMES.blink
        : props.isWorking
          ? FRAMES.work
          : !isStill && beat === 3
            ? FRAMES.twitch
            : FRAMES.idle
  // A slow breath: one pixel down every other second.
  const sink = !isStill && tick % 4 > 1 ? PY : 0
  const line = isHeld ? '哇，飞起来了！' : isTalking ? state.line : props.isWorking ? '嗯' + '…'.repeat(1 + (isStill ? 1 : (tick >> 1) % 3)) : ''

  return (
    <Box width={props.columns} height={props.rows}>
      <Box position="absolute" left={left} top={top} width={WIDTH} height={HEIGHT}>
      {frame.map(([x, y, width, height, color]) => (
        <Box
          position="absolute"
          left={LEFT + x * PX}
          top={TOP + sink + y * PY}
          width={width * PX + LAP}
          height={height * PY + LAP}
          backgroundColor={PALETTE[color]}
        />
      ))}
      {line === '' ? null : (
        <Box position="absolute" top={0} left={0} width={20} justifyContent="center">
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
