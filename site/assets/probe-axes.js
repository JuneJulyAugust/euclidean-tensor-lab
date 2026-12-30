const panel = document.querySelector('#axis-lab')
const rows = JSON.parse(panel.querySelector('script').textContent)
const zh = document.documentElement.lang.startsWith('zh')
const count = n => n.toLocaleString('en-US')
const signed = n => (n<0?'−':n>0?'+':'')+Math.abs(n).toFixed(5)

function compare() {
  const split = panel.querySelector('#axis-split').value
  const seed = Number(panel.querySelector('#axis-seed').value)
  const pair = panel.querySelector('#axis-pair').value
  const selected = rows.filter(r=>r.split===split && r.seed===seed && (pair==='all' || pair===r.a+'-'+r.b))
  const sum = key => selected.reduce((total,r)=>total+r[key],0)
  const decisions = sum('images')
  const repeats = pair==='all'?9:1
  const images = count(decisions/repeats)
  const correct = count(sum('teacher_correct'))
  panel.querySelector('#axis-total').textContent = zh
    ? `${images} 张图 × 每张 ${repeats} 次 = ${count(decisions)} 次判断。参照分类器答对 ${correct} 次。`
    : `${images} images × ${repeats} ${repeats===1?'pair':'pairs'} each = ${count(decisions)} decisions. The reference classifier got ${correct} right.`

  const errors = {}
  const cards = panel.querySelectorAll('[data-arm]')
  for (const card of cards) {
    const key = card.dataset.arm
    errors[key] = sum(key+'_sse')/decisions
    card.querySelector('.axis-error').textContent = Math.sqrt(errors[key]).toFixed(4)
    const [agree,right] = card.querySelectorAll('dd')
    agree.textContent = count(sum(key+'_agree'))
    right.textContent = count(sum(key+'_correct'))
  }
  const largest = Math.max(...Object.values(errors))
  for (const card of cards) {
    card.querySelector('i').style.width = 100*Math.sqrt(errors[card.dataset.arm]/largest)+'%'
  }

  const addRows = panel.querySelector('input:checked').value==='row'
  const other = addRows ? (zh?'列':'column') : (zh?'行':'row')
  const before = zh ? `未恢复${other}关系` : `Without ${other} links`
  const after = zh ? `已恢复${other}关系` : `With ${other} links`
  function effect(id,label,start,end) {
    const line = panel.querySelector(id)
    const reduction = start-end
    line.querySelector('span').textContent = label
    line.querySelector('b').textContent = `${start.toFixed(5)} − ${end.toFixed(5)} ≈ ${signed(reduction)}`
    return reduction
  }
  const {diagonal,row,column,full} = errors
  const first = effect('#axis-without',before+(addRows?' · D → R':' · D → C'),diagonal,addRows?row:column)
  const second = effect('#axis-with',after+(addRows?' · C → F':' · R → F'),addRows?column:row,full)
  panel.querySelector('#axis-difference').textContent = signed(first-second)
}

panel.addEventListener('change',compare)
compare()
