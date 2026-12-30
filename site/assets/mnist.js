import {side, scores, template, predict} from './mnist-model.js'

const t = (zh, en) => document.documentElement.lang.startsWith('zh') ? zh : en
const panel = document.querySelector('#mnist-demo')
const loading = document.querySelector('#mnist-loading')

function showImage(canvas, pixels) {
  const context = canvas.getContext('2d')
  const image = context.createImageData(side, side)
  pixels.forEach((intensity, i) => image.data.set([intensity, intensity, intensity, 255], 4 * i))
  context.putImageData(image, 0, 0)
}

function setup({models, examples}) {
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
  let sample, pixels, results, selected, tool, position

  function inspect(index) {
    position = index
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
    const edited = pixels.some((v, i) => v !== original.pixels[i])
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
