import {sweep} from './cyclic.js'

const zh = document.documentElement.lang.startsWith('zh')
const controls = [...document.querySelectorAll('.simulation input')]
const map = document.getElementById('map')
let index = 5*8+5

for(let n=0;n<64;n++){
  const button = document.createElement('button')
  button.addEventListener('click',()=>{index=n;render()})
  map.append(button)
}

function render(){
  const weights = controls.map(input=>{
    const value=Number(input.value)
    input.previousElementSibling.querySelector('output').textContent=value.toFixed(4)
    return value
  })
  const {queries,bound,minimum} = sweep(weights)
  // Treat scores within floating-point roundoff of a tie as indistinguishable.
  const tolerance = 32*Number.EPSILON*Math.max(...weights.map(Math.abs))
  for(const [n,q] of queries.entries()){
    const b = map.children[n]
    b.className = (Math.abs(q.gap)<=tolerance?'tie':q.gap>0?'hit':'miss')+(q.held?' held':'')
    b.setAttribute('aria-pressed',n===index)
    b.title = `(${q.i}, ${q.j}) · ${q.gap.toFixed(4)}`
    b.setAttribute('aria-label',b.title)
  }
  const {i,j,key,rival,gap} = queries[index]
  document.getElementById('selected').textContent = `(${i}, ${j}) → (${key.join(', ')}) · ${zh?'对手':'rival'} (${rival.join(', ')}) · ${zh?'分差':'gap'} ${gap.toFixed(3)}`
  const wins=queries.filter(q=>q.gap>tolerance)
  const stats = [wins.length+'/64',wins.filter(q=>q.held).length+'/16',minimum.toFixed(4),bound===null?'—':bound.toFixed(4)]
  stats.forEach((s,i)=>document.getElementById('stat'+i).textContent=s)
}
for(const input of controls)input.oninput=render
function set(values) {
  controls.forEach((input,i)=>{input.value=values[i]})
  render()
}
document.getElementById('fitted').onclick=()=>set(controls.map(input=>input.defaultValue))
document.getElementById('flipped').onclick=()=>set([0,1,1,0])
document.getElementById('off').onclick=()=>set([0,1,0,0])
render()
