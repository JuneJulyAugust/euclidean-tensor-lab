import { exponent, retrieve } from './math.js'

const root = document.querySelector('.workbench')
const tabs = [...document.querySelectorAll('.tabbar a')]
function showLab() {
  const tab = tabs.find(t => t.hash === location.hash) || tabs[0]
  tabs.forEach(t => t.setAttribute('aria-current', t === tab ? 'page' : 'false'))
  root.querySelectorAll('[data-lab]').forEach(s => s.hidden = s.dataset.lab !== tab.hash.slice(1))
}
window.addEventListener('hashchange', showLab)
showLab()
const out = (id,value) => document.getElementById(id).textContent = value
const scale = root.querySelector('#power')
function matrix() {
  const a = Number(scale.value)
  out('alpha',a.toFixed(2))
  out('basic',(2+a).toFixed(4))
  out('optimal',exponent(a).toFixed(4))
  document.getElementById('marker').setAttribute('transform', `translate(${60+400*a} 0)`)
  document.getElementById('naive').setAttribute('cy',235-a*200)
  document.getElementById('fast').setAttribute('cy',235-(exponent(a)-2)*200)
}
scale.oninput = matrix
matrix()

const grid = root.querySelector('.matrix')
const slider = root.querySelector('#beta')
const n = 8
let target = 2*n + 3
for (let j=0; j<n*n; j++) {
  const cell = document.createElement('button')
  cell.onclick = () => { target = j; heat() }
  grid.append(cell)
}
function heat() {
  const beta = Number(slider.value)
  const row = Math.floor(target/n), col = target%n
  const weights = retrieve(n,row,col,beta)
  out('temp',beta.toFixed(1))
  out('query', `(${row}, ${col})`)
  out('mass', (weights[target]*100).toFixed(3)+'%')
  const max = weights[target]
  for (const [i,cell] of [...grid.children].entries()) {
    cell.setAttribute('aria-pressed',i === target)
    cell.style.backgroundColor = `rgb(33 78 223 / ${.045 + .955 * Math.sqrt(weights[i]/max)})`
    cell.title = `(${Math.floor(i/n)}, ${i%n}) · ${(100*weights[i]).toFixed(4)}%`
    cell.setAttribute('aria-label',cell.title)
  }
}
slider.oninput = heat
heat()
