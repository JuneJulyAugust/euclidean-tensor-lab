import {readFileSync} from 'node:fs'
import {withOutline} from './lessons.mjs'
import {repo} from './layout.mjs'

function counts(t) {
  const [header,...lines] = readFileSync('data/template_study.csv','utf8').trim().split('\n')
  const columns = header.split(',')
  const runs = lines.map(line => {
    const values = line.split(',')
    return Object.fromEntries(columns.map((name,i) => [name, values[i]]))
  })
  const fields = [
    ['baseline','原来答对','Originally correct'],
    ['lost','由对变错','Right to wrong'],
    ['gained','由错变对','Wrong to right'],
    ['correct','压缩后答对','Correct after'],
    ['changed','改了答案','Changed guess'],
    ['certified','保证不变','Proven stable']
  ]
  return `<section class="study-counts">
    <div class="study-choices">
      <label>${t('训练种子','Training seed')} <select id="study-seed"><option>0</option><option>1</option><option>2</option></select></label>
      <label>${t('保留项数','Terms kept')} <select id="study-rank"><option>1</option><option selected>4</option><option>8</option><option>28</option></select></label>
    </div>
    <table aria-live="polite"><thead><tr><th>${t('张数 / 10,000','Of 10,000')}</th><th>${t('直接压缩','Direct')}</th><th>${t('先减均值','Centered')}</th></tr></thead>
    <tbody>${fields.map(([key,cn,en])=>`<tr><th scope="row">${t(cn,en)}</th>${['raw','centered'].map(mode=>`<td data-count="${mode}-${key}">${runs.find(row=>row.mode===mode && row.seed==='0' && row.rank==='4')[key]}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <script type="application/json" id="study-data">${JSON.stringify(runs)}</script>
  </section>`
}

export function research(t) {
  const source = readFileSync(`site/research.${t('zh','en')}.md`,'utf8')
  const body = withOutline(t, source).replace('<!-- study -->', counts(t))
  return `<div class="essay"><article>
    <a class="eyebrow" href="mnist.html">MNIST / ${t('研究笔记','Research note')}</a>
    <h1>${t('先减掉共同模板，再压缩','Subtract a common template before compression')}</h1>
    ${body}
    <div class="pager"><a href="mnist.html">← ${t('手写实验','MNIST lab')}</a>
    <a href="${repo}/blob/main/experiments/template_study.py">template_study.py ↗</a></div>
  </article></div>`
}
