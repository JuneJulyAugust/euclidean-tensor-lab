import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {examples} = JSON.parse(readFileSync('data/hidden_trace.json','utf8'))

export async function checkHidden(page) {
  const panel = page.locator('#hidden-controls')
  await panel.waitFor()
  const model = panel.locator('#hidden-model')
  const unit = panel.locator('[data-unit][aria-pressed=true]')
  const path = panel.locator('.hidden-path')
  const mute = panel.locator('#hidden-mute')
  const winner = panel.locator('.hidden-winner')
  assert.equal(await model.inputValue(),'rank1')
  assert.equal(await panel.locator('[data-unit]').count(),64)
  assert.equal(await unit.textContent(),'9')
  assert.match(await panel.locator('#hidden-count').textContent(), /41.*23/)
  assert.match(await path.textContent(),/3\.15818.*0\.50720.*1\.60182.*10\.58650/)
  await panel.locator('[data-digit="3"]').click()
  assert.match(await path.textContent(),/0\.31394.*0\.99147.*1\.55627/)
  await unit.press('ArrowUp')
  await unit.press('ArrowLeft')
  assert.equal(await unit.textContent(),'0')
  assert.match(await path.textContent(),/max\(0, -0\.60778\) = 0\.00000/)
  assert.deepEqual(await panel.locator('[data-digit] span:nth-child(3)').allTextContents(),Array(10).fill('0.000'))

  // Both the scores and the selected contributions should follow the recorded training run.
  for (const example of examples) {
    await panel.locator(`[data-sample="${example.index}"]`).click()
    for (const [id,trace] of Object.entries(example.models)) {
      await model.selectOption(id)
      assert.equal(await unit.textContent(),String(trace.unit.index))
      assert.equal(await winner.getAttribute('data-digit'),String(trace.top[0]))
      assert.deepEqual(await panel.locator('[data-digit] span:last-child').allTextContents(),trace.logits.map(x=>x.toFixed(3)))
      for (const [i,d] of trace.top.entries()) {
        const actual = await panel.locator(`[data-digit="${d}"] span:nth-child(3)`).textContent()
        assert.equal(actual,trace.contributions[i][trace.unit.index].toFixed(3))
      }
    }
  }
  await panel.locator('[data-sample="8"]').click()
  assert.equal(await unit.textContent(),'25')
  assert.equal(await winner.getAttribute('data-digit'),'5')
  await mute.check()
  assert.equal(await winner.getAttribute('data-digit'),'6')
  await mute.uncheck()
  assert.equal(await winner.getAttribute('data-digit'),'5')
  await panel.locator('[data-sample="0"]').click()
  await model.selectOption('rank1')
  assert.equal(await page.locator('.hidden-runs tbody tr').count(),5)
  assert.deepEqual(await page.locator('[data-run-model="rank1"] td:nth-child(3) span').allTextContents(),['9,622','9,654','9,605'])
  assert.equal(await page.locator('[data-run-model="rank1"] td:last-child').textContent(),'96.27%')
}
