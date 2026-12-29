import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {classify, shiftColumns, strictWins, rankKeys} from '../site/assets/study-math.js'

const {demo}=JSON.parse(readFileSync('data/digits.json','utf8'))
test('browser linear scores match PyTorch for all templates and all ten digits',()=>{
  for(const template of Object.values(demo.linear)) {
    demo.pixels.forEach((image,i)=>{
      const {scores,probabilities,winner}=classify(image,template)
      const expected=template.scores[i]
      scores.forEach((s,j)=>assert.ok(Math.abs(s-expected[j])<1e-5))
      assert.equal(winner,expected.indexOf(Math.max(...expected)))
      assert.ok(Math.abs(probabilities.reduce((a,b)=>a+b)-1)<1e-12)
    })
  }
})

test('shifting the first zero preserves ink and changes the clean linear prediction',()=>{
  const image=demo.pixels[0]
  assert.equal(classify(image,demo.linear.dense).winner,0)
  for(const offset of [-1,1]){
    const shifted=shiftColumns(image,offset)
    assert.deepEqual(shiftColumns(shifted,-offset),image)
    assert.equal(classify(shifted,demo.linear.dense).winner,offset===-1?2:7)
    assert.equal(classify(shifted,demo.linear.dense_aug).winner,0)
  }
})

test('shifting never wraps across a row or mutates a source sample',()=>{
  const image=Array.from({length:64},(_,i)=>i+1)
  const left=shiftColumns(image,-1)
  const right=shiftColumns(image,1)
  for(let i=0;i<8;i++) {
    assert.equal(left[i*8+7],0)
    assert.equal(right[i*8],0)
  }
  assert.deepEqual(left.slice(0,8),[2,3,4,5,6,7,8,0])
  assert.deepEqual(right.slice(-8),[0,57,58,59,60,61,62,63])
  assert.equal(image[0],1)
})

test('all learned circles recover the strict wins recorded by the trainer',()=>{
  const {config,phases}=JSON.parse(readFileSync('data/discovery.json','utf8'))
  const runs=readFileSync('data/discovery_runs.csv','utf8').trim().split('\n').map(line=>line.split(','))
  for(const {seed,encoding,angles,weights} of phases){
    const row=runs.find(([labels,model,s,split])=>labels===encoding && model==='phases' && Number(s)===seed && split==='unseen')
    const ordered=encoding==='permuted'?config.permutation.map(i=>angles[i]):angles
    assert.equal(strictWins(ordered,weights[0]),Number(row[runs[0].indexOf('strict_correct')]))
  }
  assert.equal(strictWins(Array(8).fill(0),1),0)
})

test('strict contests rank every candidate against the best rival, including ties',()=>{
  const {records,fits,coverage}=JSON.parse(readFileSync('data/joint.json','utf8'))
  for(const fit of fits){
    const sameRun=r=>r.seed===fit.seed && r.regime===fit.regime
    const {counts}=coverage.find(sameRun)
    const results=fit.scores.map(rankKeys)
    for(const record of records.filter(r=>sameRun(r) && r.model===fit.model)){
      const group=results.filter((_,n)=>record.split==='all'||(record.split==='seen')===(counts[n]>0))
      assert.equal(group.length,record.queries)
      assert.equal(group.filter(q=>q.win).length,record.strict_correct)
    }
  }
  const tie=rankKeys([2,3,0,1,3,1,1,0],1)
  assert.ok(tie.tie && !tie.win)
})
