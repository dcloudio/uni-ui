// uni-automator's Web tap() calls element.click() without coordinates. Calendar
// selection delegates by client position, so verify the actual hit before
// dispatching a coordinate-bearing click. Real pointer input is tested separately.
module.exports = async function clickWebCalendarDay(program, selector) {
  return program.evaluate((selector) => {
    const day = document.querySelector(selector)
    if (day == null) throw new Error(`Calendar date not found: ${selector}`)
    const rect = day.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) throw new Error('Calendar date has no visible size')
    const clientX = rect.left + rect.width / 2
    const clientY = rect.top + rect.height / 2
    const hit = document.elementFromPoint(clientX, clientY)
    if (hit == null || !day.contains(hit)) {
      throw new Error(`Calendar date is clipped or covered: ${selector}`)
    }
    hit.dispatchEvent(new PointerEvent('click', {
      bubbles: true, composed: true, clientX, clientY, pointerType: 'mouse', button: 0
    }))
  }, selector)
}
