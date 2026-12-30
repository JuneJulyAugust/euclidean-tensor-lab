import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export async function checkPath(page) {
  const trace = JSON.parse(readFileSync('data/attention_path.json','utf8'))
  const panel = page.locator('#missed-case')
  const slider = panel.locator('#path-step')
  const pixels = await panel.locator('canvas').evaluate(canvas=>
    Array.from(canvas.getContext('2d').getImageData(0,0,28,28).data).filter((_,i)=>i%4===0))
  assert.deepEqual(pixels,trace.pixels)
  const lengths = await panel.locator('polyline').evaluateAll(lines=>lines.map(line=>line.points.length))
  assert.deepEqual(lengths,[101,101])
  assert.equal(await slider.inputValue(),'1')
  const check = async index=>{
    const {t,logits} = trace.steps[index]
    const gap = vector=>vector[4]-vector[9]
    const values = await panel.locator('output b').allTextContents()
    assert.deepEqual(values.map(s=>Number(s.replace('−','-'))),[
      +gap(logits).toFixed(4),+(gap(trace.logits)+t*gap(trace.derivative)).toFixed(4),logits.indexOf(Math.max(...logits))
    ])
    assert.equal(await panel.locator('label span').textContent(),t.toFixed(2))
  }
  await check(100)
  for (const index of [0,25,82]) {
    await slider.fill(String(index/100))
    await check(index)
  }
  assert.equal(await panel.locator('output b').last().textContent(),'9')
  await slider.press('ArrowRight')
  await check(83)
  assert.equal(await panel.locator('output b').last().textContent(),'4')
  await slider.press('End')
  await check(100)
}
