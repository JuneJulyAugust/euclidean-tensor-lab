import {crossing} from './math.js'

const zh = document.documentElement.lang.startsWith('zh')
const byId = id => document.getElementById(id)
const put = (id, text) => { byId(id).textContent = text }
const dataURL = file => new URL('../data/'+file, import.meta.url)

async function download(name) {
  const response = await fetch(dataURL(name))
  if (!response.ok) throw Error(name+' · '+response.status)
  return response
}

function spectrum() {
  const values = JSON.parse(byId('spectrum-data').textContent)
  const count = byId('probe-m')
  const rank = byId('probe-rank')
  function draw() {
    const k = Math.min(values.length, count.value * rank.value)
    const error = (0.05 * Math.hypot(...values.slice(k))).toFixed(6)
    put('probe-count', count.value)
    byId('minimax').querySelectorAll('i').forEach((bar,i)=>bar.classList.toggle('kept',i<k))
    put('probe-limit', zh ? `保留 ${k} 项，最小最坏分差误差 ${error}` : `Keep ${k} terms · Minimum worst-case gap error ${error}`)
  }
  count.oninput = rank.onchange = draw
  draw()
}

function paint(side, pixels, signed=false) {
  const context = byId('probe-'+side).getContext('2d')
  const frame = context.createImageData(28,28)
  const maximum = Math.max(...pixels.map(Math.abs))
  pixels.forEach((value,i)=>{
    const tint = value > 0 ? [32,77,222] : [198,79,20]
    const channels = signed ? tint.map(x=>255+(x-255)*Math.abs(value)/maximum) : Array(3).fill(255*value)
    frame.data.set([...channels,255],4*i)
  })
  context.putImageData(frame,0,0)
}

async function witness() {
  const pair = await (await download('probe_pair.json')).json()
  const [teacher] = await (await download('mnist_dense_seeds.json')).json()
  const {center,direction,u,v} = pair
  const step = byId('probe-step')
  paint('diff',direction,true)
  put('margin-diff','±')
  const filters = u.map((column,j)=>column.flatMap(x=>v[j].map(y=>x*y)))
  const score = (x, digit) => x.reduce((s,p,i)=>s+p*teacher.weight[digit*784+i], teacher.bias[digit])
  function draw() {
    const radius = step.value / 1000
    put('probe-radius',radius.toFixed(3))
    const points = [-1,1].map(sign=>center.map((x,i)=>x+sign*radius*direction[i]))
    for (const [i,key] of ['minus','plus'].entries()) {
      const x = points[i]
      paint(key,x)
      const gap = score(x,7)-score(x,0)
      put('margin-'+key,radius===0?'0.0000':gap.toFixed(4))
    }
    const readings = points.map(x=>filters.map((f,j)=>f.reduce((s,w,i)=>s+x[i]*w,pair.hidden_bias[j])))
    const delta = Math.max(...readings[0].map((x,i)=>Math.abs(x-readings[1][i])))
    put('probe-change',(zh?'64 个读数的最大差值 ':'Max change over 64 readings ')+delta.toExponential(2))
  }
  step.oninput = draw
  draw()
}

async function comparison() {
  const split=byId('probe-split'), seed=byId('probe-seed'), digits=byId('probe-digits')
  const records={}
  for (const key of ['runs','validation']) {
    const csv=await (await download('probe_'+key+'.csv')).text()
    const [names,...rows]=csv.trim().split('\n').map(line=>line.split(','))
    records[key]=rows.map(row=>Object.fromEntries(names.map((name,i)=>[name,Number(row[i])])))
  }
  for (const row of records.runs.filter(row=>row.seed===0)) {
    const pair = row.a+' / '+row.b
    digits.add(new Option(pair,pair))
  }
  digits.value='0 / 7'
  function draw() {
    const row=records[split.value].find(r=>r.seed===Number(seed.value) && r.a+' / '+r.b===digits.value)
    put('pair-total',zh?`${row.images} 张图 · 参照分类器答对 ${row.teacher_correct} 张`:`${row.images} images · Reference classifier correct on ${row.teacher_correct}`)
    for(const tr of document.querySelectorAll('[data-variant]')) {
      const key = tr.dataset.variant
      const [error,agree,correct]=tr.querySelectorAll('td')
      error.textContent=Math.sqrt(row[key+'_sse']/row.images).toFixed(3)
      agree.textContent=row[key+'_agree']
      correct.textContent=row[key+'_correct']
    }
  }
  split.onchange=seed.onchange=digits.onchange=draw
  draw()
}

function joint() {
  const pairs=byId('joint-pairs'), gap=byId('joint-gap')
  function draw() {
    const d=28**Number(pairs.value)
    const bits=Math.log2(d)
    const {bound}=crossing(Number(gap.value),bits)
    const price=Math.ceil(2*2**(bound*bits))
    const triangle=Math.ceil(4*d/3)
    put('joint-length',Number(gap.value).toFixed(2))
    for(const [key,value] of [['size',d],['triangle',triangle],['geometry',price]]) {
      put('joint-'+key,value.toLocaleString('en-US'))
    }
    put('joint-decision',price>triangle
      ? (zh?'这次欧氏下界更强。':'The Euclidean bound is stronger here.')
      : (zh?'这次三指标下界至少一样强。':'The three-index bound is at least as strong here.'))
  }
  gap.oninput=pairs.onchange=draw
  draw()
}

function showError(id,error) {
  put(id,(zh?'数据载入失败，请刷新。':'Could not load data. Reload to retry. ')+error.message)
}
if (byId('minimax')) spectrum()
if (byId('blind-pair')) witness().catch(error=>showError('probe-change',error))
if (byId('pair-results')) comparison().catch(error=>showError('pair-total',error))
if (byId('joint')) joint()
