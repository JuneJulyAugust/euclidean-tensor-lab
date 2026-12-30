import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {release} from './layout.mjs'

const numeric = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const tags = execFileSync('git',['tag','--list','v*','--sort=-version:refname'],{encoding:'utf8'})
const previous = tags.split('\n').find(tag=>numeric.test(tag))
assert.ok(previous, 'Fetch existing version tags before preparing a release.')
assert.match(release.tag,numeric)
const version = tag=>tag.slice(1).split('.').map(Number)
const before = version(previous), next = version(release.tag)
const change = next.findIndex((n,i)=>n!==before[i])
assert.ok(change>=0 && next[change]>before[change], 'Bump the site version beyond '+previous)
const today = new Date().toISOString().slice(0,10)
assert.equal(release.date, today, 'Use the UTC publication date.')
for (const folder of ['dist','dist/en']) {
  const index = readFileSync(folder+'/index.html','utf8')
  assert.ok(index.includes('/releases/tag/'+release.tag+'"') && index.includes('<time datetime="'+today+'">'),
    'Rebuild before publishing.')
}
console.log(`${previous} → ${release.tag} · ${release.date}`)
