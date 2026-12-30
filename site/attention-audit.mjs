import {criteria} from './assets/audit-ranking.js'

export function reviewPanel(t) {
  const labels = {
    attention: t('注意力距离','Attention distance'), output:t('加权输出距离','Output distance'),
    gap:t('原始分差','Original gap'), linear_risk:t('一阶估计','First-order estimate')
  }
  return `<section id="review-lab" aria-label="${t('复查实验','Review experiment')}">
    <p role="status" id="audit-status">${t('正在读取三万条预测记录…','Loading 30,000 prediction records…')}</p>
    <div id="audit-results" hidden>
      <div class="audit-options">
        <label>${t('种子','Seed')} <select id="audit-seed"><option>0</option><option>1</option><option>2</option></select></label>
        <label>${t('筛选条件','Find')} <select id="audit-target">
          <option value="changed">${t('压缩前后预测不同','Changed predictions')}</option>
          <option value="lost">${t('从对到错','New errors')}</option>
          <option value="fixed">${t('从错到对','Corrections')}</option>
        </select></label>
      </div>
      <label class="audit-budget">${t('复查张数','Images to review')}
        <span><output id="audit-count"></output> / 10,000</span>
        <input type="range" id="audit-budget" min="0" max="10000" value="1000" step="50">
      </label>
      <div class="audit-heading">${t('名单中符合条件的图片数 / 全部符合条件的图片数','Matching images selected / All matching images')}</div>
      <div class="audit-bars" aria-live="polite">
        ${criteria.map(key=>`<div data-criterion="${key}">
          <span>${labels[key]}</span><strong></strong>
          <div class="audit-track" aria-hidden="true"><i></i></div>
        </div>`).join('')}
      </div>
      <p id="audit-note"></p>
      <details id="audit-example">
        <summary>${t('这张图排在第几位？','Where did this image rank?')}</summary>
        <div class="audit-options">
          <label>${t('图号','Image')} <input type="number" min="0" max="9999" value="73" id="audit-index"></label>
          <button type="button" data-seed="0" data-image="73">#73 · ${t('种子','Seed')} 0</button>
          <button type="button" data-seed="2" data-image="959">#959 · ${t('种子','Seed')} 2</button>
        </div>
        <output id="audit-verdict"></output>
        <table>
          <thead><tr><th>${t('方法','Method')}</th><th>${t('指标值','Value')}</th><th>${t('名次','Rank')}</th></tr></thead>
          <tbody>${criteria.map(k=>`<tr data-order="${k}"><th scope="row">${labels[k]}</th><td></td><td></td></tr>`).join('')}</tbody>
        </table>
        <small>${t('蓝色名次表示入选，平手时图号小的优先。更换筛选条件时，图片的复查顺序保持不变。','Blue ranks are selected. Smaller image indices break ties. The target changes the counts, never the order.')}</small>
      </details>
    </div>
  </section>`
}
