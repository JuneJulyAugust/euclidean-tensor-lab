import {side, scores, template, predict, decompose} from './mnist-model.js'

const t = (zh, en) => document.documentElement.lang.startsWith('zh') ? zh : en
const panel = document.querySelector('#mnist-demo')
const loading = document.querySelector('#mnist-loading')

function showImage(canvas, pixels) {
  const context = canvas.getContext('2d')
  const image = context.createImageData(side, side)
  pixels.forEach((intensity, i) => image.data.set([intensity, intensity, intensity, 255], 4 * i))
  context.putImageData(image, 0, 0)
}

// Zero is white. Equal magnitudes use equal saturation on either side of zero.
function showWeights(canvas, values, limit) {
  const context = canvas.getContext('2d')
  const image = context.createImageData(canvas.width, canvas.height)
  values.forEach((value, i) => {
    const fraction = limit ? Math.abs(value) / limit : 0
    const color = value < 0 ? [191,65,12] : [26,68,213]
    for (let j = 0; j < 3; j++) image.data[4*i+j] = 255 - (255-color[j])*fraction
    image.data[4*i+3] = 255
  })
  context.putImageData(image, 0, 0)
}

function factorInspector(models) {
  const box = document.querySelector('#mnist-factors')
  const select = key => box.querySelector('#factor-'+key)
  const digit = select('digit')
  const rank = select('rank')
  const row = select('row')
  const col = select('col')
  const vectors = box.querySelectorAll('.factor-vector')
  const maps = box.querySelectorAll('[data-map]')
  const steps = box.querySelectorAll('[data-factor]')
  const body = box.querySelector('tbody')
  const lines = box.querySelectorAll('.factor-trace li')
  const dense = models.find(model => model.id === 'dense')
  const format = n => n.toFixed(6)
  const peak = arrays => Math.max(...arrays.flatMap(array => Array.from(array, Math.abs)))
  let pixels, example, term = 1

  function render() {
    const model = models.find(m => m.id === 'rank'+rank.value)
    const d = Number(digit.value)
    const parts = decompose(model, d, pixels)
    const {u, v, weights, cumulative, points, score} = parts[term-1]
    const bias = model.weights.bias[d]
    const i = Number(row.value)
    const j = Number(col.value)
    const index = i*side+j
    const value = pixels[index]
    const contribution = value/255 * weights[index]
    const previous = term === 1 ? bias : parts[term-2].score

    steps.forEach((button, k) => {
      button.hidden = k >= parts.length
      button.setAttribute('aria-pressed', k+1 === term)
    })
    box.style.setProperty('--row', i)
    box.style.setProperty('--col', j)
    const vectorLimit = peak([u,v])
    vectors.forEach((element, n) => {
      const values = n ? v : u
      showWeights(element.querySelector('canvas'), values, vectorLimit)
      element.querySelector('output').textContent = format(values[n ? j : i])
    })
    select('product').textContent = `u[${i}] × v[${j}] ≈ (${format(u[i])}) × (${format(v[j])}) ≈ ${format(weights[index])}`

    const tables = [weights, cumulative, parts.at(-1).cumulative, template(dense,d)]
    // Keep color intensity comparable even as the chosen term changes.
    const limit = peak([...parts.flatMap(p => [p.weights,p.cumulative]), tables[3]])
    maps.forEach((map,k) => {
      showWeights(map.querySelector('canvas'), tables[k], limit)
      map.querySelector('output').textContent = format(tables[k][index])
    })
    select('scale').textContent = t(
      `白色为零。两条向量色带的端点为 ±${vectorLimit.toFixed(3)}。四张权重图共用 ±${limit.toFixed(3)}，逐项切换时保持不变。`,
      `White means zero. Vector strips span ±${vectorLimit.toFixed(3)}. All four maps share ±${limit.toFixed(3)} across every step.`)

    select('title').textContent = t(`数字 ${d} · 第 ${term} 项怎样改变分数？`, `Digit ${d} · What does term ${term} add?`)
    lines[0].textContent = t('这一个像素','This pixel') + ` · (${value} ÷ 255) × (${format(weights[index])}) ≈ ${format(contribution)}`
    lines[1].textContent = t('加上其余 783 格','Add the other 783 pixels') + ` · ${format(contribution)} + (${format(points - contribution)}) ≈ ${format(points)}`
    lines[2].textContent = t('加进已有分数','Add to the previous score') + ` · ${format(previous)} + (${format(points)}) ≈ ${format(score)}`

    body.replaceChildren()
    for (const [k, part] of [{points:bias, score:bias}, ...parts].entries()) {
      const tr = body.insertRow()
      tr.classList.toggle('factor-current', k === term)
      const th = document.createElement('th')
      th.scope = 'row'
      th.textContent = k || t('起始分','Bias')
      tr.append(th)
      tr.insertCell().textContent = format(part.points)
      tr.insertCell().textContent = format(part.score)
    }
    const count = parts.length * 56 + 1
    select('count').textContent = t(
      `本类有 ${parts.length} 对向量，仅计一次起始分，共 ${count} 个参数。十类共 ${model.parameters} 个。最后一行是模型给 ${d} 的分数。各数分别舍入。`,
      `For this digit, ${parts.length} × 56 values plus one bias give ${count} parameters. All ten use ${model.parameters}. The last row gives the score for ${d}. Values are rounded separately.`)
  }

  for (const button of steps) button.onclick = () => {
    term = Number(button.dataset.factor)
    render()
  }
  rank.onchange = () => { term = 1; render() }
  for (const input of [digit,row,col]) input.onchange = render
  maps.forEach(map => {
    const canvas = map.querySelector('canvas')
    canvas.onclick = event => {
      const rect = canvas.getBoundingClientRect()
      const at = ratio => Math.max(0, Math.min(side-1, Math.floor(side*ratio)))
      row.value = at((event.clientY - rect.top) / rect.height)
      col.value = at((event.clientX - rect.left) / rect.width)
      render()
    }
  })

  return (sample, image, index, edited) => {
    if (example !== sample) {
      example = sample
      digit.value = sample.label
    }
    pixels = image
    showImage(box.querySelector('.factor-inputs canvas'), pixels)
    box.querySelector('.factor-inputs span').textContent = (edited ? t('改图','Edited') : t('原图','Test')) + ' #'+sample.index
    row.value = Math.floor(index/side)
    col.value = index%side
    render()
    box.hidden = false
  }
}

