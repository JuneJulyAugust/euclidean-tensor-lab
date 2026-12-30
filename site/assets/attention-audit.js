import './attention-path.js'
import {criteria, outcomes, rankAudit, readAudit} from './audit-ranking.js'

const t = (zh,en) => document.documentElement.lang.startsWith('zh') ? zh : en
const get = id => document.getElementById('audit-'+id)
const number = n => n.toLocaleString('en-US')

function setup(groups) {
  const seed = get('seed'), budget = get('budget'), target = get('target'), index = get('index')
  let rows, orders

  function inspect() {
    const item = rows[index.valueAsNumber]
    get('verdict').textContent = item
      ? t(`标签 ${item.label} · 压缩前 ${item.full} → 压缩后 ${item.approx}`,
          `Label ${item.label} · Before compression ${item.full} → After ${item.approx}`)
      : t('请输入 0 到 9999 的整数。','Enter an integer from 0 to 9999.')
    for (const key of criteria) {
      const [value, position] = document.querySelectorAll(`[data-order="${key}"] td`)
      const rank = item ? orders[key].indexOf(item)+1 : 0
      value.textContent = item ? item[key].toFixed(3) : '—'
      position.textContent = item ? number(rank) : '—'
      position.classList.toggle('selected', !!item && rank<=budget.valueAsNumber)
    }
  }

  function compare() {
    const size = budget.valueAsNumber
    const total = outcomes(rows,target.value).length
    get('count').textContent = number(size)
    for (const key of criteria) {
      const hits = outcomes(orders[key].slice(0,size),target.value).length
      const block = document.querySelector(`[data-criterion="${key}"]`)
      block.querySelector('strong').textContent = `${hits} / ${total}`
      block.querySelector('i').style.width = 100*hits/total+'%'
    }
    const found = outcomes(orders.gap.slice(0,size),target.value).length
    get('note').textContent = t(
      `按原模型前两名分差从小到大选出的 ${number(size)} 张里，${found} 张符合筛选条件。另有 ${total-found} 张符合条件的图未入选。`,
      `Of ${number(size)} images selected by the original gap, ${found} meet the target. Another ${total-found} were missed.`)
    inspect()
  }

  function selectSeed() {
    rows = groups[Number(seed.value)]
    orders = rankAudit(rows)
    compare()
  }
  seed.onchange = selectSeed
  budget.oninput = target.onchange = compare
  index.oninput = inspect
  for (const button of get('example').querySelectorAll('button')) {
    button.onclick = ()=>{
      seed.value = button.dataset.seed
      index.value = button.dataset.image
      selectSeed()
    }
  }
  selectSeed()
  get('status').hidden = true
  get('results').hidden = false
}

async function load() {
  const response = await fetch(new URL('../data/attention_audit.csv',import.meta.url))
  if (!response.ok) throw Error('attention_audit.csv '+response.status)
  return readAudit(await response.text())
}

load().then(setup, error=>{
  console.error(error)
  get('status').textContent = t('无法读取实验记录，请刷新后重试。','Could not load the audit. Reload to retry.')
})
