import {crossing} from './math.js'

const zh = document.documentElement.lang.startsWith('zh')
for (const panel of document.querySelectorAll('.network')) {
  const gap = panel.querySelector('[name=gap]')
  const bits = panel.querySelector('[name=bits]')
  const output = (key, value) => panel.querySelector(`[data-read="${key}"]`).textContent = value

  function draw() {
    const h = Number(gap.value)
    const n = Number(bits.value)
    const {target, budget, bound} = crossing(h, n)
    const p = 140 - 100*h
    const q = 140 + 100*h
    panel.querySelector('.legs').setAttribute('d',`M40 40L140 ${p}L240 40M40 240L140 ${q}L240 240`)
    const line = panel.querySelector('.middle')
    line.setAttribute('y1',p)
    line.setAttribute('y2',q)
    for (const [letter,y] of [['P',p],['Q',q]]) {
      panel.querySelector(`[data-point="${letter}"]`).setAttribute('transform',`translate(0 ${y})`)
    }
    output('gap', h.toFixed(2))
    output('bits', n)
    output('target', target.toFixed(3))
    output('budget', budget.toFixed(3))
    output('bound', bound.toFixed(3))
    output('decision', target > budget
      ? (zh ? '目标价格更高，排除该预算。' : 'The target costs more. This budget fails.')
      : (zh ? '无法排除，仍需给出构造。' : 'Inconclusive. A construction is still needed.'))
  }
  gap.oninput = draw
  bits.onchange = draw
  draw()
}
