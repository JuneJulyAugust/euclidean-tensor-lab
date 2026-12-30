import test from 'node:test'
import assert from 'node:assert/strict'
import {crossing, prices, shadow} from '../site/assets/math.js'

test('label costs follow lengths and log2, including degenerate triangles',()=>{
  const triangle = [[0,0],[3,0],[0,4]]
  assert.deepEqual(prices(triangle,2),{sides:[3,5,4],shared:6,independent:12})
  assert.equal(prices(triangle,8).shared,18)
  assert.equal(prices([[0,0],[2,0],[5,0]],2).shared,5)
  assert.equal(prices([[3,4],[3,4],[3,4]],8).shared,0)
})

test('two binary splits reconstruct all 16 patterns and fail for three labels',()=>{
  const pair=(i,j,k,l)=>Number(i===l && j===k)+(i-j)*(k-l)
  for (let n=0;n<16;n++) {
    const [i,j,k,l]=n.toString(2).padStart(4,'0').split('').map(Number)
    assert.equal(pair(i,j,k,l),Number(i===k && j===l))
  }
  assert.equal(pair(0,2,0,2),4)
})

test('one drawing rules out a budget that the other drawing cannot exclude',()=>{
  const result=crossing(.5,32)
  assert.equal(result.target.toFixed(3),'90.510')
  assert.equal(result.budget.toFixed(3),'89.554')
  assert.ok(result.bound>1)
  assert.ok(crossing(1,32).bound<1)
  assert.ok(crossing(.5,1).bound<1)
  for (const bits of [1,8,32,1024]) {
    for (let step=1;step<=20;step++) {
      const {target,budget,bound}=crossing(step/20,bits)
      assert.equal(target>budget,bound>1)
      assert.ok(bound<Math.SQRT2)
    }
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
