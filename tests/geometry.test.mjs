import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exponent, prices, retrieve, shadow} from '../site/assets/math.js'
import {sweep} from '../site/assets/cyclic.js'

test('label costs follow lengths and log2, including degenerate triangles',()=>{
  const triangle = [[0,0],[3,0],[0,4]]
  assert.deepEqual(prices(triangle,2),{sides:[3,5,4],shared:6,independent:12})
  assert.equal(prices(triangle,8).shared,18)
  assert.equal(prices([[0,0],[2,0],[5,0]],2).shared,5)
  assert.equal(prices([[3,4],[3,4],[3,4]],8).shared,0)
})

test('rectangular arithmetic exponent meets both endpoints and the dual exponent',()=>{
  assert.equal(exponent(0),2)
  assert.equal(exponent(.5),2)
  assert.equal(exponent(.75),25/12)
  assert.equal(exponent(1),2.25)
})

test('softmax is normalized and its best address stays fixed',()=>{
  for (let i=0;i<8;i++) for(let j=0;j<8;j++){
    const weights=retrieve(8,i,j,1)
    assert.ok(Math.abs(weights.reduce((x,y)=>x+y)-1)<1e-14)
    assert.equal(weights.indexOf(Math.max(...weights)),i*8+j)
    assert.ok(retrieve(8,i,j,10)[i*8+j]>weights[i*8+j])
  }
})

test('distinguish a shared rule, a sign error and ties across all queries',()=>{
  for (const [w,count] of [[[1,1,0,0],64],[[0,1,1,0],16],[[0,1,0,0],0]]) {
    const {queries}=sweep(w)
    assert.equal(queries.filter(q=>q.held).length,16)
    assert.equal(queries.filter(q=>q.gap>0).length,count)
  }
})

test('each trained four-feature scorer satisfies the analytic margin bound',()=>{
  const trials=readFileSync('data/transfer_runs.csv','utf8').trim().split('\n')
  const candidates=trials.filter(row=>row.startsWith('unseen,candidates,'))
  assert.equal(candidates.length,5)
  for (const row of candidates) {
    const [a,u,v,b]=row.split(',').slice(-4).map(Number)
    const {minimum,bound}=sweep([a,b,u,v])
    assert.ok(minimum>=bound && bound>0)
  }
})

test('average projected width gives half the perimeter for a 3–4–5 triangle',()=>{
  const count=4096
  let total=0
  for(let i=0;i<count;i++){
    const {low,high}=shadow([[0,0],[3,0],[0,-4]],(i+.5)*Math.PI/count)
    total+=high-low
  }
  assert.ok(Math.abs(total*Math.PI/(2*count)-6)<1e-6)
})
