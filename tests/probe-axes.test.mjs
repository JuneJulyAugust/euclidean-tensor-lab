import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

function records(file) {
  const [header,...rows] = readFileSync('data/'+file+'.csv','utf8').trim().split(/\r?\n/).map(line=>line.split(','))
  return rows.map(values=>Object.fromEntries(header.map((key,i)=>[key,key==='split'?values[i]:Number(values[i])])))
}

test('row and column comparisons reproduce the archived controls, pooled errors and digit exceptions',()=>{
  const rows = records('probe_axes')
  assert.equal(rows.length,270)
  const pair = r=>[r.seed,r.a,r.b]
  const arms = ['diagonal','row','column','full']
  for (const [split,file,images,interaction] of [
    ['test','probe_runs',90000,[0.166646,0.232981,0.104346]],
    ['validation','probe_validation',45000,[0.221778,0.161162,0.258548]]
  ]) {
    const archive = new Map(records(file).map(r=>[pair(r).join(),r]))
    for (const seed of [0,1,2]) {
      const group = rows.filter(r=>r.split===split && r.seed===seed)
      assert.equal(group.length,45)
      for (const r of group) {
        const key = pair(r).join()
        const old = archive.get(key)
        assert.ok(archive.delete(key),key)
        assert.deepEqual([r.images,r.teacher_correct],[old.images,old.teacher_correct])
        for (const metric of ['sse','norm','agree','correct']) {
          assert.equal(r['diagonal_'+metric],old['diagonal_'+metric])
          assert.equal(r['full_'+metric],old['weighted_projected_'+metric])
        }
      }
      const sum = field=>group.reduce((total,r)=>total+r[field],0)
      assert.equal(sum('images'),images)
      const [d,r,c,f] = arms.map(arm=>sum(arm+'_sse')/images)
      assert.ok(d>r && d>c && r>f && c>f)
      assert.ok(split==='test' && seed===0 ? c<r : r<c)
      assert.equal(Number((f-r-c+d).toFixed(6)),interaction[seed])
    }
  }
  const official = rows.filter(r=>r.split==='test')
  assert.equal(official.filter(r=>r.full_sse<Math.min(r.diagonal_sse,r.row_sse,r.column_sse)).length,122)
  assert.equal(official.filter(r=>r.full_sse<r.diagonal_sse && r.full_correct<r.diagonal_correct).length,37)
  assert.deepEqual(official.filter(r=>r.full_sse>r.diagonal_sse).map(pair),[[1,3,5]])
  assert.equal(official.filter(r=>r.full_sse<r.diagonal_sse).length,134)

  const cases = records('probe_axis_cases')
  const zeroSeven = official.find(r=>r.seed===0 && r.a===0 && r.b===7)
  assert.equal(zeroSeven.diagonal_correct-zeroSeven.full_correct,cases.length)
  assert.deepEqual(cases.map(r=>[r.index,r.label]),[[717,0],[1494,7],[4065,0]])
  for (const r of cases) {
    assert.deepEqual([r.split,...pair(r)],['test',0,0,7])
    assert.ok(r.teacher_margin>0)
    assert.equal(r.diagonal_margin>=0,r.label===0)
    assert.equal(r.full_margin>=0,r.label===7)
  }
  const image = cases[0]
  assert.deepEqual(['teacher',...arms].map(name=>Number(image[name+'_margin'].toFixed(6))),
    [0.138361,2.501222,-1.335298,1.678003,-0.427457])
  assert.ok(Math.abs(image.full_margin-image.teacher_margin)<Math.abs(image.diagonal_margin-image.teacher_margin))
})
