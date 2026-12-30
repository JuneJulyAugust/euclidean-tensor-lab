import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

async function checkBounds(page) {
  const pair = JSON.parse(readFileSync('data/probe_pair.json','utf8'))
  const spectrum = pair.singular_values
  assert.equal(await page.locator('#minimax i').count(), spectrum.length)
  assert.equal(await page.inputValue('#probe-m'),'2')
  assert.equal(await page.inputValue('#probe-rank'),'4')
  for (const [m,r] of [[2,4],[1,4],[1,1],[1,28],[2,28],[2,14],[2,4]]) {
    if (await page.inputValue('#probe-m') !== String(m)) await page.fill('#probe-m',String(m))
    if (await page.inputValue('#probe-rank') !== String(r)) await page.selectOption('#probe-rank',String(r))
    const kept = Math.min(m*r,spectrum.length)
    const discarded = spectrum.slice(kept).reduce((sum,x)=>sum+x*x,0)
    const error = pair.radius * Math.sqrt(discarded)
    assert.equal(await page.textContent('#probe-count'),String(m))
    assert.equal(await page.locator('#minimax i.kept').count(),kept)
    assert.deepEqual((await page.textContent('#probe-limit')).match(/\d+(?:\.\d+)?/g),[String(kept),error.toFixed(6)])
  }

  await page.locator('#probe-radius').filter({hasText:pair.radius.toFixed(3)}).waitFor()
  // The reference scores are for the two endpoints. The linear score gap is zero at their midpoint.
  for (const step of [0,25,50]) {
    await page.fill('#probe-step',String(step))
    const radius = step/1000
    assert.equal(await page.textContent('#probe-radius'),radius.toFixed(3))
    for (const [index,side] of ['minus','plus'].entries()) {
      const scores = pair.scores[index]
      const expected = (scores[7]-scores[0])*radius/pair.radius
      assert.equal(await page.textContent('#margin-'+side),expected.toFixed(4))
    }
    const delta = Number((await page.textContent('#probe-change')).split(' ').at(-1))
    assert.ok(delta >= 0 && delta < 1e-12, '64 hidden readings changed by '+delta)
    if (step===0) assert.equal(delta,0)
  }
}

function records(split) {
  const [keys,...rows] = readFileSync('data/probe_'+split+'.csv','utf8').trim().split(/\r?\n/).map(line=>line.split(','))
  return rows.map(values=>Object.fromEntries(keys.map((key,i)=>[key,values[i]])))
}

async function checkRepair(page) {
  const data = {runs:records('runs'),validation:records('validation')}
  await page.locator('#pair-total').filter({hasText:/\d+ (张图|images)/}).waitFor()
  const digits = row => row.a+' / '+row.b
  const pairs = data.runs.filter(row=>row.seed==='0').map(digits)
  assert.equal(pairs.length,45)
  assert.deepEqual(await page.locator('#probe-digits option').allTextContents(),pairs)

  // Change one field per step so a missing change handler cannot be masked by another control.
  const variants = ['base','leading','projected','weighted_base','weighted_leading','weighted_projected','diagonal']
  const settings = {split:'runs',seed:'0',digits:'0 / 7'}
  for (const [name,value] of Object.entries(settings)) assert.equal(await page.inputValue('#probe-'+name),value)
  for (const change of [null,['digits','8 / 9'],['seed','2'],['split','validation'],['seed','1'],['digits','0 / 7'],['seed','0'],['split','runs']]) {
    if (change) {
      const [name,value] = change
      await page.selectOption('#probe-'+name,value)
      settings[name] = value
    }
    const record = data[settings.split].find(row=>row.seed===settings.seed && digits(row)===settings.digits)
    assert.ok(record,JSON.stringify(settings))
    assert.deepEqual((await page.textContent('#pair-total')).match(/\d+/g),[record.images,record.teacher_correct])
    const rows = await page.locator('#pair-results [data-variant]').evaluateAll(elements =>
      elements.map(row => [row.dataset.variant,...Array.from(row.querySelectorAll('td'),td=>td.textContent)]))
    assert.deepEqual(rows,variants.map(key=>[key,
      Math.sqrt(record[key+'_sse']/record.images).toFixed(3),record[key+'_agree'],record[key+'_correct']]))
  }
}

async function checkJoint(page) {
  assert.equal(await page.inputValue('#joint-pairs'),'1')
  assert.equal(await page.textContent('#joint-length'),'0.75')
  const bounds = page.locator('#joint dd')
  assert.deepEqual(await bounds.allTextContents(),['28','38','10'])
  assert.match(await page.textContent('#joint-decision'),/三指标下界至少一样强|three-index bound is at least as strong/)
  await page.selectOption('#joint-pairs','5')
  assert.deepEqual(await bounds.allTextContents(),['17,210,368','22,947,158','7,886,280'])
  await page.fill('#joint-gap','0.5')
  assert.equal(await page.textContent('#joint-length'),'0.50')
  assert.deepEqual(await bounds.allTextContents(),['17,210,368','22,947,158','46,696,356'])
  assert.match(await page.textContent('#joint-decision'),/欧氏下界更强|Euclidean bound is stronger/)
}

export async function checkProbes(page,file) {
  if (file==='bounds.html') await checkBounds(page)
  if (file==='repair.html') await checkRepair(page)
  if (file==='crossing.html') await checkJoint(page)
}
