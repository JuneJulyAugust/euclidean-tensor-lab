import {readFileSync} from 'node:fs'

function names(t) {
  return {
    rank1_linear: t('秩 ≤ 1，保留负数','Rank ≤ 1, pass negatives'),
    rank1: t('秩 ≤ 1，ReLU','Rank ≤ 1, ReLU'),
    rank4: t('秩 ≤ 4，ReLU','Rank ≤ 4, ReLU'),
    rank8: t('秩 ≤ 8，ReLU','Rank ≤ 8, ReLU'),
    dense: t('完整模板，ReLU','Full templates, ReLU')
  }
}

export function hidden(t) {
  return `<section id="hidden-trace" aria-label="${t('追踪一个神经元','Trace one neuron')}">
    <p role="status" id="hidden-loading">${t('正在加载训练记录…','Loading recorded values…')}</p>
    <div id="hidden-controls" hidden>
      <div class="hidden-picker">
        <div class="hidden-samples" role="group" aria-label="${t('测试图','Test image')}"></div>
        <label>${t('模型 · 种子 0','Model · Seed 0')}
          <select id="hidden-model">${Object.entries(names(t)).map(([key,name])=>`<option value="${key}"${key==='rank1'?' selected':''}>${name}</option>`).join('')}</select>
        </label>
      </div>
      <p class="hidden-note">${t('每格是一个神经元，编号从 0 开始。点选或用方向键移动。切换模型或图片时，自动选中对原第一名贡献绝对值最大的神经元。','Each square is a neuron, numbered from zero. Click one or use the arrow keys. Changing the model or image selects the largest contribution by absolute value to the original winner.')}</p>
      <div class="hidden-panes">
        <div>
          <strong id="hidden-count"></strong>
          <div class="hidden-grid" role="group" aria-label="${t('神经元编号','Neuron number')}">
            ${Array.from({length:64},(_,i)=>`<button data-unit="${i}">${i}</button>`).join('')}
          </div>
          <p class="hidden-note" id="hidden-key"></p>
        </div>
        <div>
          <strong id="hidden-prediction" role="status"></strong>
          <div class="hidden-label"><span>${t('数字','Digit')}</span><span>${t('该神经元的贡献','Contribution')}</span><span>${t('总分','Score')}</span></div>
          <div class="hidden-scores" role="group" aria-label="${t('选择要验算的数字','Choose a digit to check')}">
            ${Array.from({length:10},(_,i)=>`<button data-digit="${i}"><b>${i}</b><span><i></i></span><span></span><span></span></button>`).join('')}
          </div>
          <p class="hidden-note">${t('按数字查看算式。条长表示贡献的绝对值，向左扣分，向右加分。每次选择都重新定标。','Choose a digit for the arithmetic. Bar length shows contribution size, left for negative and right for positive. The scale adjusts with each selection.')}</p>
        </div>
      </div>
      <div class="hidden-path" aria-live="polite">
        <strong></strong>
        <ol><li></li><li></li><li></li></ol>
        <label><input type="checkbox" id="hidden-mute"> ${t('只在本次预测中把所选神经元的输出改成 0','Set this neuron’s output to zero for this prediction only')}</label>
      </div>
      <p class="hidden-note">${t('试试 #8 的完整模板。把第 25 号神经元的输出置零，哪个数字超过了 5？这里保持训练结果不变。各数分别舍入。','Try Full templates on #8. Set neuron 25 to zero. Which digit overtakes 5? The trained weights stay fixed. Values are rounded separately.')}</p>
    </div>
  </section>`
}

export function runs(t) {
  const [header,...lines] = readFileSync('data/hidden_runs.csv','utf8').trim().split(/\r?\n/)
  if (header !== 'model,seed,parameters,train_correct,test_correct') throw new Error('Unexpected hidden runs header')
  const groups = Object.groupBy(lines.map(line => line.split(',')), row => row[0])
  const count = value => Number(value).toLocaleString('en-US')
  const rows = Object.entries(names(t)).map(([id,name])=>{
    const entries = groups[id]
    if (entries.map(row=>row[1]).join() !== '0,1,2') throw new Error('Unexpected seeds for '+id)
    const mean = entries.reduce((total,row)=>total+Number(row[4]),0)/(entries.length*10000)
    return `<tr data-run-model="${id}">
      <th scope="row">${name}<small>${count(entries[0][2])} ${t('个参数','parameters')}</small></th>
      ${[3,4].map(col=>`<td>${entries.map(row=>`<span>${count(row[col])}</span>`).join('')}</td>`).join('')}
      <td>${(mean*100).toFixed(2)}%</td>
    </tr>`
  })
  return `<table class="hidden-runs">
    <caption>${t('每格从上到下依次是种子 0、1、2 的答对数。末列是三次测试准确率的平均值。','Read each count column from top to bottom for seeds 0, 1 and 2. The last column averages the three test accuracies.')}</caption>
    <thead><tr>
      <th scope="col">${t('隐藏层','Hidden layer')}</th>
      <th scope="col">${t('训练','Train')}<br> / 60,000</th>
      <th scope="col">${t('测试','Test')}<br> / 10,000</th>
      <th scope="col">${t('测试均值','Mean test accuracy')}</th>
    </tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table>`
}
