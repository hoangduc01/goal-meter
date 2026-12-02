import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Action, Meter } from '../types'

const PANE = 'goal-meter'
const TITLE = '🎯 Goal meter'
const meter = atom({ plugin: 'goal-meter', key: 'meter' } as const, { startedAt: 0, goals: [], actions: [] } as Meter, {
  shape: 'meter-1',
})
const tick = atom({ plugin: 'goal-meter', key: 'tick' } as const, 0)

const fmt = (ms: number): string => {
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}p${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}g${String(m % 60).padStart(2, '0')}p`
}

const cut = (t: string, n: number): string => {
  const one = t.replace(/\s+/g, ' ').trim()
  return one.length > n ? one.slice(0, n - 1) + '…' : one
}

const describe = (e: object): string => {
  const f = e as Record<string, unknown>
  for (const k of ['command', 'file_path', 'pattern', 'url', 'query', 'description', 'skill', 'prompt']) {
    const v = f[k]
    if (typeof v === 'string' && v !== '') return cut(v.replace(/^\/home\/user\//, ''), 60)
  }
  return ''
}

const VERB: Record<string, string> = {
  Bash: 'Chạy lệnh',
  Read: 'Đọc file',
  Edit: 'Sửa file',
  Write: 'Viết file',
  Grep: 'Tìm nội dung',
  Glob: 'Tìm file',
  Skill: 'Dùng skill',
  Agent: 'Giao agent',
  WebSearch: 'Tìm web',
}

async function status($: EngineInterface): Promise<void> {
  const m = await read($, meter)
  const now = await $.clock.now()
  const done = m.goals.filter(g => g.isDone).length
  $.ui.status(`🎯 ${done}/${m.goals.length} việc · ${m.actions.length} thao tác · ${fmt(now - (m.startedAt || now))}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, meter, m => (m.startedAt ? m : { ...m, startedAt: now }))
    await $.command.register({ name: 'goal-meter', description: 'Mở bảng Goal meter: việc đã làm và thời gian' })
    void $.ui.open({ id: PANE, title: TITLE })
    $.clock.every(5000, async () => {
      await update($, tick, n => n + 1)
      await status($)
    })
    await status($)
    return next(e)
  })

  on('command.run', { command: 'goal-meter' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Đã mở bảng Goal meter.' }
  })

  on('prompt.submit', async ($, e, next) => {
    if (!e.command && !e.isMeta && e.text.trim() !== '') {
      const now = await $.clock.now()
      await update($, meter, m => ({
        ...m,
        startedAt: m.startedAt || now,
        goals: [...m.goals, { text: cut(e.text, 80), startedAt: now, actions: 0, isDone: false }].slice(-50),
      }))
      await status($)
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, meter, m => ({
      ...m,
      goals: m.goals.map(g => (g.isDone ? g : { ...g, isDone: true, ms: now - g.startedAt })),
    }))
    await status($)
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const now = await $.clock.now()
    const act: Action = { id: e.tool_use_id, tool: e.tool, detail: describe(e), startedAt: now }
    await update($, meter, m => ({
      ...m,
      actions: [...m.actions, act].slice(-500),
      goals: m.goals.map((g, i) => (i === m.goals.length - 1 && !g.isDone ? { ...g, actions: g.actions + 1 } : g)),
    }))
    const ran = await next(e)
    const end = await $.clock.now()
    const isError = ran.deny !== undefined || ran.isError === true
    await update($, meter, m => ({
      ...m,
      actions: m.actions.map(a => (a.id === act.id ? { ...a, ms: end - a.startedAt, isError } : a)),
    }))
    await status($)
    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    await read($, tick)
    const m = await read($, meter)
    const now = await $.clock.now()
    const done = m.goals.filter(g => g.isDone).length
    const failed = m.actions.filter(a => a.isError).length
    const byTool = new Map<string, number>()
    for (const a of m.actions) byTool.set(a.tool, (byTool.get(a.tool) ?? 0) + 1)
    const tools = [...byTool].sort((a, b) => b[1] - a[1]).slice(0, 6)
    const room = Math.max(3, (e.viewport?.rows ?? 30) - 16 - Math.min(m.goals.length, 5))

    return (
      <Box flexDirection="column">
        <Text bold>⏱ {fmt(now - (m.startedAt || now))} · ✅ {done}/{m.goals.length} việc · 🔧 {m.actions.length} thao tác{failed ? ` · ⚠ ${failed} lỗi` : ''}</Text>
        <Text> </Text>
        <Text bold>Việc (yêu cầu của bạn)</Text>
        {m.goals.length === 0 && <Text dimColor>Chưa có việc nào.</Text>}
        {m.goals.slice(-5).map(g => (
          <Text dimColor={g.isDone}>
            {g.isDone ? '✓' : '▶'} {g.text} — {fmt(g.ms ?? now - g.startedAt)}, {g.actions} thao tác
          </Text>
        ))}
        <Text> </Text>
        <Text bold>Theo công cụ</Text>
        {tools.length === 0 && <Text dimColor>—</Text>}
        {tools.map(([t, n]) => (
          <Text>{(VERB[t] ?? t).padEnd(14)} {'█'.repeat(Math.max(1, Math.round((n / m.actions.length) * 20)))} {n}</Text>
        ))}
        <Text> </Text>
        <Text bold>Thao tác gần đây</Text>
        {m.actions.slice(-room).reverse().map(a => (
          <Text dimColor={a.ms !== undefined && !a.isError} color={a.isError ? 'red' : undefined}>
            {a.ms === undefined ? '…' : a.isError ? '✗' : '✓'} {VERB[a.tool] ?? a.tool}{a.detail ? `: ${a.detail}` : ''}{a.ms !== undefined ? ` (${fmt(a.ms)})` : ''}
          </Text>
        ))}
      </Box>
    )
  })
}
