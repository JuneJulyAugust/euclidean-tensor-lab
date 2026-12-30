import {readFileSync} from 'node:fs'

export function axisPanel(t) {
  const [keys,...lines] = readFileSync('data/probe_axes.csv','utf8').trim().split(/\r?\n/).map(line=>line.split(','))
  const rows = lines.map(line=>Object.fromEntries(keys.map((key,i)=>[key,key==='split'?line[i]:Number(line[i])])))
  const pairs = rows.filter(row=>row.split==='test' && row.seed===0)
  const arms = [
    ['diagonal','D',t('对角线','Diagonal')],['column','C',t('仅列','Columns')],
    ['row','R',t('仅行','Rows')],['full','F',t('行和列','Both')]
  ]
  return `<section id="axis-lab" aria-label="${t('比较四种行列加权方式','Compare four ways to weight rows and columns')}">
    <script type="application/json">${JSON.stringify(rows)}</script>
    <div class="axis-filters">
      <label>${t('数据划分','Split')}<select id="axis-split">
        <option value="test">${t('测试集','Test')}</option><option value="validation">${t('验证集','Validation')}</option>
      </select></label>
      <label>${t('种子','Seed')}<select id="axis-seed"><option>0</option><option>1</option><option>2</option></select></label>
      <label>${t('数字对','Digit pair')}<select id="axis-pair">
        <option value="all">${t('合并 45 对','All 45 pairs')}</option>
        ${pairs.map(({a,b})=>`<option value="${a}-${b}">${a} / ${b}</option>`).join('')}
      </select></label>
    </div>
    <p id="axis-total" aria-live="polite"></p>
    <strong>${t('分差的均方根误差（分）','Root mean squared gap error (points)')}</strong>
    <p>${t('蓝条越短，估计分差越接近参照分类器的分差。每次从零画到这四组的最大误差。','Shorter bars mean a closer fit to the reference classifier’s score gap. The scale runs from zero to the largest of these four errors.')}</p>
    <div class="axis-grid">
      ${arms.map(([method,letter,name])=>`<div data-arm="${method}">
        <strong><span>${letter}</span> ${name}</strong>
        <b class="axis-error"></b><div class="axis-bar" aria-hidden="true"><i></i></div>
        <dl>
          <div><dt>${t('一致','Agree')}</dt><dd></dd></div>
          <div><dt>${t('答对','Correct')}</dt><dd></dd></div>
        </dl>
      </div>`).join('')}
    </div>
    <p>${t('“一致”统计与参照分类器预测相同的次数，“答对”统计预测符合真实标签的次数。每组都保留对角线。','Agree counts matches to the reference classifier’s choice. Correct counts matches to the true label. All four fits keep the diagonals.')}</p>
    <fieldset>
      <legend>${t('恢复哪一侧的关系？','Which relationships should we restore?')}</legend>
      <label><input type="radio" name="restore" value="row" checked> ${t('行与行','Rows')}</label>
      <label><input type="radio" name="restore" value="column"> ${t('列与列','Columns')}</label>
    </fieldset>
    <p>${t('改看开方前的均方误差（分²）。用恢复前的误差减去恢复后的误差，正数表示改善。先计算再四舍五入。','Compare mean squared errors (points²) before taking the square root. Each line shows the old error minus the new one. Positive means improvement. We round only for display.')}</p>
    <div id="axis-effects" aria-live="polite" aria-atomic="true">
      ${['without','with'].map(key=>`<div id="axis-${key}"><span></span><b></b></div>`).join('')}
      <div>${t('两次降幅之差（上减下）','Difference in reductions (first minus second)')}<b id="axis-difference"></b></div>
    </div>
    <p>${t('差值为正，说明把行、列各自的降幅相加会高估同时恢复的效果。差值为负则会低估。','A positive difference means that adding the two separate reductions overestimates the benefit of restoring both. A negative difference means it underestimates that benefit.')}</p>
  </section>`
}
