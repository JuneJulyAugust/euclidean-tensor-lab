const t = (zh,en) => document.documentElement.lang.startsWith('zh') ? zh : en
const panel = document.querySelector('#hidden-trace')
const loading = panel.querySelector('#hidden-loading')
const number = x => x.toFixed(5)
const neuron = i => t(`神经元 ${i}`, `Neuron ${i}`)

function setup({examples}) {
  const model = panel.querySelector('#hidden-model')
  const mute = panel.querySelector('#hidden-mute')
  const units = panel.querySelectorAll('[data-unit]')
  const scores = panel.querySelectorAll('[data-digit]')
  const lines = panel.querySelectorAll('.hidden-path li')
  const samples = panel.querySelector('.hidden-samples')
  let sample, unit, digit

  function render() {
    const {pre,head,bias,logits,top} = sample.models[model.value]
    const linear = model.value === 'rank1_linear'
    const outputs = pre.map(z => linear ? z : Math.max(0,z))
    const positive = pre.filter(z => z > 0).length
    panel.querySelector('#hidden-count').textContent = linear
      ? t('64 个值原样传递','All 64 values pass through')
      : t(`ReLU 保留 ${positive} 个，${64-positive} 个归零`, `ReLU keeps ${positive} and zeros ${64-positive}`)
    const limit = Math.max(...pre.map(Math.abs))
    units.forEach((button,i)=>{
      const value = pre[i]
      button.tabIndex = i === unit ? 0 : -1
      button.setAttribute('aria-pressed', i === unit)
      button.title = `${neuron(i)} · ${number(value)} → ${number(outputs[i])}`
      button.setAttribute('aria-label',button.title)
      button.style.backgroundColor = `rgba(${value < 0 ? '214,86,25' : '32,77,222'},${0.06 + 0.34*Math.abs(value)/limit})`
    })
    const max = limit.toFixed(2)
    panel.querySelector('#hidden-key').textContent = t(
      `颜色表示规则生效前的值 z。橙色为负，蓝色为正。颜色越深，绝对值越接近 ${max}。`,
      `Color shows z before the rule. Orange means negative, blue means positive. Darker values have magnitude closer to ${max}.`)

    // Remove this neuron's contribution from every candidate, keeping all other paths fixed.
    const original = head.map(weights => weights[unit] * outputs[unit])
    const points = mute.checked ? original.map(()=>0) : original
    const totals = logits.map((score,d)=>mute.checked ? score-original[d] : score)
    const winner = totals.indexOf(Math.max(...totals))
    const prediction = mute.checked ? `${top[0]} → ${winner}` : winner
    panel.querySelector('#hidden-prediction').textContent =
      t(`标签 ${sample.label} · 预测 ${prediction}`, `Label ${sample.label} · Prediction ${prediction}`)
    const peak = Math.max(...points.map(Math.abs))
    scores.forEach((button,d)=>{
      button.setAttribute('aria-pressed', d === digit)
      button.classList.toggle('hidden-winner',d===winner)
      const bar = button.querySelector('i')
      const width = peak ? 50 * Math.abs(points[d]) / peak : 0
      bar.style.width = width+'%'
      bar.style.left = (points[d] < 0 ? 50-width : 50)+'%'
      bar.style.backgroundColor = points[d] < 0 ? '#b64714' : '#204dde'
      button.children[2].textContent = points[d].toFixed(3)
      button.children[3].textContent = totals[d].toFixed(3)
    })

    const rule = linear ? number(pre[unit]) : `max(0, ${number(pre[unit])})`
    const passed = mute.checked ? '0' : number(outputs[unit])
    panel.querySelector('.hidden-path strong').textContent = `${neuron(unit)} → ${t('数字','Digit')} ${digit}`
    lines[0].textContent = `h = ${rule} = ${number(outputs[unit])}` + (mute.checked ? t('，手动改为 0',' → manually set to 0') : '')
    lines[1].textContent = t('乘输出权重','Multiply by the output weight') + ` · ${passed} × (${number(head[digit][unit])}) ≈ ${number(points[digit])}`
    const others = outputs.reduce((sum,h,i)=>i === unit ? sum : sum+h*head[digit][i],0)
    lines[2].textContent = t('加上其余 63 项和偏置','Add the other 63 terms and the bias') +
      ` · ${number(points[digit])} + (${number(others)}) + (${number(bias[digit])}) ≈ ${number(totals[digit])}`
  }

  function selectExample(item) {
    sample = item
    const trace = item.models[model.value]
    unit = trace.unit.index
    digit = trace.top[0]
    mute.checked = false
    for (const button of samples.children) button.setAttribute('aria-pressed', Number(button.dataset.sample) === item.index)
    render()
  }

  for (const item of examples) {
    const button = document.createElement('button')
    button.dataset.sample = item.index
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 28
    const context = canvas.getContext('2d')
    const image = context.createImageData(28,28)
    item.pixels.forEach((p,i)=>image.data.set([p,p,p,255],4*i))
    context.putImageData(image,0,0)
    button.append(canvas,'#'+item.index)
    button.onclick = () => selectExample(item)
    samples.append(button)
  }
  units.forEach((button,i)=>{
    button.onclick = () => {
      unit = i
      mute.checked = false
      render()
    }
    button.onkeydown = event => {
      const moves = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}
      if (!Object.hasOwn(moves,event.key)) return
      event.preventDefault()
      const next = units[i+moves[event.key]]
      if (next) { next.click(); next.focus() }
    }
  })
  scores.forEach((button,d)=>button.onclick = () => {
    digit = d
    render()
  })
  model.onchange = () => selectExample(sample)
  mute.onchange = render
  selectExample(examples[0])
  loading.hidden = true
  panel.querySelector('#hidden-controls').hidden = false
}

async function load() {
  const response = await fetch(new URL('../data/hidden_trace.json',import.meta.url))
  if (!response.ok) throw new Error('hidden_trace.json '+response.status)
  return response.json()
}

load().then(setup,error => {
  console.error(error)
  loading.textContent = t('无法读取网络记录，请刷新后重试。','Could not load the network records. Reload the page to retry.')
})
