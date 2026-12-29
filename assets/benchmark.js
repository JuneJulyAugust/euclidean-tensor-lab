const results = JSON.parse(document.getElementById('runs').textContent)
const metric = document.getElementById('metric')
const slider = document.getElementById('checkpoint')
const svg = document.getElementById('curves')
const zh = document.documentElement.lang.startsWith('zh')

function update() {
  const tabs = [...document.querySelectorAll('.tabbar a')]
  const tab = tabs.find(a=>a.hash === location.hash) || tabs.at(-1)
  const task = tab.hash.slice(1)
  for (const a of tabs) a.setAttribute('aria-current', a === tab?'page':'false')
  for (const s of document.querySelectorAll('[data-task]')) s.hidden = s.dataset.task !== task
  const models = results.filter(row=>row.task===task)
  const loss = metric.value==='loss'
  const top = loss ? Math.ceil(Math.max(...models.flatMap(r=>r.curve.map(p=>p.loss)))) : 1
  const format = v => loss ? v.toFixed(4) : (100*v).toFixed(2)+'%'
  const x = p => 64 + p.step / models[0].curve.at(-1).step * 660
  const y = p => 218 - p[metric.value] / top * 187
  const current = models[0].curve[Number(slider.value)]
  const ticks = [0,.25,.5,.75,1].map(t=>`<path d="M64 ${218-187*t}h660" stroke="#dde2ec"/><text x="52" text-anchor="end" y="${223-187*t}">${loss?top*t:100*t+'%'}</text><text x="${64+t*660}" text-anchor="middle" y="244">${t*models[0].curve.at(-1).step}</text>`).join('')
  const paths = models.map(r=>{
    const point = r.curve[Number(slider.value)]
    document.getElementById(r.model).textContent = format(point[metric.value])
    return `<g class="${r.model}"><polyline fill="none" stroke="currentColor" stroke-width="2.6" points="${r.curve.map(p=>[x(p),y(p)]).join(' ')}"/><circle fill="currentColor" cx="${x(point)}" cy="${y(point)}" r="5"/></g>`
  }).join('')
  document.getElementById('step').textContent = current.step
  svg.innerHTML = `<text x="64" y="17">${metric.selectedOptions[0].textContent} ${loss?'(nats)':'(%)'} · ${zh?'横轴为更新步数':'x = update step'}</text>${ticks}<path d="M${x(current)} 30v188" stroke="#7c889b" stroke-dasharray="4 4"/>${paths}`
}
for (const area of document.querySelectorAll('[data-task]')) {
  const feedback = area.querySelector('.feedback')
  for (const cell of area.querySelectorAll('button')) cell.onclick = () => {
    for (const b of area.querySelectorAll('button')) b.setAttribute('aria-pressed',b===cell)
    feedback.textContent = cell.dataset.target==='true'?feedback.dataset.good:feedback.dataset.miss
  }
}
slider.oninput = update
metric.onchange = update
window.addEventListener('hashchange',update)
update()
