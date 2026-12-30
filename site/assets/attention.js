const t = (zh,en) => document.documentElement.lang.startsWith('zh') ? zh : en
const panel = document.querySelector('#attention-trace')
const get = id => panel.querySelector('#attention-'+id)
const sum = values => values.reduce((total,value)=>total+value,0)
const number = x => x !== 0 && Math.abs(x)<0.0001 ? x.toExponential(2) : x.toFixed(5)
const percent = x => x < 0.001 ? '<0.1%' : (100*x).toFixed(1)+'%'
const winner = logits => logits.indexOf(Math.max(...logits))

function attentionRow({q,k,v}, source) {
  const query = q[source]
  const products = k.map(key=>key.map((entry,i)=>entry*query[i]))
  const dots = products.map(sum)
  const scores = dots.map(dot=>dot/Math.sqrt(query.length))
  const maximum = Math.max(...scores)
  const exponents = scores.map(score=>Math.exp(score-maximum))
  const denominator = sum(exponents)
  const weights = exponents.map(x=>x/denominator)
  const contributions = weights.map((weight,i)=>weight*v[i][0])
  return {products,dots,scores,maximum,exponents,denominator,weights,contributions}
}

function draw(canvas, pixels, reverse) {
  const context = canvas.getContext('2d')
  const image = context.createImageData(28,28)
  const flipped = x => (3-Math.floor(x/7))*7 + x%7
  pixels.forEach((p,i)=>{
    const row = Math.floor(i/28), column = i%28
    // Reversing the 4×4 grid flips both grid coordinates, preserving local offsets.
    const j = reverse ? flipped(row)*28+flipped(column) : i
    image.data.set([p,p,p,255],4*j)
  })
  context.putImageData(image,0,0)
}

function grid(name, initial, onChange) {
  const buttons = get(name).querySelectorAll('button')
  function select(index) {
    buttons.forEach((button,i)=>{
      button.tabIndex = i===index ? 0 : -1
      button.setAttribute('aria-pressed',i===index)
    })
  }
  buttons.forEach((button,i)=>{
    button.onclick = () => { select(i); onChange(i) }
    button.onkeydown = event => {
      const moves = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-4, ArrowDown:4}
      if (!Object.hasOwn(moves,event.key)) return
      event.preventDefault()
      const offset = moves[event.key]
      if ((offset===-1 && i%4===0) || (offset===1 && i%4===3)) return
      const next = buttons[i+offset]
      if (next) { next.click(); next.focus() }
    }
  })
  select(initial)
  return buttons
}

function fillTable(id, rows, target) {
  get(id).innerHTML = rows.map((row,i)=>
    `<tr${i===target?' class="attention-selected"':''}><th scope="row">${i}</th>${row.map(x=>`<td>${number(x)}</td>`).join('')}</tr>`
  ).join('')
}

function setup({examples}) {
  const model = get('model')
  const reverse = get('reverse')
  const samples = get('samples')
  let sample = examples[0], source = 5, target = 6
  const queries = grid('source',source,i=>{ source=i; render() })
  const keys = grid('target',target,i=>{ target=i; render() })
  for (const example of examples) {
    const button = document.createElement('button')
    button.dataset.sample = example.index
    button.setAttribute('aria-label',t(`测试图 ${example.index}，数字 ${example.label}`,`Image ${example.index}, digit ${example.label}`))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 28
    draw(canvas,example.pixels,false)
    button.append(canvas,'#'+example.index)
    button.onclick = () => { sample=example; render() }
    samples.append(button)
  }

  function render() {
    const {original,reversed} = sample.models[model.value]
    const trace = reverse.checked ? reversed : original
    const {q,k,v} = trace
    for (const button of samples.children) button.setAttribute('aria-pressed',Number(button.dataset.sample)===sample.index)
    draw(get('source').querySelector('canvas'),sample.pixels,reverse.checked)
    const labels = [t(`原图标签 ${sample.label}`,`Original label ${sample.label}`),
      t(`原序预测 ${winner(original.logits)}`,`Original prediction ${winner(original.logits)}`),
      t(`倒序预测 ${winner(reversed.logits)}`,`Reversed prediction ${winner(reversed.logits)}`)]
    get('prediction').querySelectorAll('span').forEach((item,i)=>{
      item.textContent = labels[i]
      item.setAttribute('aria-current',i===(reverse.checked?2:1))
    })

    const {products,dots,scores,maximum,exponents,denominator,weights,contributions} = attentionRow(trace,source)
    const peak = Math.max(...weights)
    queries.forEach((button,i)=>{
      const patch = reverse.checked ? 15-i : i
      button.setAttribute('aria-label',t(`查询位置 ${i}，原图第 ${patch} 块`,`Query slot ${i}, original patch ${patch}`))
    })
    keys.forEach((button,i)=>{
      const weight = weights[i]
      const scale = weight/peak
      button.style.background = `rgba(32,77,222,${0.06+0.94*scale})`
      // On this blue-to-white ramp, black and white reach equal contrast near 81%.
      button.style.color = scale>0.81 ? 'white' : 'black'
      button.querySelector('b').textContent = percent(weight)
      button.title = t(`位置 ${i} 的权重 ${number(weight)}`,`Weight on slot ${i} is ${number(weight)}`)
      button.setAttribute('aria-label',button.title)
    })
    const weight = weights[target]
    get('path').textContent = t(`位置 ${source} 给位置 ${target} 的权重为 ${percent(weight)}`,
      `Slot ${source} assigns ${percent(weight)} to slot ${target}`)
    get('score').textContent = `${number(dots[target])} ÷ √${q[source].length} ≈ ${number(scores[target])}`
    get('normalize').textContent = `exp(${number(scores[target])} − (${number(maximum)})) ≈ ${number(exponents[target])}\n${number(exponents[target])} ÷ ${number(denominator)} ≈ ${number(weight)}`
    const other = sum(contributions.filter((_,i)=>i!==target))
    get('sum').textContent = `${number(weight)} × (${number(v[target][0])}) ≈ ${number(contributions[target])}\n${number(contributions[target])} + (${number(other)}) ≈ ${number(sum(contributions))}`
    fillTable('products',q[source].map((x,i)=>[x,k[target][i],products[target][i]]))
    fillTable('exponents',scores.map((score,i)=>[score,score-maximum,exponents[i]]),target)
    fillTable('values',weights.map((w,i)=>[w,v[i][0],contributions[i]]),target)
  }
  model.onchange = reverse.onchange = render
  render()
  get('loading').hidden = true
  get('controls').hidden = false
}

async function load() {
  const response = await fetch(new URL('../data/attention_trace.json',import.meta.url))
  if (!response.ok) throw new Error('attention_trace.json '+response.status)
  return response.json()
}

load().then(setup,error=>{
  console.error(error)
  get('loading').textContent = t('无法读取训练记录，请刷新后重试。','Could not load the recorded values. Reload the page to retry.')
})
