import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {render} from '../site/lessons.mjs'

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