function setup({models, examples}) {
  const showFactors = factorInspector(models)
  const board = panel.querySelector('#mnist-image')
  const brush = board.getContext('2d')
  const cursor = panel.querySelector('.mnist-cursor')
  const rows = panel.querySelectorAll('.mnist-bar')
  const cells = panel.querySelectorAll('[data-example]')
  const choices = panel.querySelectorAll('[data-model]')
  const tools = panel.querySelectorAll('[data-tool]')
  const status = panel.querySelector('#mnist-answer')
  const pixel = panel.querySelector('#mnist-pixel')
  const identity = panel.querySelector('#mnist-index')
  const trace = panel.querySelector('#mnist-row')
  const scroller = trace.querySelector('.mnist-terms')
  const terms = trace.querySelectorAll('tbody tr')
  const subtotal = trace.querySelector('#mnist-sum')
  let sample, pixels, results, selected, tool, position, edited

  function inspect(index) {
    position = index
    showFactors(examples[sample], pixels, index, edited)
    const row = Math.floor(index / side)
    const col = index % side
    cursor.style.left = col * 100 / side + '%'
    cursor.style.top = row * 100 / side + '%'
    const intensity = pixels[index]
    const value = intensity / 255
    const reading = t(`第 ${row} 行第 ${col} 列`, `Row ${row}, column ${col}`)
    const scale = `${intensity} ÷ 255 ≈ ${value.toFixed(4)}`
    const model = models[selected]
    trace.hidden = model.id === 'cnn'
    if (trace.hidden) {
      pixel.textContent = `${reading} · ${scale}. ` + t('同一像素可以落入多个小窗口。', 'One pixel can enter several windows.')
      return
    }
    const winner = predict(results[selected])
    const weights = template(model, winner)
    const weight = weights[index]
    const term = `${value.toFixed(4)} × (${weight.toFixed(4)}) ≈ ${(value * weight).toFixed(4)}`
    pixel.textContent = `${reading} · ${scale}. ` + t(`它给数字 ${winner} 的分数贡献了 ${term}。`, `Contribution to the score for ${winner} is ${term}.`)
    if (!trace.open) return
    let sum = 0
    terms.forEach((item, j) => {
      const i = row * side + j
      const points = pixels[i] / 255 * weights[i]
      item.cells[1].textContent = pixels[i]
      item.cells[2].textContent = weights[i].toFixed(6)
      item.cells[3].textContent = points.toFixed(6)
      item.classList.toggle('mnist-selected', col === j)
      sum += points
    })
    const active = terms[col]
    scroller.scrollTop = active.offsetTop - (scroller.clientHeight - active.offsetHeight) / 2
    const bias = model.weights.bias[winner]
    const score = results[selected][winner]
    const rest = score - sum - bias
    subtotal.textContent = t(
      `数字 ${winner} 的分数约为 ${score.toFixed(6)}。第 ${row} 行贡献 ${sum.toFixed(6)}，其余 27 行合计 ${rest.toFixed(6)}，起始分为 ${bias.toFixed(6)}。`,
      `Digit ${winner} scores about ${score.toFixed(6)}. Row ${row} contributes ${sum.toFixed(6)}, the other 27 rows add ${rest.toFixed(6)} and the bias is ${bias.toFixed(6)}.`)
  }
  trace.addEventListener('toggle', () => { if (trace.open) inspect(position) })

  function chooseModel(index) {
    selected = index
    choices.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === index)
      button.querySelector('b').textContent = predict(results[i])
    })
    const values = results[index]
    const winner = predict(values)
    const low = Math.min(0, ...values)
    const range = Math.max(0, ...values) - low
    const percent = x => range ? 100 * (x - low) / range : 0
    rows.forEach((row, i) => {
      const score = values[i]
      row.classList.toggle('mnist-winner', i === winner)
      row.querySelector('span').textContent = score.toFixed(3)
      const bar = row.querySelector('i')
      bar.style.left = percent(Math.min(0, score)) + '%'
      bar.style.width = Math.abs(percent(score) - percent(0)) + '%'
      row.querySelector('div').style.setProperty('--zero', percent(0) + '%')
    })
    const original = examples[sample]
    edited = pixels.some((v, i) => v !== original.pixels[i])
    const answer = t(`预测 ${winner}`, `Prediction ${winner}`)
    const result = edited ? t('已修改，原标签仅供参考', 'Edited image, original label for reference')
      : winner === original.label ? t('与标签一致', 'Matches the label') : t('与标签不同', 'Misses the label')
    status.textContent = `${answer} · ${result}`
    inspect(position)
  }

  function updateScores() {
    results = models.map(model => scores(model, pixels))
    chooseModel(selected)
  }

  function setTool(name) {
    tool = name
    tools.forEach(button => button.setAttribute('aria-pressed', button.dataset.tool === name))
  }

  function loadExample(index) {
    sample = index
    const item = examples[index]
    pixels = item.pixels.slice()
    cells.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
    identity.textContent = t(`测试图 #${item.index} · 原标签 ${item.label}`, `Test #${item.index} · Label ${item.label}`)
    position = pixels.findIndex(p => p > 0)
    showImage(board, pixels)
    setTool('inspect')
    updateScores()
  }

  cells.forEach((button, i) => {
    const thumb = button.querySelector('canvas')
    if (thumb) showImage(thumb, examples[i].pixels)
    button.addEventListener('click', () => loadExample(i))
  })
  choices.forEach((button, i) => button.addEventListener('click', () => chooseModel(i)))
  tools.forEach(button => button.addEventListener('click', () => setTool(button.dataset.tool)))
  panel.querySelector('#mnist-restore').addEventListener('click', () => loadExample(sample))
  panel.querySelector('#mnist-clear').addEventListener('click', () => {
    pixels.fill(0)
    showImage(board, pixels)
    setTool('draw')
    updateScores()
  })

  function apply(index, connect) {
    if (tool === 'inspect') return inspect(index)
    // Paint into the same 28 x 28 buffer the models read. Joining the centers avoids gaps on fast strokes.
    const color = tool === 'draw' ? '#fff' : '#000'
    const diameter = 2.5
    const x = index % side + 0.5
    const y = Math.floor(index / side) + 0.5
    brush.beginPath()
    if (connect) {
      brush.moveTo(position % side + 0.5, Math.floor(position / side) + 0.5)
      brush.lineTo(x, y)
      brush.strokeStyle = color
      brush.lineCap = 'round'
      brush.lineWidth = diameter
      brush.stroke()
    } else {
      // A tap has no length. WebKit skips such strokes, so draw the round tip explicitly.
      brush.arc(x, y, diameter / 2, 0, Math.PI * 2)
      brush.fillStyle = color
      brush.fill()
    }
    const rgba = brush.getImageData(0, 0, side, side).data
    for (let i = 0; i < pixels.length; i++) pixels[i] = rgba[4 * i]
    position = index
    updateScores()
  }
  function locate(event) {
    const rect = board.getBoundingClientRect()
    const pixelAt = fraction => Math.max(0, Math.min(side - 1, Math.floor(side * fraction)))
    return side * pixelAt((event.clientY - rect.top) / rect.height) + pixelAt((event.clientX - rect.left) / rect.width)
  }
  board.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    board.setPointerCapture(event.pointerId)
    apply(locate(event), false)
  })
  board.addEventListener('pointermove', event => {
    if (!event.isPrimary || !board.hasPointerCapture(event.pointerId)) return
    const index = locate(event)
    if (index !== position) apply(index, true)
  })
  board.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const row = Math.floor(position / side)
    const col = position % side
    const moves = {
      ArrowUp: row > 0 ? -side : 0, ArrowDown: row + 1 < side ? side : 0,
      ArrowLeft: col > 0 ? -1 : 0, ArrowRight: col + 1 < side ? 1 : 0
    }
    if (event.key === ' ' || event.key === 'Enter') apply(position, false)
    else if (Object.hasOwn(moves, event.key)) inspect(position + moves[event.key])
    else return
    event.preventDefault()
  })
  selected = models.findIndex(m => m.id === 'dense')
  loadExample(examples.findIndex(item => item.index === 0))
  loading.hidden = true
  panel.hidden = false
}

async function load() {
  const response = await fetch(new URL('../data/mnist.json', import.meta.url))
  if (!response.ok) throw new Error('MNIST ' + response.status)
  return response.json()
}

load().then(setup, error => {
  console.error(error)
  loading.textContent = t('无法读取模型文件。请刷新后重试。', 'Could not load the model file. Reload the page to retry.')
})
