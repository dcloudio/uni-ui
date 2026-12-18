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

test('native page resize resets open measurements and remeasures through the real scheduler', async () => {
  const p = picker({ range: true })
  try {
    assert.deepEqual(p.errors, [])
    p.open(); await p.tick(300)
    assert.equal(p.read().height, 600)
    assert.doesNotMatch(p.read().popup, /(?:^|;)\s*height\s*:/)
    const reads = p.reads
    p.rectangle.width = 744; p.rectangle.height = 480
    p.resize(760, 600)
    assert.equal(p.read().height, 0)
    assert.doesNotMatch(p.read().popup, /(?:^|;)\s*height\s*:/)
    await p.tick(40)
    assert.equal(p.read().height, 480)
    assert.equal(p.read().wide, true)
    assert.ok(p.reads > reads)
    assert.deepEqual(p.events, [['popupopened']])
  } finally { p.unmount() }
})

test('Android range labels switch to scrollable normal rows when six weeks exceed the sheet', async () => {
  const p = picker({ range: true, rangeStartLabel: '入住', rangeEndLabel: '离店' })
  try {
    p.rectangle.height = 800
    p.open()
    assert.equal(p.read().compact, 2)
    await p.tick(100)
    assert.equal(p.read().compact, 0)
    // Six rows per month grow by 4px each when leaving compact mode.
    p.rectangle.height = 848
    await p.tick(300)
    assert.equal(p.read().height, 848)
    assert.equal(p.read().compact, 0)
    assert.doesNotMatch(p.read().popup, /(?:^|;)\s*height\s*:/)
  } finally { p.unmount() }
})

test('closed/closing/unmounted resize cannot restart work or commit stale geometry', async () => {
  const p = picker()
  assert.deepEqual(p.errors, [])
  p.resize(800, 600); await p.tick(40)
  assert.equal(p.reads, 0)
  p.open(); await p.tick(300)
  let finish
  p.contentRef.value = { getBoundingClientRectAsync: () => new Promise(resolve => { finish = resolve }) }
  p.measurePopupContent()
  p.close()
  const reads = p.windowReads
  p.resize(320, 500)
  assert.equal(p.windowReads, reads)
  finish({ width: 800, height: 999 }); await p.tick(300)
  assert.notEqual(p.read().height, 999)
  assert.equal(p.pending(), 0)
  p.open(); await p.tick(40)
  p.unmount()
  p.resize(1000, 900)
  // Also exercise the existing handler guard if a platform delivers an already queued callback.
  p.onNativeWindowResize()
  await p.tick(1000)
  assert.equal(p.pending(), 0)
  assert.deepEqual(p.errors, [])
})
