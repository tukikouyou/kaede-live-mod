import { expect, test } from 'claude-code/testing'

const BESIDE = {
  plugin: 'kaede-live',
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
    plugin: 'kaede-live',
    component: 'Backdrop',
    surface: 'desktop',
    requestId: 'backdrop',
    props: { scene: 'live-room', plugin: 'kaede-live' },
  } as never)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test('the pet draws in a wide and a narrow window, and answers a tap', async $ => {
  for (const maxColumns of [30, 0]) {
    const ui = await $.ui.mount({ ...BESIDE, props: { ...props, maxColumns } })
    await ui.resize({ columns: 120, rows: 33, in: 'pet' })
    const y = maxColumns === 30 ? 28 : 25
    await ui.pointer({ type: 'down', x: 110, y, button: 'left', in: 'pet' })
    await ui.pointer({ type: 'up', x: 110, y, button: 'left', in: 'pet' })
    const texts = await ui.findAll({ type: 'Text', in: 'pet' })
    expect(texts.map(t => t.text).join('|')).toContain('怎么啦')
    await ui.unmount()
  }
})

test('the pet thinks while a turn runs and keeps drawing over time', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props: { ...props, isWorking: true } })
  await ui.resize({ columns: 120, rows: 33, in: 'pet' })

  for (let i = 0; i < 20; i++) {
    await ui.advance(500)
    const texts = await ui.findAll({ type: 'Text', in: 'pet' })
    expect(texts.map(t => t.text).join('|')).toContain('嗯…')
  }
  await ui.unmount()
})

test('the pet can be dragged, and stays where it is dropped', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props })
  await ui.resize({ columns: 120, rows: 33, in: 'pet' })
  await ui.pointer({ type: 'down', x: 110, y: 28, button: 'left', in: 'pet' })
  await ui.pointer({ type: 'move', x: 60, y: 15, button: 'left', in: 'pet' })
  const held = await ui.findAll({ type: 'Text', in: 'pet' })
  expect(held.map(t => t.text).join('|')).toContain('飞起来')
  await ui.pointer({ type: 'up', x: 60, y: 15, button: 'left', in: 'pet' })
  await ui.unmount()

  // A new drawing starts from the kept place: a press there lands on the pet.
  const again = await $.ui.mount({ ...BESIDE, props })
  await again.resize({ columns: 120, rows: 33, in: 'pet' })
  await again.pointer({ type: 'down', x: 60, y: 15, button: 'left', in: 'pet' })
  await again.pointer({ type: 'up', x: 60, y: 15, button: 'left', in: 'pet' })
  const texts = await again.findAll({ type: 'Text', in: 'pet' })
  expect(texts.map(t => t.text).join('|')).toContain('怎么啦')
  await again.unmount()
})

test('stars come and go, and keep off the text', async $ => {
  const ui = await $.ui.mount({ ...BESIDE, props })
  await ui.resize({ columns: 120, rows: 33, in: 'sky' })
  const count = async () => (await ui.findAll({ type: 'Text', in: 'sky' })).length
  const seen = new Set<number>()

  for (let i = 0; i < 40; i++) {
    await ui.advance(500)
    seen.add(await count())
  }
  expect(seen.size).toBeGreaterThan(4)
  expect(Math.min(...seen)).toBeGreaterThan(5)
  await ui.setBeneath([{ x: 0, y: 0, columns: 120, rows: 33, kind: 'conversation' }], { in: 'sky' })
  expect(await count()).toBe(0)
  await ui.unmount()
})
