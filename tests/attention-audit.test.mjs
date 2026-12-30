import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {criteria, outcomes, rankAudit, readAudit} from '../site/assets/audit-ranking.js'

test('review ties use image order and no label or replacement result in the sort',()=>{
  const rows = [8,3,5].map(index=>({index,gap:1,attention:2,output:2,linear_risk:0}))
  const orders = rankAudit(rows)
  for (const key of criteria) assert.deepEqual(orders[key].map(item=>item.index),[3,5,8])
  assert.deepEqual(rows.map(item=>item.index),[8,3,5])
  assert.throws(()=>readAudit('index,label\n0,7'), /header/)
})

test('the released records reproduce all four rankings and distinguish changes from new errors',()=>{
  const groups = readAudit(readFileSync('data/attention_audit.csv','utf8'))
  const changes = groups.flatMap(rows=>outcomes(rows,'changed'))
  assert.equal(new Set(changes.map(row=>row.index)).size,539)
  assert.equal(changes.length,611)
  assert.equal(outcomes(changes,'lost').length,310)
  assert.equal(outcomes(changes,'fixed').length,198)
  const positive = groups.flat().filter(row=>row.linear_risk>0)
  assert.equal(positive.length,624)
  assert.equal(outcomes(positive,'changed').length,460)
  const totals = groups.map(rows=>{
    const sorted = rankAudit(rows)
    return criteria.map(k=>outcomes(sorted[k].slice(0,1000),'changed').length)
  })
  assert.deepEqual(totals,[[25,19,188,192],[26,40,204,220],[34,41,188,198]])
  const sorted = rankAudit(groups[2])
  const missed = outcomes(sorted.linear_risk.slice(1000),'changed')
  assert.deepEqual(missed.map(r=>r.index),[959])
  assert.deepEqual(criteria.map(k=>sorted[k].indexOf(missed[0])+1),[158,13,195,1356])
})
