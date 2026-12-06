import { expect, test } from 'claude-code/testing'

const BAND = {
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isWorking: false, maxRows: 4, bodyColumns: 80, scroll: { offset: 0, bodyRows: 4 }, view: {} },
}

const SURFACES = ['terminal', 'desktop', 'vscode', 'mobile'] as const

test('the band shows the last prompt and steps back to earlier ones', async ($, on) => {
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('ui.open', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  for (const text of ['set up the database', 'add a login page', 'fix the failing test']) {
    await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
  }
  for (const surface of SURFACES.filter(x => x !== 'desktop')) {
    const ui = await $.ui.mount({ plugin: 'prompt-nav', surface, ...BAND })
    expect(await ui.find({ text: /fix the failing test/ })).toBeDefined()
    expect(await ui.find({ text: /3\/3/ })).toBeDefined()
    await ui.press({ key: 'prev' })
    expect(await ui.find({ text: /add a login page/ })).toBeDefined()
    expect(await ui.find({ text: /2\/3/ })).toBeDefined()
    await ui.press({ key: 'next' })
    await ui.unmount()
  }
})

test('the /prompts pane lists every prompt', async ($, on) => {
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('ui.open', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  for (const text of ['one', 'two']) {
    await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
  }
  const ui = await $.ui.mount({
    plugin: 'prompt-nav', surface: 'desktop', component: 'Pane', requestId: 'prompt-nav',
    props: { title: 'Your prompts' } as never,
  })
  expect(await ui.find({ key: 'p0' })).toBeDefined()
  expect(await ui.find({ key: 'p1' })).toBeDefined()
  await ui.unmount()
})

test('the band always shows the prompt that started the session', async ($, on) => {
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('ui.open', () => ({ value: undefined }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  for (const text of ['migrate billing to gRPC', 'add proto', 'fix the failing test']) {
    await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
  }
  for (const surface of SURFACES.filter(x => x !== 'desktop')) {
    const ui = await $.ui.mount({ plugin: 'prompt-nav', surface, ...BAND })
    expect(await ui.find({ text: /STARTED/ })).toBeDefined()
    expect(await ui.find({ text: /migrate billing to gRPC/ })).toBeDefined()
    await ui.press({ key: 'prev' })
    expect(await ui.find({ text: /migrate billing to gRPC/ })).toBeDefined()
    expect(await ui.find({ text: /add proto/ })).toBeDefined()
    await ui.press({ key: 'next' })
    await ui.unmount()
  }
})

test('on desktop the side panel shows started and latest, and the strip is not drawn', async ($, on) => {
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('ui.open', () => ({ value: undefined }) as never)
  for (const text of ['first thing', 'second thing']) {
    await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
  }
  const pane = await $.ui.mount({
    plugin: 'prompt-nav', surface: 'desktop', component: 'Pane', requestId: 'prompt-nav',
    props: { title: 'Your prompts' } as never,
  })
  expect(await pane.find({ text: /STARTED/ })).toBeDefined()
  expect(await pane.find({ text: /LATEST 2\/2/ })).toBeDefined()
  await pane.unmount()
  const strip = await $.ui.mount({ plugin: 'prompt-nav', surface: 'desktop', ...BAND })
  expect(await strip.find({ text: /STARTED/ })).toBeUndefined()
  await strip.unmount()
})
