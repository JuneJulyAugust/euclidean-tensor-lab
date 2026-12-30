const panel = document.querySelector('#missed-case')
const {pixels, steps, logits, derivative} = JSON.parse(panel.querySelector('script').textContent)
const context = panel.querySelector('canvas').getContext('2d')
const bitmap = context.createImageData(28,28)
pixels.forEach((v,i)=>bitmap.data.set([v,v,v,255],i*4))
context.putImageData(bitmap,0,0)

const gap = scores => scores[4]-scores[9]
const points = steps.map(step=>({
  t:step.t,
  observed:gap(step.logits),
  estimated:gap(logits)+step.t*gap(derivative),
  winner:step.logits.indexOf(Math.max(...step.logits))
}))

// Round the plot bounds outward to half-point ticks.
const values = points.flatMap(p=>[p.observed,p.estimated])
const top = Math.ceil(Math.max(...values)*2)/2
const bottom = Math.floor(Math.min(...values)*2)/2
const height = score=>100*(top-score)/(top-bottom)
const plot = panel.querySelector('.path-plot')
for (let tick=bottom;tick<=top;tick+=0.5) {
  const line = document.createElement('span')
  line.className = tick===0?'path-zero':''
  line.style.top = height(tick)+'%'
  const label = document.createElement('b')
  line.append(label)
  label.textContent = tick.toString().replace('-','−')
  plot.append(line)
}
for (const name of ['observed','estimated']) {
  const pairs = points.map(p=>[100*p.t,height(p[name])].join(','))
  plot.querySelector('.path-'+name).setAttribute('points',pairs.join(' '))
}

const slider = panel.querySelector('#path-step')
const markers = panel.querySelectorAll('.path-point')
const [measured,estimated,winner] = panel.querySelectorAll('output b')
const signed = value=>(value>0?'+':'')+value.toFixed(4).replace('-','−')
function selectPoint() {
  const point = points[Math.round(slider.valueAsNumber*(points.length-1))]
  panel.querySelector('label span').textContent = point.t.toFixed(2)
  plot.style.setProperty('--cursor',100*point.t+'%')
  markers[0].style.top = height(point.observed)+'%'
  markers[1].style.top = height(point.estimated)+'%'
  measured.textContent = signed(point.observed)
  estimated.textContent = signed(point.estimated)
  winner.textContent = point.winner
}
slider.addEventListener('input',selectPoint)
selectPoint()
