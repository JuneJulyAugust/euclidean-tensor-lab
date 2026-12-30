import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const correct = ['3','2','−1','5','6','2','2']

export async function checkLesson(page, index) {
  await page.click('a[href="#outline"]')
  const steps = page.locator('#outline a')
  assert.equal(await steps.count(), await page.locator('.reader h2').count())
  await steps.first().click()
  assert.ok(page.url().endsWith('#step-1'))
  for (const activity of await page.locator('[data-choice]').all()) {
    const buttons = await activity.locator('button').all()
    assert.equal(buttons.length, await activity.locator('[data-answer]').count())
    for (const [i, button] of buttons.entries()) {
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      assert.equal(await activity.locator('[aria-pressed=true]').count(), 1)
      const answer = activity.locator('[data-answer]:visible')
      assert.equal(await answer.count(), 1)
      if (await activity.locator('.four-cells').count()) {
        const total = await answer.locator('b annotation').textContent()
        assert.equal(total.split('=').at(-1), await button.textContent())
      } else if (await activity.locator('.directions').count()) {
        const width = await answer.locator('strong').textContent()
        assert.equal(width.split('≈ ').at(-1), ['4.000','2.828','3.000','4.950'][i])
      } else {
        const isCorrect = /答对了|Correct\./.test(await answer.locator('strong').textContent())
        assert.equal(isCorrect, (await button.textContent()) === correct[index])
      }
    }
  }
  // Check the optional derivations at the narrowest viewport too.
  for (const summary of await page.locator('.reader details:not(.outline) summary').all()) {
    await summary.click()
  }
}

export async function checkPuzzle(page) {
  assert.match(await page.textContent('#verdict'), /^0111 · (不通过|Fail)$/)
  assert.equal(await page.textContent('#compare-ac'), '0 ≠ 1')
  await page.click('[data-corner="C"]')
  assert.match(await page.textContent('#verdict'), /^0101 · (通过|Pass)$/)
  assert.equal(await page.textContent('#compare-ac'), '0 = 0')
  assert.equal(await page.textContent('#compare-bd'), '1 = 1')
}

export async function checkGeometry(page) {
  await page.click('a[href="#crossing"]')
  await page.selectOption('[name=bits]', '32')
  for (const [gap, budget, bound, decision] of [
    ['1', '98.000', '0.766', /无法排除|Inconclusive/],
    ['0.5', '89.554', '1.060', /排除该预算|budget fails/]
  ]) {
    await page.fill('[name=gap]', gap)
    assert.equal(await page.textContent('[data-read=gap]'), Number(gap).toFixed(2))
    assert.equal(await page.textContent('[data-read=target]'), '90.510')
    assert.equal(await page.textContent('[data-read=budget]'), budget)
    assert.equal(await page.textContent('[data-read=bound]'), bound)
    assert.match(await page.textContent('[data-read=decision]'), decision)
  }

  await page.click('a[href="#triangle"]')
  await page.locator('#right-triangle').waitFor()
  const initial = await page.textContent('[data-price=shared]')
  await page.locator('.handle').first().press('ArrowRight')
  assert.notEqual(await page.textContent('[data-price=shared]'), initial)
  await page.click('[data-home]')
  assert.equal(await page.textContent('[data-price=shared]'), initial)
  await page.click('#right-triangle')
  assert.equal(await page.textContent('#width'), '4.000')
  await page.fill('#angle', '90')
  assert.equal(await page.textContent('#width'), '3.000')
  await page.selectOption('[name=q]', '8')
  assert.equal(await page.textContent('[data-price=shared]'), '18.000')
  assert.equal(await page.textContent('[data-price=independent]'), '36.000')
}

// Compare the rendered counts against every run in the numeric study export.
export async function checkResearch(page) {
  const lines = readFileSync('data/template_study.csv','utf8').trim().split(/\r?\n/)
  const [header,...rows] = lines.map(line => line.split(','))
  const correctColumn = header.indexOf('correct')
  assert.deepEqual(header.slice(0,3), ['seed','rank','mode'])
  assert.ok(correctColumn >= 0)
  assert.equal(await page.inputValue('#study-seed'), '0')
  assert.equal(await page.inputValue('#study-rank'), '4')
  for (const rank of ['4','1','8','28']) {
    if (rank !== '4') await page.selectOption('#study-rank', rank)
    const initialSeed = await page.inputValue('#study-seed')
    for (const seed of new Set([initialSeed,'0','1','2'])) {
      if (seed !== initialSeed) await page.selectOption('#study-seed', seed)
      for (const mode of ['raw','centered']) {
        const record = rows.find(([s,r,m]) => s === seed && r === rank && m === mode)
        assert.ok(record, [seed,rank,mode].join(','))
        assert.equal(await page.textContent(`[data-count="${mode}-correct"]`), record[correctColumn])
      }
    }
  }
}

export async function checkGuide(page) {
  const dialog = page.locator('#math-guide')
  await page.setViewportSize({width:320,height:812})
  await page.locator('#course').evaluate(section => section.scrollIntoView())
  const before = await page.evaluate(() => scrollY)
  assert.ok(before > 0)
  await page.locator('#open-guide').click()
  const search = dialog.getByRole('searchbox')
  const opened = dialog.locator('details[open]:visible')
  assert.equal(await dialog.locator('.katex-error').count(),0)
  for (const [name, fragment] of [['outer product','14'],['外积','21'],['∑','12'],['gradient','1.6'],['Softmax','0.731'],['mean width','4/2'],['SVD','0+0+0+1'],['卷积','-4+2']]) {
    await search.fill(name)
    assert.equal(await opened.count(),1,name)
    assert.ok((await opened.textContent()).includes(fragment),name)
  }
  await search.fill('zzzz')
  assert.equal(await dialog.locator('details:visible').count(),0)
  assert.match(await dialog.getByRole('status').textContent(),/没有匹配项|No results/)
  await search.fill('')
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  await page.locator('#open-guide').click()
  await dialog.locator('button').click()
  await dialog.waitFor({state:'hidden'})
  assert.equal(await page.evaluate(() => scrollY),before,'Math help moved the reading position')
}
