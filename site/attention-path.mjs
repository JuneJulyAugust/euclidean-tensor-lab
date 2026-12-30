import {readFileSync} from 'node:fs'

export function pathPanel(t) {
  const trace = readFileSync('data/attention_path.json','utf8')
  return `<figure id="missed-case" aria-labelledby="path-title">
    <script type="application/json">${trace}</script>
    <div class="path-image">
      <canvas width="28" height="28" role="img" aria-label="${t('手写数字 4','Handwritten 4')}"></canvas>
      <div><small>${t('测试图 #959 · 种子 2 · 标签 4','Test image #959 · Seed 2 · Label 4')}</small>
        <strong id="path-title">${t('4 在哪一步超过 9？','When does 4 overtake 9?')}</strong></div>
    </div>
    <div class="path-key">
      <b>${t('4 减 9 的分差（分）','Score of 4 minus score of 9 (points)')}</b>
      <span>${t('实测','Measured')}</span><span>${t('一阶估计','First-order estimate')}</span>
    </div>
    <div class="path-axes">
      <div class="path-plot">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline class="path-estimated" />
          <polyline class="path-observed" />
        </svg>
        <i class="path-cursor"></i><i class="path-point"></i><i class="path-point"></i>
      </div>
      <div class="path-ticks" aria-hidden="true">${['0','0.25','0.50','0.75','1'].map(x=>`<span>${x}</span>`).join('')}</div>
    </div>
    <label for="path-step">${t('替换比例','Replacement fraction')} <b>t = <span></span></b></label>
    <input type="range" id="path-step" min="0" max="1" step="0.01" value="1" aria-describedby="path-help">
    <div id="path-help">${t('从 0（原输出）拖到 1（完全替换），用方向键可逐步移动。','Drag from 0 (original) to 1 (fully replaced), or use arrow keys for one step.')}</div>
    <output for="path-step">
      <span>${t('实测','Measured')}<b></b></span>
      <span>${t('一阶估计','Estimate')}<b></b></span>
      <span>${t('模型预测','Prediction')}<b></b></span>
    </output>
    <figcaption>${t('实线连接 101 次实测。零线上方 4 领先，下方 9 领先。试试 0.82 和 0.83，实测分差从 −0.0130 分变成 +0.0002 分。虚线沿起点的斜率延伸。采样点之间的确切交叉位置仍未知。','The solid line joins 101 measurements. Above zero, 4 leads. Below zero, 9 leads. Try 0.82 and 0.83. The measured gap goes from −0.0130 to +0.0002 points. The dashed line extends the initial slope. The samples do not locate the exact crossing.')}</figcaption>
  </figure>`
}
