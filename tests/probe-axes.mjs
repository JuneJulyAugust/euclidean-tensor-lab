import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export async function checkAxes(page) {
  const [keys,...rows] = readFileSync('data/probe_axes.csv','utf8').trim().split(/\r?\n/).map(line=>line.split(','))
  const panel = page.locator('#axis-lab')
  const split = panel.locator('#axis-split'), seed = panel.locator('#axis-seed'), pair = panel.locator('#axis-pair')
  assert.equal(await split.inputValue(),'test')
  assert.equal(await seed.inputValue(),'0')
  assert.equal(await pair.inputValue(),'all')
  assert.equal(await pair.locator('option').count(),46)
  const signed = n => n.toLocaleString('en-US',{signDisplay:'exceptZero',minimumFractionDigits:5,maximumFractionDigits:5}).replace('-','−')
  for (const data of ['test','validation']) {
    await split.selectOption(data)
    for (const run of ['0','1','2']) {
      await seed.selectOption(run)
      for (const digits of ['all','0-4','0-1']) {
        await pair.selectOption(digits)
        const records = rows.filter(([s,k,a,b])=>s===data && k===run && (digits==='all' || a+'-'+b===digits))
        assert.equal(records.length,digits==='all'?45:1)
        const sum = name=>records.reduce((total,line)=>total+Number(line[keys.indexOf(name)]),0)
        const size = sum('images')
        if (digits==='all') assert.equal(size,data==='test'?90000:45000)
        const text = (await panel.locator('#axis-total').textContent()).replaceAll(',','')
        assert.deepEqual(text.match(/\d+/g).map(Number),[digits==='all'?size/9:size,digits==='all'?9:1,size,sum('teacher_correct')])
        const means = []
        for (const method of ['diagonal','row','column','full']) {
          const card = panel.locator(`[data-arm="${method}"]`)
          const mean = sum(method+'_sse')/size
          means.push(mean)
          assert.equal(await card.locator('.axis-error').textContent(),Math.sqrt(mean).toFixed(4))
          const counts = await card.locator('dd').allTextContents()
          assert.deepEqual(counts.map(x=>Number(x.replaceAll(',',''))),[sum(method+'_agree'),sum(method+'_correct')])
        }
        const [d,r,c,f] = means
        const bars = await panel.locator('.axis-bar i').evaluateAll(els=>els.map(el=>parseFloat(el.style.width)))
        const largest = Math.sqrt(Math.max(...means))
        for (const [index,mean] of [d,c,r,f].entries()) {
          assert.ok(Math.abs(bars[index]-100*Math.sqrt(mean)/largest)<0.001)
        }
        for (const [axis,first,second] of [['row',d-r,c-f],['column',d-c,r-f]]) {
          await panel.locator(`input[value="${axis}"]`).check()
          assert.ok((await panel.locator('#axis-without b').textContent()).endsWith(signed(first)))
          assert.ok((await panel.locator('#axis-with b').textContent()).endsWith(signed(second)))
          assert.equal(await panel.locator('#axis-difference').textContent(),signed(d+f-r-c))
        }
      }
    }
  }
}
