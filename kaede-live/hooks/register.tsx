import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import type { Spot } from '../types'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// The palette of her own site: night sky, sakura pink, wisteria.
const { theme, problems } = makeColors({
  label: 'Kaede Live',
  only: 'dark',
  roles: { accent: '#f3a5c4', danger: '#ff7d9b', success: '#5be3a6', warning: '#ffd27a', pro: '#c3a6ee' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120d27',
        'surface-1': '#181233',
        'surface-2': '#1d163b',
        'surface-3': '#231b44',
        'text-primary': '#f6f0f8',
        'text-secondary': '#e3d9ee',
        'text-muted': '#b3a9c9',
      },
    },
  },
})

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'live-room', glass: { blur: 14, tint: '#161130', opacity: 0.74 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    UserMessage: {
      color: '#fff0f6',
      backgroundColor: '#4a2a55',
      borderColor: '#f3a5c4',
      radius: [16, 16, 4, 16],
      paddingX: 16,
      paddingY: 10,
    },
    AssistantMessage: {
      color: '#f6f0f8',
      backgroundColor: '#1b1438f0',
      borderColor: '#f3a5c455',
      radius: 12,
      paddingX: 18,
      paddingY: 12,
    },
    ToolUse: { color: '#e3d9ee', backgroundColor: '#1b1438f0', radius: 8, paddingX: 10 },
  },
}

// The pet's own size in monospaced cells; pet.tsx draws to the same.
const PET = { columns: 20, rows: 11 }
// Rows of the prompt itself, which the range beside it takes in too.
const PROMPT_ROWS = 3

const spot = atom({ plugin: 'kaede-live', key: 'spot' } as const, null)

const isSpot = (data: unknown): data is Spot =>
  typeof data === 'object' &&
  data !== null &&
  Number.isFinite((data as Spot).right) &&
  Number.isFinite((data as Spot).bottom)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(BASE)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    // Still on purpose: sky.tsx draws what moves.
    return <Svg source={SCENE} alt="千尋かえで在月夜的直播间里" />
  })

  // The pet says where it was dropped, so it is still there after a redraw.
  on('ui.message', async ($, e, next) => {
    if (e.element === 'pet' && isSpot(e.data)) {
      const { right, bottom } = e.data
      await update($, spot, () => ({ right, bottom }))
    }

    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const { floatColumns, floatRows, isWorking, maxColumns } = e.props

    if (e.surface !== 'desktop' || floatColumns < PET.columns || floatRows < PET.rows) {
      return next(e)
    }

    const { Box, Client } = $.ui.resolve(e)
    // Beside the message box where the gutter has room, else above it.
    const isBeside = maxColumns >= PET.columns
    const columns = Math.floor(floatColumns)
    const rows = Math.floor(floatRows) + (isBeside ? PROMPT_ROWS : 0)
    // The region is the pet's whole range: its blank parts let the pointer through.
    const range = (
      <Box width={columns} height={rows}>
      <Box position="absolute" left={0} top={0}>
        <Client key="sky" module="./sky.tsx" props={{ columns, rows, isBeside }} width={columns} height={rows} />
      </Box>
      <Box position="absolute" left={0} top={0}>
      <Client
        key="pet"
        module="./pet.tsx"
        props={{ isWorking, columns, rows, spot: await read($, spot) }}
        width={columns}
        height={rows}
      />
      </Box>
      </Box>
    )

    return (
      <Box width={0} height={1}>
        {isBeside ? (
          <Box position="absolute" left={maxColumns - columns} bottom={0}>
            {range}
          </Box>
        ) : (
          <Box position="absolute" anchor="above" left={maxColumns - columns}>
            {range}
          </Box>
        )}
      </Box>
    )
  })
}
