import assert from 'node:assert/strict'

export async function checkHighlights(page) {
  const entries = page.locator('.research-highlights .finding')
  const versions = await entries.locator('.finding-stamp b').allTextContents()
  assert.deepEqual(versions.slice(-3),['v0.4.0','v0.3.0','v0.2.0'])
  const audit = page.locator('#v0-4-0')
  assert.match(await audit.locator('.finding-meaning').textContent(),/580.*611|611.*580/)
  assert.equal(await audit.locator('a').first().getAttribute('href'),'attention-audit.html#review-lab')
  let previous
  for (const entry of await entries.all()) {
    const stamp = entry.locator('time')
    const date = await stamp.getAttribute('datetime')
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/)
    if (previous) assert.ok(date<=previous)
    previous = date
    assert.equal(await stamp.textContent(),date)
    assert.equal(await entry.locator('dd').count(),2)
    assert.match(await entry.locator('a[download]').getAttribute('href'),/data\/[\w-]+\.csv$/)
  }
}
