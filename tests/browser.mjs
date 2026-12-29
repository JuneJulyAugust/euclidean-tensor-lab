import { chromium } from 'playwright'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const url = process.argv[2] ?? 'http://127.0.0.1:8000/'
const browser = await chromium.launch()
const failed = []
let snippets = 0
let formulas = 0
const pages = readdirSync('dist').filter(f=>f.endsWith('.html'))
const links = new Set()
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
  const {width,view} = await page.evaluate(()=>({width:document.documentElement.scrollWidth,view:innerWidth}))
  if(width>view+1) failed.push(`${name} overflows: ${width} > ${view}`)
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
      const anchors=await page.locator('a').evaluateAll(els=>els.map(a=>a.href))
      for(const raw of anchors) {
        const u=new URL(raw)
        if (u.origin===base.origin) links.add(u.pathname)
      }
      assert.equal(await page.locator('html').getAttribute('lang'),prefix?'en':'zh-CN')
      await page.setViewportSize({width:375,height:812})
      await checkWidth(path)
      for (const cell of await page.locator('.cell').all()) {
        await cell.locator('[data-run]').click()
        await cell.locator('.output').filter({hasNotText:/Starting Python|正在启动/}).waitFor({state:'visible'})
        const output = await cell.locator('.output').textContent()
        assert.ok(!await cell.locator('.output.error').count(),path+': '+output)
        snippets++
      }
    }
    await visit(prefix+'index.html')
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
    await page.click('#language')
    assert.ok(page.url().endsWith('lab.html#memory'))
    await visit(prefix+'experiments.html')
    assert.equal(await page.locator('.chapters .card').count(),6)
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
  for (const link of links) {
    if(!link.startsWith(base.pathname))failed.push('Outside project '+link)
    if(!link.endsWith('.html') && !(await page.request.get(new URL(link,base).href)).ok()) failed.push('Broken '+link)
    if(link.endsWith('.html') && !pages.includes(link.split('/').at(-1)))failed.push('Unknown '+link)
  }
  assert.deepEqual(failed,[])
  console.log(`${pages.length*2} pages, ${links.size} internal targets, ${formulas} formulas, ${snippets} Python cells. Passed in Chromium on desktop and mobile layouts.`)
} finally {
  await browser.close()
}
