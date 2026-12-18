import test from 'node:test'
import assert from 'node:assert/strict'
import { getComboboxPopupHeight, getComboboxPopupPlacement } from '../../../uni_modules/uni-combobox/components/uni-combobox/uni-combobox-layout.ts'

test('uses one 32px row for both a single option and the empty state', () => {
  assert.equal(getComboboxPopupHeight(1, 2), 42)
  assert.equal(getComboboxPopupHeight(0, 2), 42)
})

test('caps list content before adding menu padding and the actual border', () => {
  assert.equal(getComboboxPopupHeight(5, 2), 170)
  assert.equal(getComboboxPopupHeight(5, 4), 172)
  assert.equal(getComboboxPopupHeight(6, 2), 202)
  assert.equal(getComboboxPopupHeight(7, 2), 210)
  assert.equal(getComboboxPopupHeight(120, 2), 210)
})

test('keeps a full menu below or above its trigger when space allows', () => {
  assert.deepEqual(getComboboxPopupPlacement(100, 132, 720, 170), { top: 136, height: 170 })
  assert.deepEqual(getComboboxPopupPlacement(650, 682, 720, 170), { top: 476, height: 170 })
})

test('short viewports limit the menu instead of enforcing a row outside the viewport', () => {
  for (const viewport of [0, 8, 16, 40, 100]) {
    for (const top of [-50, 0, 20, 80, 150]) {
      const result = getComboboxPopupPlacement(top, top + 32, viewport, 210)
      assert.ok(result.height >= 0)
      assert.ok(result.top >= 0)
      assert.ok(result.top + result.height <= viewport)
    }
  }
})
