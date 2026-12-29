import { prices, shadow } from './math.js'

const zh = document.documentElement.lang.startsWith('zh')
const panel = document.querySelector('.geometry')
const svg = panel.querySelector('svg.drawing')
const q = panel.querySelector('[name="q"]')
const start = [[79,212], [310,45], [476,230]]
let points = structuredClone(start)
const angle = panel.querySelector('#angle')
const lengthUnit = 60
const handles = [...svg.querySelectorAll('.handle')]

// A decorative family of ruled curves behind the three measured edges.
// Only the labelled endpoints enter the price calculation.
function threads() {
  function blend(p, r, t) {
    return p.map((x, i) => (1-t)*x + t*r[i])
  }
  let layers = ''
  for (let k = 0; k <= 54; k++) {
    const t = k/54
    const layer = points.map((p, i) => {
      const [x,y] = blend(p, points[(i+1)%3], t*.76)
      return [x+28*Math.sin(t*Math.PI), y+96*Math.sin(t*Math.PI/2)]
    })
    layers += `<polygon points="${layer.join(' ')}" opacity="${.76-.53*t}"/>`
  }
  svg.querySelector('.threads').innerHTML = layers
}

// Unroll the projection line below the triangle, keeping distances to scale.
function project() {
  const theta = Number(angle.value)*Math.PI/180
  const {coordinates,low,high} = shadow(points,theta)
  const center = (low+high)/2
  const scale = Math.min(1,480/(high-low || 1))
  const pos = value => 280+(value-center)*scale
  const letters = coordinates.map((x,i)=>`<g transform="translate(${pos(x)} 336)"><circle r="6"/><text y="${i===1?27:-15}" text-anchor="middle">${'ABC'[i]}</text></g>`)
  svg.querySelector('.shadow').innerHTML = `<path d="M20 336H540" stroke="#c8d2e3"/>
    <g fill="#ae4808" font-size="16"><path d="M${pos(low)} 336H${pos(high)}" stroke="#de6526" stroke-width="4"/>${letters.join('')}</g>
    <g transform="translate(280 172) rotate(${-angle.value})" stroke="#ae4808" stroke-width="2">
    <path d="M-54 0H54m-10 -6 10 6-10 6" fill="none"/></g>`
  panel.querySelector('#degrees').textContent=angle.value+'°'
  panel.querySelector('#width').textContent=((high-low)/lengthUnit).toFixed(3)
}

function render() {
  const {sides, shared, independent} = prices(points.map(p => p.map(x => x / lengthUnit)), Number(q?.value ?? 2))
  if (angle) project()
  else threads()
  svg.querySelector('.face').setAttribute('points', points.join(' '))
  handles.forEach((h,i) => {
    const [x,y] = points[i]
    h.setAttribute('transform',`translate(${x} ${y})`)
    h.setAttribute('aria-label', `${'ABC'[i]} (${x/lengthUnit}, ${y/lengthUnit}) ${zh?'用方向键移动':'Move with arrow keys'}`)
    h.querySelector('text').setAttribute('y', y < 45 ? 32 : -18)
  })
  for (const [name,value] of Object.entries({shared, independent, ab:sides[0], bc:sides[1], ca:sides[2]})) {
    const out = panel.querySelector(`[data-price="${name}"]`)
    if (out) out.textContent = value.toFixed(3)
  }
}

function move(i, x, y) {
  points[i] = [Math.max(25,Math.min(535,Math.round(x))), Math.max(20,Math.min(280,Math.round(y)))]
  render()
}
handles.forEach((h,i) => {
  h.addEventListener('pointerdown', e => {
    h.setPointerCapture(e.pointerId)
    h.focus({preventScroll:true})
  })
  h.addEventListener('pointermove', e => {
    if (!h.hasPointerCapture(e.pointerId)) return
    const {x,y} = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    move(i,x,y)
  })
  h.addEventListener('keydown', e => {
    const delta = {ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key]
    if (!delta) return
    e.preventDefault()
    move(i,points[i][0]+delta[0],points[i][1]+delta[1])
  })
})
panel.querySelector('[data-home]').onclick = () => {
  points = structuredClone(start)
  if (q) q.value = 2
  if (angle) angle.value = 0
  render()
}
if (angle) {
  angle.oninput = project
  panel.querySelector('#right-triangle').onclick = () => {
    points = [[160,235],[160,55],[400,235]]
    q.value = 2
    angle.value = 0
    render()
  }
}
q?.addEventListener('change',render)
render()
