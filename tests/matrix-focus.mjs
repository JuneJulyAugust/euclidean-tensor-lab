import assert from 'node:assert/strict'

export async function checkMatrixFocus(page, base) {
  const pages = ['lab.html#memory', 'research.html', 'digits.html', 'completion.html', 'joint.html']
  for (const path of pages) {
    await page.goto(new URL(path, base).href)
    const matrix = page.locator('.matrix')
    const cells = matrix.locator('button')
    await cells.last().waitFor()
    assert.equal(await cells.count(), 64, path)
    assert.match(await matrix.getAttribute('aria-label'), /方向键|arrow keys/)
    const stops = () => cells.evaluateAll(list => list.flatMap((b, i) => b.tabIndex === 0 ? [i] : []))
    const focused = () => cells.evaluateAll(list => list.indexOf(document.activeElement))
    const selected = await cells.evaluateAll(list => list.findIndex(b => b.getAttribute('aria-pressed') === 'true'))
    assert.deepEqual(await stops(), [Math.max(0, selected)], path)

    if (path === 'joint.html') {
      await page.goto(new URL('joint.html#i=0&j=1',base).href)
      await matrix.locator('button:nth-child(2)[aria-pressed=true][tabindex="0"]').waitFor()
      assert.deepEqual(await stops(), [1], path)
    }
    await cells.first().click()
    assert.deepEqual(await stops(), [0], path)
    // Test both inner row boundaries as well as the top and bottom of the board.
    for (const [i, key] of [[7, 'ArrowRight'], [8, 'ArrowLeft'], [0, 'ArrowUp'], [63, 'ArrowDown']]) {
      await cells.nth(i).press(key)
      assert.equal(await focused(), i, path + ' ' + key)
    }

    for (const [start, horizontal, vertical, target, activate] of [
      [0, 'ArrowRight', 'ArrowDown', 9, 'Enter'],
      [63, 'ArrowLeft', 'ArrowUp', 54, 'Space']
    ]) {
      await cells.nth(start).press(horizontal)
      await page.keyboard.press(vertical)
      assert.equal(await focused(), target, path)
      const current = cells.nth(target)
      const before = await current.getAttribute('aria-label')
      await page.keyboard.press(activate)
      if (path === 'digits.html') assert.notEqual(await current.getAttribute('aria-label'), before)
      else assert.equal(await current.getAttribute('aria-pressed'), 'true', path)
      assert.deepEqual(await stops(), [target], path)
    }

    await page.keyboard.press('Tab')
    assert.equal(await focused(), -1, path)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await focused(), 54, path)
  }
}
