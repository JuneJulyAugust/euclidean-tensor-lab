import assert from 'node:assert/strict'

const correct = ['3','0','12','9','−1','5','−6']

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
      } else if (await activity.locator('.cameras').count()) {
        assert.equal(await answer.locator('.reading annotation').textContent(), ['3+0=3','0+7=7'][i])
      } else if (await activity.locator('.directions').count()) {
        const width = await answer.locator('strong').textContent()
        assert.equal(width.split('≈ ').at(-1), ['4.000','2.828','3.000','4.950'][i])
      } else {
        const isCorrect = /答对了|Correct\./.test(await answer.locator('strong').textContent())
        assert.equal(isCorrect, (await button.textContent()) === correct[index])
      }
    }
  }
  // Expand the optional derivations, including the executable circular encoding.
  for (const summary of await page.locator('.reader details:not(.outline) summary').all()) {
    await summary.click()
  }
}

export async function checkCourseTrial(page, href) {
  await page.goto(href)
  if (new URL(href).pathname.endsWith('/joint.html')) {
    assert.equal(await page.textContent('#joint-query'), '(5, 5) → (2, 5)')
    assert.equal(await page.inputValue('#joint-model'), 'joint')
    assert.equal(await page.inputValue('#joint-seed'), '0')
    assert.equal(await page.textContent('#exposure'), '0')
  } else {
    assert.equal(await page.inputValue('#codebook'), '2026')
    assert.equal(await page.inputValue('#policy'), 'phases')
    assert.equal(await page.inputValue('#trial'), 'mean')
    assert.equal(await page.textContent('#rate-strict'), '85.37%')
    assert.equal(await page.textContent('#rate-hard'), '41.25%')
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
  for (const [name, fragment] of [['outer product','14'],['外积','21'],['∑','12'],['gradient','1.6'],['Softmax','0.731']]) {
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
