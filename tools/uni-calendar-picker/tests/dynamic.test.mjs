import test from 'node:test'
import assert from 'node:assert/strict'
import { picker } from './web-fixture.mjs'

test('rebinds a conditionally mounted header and measures later slot/CSS growth', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); await p.tick(100)
    assert.equal(p.headerRef.value, null)
    p.props.title = 'Added while open'; p.syncNodes(); await p.tick(100)
    assert.ok(p.observed().includes(p.headerRef.value), 'new header must be observed')
    const bindings = p.observers.at(-1).bindings
    p.grow('header', 400); await p.tick(100)
    assert.equal(p.read().chrome, 402)
    assert.equal(parseFloat(p.read().scroll.slice(8)), p.bodyHeight)
    assert.equal(p.observers.at(-1).bindings, bindings, 'measurement must not rebind stable nodes')
    const reads = p.reads
    await p.tick(1000)
    assert.equal(p.reads, reads)
  } finally { p.dispose() }
})

test('disconnects removed confirm nodes and observes their replacement', async () => {
  const p = picker({ props: { range: false, confirm: true } })
  try {
    p.open(); await p.tick(100)
    const oldHeader = p.headerRef.value, oldFooter = p.footerRef.value
    p.props.confirm = false; p.syncNodes(); await p.tick(100)
    assert.ok(!p.observed().includes(oldHeader))
    assert.ok(!p.observed().includes(oldFooter))
    const reads = p.reads
    p.notify(oldFooter); await p.tick(100)
    assert.equal(p.reads, reads, 'removed nodes must no longer trigger reads')
    p.props.confirm = true; p.syncNodes(); await p.tick(100)
    assert.notEqual(p.footerRef.value, oldFooter)
    assert.ok(p.observed().includes(p.footerRef.value))
    p.grow('footer', 300); await p.tick(100)
    assert.equal(p.read().chrome, 347)
    assert.equal(parseFloat(p.read().scroll.slice(8)), p.bodyHeight)
  } finally { p.dispose() }
})

test('slot-only header insertion and removal rebind without a prop notification', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); await p.tick(100)
    p.slots.title = () => {}; p.syncNodes(); await p.tick(100)
    const header = p.headerRef.value
    assert.ok(p.observed().includes(header))
    p.grow('header', 120); await p.tick(100)
    assert.equal(p.read().chrome, 122)
    delete p.slots.title; p.syncNodes(); await p.tick(100)
    assert.ok(!p.observed().includes(header))
    assert.equal(p.read().chrome, 2)
  } finally { p.dispose() }
})

for (const closeBy of ['close', 'cancel', 'confirm', 'Escape']) {
  test(`${closeBy} fade-out preserves a subsequent outside focus`, async () => {
    const p = picker({ props: { range: false, confirm: true } })
    try {
      p.open(); await p.tick(100)
      p.focusLog.length = 0
      if (closeBy === 'confirm') p.onConfirmClick()
      else if (closeBy === 'Escape') p.key('Escape')
      else p.close()
      await p.tick(20)
      const input = p.focusOutside()
      await p.tick(200)
      assert.equal(p.doc.activeElement, input)
      assert.deepEqual(p.focusLog, ['outside'])
      assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 1)
      assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 1)
      assert.equal(p.pending(), 0)
    } finally { p.dispose() }
  })
}

test('restores the entry focus when closing normally and does not revive a disabled picker', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); p.open(); await p.tick(100)
    p.close(); await p.tick(200)
    assert.equal(p.doc.activeElement, p.anchor)
    p.open(); await p.tick(100)
    p.props.disabled = true
    const input = p.focusOutside()
    await p.tick(200)
    assert.equal(p.doc.activeElement, input)
    assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 2)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 2)
  } finally { p.dispose() }
})

test('outside close never schedules focus restoration', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); await p.tick(100)
    p.pointerOutside()
    const input = p.focusOutside()
    await p.tick(200)
    assert.equal(p.doc.activeElement, input)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 1)
  } finally { p.dispose() }
})

test('sheet fade-out also preserves outside focus and ignores disconnected restore targets', async () => {
  const p = picker({ windowWidth: 700, props: { range: false } })
  try {
    p.open(); await p.tick(300)
    p.close(); await p.tick(20)
    const input = p.focusOutside()
    await p.tick(300)
    assert.equal(p.doc.activeElement, input)
    p.doc.activeElement = p.anchor
    p.open(); await p.tick(300)
    p.anchor.isConnected = false
    p.focusLog.length = 0
    p.close(); await p.tick(300)
    assert.deepEqual(p.focusLog, [])
    assert.equal(p.pending(), 0)
  } finally { p.dispose() }
})

test('node replacement invalidates an in-flight content read and repeated open replaces the observer', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); await p.tick(100)
    const previous = p.observers.at(-1)
    const finish = p.deferNextContent()
    p.notify(p.contentRef.value); await p.tick(32)
    p.props.confirm = true; p.syncNodes(); await p.tick()
    finish({ width: 278, height: 2000 })
    await p.tick(100)
    assert.equal(p.read().height, 264)
    assert.equal(p.read().chrome, 91)
    p.close(); await p.tick(200)
    assert.equal(previous.targets.size, 0)
    p.open(); await p.tick(100)
    assert.notEqual(p.observers.at(-1), previous)
    assert.equal(previous.targets.size, 0)
    assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 2)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 1)
  } finally { p.dispose() }
})

test('unmount before the mounting tick leaves no activation, observer or lifecycle event', async () => {
  const p = picker({ windowWidth: 700, props: { range: false } })
  p.open(); p.dispose(); await p.tick(1000)
  assert.deepEqual(p.events, [])
  assert.equal(p.pending(), 0)
  assert.ok(p.observers.every(observer => observer.targets.size === 0))
})

test('unmount during fade-out prevents later focus or popupclosed', async () => {
  const p = picker({ props: { range: false } })
  p.open(); await p.tick(100)
  p.close(); await p.tick(20)
  p.dispose()
  const input = p.focusOutside()
  await p.tick(1000)
  assert.equal(p.doc.activeElement, input)
  assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 0)
  assert.equal(p.pending(), 0)
})

test('range, locale, content density and viewport updates converge without lifecycle duplication', async () => {
  const p = picker({ props: { range: false } })
  try {
    p.open(); await p.tick(100)
    p.props.range = true; p.props.locale = 'fr'; await p.tick(100)
    p.grow('month', 344); await p.tick(100)
    p.resize(700, 700, false); await p.tick(500)
    p.resize(1024, 900, true); await p.tick(500)
    const reads = p.reads
    await p.tick(1000)
    assert.equal(p.reads, reads)
    assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 1)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 0)
    p.close(); await p.tick(300)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 1)
  } finally { p.dispose() }
})
