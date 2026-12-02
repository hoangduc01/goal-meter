import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'goal-meter', component: 'Pane', requestId: 'goal-meter',
  props: { title: 'Goal meter', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

test('đếm việc và thao tác', async ($, on) => {
  let t = 1000
  on('clock.now', () => ({ value: (t += 1500) }))
  on('clock.every', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'goal-meter' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('tool.call', () => ({ result: {} }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.prompt.submit({ text: 'Sửa lỗi đăng nhập', wait: true, origin: { kind: 'composer' } })
  await $.tool.call({ tool: 'Bash', command: 'npm test' })

  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /Sửa lỗi đăng nhập/ }))?.text).toContain('1 thao tác')
    expect((await ui.find({ type: 'Text', text: /npm test/ }))?.text).toContain('Chạy lệnh')
    await ui.unmount()
  }
})
