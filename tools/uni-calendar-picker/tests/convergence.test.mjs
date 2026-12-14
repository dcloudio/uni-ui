import test from 'node:test'
import assert from 'node:assert/strict'
import { picker } from './web-fixture.mjs'

for (const scenario of [
  { name: 'default border', border: 1, wide: true },
  { name: 'thick external border', border: 13, wide: false },
  { name: 'external popup padding', border: 1, padding: 12, wide: false },
  { name: 'mouse just below 520px usable width', border: 12.5, wide: false },
  { name: 'mouse exactly 520px usable width', border: 12, wide: true },
  { name: 'touch just below 576px usable width', mouse: false, windowWidth: 700, border: 0, padding: 54.5, wide: false },
  { name: 'touch exactly 576px usable width', mouse: false, windowWidth: 700, border: 0, padding: 54, wide: true }
]) {
  test(`converges after measuring ${scenario.name}`, async () => {
    const p = picker(scenario)
    try {
      p.open()
      await p.tick(1000)
      assert.equal(p.read().wide, scenario.wide)
      assert.ok(p.reads >= 1 && p.reads <= 3, `expected bounded reads, received ${p.reads}`)
      const reads = p.reads
      await p.tick(500)
      assert.equal(p.reads, reads, 'settled layout must not reschedule itself')
      p.close()
      await p.tick(300)
      assert.equal(p.pending(), 0)
    } finally {
      p.dispose()
    }
  })
}
