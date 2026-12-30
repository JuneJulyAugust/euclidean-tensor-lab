import {readFileSync} from 'node:fs'

export function distancePanel(t) {
  const [header,...lines] = readFileSync('data/attention_summary.csv','utf8').trim().split('\n')
  const keys = header.split(',')
  const rows = lines.map(line=>Object.fromEntries(line.split(',').map((value,i)=>[keys[i],value])))
  const spectra = JSON.parse(readFileSync('data/attention_spectrum.json','utf8'))
  const measures = [
    ['average_distance',t('平均距离','Mean distance')],['changes',t('改变预测','Changed')],
    ['gains',t('改对','Fixed')],['losses',t('改错','New errors')],['correct',t('答对','Correct')]
  ]
  return `<section id="attention-replay" aria-label="${t('比较两种近似','Compare approximations')}">
    <script type="application/json">${JSON.stringify({rows,spectra})}</script>
    <div class="replay-options">
      <label>${t('种子','Seed')} <select id="replay-seed">${spectra.map(({seed})=>`<option>${seed}</option>`).join('')}</select></label>
      <label>${t('保留项数','Terms kept')} <select id="replay-rank">${[1,4,8,15].map(k=>`<option>${k}</option>`).join('')}</select></label>
    </div>
    <strong>${t('第 0 张图 · 行均值法','Image #0 · Row mean')}</strong>
    <div class="replay-spectrum" aria-hidden="true">${'<i></i>'.repeat(15)}</div>
    <p>${t('从左至右为 15 个奇异值，柱高按本图最大值缩放。蓝色保留，橙色舍去。','The 15 singular values run left to right, scaled to the largest. Blue terms stay, orange terms drop out.')}</p>
    <output id="replay-tail"></output>
    <table>
      <caption>${t('同一万张测试图 · 与原模型比较','Same 10,000 images · Relative to the frozen model')}</caption>
      <thead><tr><th>${t('指标','Measure')}</th><th>${t('末列法','Last')}</th><th>${t('均值法','Mean')}</th></tr></thead>
      <tbody>${measures.map(([name,label])=>`<tr data-metric="${name}"><th scope="row">${label}</th><td></td><td></td></tr>`).join('')}</tbody>
    </table>
    <output id="replay-count"></output>
  </section>`
}
