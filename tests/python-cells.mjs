import assert from 'node:assert/strict'

export async function checkPythonCells(page, base) {
  await page.goto(new URL('en/prelude.html', base).href)
  const cell = page.getByRole('group', {name: 'Python exercise 1', exact: true})
  const editor = cell.getByRole('textbox', {name: 'Editable Python code 1'})
  const run = cell.locator('[data-run]')
  const output = cell.locator('.output')
  const finished = cell.locator('.output[data-finished]')
  const original = await editor.inputValue()
  assert.equal(await editor.getAttribute('aria-keyshortcuts'), 'Control+Enter Meta+Enter')
  assert.equal(await page.getByRole('textbox', {name: 'Editable Python code 2'}).count(), 1)

  await editor.fill('print("old")')
  await run.click()
  await editor.fill('print("new")')
  assert.equal(await cell.getAttribute('data-state'), 'idle')
  assert.ok(await output.isHidden())
  await editor.press('Control+Enter')
  await finished.waitFor()
  assert.equal(await output.textContent(), 'new\n')

  await editor.fill('print("你好", end="")\n1 / 0')
  assert.ok(await output.isHidden())
  await editor.press('Meta+Enter')
  await finished.waitFor()
  assert.equal(await cell.getAttribute('data-state'), 'error')
  assert.match(await output.textContent(), /^你好\nTraceback[\s\S]*ZeroDivisionError/)

  await editor.fill('while True: pass')
  await run.click()
  await output.filter({hasText: 'Running code…'}).waitFor()
  await cell.getByRole('button', {name: 'Stop'}).click()
  assert.equal(await output.textContent(), 'Stopped.')
  await run.click()
  await cell.locator('[data-reset]').click()
  assert.equal(await editor.inputValue(), original)
  assert.ok(await output.isHidden())

  // Exercise both permission outcomes without changing the system clipboard.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(text) { window.copiedCode = text }
    } })
  })
  try {
    await editor.fill('print("edited")')
    await cell.locator('[data-copy]').click()
    await cell.getByText('Code copied.').waitFor()
    assert.equal(await page.evaluate(() => window.copiedCode), 'print("edited")')
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError') }
    })
    await cell.locator('[data-copy]').click()
    await cell.getByText(/Clipboard unavailable/).waitFor()
    assert.ok(await editor.evaluate(e => e.selectionStart === 0 && e.selectionEnd === e.value.length))
  } finally {
    await page.evaluate(() => {
      delete navigator.clipboard
      delete window.copiedCode
    })
  }
}
