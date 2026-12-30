import assert from 'node:assert/strict'
import {round} from '../site/rounds.mjs'

export async function checkComparison(page) {
  const panel = page.locator('#comparison')
  const lang = await page.locator('html').getAttribute('lang')
  const slug = new URL(page.url()).pathname.split('/').at(-1).replace(/\.html$/,'')
  const {labels,runs,image,unit='',digits=0} = round((zh,en)=>lang==='en'?en:zh,slug)
  const format = n=>n.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})
  const limit = Math.max(...runs.flatMap(run=>run.total??run.values))
  const choices = panel.getByRole('radio')
  assert.equal(await choices.count(),3)
  assert.ok(await choices.first().isChecked())
  for (const [index,{values,total,note}] of runs.entries()) {
    await choices.nth(index).check()
    const current = panel.locator('.compare-run:visible')
    assert.equal(await current.count(),1)
    assert.equal(await current.locator('p').textContent(),note)
    assert.deepEqual(await current.locator('dt').allTextContents(),labels)
    const counts = await current.locator('dd').allTextContents()
    assert.deepEqual(counts.map(s=>s.trim()),values.map(v=>[format(v),total==null?'':'/ '+format(total),unit].filter(Boolean).join(' ')))
    const bars = await current.locator('.compare-track i').evaluateAll(els=>els.map(el=>el.clientWidth/el.parentElement.clientWidth))
    bars.forEach((bar,j)=>assert.ok(Math.abs(bar-(limit?values[j]/limit:0))<0.005))
  }
  await choices.first().check()
  if (image) {
    const pixels = await panel.locator('canvas').evaluate(el=>
      Array.from(el.getContext('2d').getImageData(0,0,28,28).data).filter((_,i)=>i%4===0))
    assert.deepEqual(pixels,image.pixels)
    assert.equal(await panel.locator('figcaption').textContent(),image.caption)
  }
}
