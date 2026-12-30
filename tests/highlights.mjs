import {release} from '../site/layout.mjs'
import assert from 'node:assert/strict'

export async function checkHighlights(page) {
  const entries = page.locator('.research-highlights .finding')
  const versions = await entries.locator('.finding-stamp b').allTextContents()
  assert.equal(versions[0],release.tag)
  assert.equal(new Set(versions).size,versions.length)
  assert.deepEqual(versions.slice(-4),['v0.5.0','v0.4.0','v0.3.0','v0.2.0'])
  const index = page.locator('.study-index')
  assert.equal(await index.locator('section').count(),2)
  const targets = await index.locator('a').evaluateAll(links=>links.map(link=>link.hash))
  assert.deepEqual(targets.sort(),versions.map(v=>'#'+v.replaceAll('.','-')).sort())
  const axes = page.locator('#v0-5-0')
  assert.match(await axes.locator('.finding-meaning').textContent(),/122.*135|135.*122/)
  assert.equal(await axes.locator('a').first().getAttribute('href'),'probe-axes.html#axis-lab')
  assert.match(await axes.locator('a[download]').getAttribute('href'),/^(?:\.\.\/)?data\/probe_axes\.csv$/)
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
