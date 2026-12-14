import test from 'node:test'
import assert from 'node:assert/strict'
import { canFitCalendarPair, getCalendarPopupPlacement } from '../../../uni_modules/uni-calendar-picker/components/uni-calendar-picker/uni-calendar-picker-layout.ts'

test('uses usable content width and input density for two complete months', () => {
  assert.equal(canFitCalendarPair(519, true), false)
  assert.equal(canFitCalendarPair(520, true), true)
  assert.equal(canFitCalendarPair(575, false), false)
  assert.equal(canFitCalendarPair(576, false), true)
  assert.equal(canFitCalendarPair(560 - 2 - 16, true), true)
  assert.equal(canFitCalendarPair(560 - 2 - 16, false), false)
})

test('a real six-row calendar stays below when its full measured height fits', () => {
  // 248px measured compact month + 16px padding + 2px border.
  // Former comparison with 520px wrongly picked the larger space above.
  assert.deepEqual(getCalendarPopupPlacement(300, 350, 266, 520), { above: false, maxHeight: 300 })
  // Confirm header/footer are part of measured target height.
  assert.deepEqual(getCalendarPopupPlacement(300, 400, 354, 520), { above: true, maxHeight: 400 })
})

test('short viewports choose the larger side and cap only the scroll allowance', () => {
  assert.deepEqual(getCalendarPopupPlacement(200, 250, 450, 520), { above: true, maxHeight: 250 })
  assert.deepEqual(getCalendarPopupPlacement(250, 200, 450, 520), { above: false, maxHeight: 250 })
  assert.deepEqual(getCalendarPopupPlacement(800, 700, 900, 520), { above: false, maxHeight: 520 })
  assert.deepEqual(getCalendarPopupPlacement(-10, -20, 450, 520), { above: false, maxHeight: 1 })
})
