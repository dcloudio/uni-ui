import test from 'node:test'
import assert from 'node:assert/strict'
import { picker as mountPicker } from './native-fixture.mjs'

// Execute actual SDK Vue mount/unmount and watchers. No invented App resize APIs.
// Timers and async rectangles remain controlled inputs; this is not native UI.
function picker(options = {}) {
  const p = mountPicker(options, 'app', 'app-android', false)
  assert.deepEqual(p.errors, [], 'mounted hooks must execute without errors')
  return p
}

test('confirm keeps draft private, cancel restores it, and repeated confirm submits once', async () => {
  const p = picker({ confirm: true })
  p.open(); await p.tick(40)
  p.onViewModelValueUpdate('2027-01-31')
  assert.equal(p.events.filter(e => e[0] === 'change').length, 0)
  p.close(); await p.tick(250)
  assert.equal(p.read().selected, '2027-01-18')
  p.open(); await p.tick(40)
  p.onViewModelValueUpdate('2027-01-31'); p.onConfirmClick(); p.onConfirmClick()
  await p.tick(250)
  assert.deepEqual(p.events.filter(e => e[0] === 'change'), [['change', '2027-01-31']])
  assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 2)
  assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 2)
  assert.equal(p.pending(), 0)
})

test('range confirmation retains endpoint payloads and ignores selection during close', async () => {
  const p = picker({ range: true, confirm: true, rangeStart: '2026-12-28', rangeEnd: '2027-01-04' })
  p.open(); await p.tick(40)
  p.onViewRangeStartUpdate('2026-12-30'); p.onViewRangeEndUpdate('2027-01-31')
  assert.equal(p.events.filter(e => e[0].startsWith('update:')).length, 0)
  p.onConfirmClick(); p.onViewRangeEndUpdate('2027-02-01'); p.onRangeChange('2026-12-30', '2027-02-01')
  await p.tick(250)
  assert.deepEqual(p.events.filter(e => e[0] === 'change'), [['change', { start: '2026-12-30', end: '2027-01-31' }]])
  assert.deepEqual(p.events.filter(e => e[0].startsWith('update:')), [['update:rangeStart', '2026-12-30'], ['update:rangeEnd', '2027-01-31']])
})

test('closing discards pending content reads and unmount cancels delayed work', async () => {
  const p = picker()
  p.open(); await p.tick(40)
  let finish
  p.contentRef.value = { getBoundingClientRectAsync: () => new Promise(resolve => { finish = resolve }) }
  p.popupRef.value = { getBoundingClientRectAsync: () => Promise.resolve({ height: 500 }) }
  p.bodyRef.value = { getBoundingClientRectAsync: () => Promise.resolve({ height: 400 }) }
  p.measurePopupContent(); p.close()
  finish({ width: 375, height: 800 }); await Promise.resolve(); await Promise.resolve()
  assert.equal(p.read().height, 0)
  p.unmount(); await p.tick(1000)
  assert.equal(p.pending(), 0)
})

test('open then immediate close emits one complete lifecycle and leaves no activation', async () => {
  const p = picker()
  p.open(); await p.tick()
  p.close(); await p.tick(1000)
  assert.equal(p.read().opened, false)
  assert.equal(p.read().active, false)
  assert.deepEqual(p.events, [['popupopened'], ['popupclosed']])
  assert.equal(p.pending(), 0)
})
