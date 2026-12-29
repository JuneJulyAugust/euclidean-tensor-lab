import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {contents, num} from '../site/layout.mjs'
import {guide, render} from '../site/lessons.mjs'

test('English and Chinese lessons render the same executable examples and working math',()=>{
  const files=readdirSync('chapters').filter(name=>name.endsWith('.md'))
  const ids=new Set(files.map(name=>name.replace(/\.(zh|en)\.md$/,'')))
  for(const id of ids){
    const cells=['zh','en'].map(lang=>{
      const html=render((zh,en)=>lang==='zh'?zh:en,id)
      assert.doesNotMatch(html,/katex-error|\$\$/,id)
      const sources=[...html.matchAll(/<textarea[^>]*>([\s\S]+?)<\/textarea>/g)].map(m=>m[1])
      assert.ok(sources.length>0,id)
      return sources
    })
    assert.deepEqual(cells[0],cells[1],id)
  }
})

test('paired chapters have the same steps, displayed derivations and interactive choices', () => {
  for (const path of ['prelude', ...contents.map((_,i) => num(i))]) {
    const versions = ['zh', 'en'].map(lang => {
      const html = render((zh,en) => lang === 'zh' ? zh : en, path)
      assert.doesNotMatch(html, /<!-- example:|\$/, path)
      const headings = [...html.matchAll(/<h2 id="step-(\d+)">(\d+)\./g)]
      assert.ok(headings.length, path)
      for (const [i, [,step,printed]] of headings.entries()) {
        assert.equal(+step,i+1,path)
        assert.equal(step,printed,path)
        assert.ok(html.includes(`href="#step-${step}"`),path)
      }
      const derivations = [...html.matchAll(/<p class='katex-block'>(.*?)<\/p>/gs)].map(m=>m[1])
      assert.ok(derivations.length, path)
      assert.equal(html.match(/class="checkpoint"/g).length, 1)
      return {steps:headings.length, derivations, choices:html.match(/data-answer/g).length}
    })
    assert.deepEqual(versions[0], versions[1],path)
  }
})

test('both math guides render the same worked calculations in order', () => {
  const versions = ['zh','en'].map(lang => {
    const html = guide(lang)
    assert.doesNotMatch(html, /katex-error|\$/)
    return html.split('<details>').slice(1).map(entry =>
      [...entry.matchAll(/<annotation encoding="application\/x-tex">(.+?)<\/annotation>/gs)].map(match => match[1]))
  })
  assert.ok(versions[0].length && versions[0].every(formulas=>formulas.length))
  assert.deepEqual(versions[0],versions[1])
})
