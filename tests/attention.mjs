import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {examples} = JSON.parse(readFileSync('data/attention_trace.json','utf8'))
const winner = logits => logits.indexOf(Math.max(...logits))

export async function checkAttention(page) {
  const panel = page.locator('#attention-controls')
  await panel.waitFor()
  const model = panel.locator('#attention-model')
  const reverse = panel.locator('#attention-reverse')
  const query = panel.locator('#attention-source [aria-pressed=true]')
  const key = panel.locator('#attention-target [aria-pressed=true]')
  const prediction = panel.locator('#attention-prediction [aria-current=true]')
  assert.equal(await model.inputValue(),'k8')
  assert.equal(await query.getAttribute('data-patch'),'5')
  assert.equal(await key.getAttribute('data-patch'),'6')
  assert.match(await prediction.textContent(),/7$/)
  assert.match(await panel.locator('#attention-sum').textContent(),/0\.03794.*0\.46041.*0\.01747\s.*0\.22911$/)
  await reverse.check()
  assert.match(await prediction.textContent(),/4$/)
  const pixels = await panel.locator('#attention-source canvas').evaluate(canvas=>
    Array.from(canvas.getContext('2d').getImageData(0,0,28,28).data).filter((_,i)=>i%4===0))
  const original = examples[0].pixels
  for (let i=0;i<16;i++) for (let r=0;r<7;r++) {
    const start = j=>(Math.floor(j/4)*7+r)*28+j%4*7
    assert.deepEqual(pixels.slice(start(i),start(i)+7),original.slice(start(15-i),start(15-i)+7))
  }

  await panel.locator('#attention-source [data-patch="0"]').click()
  await query.press('ArrowLeft')
  assert.equal(await query.getAttribute('data-patch'),'0')
  await query.press('ArrowDown')
  await key.press('ArrowRight')
  assert.equal(await query.getAttribute('data-patch'),'4')
  assert.equal(await key.getAttribute('data-patch'),'7')
  for (const item of examples) {
    await panel.locator(`[data-sample="${item.index}"]`).click()
    for (const [id,modelTrace] of Object.entries(item.models)) {
      await model.selectOption(id)
      for (const [order,trace] of Object.entries(modelTrace)) {
        await reverse.setChecked(order==='reversed')
        assert.equal(Number((await prediction.textContent()).slice(-1)),winner(trace.logits))
        const values = await panel.locator('#attention-values tr td:first-of-type').allTextContents()
        assert.equal(values.length,16)
        const weights = trace.attention[4]
        values.forEach((w,i)=>assert.ok(Math.abs(Number(w)-weights[i])<0.000006))
        const expected = weights.reduce((s,w,i)=>s+w*trace.v[i][0],0)
        const total = (await panel.locator('#attention-sum').textContent()).split(' ').at(-1)
        assert.ok(Math.abs(Number(total)-expected)<0.000006)
        assert.equal(await panel.locator('#attention-products tr').count(),trace.q[4].length)
      }
    }
  }
}

export async function checkForward(page) {
  const cell = page.locator('.cell').last()
  const editor = cell.locator('textarea')
  const program = await editor.inputValue()
  assert.equal(program,readFileSync('experiments/attention_forward.py','utf8').trimEnd())
  assert.match(await cell.locator('.output').textContent(), /prediction 7\n$/)
  await editor.fill(program.replace('reverse = False','reverse = True'))
  await cell.locator('[data-run]').click()
  await cell.locator('.output[data-finished]').waitFor()
  assert.match(await cell.locator('.output').textContent(), /prediction 4\n$/)
  await cell.locator('[data-reset]').click()
}
