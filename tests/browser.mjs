import { chromium, webkit } from 'playwright'
import {checkCourseTrial, checkGuide, checkLesson} from './course.mjs'
import {checkMatrixFocus} from './matrix-focus.mjs'
import {checkPythonCells} from './python-cells.mjs'
import {readFileSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const url = process.argv[2] ?? 'http://127.0.0.1:8000/'
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
const browser = await engine.launch()
const failed = []
let snippets = 0
let formulas = 0
const pages = readdirSync('dist').filter(f=>f.endsWith('.html'))
const links = new Set()
const targets = new Map()
const fragments = new Set()
const base = new URL(url)
const page = await browser.newPage()
page.on('pageerror',e=>failed.push(String(e)))
page.on('response',r=>{if(r.status()>=400)failed.push(`${r.status()} ${r.url()}`)})
async function visit(path) {
  const response = await page.goto(new URL(path,base).href)
  assert.ok([200,304].includes(response.status()),path+' returned '+response.status())
  await page.locator('main#main').waitFor()
  await page.evaluate(()=>document.fonts.ready)
}
async function checkWidth(name){
  const issues = await page.evaluate(() => {
    const elements = [document.documentElement, ...document.querySelectorAll('.tabbar, .matrix, .reader table, .reader .katex-display')]
    const problems = elements.filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.className || 'page', 'overflows', el.scrollWidth, '>', el.clientWidth].join(' '))
    for (const drawing of document.querySelectorAll('.drawing')) {
      const bounds = drawing.getBoundingClientRect()
      const title = drawing.parentElement.querySelector('.figure-id').getBoundingClientRect()
      if (title.bottom > bounds.top + 1) problems.push('figure title overlaps drawing')
    }
    return problems
  })
  for (const issue of issues) failed.push([name, page.viewportSize().width, issue].join(' '))
}
try {
  for(const prefix of ['', 'en/']){
    for (const file of pages){
      const path = prefix+file
      await page.setViewportSize({width:1366,height:960})
      await visit(path)
      assert.equal(await page.locator('.katex-error').count(),0,path)
      formulas += await page.locator('.katex').count()
      await checkWidth(path)
      const identifiers = await page.locator('[id],[data-lab],[data-task]').evaluateAll(elements =>
        elements.flatMap(el => [el.id, el.dataset.lab, el.dataset.task]).filter(Boolean))
      targets.set(new URL(path,base).pathname, new Set(identifiers))
      const anchors=await page.locator('a').evaluateAll(els=>els.map(a=>a.href))
      for(const raw of anchors) {
        const u=new URL(raw)
        if (u.origin !== base.origin) continue
        links.add(u.pathname)
        if (u.hash) fragments.add(u.href)
      }
      const release = page.locator('.reference-bar a')
      const version = await release.locator('b').textContent()
      assert.match(version,/^v\d+\.\d+\.\d+$/)
      assert.ok((await release.getAttribute('href')).endsWith('/releases/tag/'+version))
      const date = release.locator('time')
      assert.match(await date.textContent(),/^\d{4}-\d{2}-\d{2}$/)
      assert.equal(await date.getAttribute('datetime'),await date.textContent())
      assert.equal(await page.locator('#open-guide').count(),1,path)
      assert.equal(await page.locator('html').getAttribute('lang'),prefix?'en':'zh-CN')
      for (const width of [375, 320]) {
        await page.setViewportSize({width,height:812})
        await checkWidth(path)
      }
      if (file === 'prelude.html' || file.startsWith('chapter-')) {
        await checkLesson(page, file === 'prelude.html' ? 0 : Number(file.slice(8,10)))
        await checkWidth(path+' with solutions open')
      }
      for (const cell of await page.locator('.cell').all()) {
        await cell.locator('[data-run]').click()
        await cell.locator('.output[data-finished]').waitFor()
        const output = await cell.locator('.output').textContent()
        assert.ok(!await cell.locator('.output.error').count(),path+': '+output)
        snippets++
      }
    }
    await checkMatrixFocus(page,new URL(prefix,base))
    await visit(prefix+'index.html')
    await checkGuide(page)
    const cost = await page.locator('[data-price=shared]').textContent()
    await page.locator('.handle').first().press('ArrowRight')
    assert.notEqual(await page.locator('[data-price=shared]').textContent(),cost)
    await page.click('[data-home]')
    assert.equal(await page.locator('[data-price=shared]').textContent(),cost)
    await visit(prefix+'lab.html')
    await page.click('#right-triangle')
    assert.equal(await page.locator('#width').textContent(),'4.000')
    await page.locator('#angle').press('End')
    await page.selectOption('[name=q]','8')
    const triple=Number(await page.locator('[data-price=shared]').textContent())
    assert.equal(triple,18)
    await page.click('a[href="#matrix"]')
    await page.locator('#power').waitFor({state:'visible'})
    await page.locator('#power').press('End')
    assert.equal(await page.locator('#optimal').textContent(),'2.2500')
    await checkWidth('matrix')
    await page.click('a[href="#memory"]')
    await page.locator('.matrix button').last().click()
    assert.equal(await page.locator('#query').textContent(),'(7, 7)')
    await checkWidth('memory')
    await page.click('#language')
    assert.ok(page.url().endsWith('lab.html#memory'))
    await visit(prefix+'experiments.html')
    assert.equal(await page.locator('.chapters .card').count(),8)
    await page.click('.card[href="digits.html"]')
    await page.locator('#winner:not(:empty)').waitFor()
    assert.equal(await page.textContent('#winner'),'0')
    await page.selectOption('#offset','-1')
    assert.equal(await page.textContent('#winner'),'2')
    await page.selectOption('#classifier','dense_aug')
    assert.equal(await page.textContent('#winner'),'0')
    const confidence=await page.textContent('#confidence')
    await page.click('#clear')
    await page.locator('#pixels button').first().click()
    assert.match(await page.locator('#pixels button').first().getAttribute('aria-label'),/16\/16/)
    assert.notEqual(await page.textContent('#confidence'),confidence)
    await page.click('#restore')
    assert.equal(await page.textContent('#confidence'),confidence)
    await page.click('.pager a.primary')
    await page.locator('#p-transformer:not(:empty)').waitFor()
    assert.equal(await page.textContent('#p-transformer'),'99.972%')
    await page.selectOption('#rotation','180')
    assert.equal(await page.textContent('#p-transformer'),'0.031%')
    assert.equal(await page.textContent('#p-transformer_aug'),'99.073%')
    assert.equal(await page.textContent('#area2'),'122')
    await page.check('#mirror')
    assert.equal(await page.textContent('#area2'),'-122')
    await page.selectOption('#pair',{value:'1'})
    assert.equal(await page.textContent('#area2'),'-177')
    await page.click('.pager a.primary')
    await page.locator('#estimate:not(:empty)').waitFor()
    assert.equal(await page.textContent('#estimate'),'0.3974')
    await page.selectOption('#budget','50')
    assert.equal(await page.textContent('#estimate'),'-0.5000')
    await page.selectOption('#decomposition','pairs')
    assert.equal(await page.textContent('#estimate'),'-1.2722')
    await page.locator('#slice button').last().click()
    assert.match(await page.textContent('#position'),/7, 7/)
    await visit(prefix+'discovery.html')
    assert.equal(await page.textContent('#strict'),'6/16')
    assert.equal(await page.textContent('#degrees'),'271.45°')
    await page.click('[data-symbol="7"]')
    assert.equal(await page.textContent('#degrees'),'268.86°')
    await page.selectOption('#seed','4')
    assert.equal(await page.textContent('#strict'),'16/16')
    await page.selectOption('#encoding','original')
    assert.equal(await page.textContent('#visible'),'7')
    await visit(prefix+'joint.html')
    assert.equal(await page.textContent('#wins'),'64/64')
    assert.equal(await page.textContent('#exposure'),'200')
    assert.equal(await page.textContent('#joint-query'),'(5, 5) → (2, 5)')
    assert.equal(await page.textContent('#signs'),'4/4')
    await page.selectOption('#regime','split')
    assert.equal(await page.textContent('#wins'),'48/64')
    assert.equal(await page.textContent('#exposure'),'0')
    assert.equal(await page.textContent('#signs'),'2/4')
    await page.click('[data-query="4"]')
    assert.equal(await page.textContent('#joint-query'),'(0, 4) → (4, 4)')
    await page.selectOption('#joint-model','transformer')
    await page.selectOption('#joint-seed','1')
    await page.locator('#contest button').last().click()
    assert.equal(await page.textContent('#joint-query'),'(7, 7) → (6, 7)')
    await page.click('#language')
    await page.locator('#joint-query:not(:empty)').waitFor()
    assert.equal(await page.textContent('#joint-query'),'(7, 7) → (6, 7)')
    assert.equal(await page.inputValue('#regime'),'split')
    assert.equal(await page.inputValue('#joint-model'),'transformer')
    assert.equal(await page.inputValue('#joint-seed'),'1')
    await visit(prefix+'renaming.html')
    assert.equal(await page.textContent('#hardCount'),'46/80')
    await page.selectOption('#codebook','2029')
    assert.equal(await page.textContent('#hardCount'),'18/80')
    await page.selectOption('#policy','matched')
    assert.equal(await page.textContent('#hardCount'),'42/80')
    await page.selectOption('#codebook','2026')
    assert.equal(await page.textContent('#hardCount'),'42/80')
    await page.selectOption('#policy','cyclic')
    assert.equal(await page.textContent('#rate-strict'),'65.06%')
    await page.selectOption('#policy','phases')
    await page.selectOption('#trial','1')
    await page.selectOption('#trace','5')
    assert.equal(await page.textContent('#renamed'),'0')
    assert.equal(await page.textContent('#hardCount'),'6/16')
    assert.equal(await page.textContent('#rate-accuracy'),'90.33%')
    await page.reload()
    assert.equal(await page.textContent('#renamed'),'0')
    assert.equal(await page.textContent('#hardCount'),'6/16')
    await visit(prefix+'joint.html#i=8&j=0&model=bogus')
    assert.equal(await page.textContent('#wins'),'64/64')
    assert.equal(await page.textContent('#joint-query'),'(5, 5) → (2, 5)')
    await visit(prefix+'compare.html')
    for(const task of ['crossed','aligned','mixed']){
      await page.click(`a[href="#${task}"]`)
      await page.locator(`[data-task=${task}] [data-target=true]`).click()
      await page.selectOption('#metric','loss')
      await page.locator('#checkpoint').press('End')
      assert.equal(await page.locator('#step').textContent(),'200')
      await checkWidth(task)
    }
    await visit(prefix+'research.html')
    for(const [id,count] of [['off','0/64'],['flipped','16/64'],['fitted','64/64']]){
      await page.click('#'+id)
      assert.equal(await page.locator('#stat0').textContent(),count)
    }
  }
  await checkPythonCells(page, base)
  for (const fragment of fragments) {
    const {pathname, hash} = new URL(fragment)
    if (hash.includes('=') && /\/(joint|renaming)\.html$/.test(pathname)) {
      await checkCourseTrial(page,fragment)
      continue
    }
    if (!targets.get(pathname)?.has(decodeURIComponent(hash.slice(1)))) failed.push('Unknown target '+fragment)
  }
  for (const link of links) {
    assert.ok(link.startsWith(base.pathname), 'Outside project '+link)
    if (link.endsWith('.html')) {
      if (!targets.has(link)) failed.push('Unknown page '+link)
      continue
    }
    const response = await page.request.get(new URL(link,base).href)
    assert.ok(response.ok(), `${link} returned ${response.status()}`)
    const expected = readFileSync('dist/'+link.slice(base.pathname.length))
    assert.ok((await response.body()).equals(expected), 'Download differs from build '+link)
  }
  assert.deepEqual(failed,[])
  console.log(`${pages.length*2} pages, ${links.size} internal targets, ${fragments.size} anchors, ${formulas} formulas, ${snippets} Python cells. Passed in ${engine.name()} on desktop and mobile layouts.`)
} finally {
  await browser.close()
}
