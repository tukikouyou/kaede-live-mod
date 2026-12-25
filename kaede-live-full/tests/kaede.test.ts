import { expect, test } from 'claude-code/testing'

const BESIDE = {
  plugin: 'kaede-live-full',
  component: 'BesidePrompt',
  surface: 'desktop',
  requestId: 'beside',
} as const

const props = { maxColumns: 30, floatRows: 30, floatColumns: 120, isWorking: false, view: {} } as const

test('the look is set at session start and is accepted', async ($, on) => {
  let sent: unknown
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', (_, e) => {
    sent = e

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(JSON.stringify(sent)).toContain('live-room')
  expect(JSON.stringify(sent)).toContain('AssistantMessage')
})

test('the scene draws on desktop', async $ => {
  const ui = await $.ui.mount({
    plugin: 'kaede-live-full',
    component: 'Backdrop',
    surface: 'desktop',
    requestId: 'backdrop',
    props: { scene: 'live-room', plugin: 'kaede-live-full' },
  } as never)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  expect(await ui.find({ type: 'Shader' } as never)).toBeDefined()
  await ui.unmount()
})

const REGION = { columns: 120, rows: 33, in: 'pet' } as const

const wordsOf = async (ui: { findAll: (q: never) => Promise<readonly { text: string }[]> }) =>
  (await ui.findAll({ type: 'Text', in: 'pet' } as never)).map(t => t.text).join('|')

test('the pet draws in a wide and a narrow window, and answers a tap', async $ => {
  for (const maxColumns of [30, 0]) {
    const ui = await $.ui.mount({ ...BESIDE, props: { ...props, maxColumns } })
    const y = maxColumns === 30 ? 28 : 25
    await ui.resize(REGION)
    await ui.pointer({ type: 'down', x: 110, y, button: 'left', in: 'pet' })
    await ui.pointer({ type: 'up', x: 110, y, button: 'left', in: 'pet' })
    expect(await wordsOf(ui as never)).toContain('怎么啦')
    // What it said goes away by itself.
    await ui.advance(5000)
    expect(await wordsOf(ui as never)).toBe('')
    await ui.unmount()
  }
})

test('a drag follows the pointer at once, and the pet stays where it is dropped', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props })
  const placeOf = async () => {
    const boxes = await ui.findAll({ type: 'Box', in: 'pet' })
    const at = boxes.map(b => (b as unknown as { props: { left?: number; top?: number; width?: number } }).props)
    const pet = at.find(b => b?.width === 20 && b.left !== undefined && b.left > 0)

    return [pet?.left, pet?.top]
  }
  await ui.resize(REGION)
  expect(await placeOf()).toEqual([100, 22])
  await ui.pointer({ type: 'down', x: 110, y: 28, button: 'left', in: 'pet' })

  for (const x of [100, 80, 60, 40]) {
    await ui.pointer({ type: 'move', x, y: 18, button: 'left', in: 'pet' })
    expect(await placeOf()).toEqual([x - 10, 12])
  }
  expect(await wordsOf(ui as never)).toContain('飞起来')
  await ui.pointer({ type: 'up', x: 40, y: 18, button: 'left', in: 'pet' })
  await ui.unmount()

  const again = await $.ui.mount({ ...BESIDE, props })
  await again.resize(REGION)
  await again.pointer({ type: 'down', x: 40, y: 18, button: 'left', in: 'pet' })
  await again.pointer({ type: 'up', x: 40, y: 18, button: 'left', in: 'pet' })
  expect(await wordsOf(again as never)).toContain('怎么啦')
  await again.unmount()
})

test('while a turn runs the pet thinks, and can be dragged within its gutter', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props: { ...props, maxColumns: 50, isWorking: true } })
  await ui.resize({ columns: 49, rows: 33, in: 'pet' })
  expect(await wordsOf(ui as never)).toContain('嗯')
  await ui.pointer({ type: 'down', x: 39, y: 28, button: 'left', in: 'pet' })
  await ui.pointer({ type: 'move', x: 20, y: 18, button: 'left', in: 'pet' })
  expect(await wordsOf(ui as never)).toContain('飞起来')
  await ui.pointer({ type: 'up', x: 20, y: 18, button: 'left', in: 'pet' })
  await ui.unmount()

  // Back over the whole range, the pet has not moved.
  const idle = await $.ui.mount({ ...BESIDE, props: { ...props, maxColumns: 50 } })
  await idle.resize(REGION)
  await idle.pointer({ type: 'down', x: 71 + 20, y: 18, button: 'left', in: 'pet' })
  await idle.pointer({ type: 'up', x: 71 + 20, y: 18, button: 'left', in: 'pet' })
  expect(await wordsOf(idle as never)).toContain('怎么啦')
  await idle.unmount()
})

test('the pet breathes and blinks by itself', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props })
  await ui.resize(REGION)
  const seen = new Set<string>()

  for (let i = 0; i < 30; i++) {
    await ui.advance(250)
    seen.add(JSON.stringify(await ui.findAll({ type: 'Box', in: 'pet' })))
  }
  expect(seen.size).toBeGreaterThan(3)
  await ui.unmount()
})
