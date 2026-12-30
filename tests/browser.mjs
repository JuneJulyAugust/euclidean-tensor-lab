import { chromium, webkit } from 'playwright'
import {checkGeometry, checkGuide, checkLesson, checkPuzzle, checkResearch} from './course.mjs'
import {release} from '../site/layout.mjs'
import {checkAttention, checkForward} from './attention.mjs'
import {checkAudit} from './attention-audit.mjs'
import {checkHighlights} from './highlights.mjs'
import {checkPath} from './attention-path.mjs'
import {checkDistance} from './attention-distance.mjs'
import {studies} from '../site/neural.mjs'
import {checkHidden} from './hidden.mjs'
import {checkComparison} from './compare.mjs'
import {checkAxes} from './probe-axes.mjs'
import {checkProbes} from './probes.mjs'
import {checkMnist} from './mnist.mjs'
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
    const elements = [document.documentElement, ...document.querySelectorAll('.tabbar, article table, article .katex-display, article .katex-block, article p, .walk .trace, .mnist table, .mnist .katex-display')]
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
      const identifiers = await page.locator('[id],[data-lab]').evaluateAll(elements =>
        elements.flatMap(el => [el.id, el.dataset.lab]).filter(Boolean))
      targets.set(new URL(path,base).pathname, new Set(identifiers))
      const anchors=await page.locator('a').evaluateAll(els=>els.map(a=>a.href))
      for(const raw of anchors) {
        const u=new URL(raw)
        if (u.origin !== base.origin) continue
        links.add(u.pathname)
        if (u.hash) fragments.add(u.href)
      }
      const releaseBar = page.locator('.reference-bar a')
      const version = await releaseBar.locator('b').textContent()
      assert.equal(version,release.tag)
      assert.match(version,/^v\d+\.\d+\.\d+$/)
      assert.ok((await releaseBar.getAttribute('href')).endsWith('/releases/tag/'+version))
      const date = releaseBar.locator('time')
      assert.equal(await date.textContent(),release.date)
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
      if (file === 'index.html') {
        assert.equal(await page.locator('.research-highlight a[href="highlights.html"]').count(),1)
        await checkPuzzle(page)
        await checkGuide(page)
      }
      if (file === 'mnist.html') {
        await checkMnist(page)
        await checkWidth(path+' with solutions open')
      }
      if (file === 'highlights.html') await checkHighlights(page)
      if (file === 'attention-audit.html') {
        await checkAudit(page)
        await checkPath(page)
      }
      if (file === 'network.html') await checkHidden(page)
      if (file === 'attention.html') await checkAttention(page)
      if (file === 'attention-distance.html') await checkDistance(page)
      if (file === 'probe-axes.html') await checkAxes(page)
      if (studies.some(([slug,,,script])=>script==='compare' && file===slug+'.html')) await checkComparison(page)
      await checkProbes(page,file)
      if (studies.some(([slug])=>file===slug+'.html')){
        await page.locator('article details').evaluateAll(details=>details.forEach(item=>{item.open=true}))
        await checkWidth(path+' expanded')
      }
      if (file === 'research.html') await checkResearch(page)
      if (file === 'lab.html') {
        await checkGeometry(page)
        await checkWidth(path+'#triangle')
        await page.click('#language')
        assert.ok(page.url().endsWith('lab.html#triangle'))
        await page.locator('[data-lab=triangle]').waitFor()
      }
      for (const cell of await page.locator('.cell').all()) {
        await cell.locator('[data-run]').click()
        await cell.locator('.output[data-finished]').waitFor()
        const output = await cell.locator('.output').textContent()
        assert.ok(!await cell.locator('.output.error').count(),path+': '+output)
        snippets++
      }
      if (file === 'attention.html') await checkForward(page)
    }
  }
  await checkPythonCells(page, base)
  for (const fragment of fragments) {
    const {pathname, hash} = new URL(fragment)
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
