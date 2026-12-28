import test from 'node:test'
import assert from 'node:assert/strict'
import { picker } from './native-fixture.mjs'

for (const [platform, uts] of [['app', 'app-android'], ['app', 'app-ios'], ['app-harmony', 'app-harmony'], ['mp-weixin', 'mp-weixin'], ['mp-alipay', 'mp-alipay']]) {
  test(`${uts}: mounts/unmounts without unsupported global window APIs`, async () => {
    const p = picker({}, platform, uts)
    p.unmount(); await p.tick(1000)
    assert.deepEqual(p.errors, [])
    assert.deepEqual(p.warnings, [])
    assert.equal(p.hookCount, 1)
    assert.equal(p.pending(), 0)
  })
}

test('Android chooses range density before opening and never measures during or after entry', async () => {
  const p = picker({ range: true, rangeStartLabel: '入住', rangeEndLabel: '离店' })
  try {
    p.open()
    assert.equal(p.read().compact, 0)
    assert.match(p.read().popup, /height: 85%/)
    await p.tick(0)
    assert.equal(p.read().active, true)
    assert.equal(p.read().animating, true)
    await p.tick(249)
    assert.equal(p.read().animating, true)
    await p.tick(1)
    assert.equal(p.read().animating, false)
    assert.equal(p.read().compact, 0)
    assert.equal(p.reads, 0)
    await p.tick(300)
    assert.equal(p.reads, 0)
    assert.equal(p.pending(), 0)

    // 800px for two stacked months with labels, plus 44px header.
    p.resize(375, 1000)
    assert.equal(p.read().compact, 2)
    p.resize(375, 1000, 20)
    assert.equal(p.read().compact, 0)
    p.resize(760, 600)
    assert.equal(p.read().wide, true)
    assert.equal(p.read().compact, 2)
    await p.tick(300)
    assert.equal(p.reads, 0)
    assert.deepEqual(p.events, [['popupopened']])
    assert.deepEqual(p.errors, [])
  } finally { p.unmount() }
})

test('sheet recalculates available space on range, footer and day layout changes', async () => {
  const p = picker()
  try {
    p.open(); await p.tick(300)
    assert.equal(p.reads, 0)
    assert.doesNotMatch(p.read().popup, /(?:^|;)\s*height\s*:/)
    p.resize(375, 840)
    p.props.range = true; await p.tick()
    assert.match(p.read().popup, /height: 85%/)
    assert.equal(p.read().compact, 1)
    p.props.confirm = true; await p.tick()
    assert.equal(p.read().compact, 0)
    p.props.confirm = false
    p.props.dayExtras = [{ date: '2027-01-01', top: '假' }]; await p.tick()
    assert.equal(p.read().compact, 0)
    p.resize(592, 600)
    assert.equal(p.read().wide, true)
    assert.equal(p.read().compact, 2)
    p.resize(591, 600)
    assert.equal(p.read().wide, false)
    p.props.range = false; await p.tick(300)
    assert.doesNotMatch(p.read().popup, /(?:^|;)\s*height\s*:/)
    assert.equal(p.reads, 0)
    assert.deepEqual(p.errors, [])
  } finally { p.unmount() }
})

test('closed/closing/unmounted resize cannot restart work', async () => {
  const p = picker({ range: true })
  p.resize(800, 600); await p.tick(40)
  assert.equal(p.windowReads, 0)
  p.open(); await p.tick(300)
  p.close()
  const reads = p.windowReads
  p.resize(320, 500)
  assert.equal(p.windowReads, reads)
  await p.tick(300)
  assert.equal(p.pending(), 0)
  p.open(); await p.tick(40)
  p.unmount()
  const beforeResize = p.windowReads
  p.resize(1000, 900)
  await p.tick(1000)
  assert.equal(p.windowReads, beforeResize)
  assert.equal(p.pending(), 0)
  assert.deepEqual(p.errors, [])
})

test('Web measures only the dropdown and ignores pending results after returning to a sheet', async () => {
  const p = picker({ range: true }, 'h5', 'h5')
  try {
    p.open(); await p.tick(300)
    assert.equal(p.observing, false)
    assert.equal(p.reads, 0)
    p.rectangle.width = 558
    p.resize(900, 900); await p.tick(100)
    assert.equal(p.observing, true)
    assert.equal(p.read().height, 600)
    assert.equal(p.read().chrome, 65)
    assert.match(p.read().scroll, /height: 455.00px/)
    p.rectangle.height = 300
    p.notifyContentResize(); await p.tick(100)
    assert.match(p.read().scroll, /height: 300.00px/)

    let finish
    p.contentRef.value = { getBoundingClientRectAsync: () => new Promise(resolve => { finish = resolve }) }
    await p.tick(50)
    p.resize(700, 900); await p.tick()
    assert.equal(p.observing, false)
    const reads = p.reads
    finish({ width: 350, height: 999 }); await p.tick(300)
    assert.equal(p.read().height, 0)
    assert.equal(p.read().scroll, '')
    assert.equal(p.reads, reads)
    assert.equal(p.pending(), 0)
    assert.deepEqual(p.errors, [])
  } finally { p.unmount() }
})

test('Web dropdown shows a text title without requiring confirm or a slot', async () => {
  const p = picker({ title: '选择日期' }, 'h5', 'h5')
  try {
    p.open(); await p.tick(300)
    p.resize(900, 900); await p.tick(100)
    assert.equal(p.read().header, true)
    p.props.title = ''; await p.tick()
    assert.equal(p.read().header, false)
    p.props.confirm = true; await p.tick()
    assert.equal(p.read().header, true)
    assert.deepEqual(p.errors, [])
  } finally { p.unmount() }
})
