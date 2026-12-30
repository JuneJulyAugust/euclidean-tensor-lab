const panel = document.querySelector('#attention-replay')
const {rows,spectra} = JSON.parse(panel.querySelector('script').textContent)
const zh = document.documentElement.lang.startsWith('zh')
const number = value => Number(value).toLocaleString('en-US')

function compare() {
  const seed = panel.querySelector('#replay-seed').value
  const rank = panel.querySelector('#replay-rank').value
  const values = spectra[Number(seed)].mean.slice(0,15)
  panel.querySelectorAll('.replay-spectrum i').forEach((bar,index)=>{
    bar.style.height = (100*values[index]/values[0])+'%'
    bar.classList.toggle('kept',index<Number(rank))
  })
  const first = values[0].toFixed(3)
  const tail = Math.hypot(...values.slice(Number(rank))).toFixed(3)
  panel.querySelector('#replay-tail').textContent = zh
    ? `第一项 ${first}，舍去各项的平方和开方得到距离 ${tail}。`
    : `First term ${first}. The root sum of squares of discarded terms is ${tail}.`
  const matching = rows.filter(row=>row.seed===seed && row.rank===rank)
  const comparison = ['last','mean'].map(method=>matching.find(row=>row.method===method))
  for (const tr of panel.querySelectorAll('[data-metric]')) {
    const key = tr.dataset.metric
    tr.querySelectorAll('td').forEach((cell,i)=>{
      const value = comparison[i][key]
      cell.textContent = key==='average_distance' ? Number(value).toFixed(3) : number(value)
    })
  }
  const {gains, losses, correct} = comparison[1]
  const original = Number(correct) - Number(gains) + Number(losses)
  panel.querySelector('#replay-count').textContent = (zh?'均值法答对 ':'Row mean correct ') +
    `${number(original)} + ${number(gains)} − ${number(losses)} = ${number(correct)}`
}
panel.addEventListener('change',compare)
compare()
