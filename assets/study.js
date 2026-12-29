import {shiftColumns, classify, strictWins} from './study-math.js'

const t=(zh,en)=>document.documentElement.lang.startsWith('zh')?zh:en
const byId=id=>document.getElementById(id)
const show=(id,value)=>{byId(id).textContent=value}
const point=([x,y])=>`(${x}, ${y})`
const percent=(p,places=2)=>(100*p).toFixed(places)+'%'

function grid(id,action) {
  return Array.from({length:64},(_,i)=>{
    const button=document.createElement('button')
    button.onclick=()=>action(i)
    byId(id).append(button)
    return button
  })
}

function digits({pixels,linear}) {
  let edited
  const cells=grid('pixels',i=>{
    edited[i]=edited[i] ? 0 : 16
    update()
  })
  const bars=Array.from({length:10},(_,i)=>{
    const row=document.createElement('div')
    row.innerHTML=`<span>${i}</span><div><i></i></div><span></span>`
    byId('probabilities').append(row)
    return row
  })
  function update(){
    cells.forEach((cell,i)=>{
      cell.style.background=`color-mix(in srgb, var(--blue) ${percent(edited[i]/16)}, var(--pale))`
      const label=point([Math.floor(i/8),i%8])+' · '+edited[i]+'/16'
      cell.setAttribute('aria-label',label)
      cell.title=label
    })
    const {winner,probabilities}=classify(edited,linear[byId('classifier').value])
    show('winner',winner)
    show('confidence',percent(probabilities[winner]))
    bars.forEach((row,i)=>{
      row.classList.toggle('best',winner===i)
      row.querySelector('i').style.width=percent(probabilities[i],4)
      row.lastElementChild.textContent=percent(probabilities[i])
    })
  }
  function load(){
    edited=shiftColumns(pixels[byId('sample').value],Number(byId('offset').value))
    update()
  }
  byId('clear').onclick=()=>{edited.fill(0);update()}
  byId('restore').onclick=load
  byId('sample').onchange=load
  byId('offset').onchange=load
  byId('classifier').onchange=update
  load()
}

function turns(examples) {
  const pair=byId('pair'), rotation=byId('rotation'), mirror=byId('mirror')
  function update(){
    const row=examples.find(e=>e.pair===Number(pair.value) && e.angle===Number(rotation.value) && e.mirrored===mirror.checked)
    const labels=row.points.map((p,i)=>'PQR'[i]+point(p)).join('  ')
    show('coordinates',labels)
    const svg=byId('path')
    svg.setAttribute('aria-label',labels)
    const points=row.points.map(([x,y])=>[x,-y])
    svg.innerHTML=`<defs><marker id="arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
      <path d="M0 0L5 2.5 0 5Z" fill="currentColor"/></marker></defs>
      ${[-16,-12,-8,-4,0,4,8,12,16].map(x=>`<path d="M${x} -18v36M-18 ${x}h36" stroke="#9fb1ce" stroke-width="${x===0?.15:.055}"/>`).join('')}
      <polygon points="${points.join(' ')}" fill="#204dde15"/>
      ${[0,1].map(i=>`<path d="M${points[i]} L${points[i+1]}" stroke="currentColor" stroke-width=".33" marker-end="url(#arrow)"/>`).join('')}
      ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r=".52" fill="currentColor"/>
        <text x="${x+(x>0?1.8:-1.8)}" y="${y+(y<0?-1:2)}" text-anchor="middle" fill="#11213d" font-size="2.1">${'PQR'[i]}</text>`).join('')}`
    show('area2',row.area2)
    show('direction',row.label?t('左转','Left'):t('右转','Right'))
    for(const [model,p] of Object.entries(row.probabilities)) {
      show('p-'+model,percent(p,3))
      byId('p-'+model).classList.toggle('incorrect',Number(p>.5)!==row.label)
    }
  }
  for(const control of [pair,rotation,mirror]) control.onchange=update
  update()
}

function completion({truth,reveal,predictions}) {
  let selected=2
  const cells=grid('slice',i=>{selected=i;update()})
  const budget=byId('budget'), model=byId('decomposition')
  const format=n=>n===0?'0':Math.abs(n)<.0001?n.toExponential(2):n.toFixed(4)
  function update(){
    const percent=Number(budget.value)
    const {values}=predictions.find(p=>p.percent===percent && p.model===model.value)
    cells.forEach((cell,index)=>{
      const i=Math.floor(index/8),j=index%8
      const threshold=reveal[i][j]
      const role=threshold===100?'test':threshold<=percent?'train':'unused'
      const status={train:t('训练','Train'),unused:t('未用','Unused'),test:t('测试','Test')}[role]
      const position=point([i,j])+' · '+status
      cell.className=role
      cell.setAttribute('aria-pressed',String(selected===index))
      cell.setAttribute('aria-label',position)
      cell.title=position
      if(index===selected) {
        show('position',position)
        show('truth',format(truth[i][j]))
        show('estimate',format(values[i][j]))
        show('absolute',format(Math.abs(truth[i][j]-values[i][j])))
      }
    })
  }
  budget.onchange=update
  model.onchange=update
  update()
}

function discovery({phases,permutation}){
  const seed=byId('seed'),encoding=byId('encoding')
  const buttons=[...document.querySelectorAll('[data-symbol]')]
  let selected=3
  function update() {
    const fit=phases.find(f=>f.seed===Number(seed.value) && f.encoding===encoding.value)
    const label=i=>fit.encoding==='original'?i:permutation[i]
    const angles=fit.angles.map((_,i)=>fit.angles[label(i)])
    const points=angles.map(a=>[112*Math.cos(a),-112*Math.sin(a)])
    const degrees=angles.map(a=>((a*180/Math.PI+360)%360).toFixed(2)+'°')
    const circle=byId('circle')
    circle.setAttribute('aria-label',degrees.map((a,i)=>i+' '+a).join(', '))
    const [x,y]=points[selected]
    circle.innerHTML=`<circle r="112" stroke="#a7b9d7" fill="#f5f8ff"/>
      <path d="M-119 0H119M0 -119V119" stroke="#b8c5dc" stroke-dasharray="3 4"/>
      <g text-anchor="middle" fill="#53637b" font-size="12"><text x="138" y="4">0°</text><text y="-128">90°</text><text x="-136" y="4">180°</text><text y="138">270°</text></g>
      <polygon points="${points.join(' ')}" fill="#204dde0a" stroke="currentColor" stroke-width="2" stroke-opacity=".65"/>
      ${points.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="5" fill="currentColor" stroke="white"/>`).join('')}
      <path d="M0 0 L${x} ${y}" stroke="#c45118" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="7" fill="#c45118" stroke="white" stroke-width="2"/>
      <circle r="20" fill="white" stroke="#edcfb9"/><text text-anchor="middle" y="7" font-size="21" fill="#ac4313">${selected}</text>`
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)))
    show('visible',label(selected))
    show('degrees',degrees[selected])
    show('strict',strictWins(angles,fit.weights[0])+'/16')
  }
  buttons.forEach((button,i)=>{button.onclick=()=>{selected=i;update()}})
  seed.onchange=update
  encoding.onchange=update
  update()
}

const study=document.querySelector('[data-study]').dataset.study
const run={digits,turns,completion,discovery}[study]
run(JSON.parse(byId('measurements').textContent))
