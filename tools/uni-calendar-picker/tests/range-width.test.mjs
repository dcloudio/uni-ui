import test from 'node:test'
import assert from 'node:assert/strict'
import { picker } from './web-fixture.mjs'

const width = p => parseFloat(p.read().popup.match(/(?:^|;)\s*width:\s*([0-9.]+)px/)?.[1])

for (const confirm of [false, true]) {
  test(`open range switches in both directions without resize, confirm=${confirm}`, async () => {
    const p = picker({ props: { range: false, confirm } })
    try {
      p.open(); await p.tick(100)
      assert.equal(width(p), 280)
      p.props.range = true; await p.tick(200)
      assert.equal(width(p), 560)
      assert.equal(p.read().wide, true)
      p.props.range = false; await p.tick(200)
      assert.equal(width(p), 280)
      assert.equal(p.read().wide, false)
      const reads = p.reads
      await p.tick(500)
      assert.equal(p.reads, reads)
      assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 1)
      assert.equal(p.events.filter(e => e[0] === 'change').length, 0)
      p.close(); await p.tick(200)
      assert.equal(p.pending(), 0)
    } finally { p.dispose() }
  })
}

test('range width invalidation preserves measured thick-border layout and dynamic chrome', async () => {
  const p = picker({ border: 13, props: { range: false, confirm: true } })
  try {
    p.open(); await p.tick(100)
    p.props.range = true; await p.tick(200)
    assert.equal(width(p), 560)
    assert.equal(p.read().wide, false)
    p.grow('footer', 300); await p.tick(100)
    assert.equal(p.read().chrome, 371)
    const reads = p.reads
    await p.tick(500)
    assert.equal(p.reads, reads, 'nominal width must not override measured net width')
    p.props.range = false; await p.tick(150)
    assert.equal(width(p), 280)
  } finally { p.dispose() }
})

test('closing range mutation does not restart placement, animation or lifecycle', async () => {
  const p = picker({ props: { range: false, confirm: true } })
  try {
    p.open(); await p.tick(100)
    p.close(); p.props.range = true; await p.tick(200)
    assert.equal(p.read().opened, false)
    assert.equal(p.pending(), 0)
    p.open(); await p.tick(100)
    assert.equal(width(p), 560)
    assert.equal(p.read().wide, true)
    assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 2)
    assert.equal(p.events.filter(e => e[0] === 'popupclosed').length, 1)
  } finally { p.dispose() }
})


test('short viewport and resize keep the current mode width with bounded content work', async () => {
  const p = picker({ windowHeight: 420, props: { range: true, confirm: true } })
  try {
    p.open(); await p.tick(100)
    p.props.range = false; await p.tick(150)
    assert.equal(width(p), 280)
    assert.equal(parseFloat(p.read().scroll.slice(8)), p.bodyHeight)
    p.resize(700, 420); await p.tick(350)
    p.props.range = true; await p.tick(150)
    p.resize(1024, 420); await p.tick(350)
    assert.equal(width(p), 560)
    assert.equal(p.read().wide, true)
    const reads = p.reads
    await p.tick(1000)
    assert.equal(p.reads, reads)
  } finally { p.dispose() }
})

test('mode changes discard stale opening and content reads without duplicating opened', async () => {
  const p = picker({ props: { range: false } })
  try {
    const finishAnchor = p.deferNextAnchor()
    p.open(); await p.tick()
    p.props.range = true; await p.tick(150)
    assert.equal(width(p), 560)
    finishAnchor({ left: 900, top: 20, bottom: 52, width: 50, height: 32 })
    await p.tick(100)
    assert.equal(width(p), 560)
    const finishContent = p.deferNextContent()
    p.notify(p.contentRef.value); await p.tick(32)
    p.props.range = false; await p.tick(150)
    finishContent({ width: 558, height: 2000 }); await p.tick(150)
    assert.equal(width(p), 280)
    assert.equal(p.read().height, 264)
    assert.equal(p.events.filter(e => e[0] === 'popupopened').length, 1)
    assert.equal(p.events.filter(e => e[0] === 'change').length, 0)
    p.close(); await p.tick(200)
    assert.equal(p.pending(), 0)
  } finally { p.dispose() }
})
