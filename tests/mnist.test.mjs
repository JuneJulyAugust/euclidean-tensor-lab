import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decompose, predict, scores, template} from '../site/assets/mnist-model.js'
import {mnist} from '../site/mnist.mjs'

const {models, examples, testSize} = JSON.parse(readFileSync('data/mnist.json','utf8'))

test('the browser reproduces all five models on the twelve PyTorch reference images', () => {
  assert.deepEqual(models.map(model=>model.id), ['rank1','rank4','rank8','dense','cnn'])
  assert.equal(new Set(examples.map(item=>item.index)).size,12)
  for (const {index,label,pixels,logits} of examples) {
    assert.equal(pixels.length,28*28)
    for (const model of models) {
      const expected = logits[model.id]
      const values = scores(model,pixels)
      assert.equal(predict(values),predict(expected),model.id+' #'+index)
      // PyTorch uses float32. Allow one tenth of the last decimal displayed for scores.
      for (const [digit, score] of values.entries()) {
        assert.ok(Math.abs(score-expected[digit]) < 0.0001,[model.id,index,digit,label,score,expected[digit]])
      }
    }
  }
})

test('the worked seven uses the real first row of ink and its learned weights', () => {
  const sample = examples[7]
  assert.equal(sample.index,0)
  const full = models.find(m=>m.id==='dense')
  const weights = template(full,7)
  const terms = sample.pixels.map((p,i)=>p/255*weights[i])
  const first = 7*28 + 6
  assert.equal(sample.pixels.findIndex(Boolean),first)
  assert.deepEqual(sample.pixels.slice(first,first+6), [84,185,159,151,60,36])
  assert.deepEqual(Array.from(weights.slice(first,first+6),v=>Number(v.toFixed(6))),
    [0.233001,0.250724,0.168809,0.257257,0.232221,0.255869])
  assert.equal(terms.slice(0,8*28).reduce((a,b)=>a+b).toFixed(6),'0.607008')
  assert.equal(terms.slice(8*28).reduce((a,b)=>a+b).toFixed(6),'8.110300')
  assert.equal(full.weights.bias[7].toFixed(6),'0.448557')
  assert.equal(sample.logits.dense[7].toFixed(3),'9.166')
  const factored = models.find(m=>m.id==='rank1')
  assert.equal(factored.weights.u[7*28+7].toFixed(6),'0.352947')
  assert.equal(factored.weights.v[7*28+6].toFixed(6),'0.351982')
  assert.equal((template(factored,7)[first]*84/255).toFixed(6),'0.040923')
})

test('each partial template scores the displayed pixels with the bias included once', () => {
  for (const model of models.filter(m => m.weights.u)) {
    for (const {label,pixels,logits} of examples) {
      const parts = decompose(model,label,pixels)
      assert.equal(parts.length, Number(model.id.slice(4)))
      for (const {u,v,weights,cumulative,score} of parts) {
        assert.equal(u.length, 28)
        assert.equal(v.length, 28)
        let expected = model.weights.bias[label]
        for (let i = 0; i < pixels.length; i++) {
          assert.equal(weights[i],u[Math.floor(i/28)] * v[i%28])
          expected += pixels[i]/255 * cumulative[i]
        }
        assert.ok(Math.abs(expected-score) < 1e-10)
      }
      assert.deepEqual(parts.at(-1).cumulative,template(model,label))
      assert.ok(Math.abs(parts.at(-1).score-logits[model.id][label]) < 0.0001)
    }
  }
})

test('the second and eighth worked terms agree with the trained models', () => {
  const {pixels} = examples[7]
  const [,second] = decompose(models[1],7,pixels)
  assert.equal(second.weights[7*28+6].toFixed(6),'0.054705')
  assert.equal(second.points.toFixed(6),'2.358582')
  assert.equal(second.score.toFixed(6),'5.959935')
  const eighth = decompose(models[2],7,pixels).at(-1)
  assert.equal(eighth.points.toFixed(6),'-0.171061')
  assert.equal(eighth.score.toFixed(6),'10.233055')
})

test('both MNIST lessons show recorded counts, means and the same runnable examples', () => {
  const cells = ['zh','en'].map(lang => {
    const html = mnist((zh,en)=>lang==='zh'?zh:en)
    assert.doesNotMatch(html,/katex-error|\$/)
    for (const {parameters,runs} of models) {
      const counts = runs.map(r=>r.correct)
      const mean = counts.reduce((a,b)=>a+b)*100/(counts.length*testSize)
      assert.ok(html.includes(parameters.toLocaleString('en-US')))
      assert.ok(html.includes(counts.map(n=>n.toLocaleString('en-US')).join(' / ')))
      assert.ok(html.includes(mean.toFixed(2)+'%'))
    }
    return [...html.matchAll(/<textarea[^>]*>([\s\S]+?)<\/textarea>/g)].map(m=>m[1])
  })
  assert.equal(cells[0].length,4)
  assert.deepEqual(cells[0],cells[1])
})

test('the post-training studies account for both directions of changed answers',()=>{
  for (const [file, size, ranks, gains] of [
    ['template_study',10000,[1,4,8,28],[117,127,114]],
    ['template_validation',5000,[4],[45,40,42]]
  ]) {
    const [header,...lines] = readFileSync('data/'+file+'.csv','utf8').trim().split('\n')
    assert.equal(header,'seed,rank,mode,baseline,correct,changed,lost,gained,certified')
    assert.equal(lines.length,3*ranks.length*2)
    for (const seed of [0,1,2]) for (const rank of ranks) {
      const counts = ['raw','centered'].map(mode=>{
        const rows = lines.filter(row=>row.startsWith([seed,rank,mode,''].join(',')))
        assert.equal(rows.length,1)
        const [baseline,correct,changed,lost,gained,certified] = rows[0].split(',').slice(3).map(Number)
        assert.equal(correct,baseline-lost+gained)
        assert.ok(changed>=lost+gained)
        assert.ok(certified<=size-changed)
        if (rank===28) assert.equal(changed,0)
        return {baseline,correct}
      })
      assert.equal(counts[0].baseline,counts[1].baseline)
      if (rank===4) assert.equal(counts[1].correct-counts[0].correct,gains[seed])
      if (rank===8) assert.equal(counts[1].correct-counts[0].correct,[5,-3,-19][seed])
    }
  }
})
