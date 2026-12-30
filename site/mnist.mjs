import {readFileSync} from 'node:fs'
import {renderMarkdown} from './lessons.mjs'

function workbench(t) {
  const digits = Array.from({length:10}, (_,i) => i)
  const models = [t('秩 ≤ 1','Rank ≤1'),t('秩 ≤ 4','Rank ≤4'),t('秩 ≤ 8','Rank ≤8'),t('完整模板','Full'),t('卷积','Conv')]
  const tools = [['inspect',t('查像素','Inspect')],['draw',t('画笔','Draw')],['erase',t('橡皮','Erase')]]
  return `<p id="mnist-loading" role="status">${t('正在加载权重和测试图…','Loading weights and test images…')}</p>
  <section id="mnist-demo" hidden aria-label="${t('试一张手写图','Test an image')}">
    <div class="mnist-samples" role="group" aria-label="${t('选择测试图','Choose a test image')}">
      <div class="mnist-strip">
        ${digits.map(d => `<button data-example="${d}" aria-label="${t('数字 ','Digit ')}${d}"><canvas width="28" height="28"></canvas></button>`).join('')}
      </div>
      <div class="mnist-pair">
        <button data-example="10">${t('分歧图','Disagreement')} #33</button>
        <button data-example="11">${t('分歧图','Disagreement')} #62</button>
      </div>
    </div>
    <div class="mnist-columns">
      <div class="mnist-input">
        <p id="mnist-index"></p>
        <div class="mnist-paper">
          <canvas id="mnist-image" width="28" height="28" tabindex="0" role="application"
            aria-label="${t('手写图。用方向键选像素，按空格或回车使用当前工具。','Handwritten image. Select a pixel with the arrow keys, then press Space or Enter to use the tool.')}"
            aria-describedby="mnist-pixel"></canvas>
          <span class="mnist-cursor"></span>
        </div>
        <div class="mnist-tools" role="group" aria-label="${t('像素工具','Pixel tools')}">
          ${tools.map(([key,title])=>`<button data-tool="${key}">${title}</button>`).join('')}
        </div>
        <div class="mnist-actions">
          <button id="mnist-clear">${t('清空重画','Clear & draw')}</button>
          <button id="mnist-restore">${t('恢复原图','Restore image')}</button>
        </div>
      </div>
      <div class="mnist-results">
        <p>${t('选择一个分类器，查看它给十个数字分别打了多少分。','Select a model for scores. Full uses a complete template. Conv uses a convolutional network.')}</p>
        <div class="mnist-models" role="group" aria-label="${t('选择模型','Choose a model')}">
          ${models.map((name,i) => `<button data-model="${i}">${name}<b></b></button>`).join('')}
        </div>
        <div class="mnist-bars" role="group" aria-label="${t('数字和模型分数','Digit and model score')}">
          ${digits.map(d=>`<div class="mnist-bar"><b>${d}</b><div><i></i></div><span></span></div>`).join('')}
        </div>
        <p id="mnist-answer" role="status"></p>
        <p class="mnist-note">${t('竖线是零。左边为负，右边为正。蓝条是最高分。比较同一模型内的分数，切换时横轴会缩放。','The vertical line marks zero. Negative scores extend left and positive ones right. Blue marks the maximum. The scale adjusts per model.')}</p>
      </div>
    </div>
    <p id="mnist-pixel" aria-live="polite"></p>
    <details id="mnist-row">
      <summary>${t('这一行的 28 个像素怎样加到总分里？','How do all 28 pixels in this row enter the score?')}</summary>
      <p id="mnist-sum"></p>
      <div class="mnist-terms">
        <table>
          <thead><tr><th>${t('列','Col.')}</th><th>${t('像素','Pixel')}</th><th>${t('权重','Weight')}</th><th>${t('贡献','Points')}</th></tr></thead>
          <tbody>${Array.from({length:28}, (_,j)=>`<tr><th scope="row">${j}</th><td></td><td></td><td></td></tr>`).join('')}</tbody>
        </table>
      </div>
      <p class="mnist-note">${t('每格的贡献等于像素除以 255 再乘权重。橙色行对应选中的像素。各项分别舍入。','Each contribution is the pixel divided by 255 times the weight. Orange marks the selected pixel. Values are rounded separately.')}</p>
    </details>
    <p class="mnist-note">${t('点击像素，或用方向键移动橙框，按空格使用工具。画笔和橡皮会覆盖相邻像素。模型来自种子 0 的训练。空白图也能得分。','Select pixels by touch or use arrow keys and Space. Drawing and erasing cover neighboring pixels. The models use training seed 0. Even a blank image gets scores.')}</p>
  </section>`
}

function factorInspector(t) {
  const maps = [
    ['term',t('单个外积','One term')],
    ['partial',t('逐项累加','Running sum')],
    ['final',t('全部项','All terms')],
    ['dense',t('完整模板','Full model')]
  ]
  const options = n => Array.from({length:n}, (_,i)=>`<option>${i}</option>`).join('')
  const vector = (name, label) => `<div class="factor-vector">
    <label>${label} <select id="factor-${name}">${options(28)}</select></label>
    <div><canvas width="28" height="1" aria-hidden="true"></canvas><i></i></div>
    <output></output>
  </div>`
  return `<section id="mnist-factors" hidden aria-label="${t('逐项拆解模板','Inspect the template one term at a time')}">
    <div class="factor-inputs">
      <a href="#try"><canvas width="28" height="28" aria-hidden="true"></canvas><span></span></a>
      <label>${t('模型','Model')} <select id="factor-rank">${[1,4,8].map(n=>`<option value="${n}" ${n===4?'selected':''}>${t('秩','Rank')} ≤ ${n}</option>`).join('')}</select></label>
      <label>${t('候选数字','Score digit')} <select id="factor-digit">${options(10)}</select></label>
    </div>
    <div class="factor-steps" role="group" aria-label="${t('选择外积','Select an outer product')}">
      <strong>${t('第几项','Term')}</strong>
      ${Array.from({length:8}, (_,i)=>`<button data-factor="${i+1}">${i+1}</button>`).join('')}
    </div>
    ${vector('row',t('行 u','Row u'))}
    ${vector('col',t('列 v','Col v'))}
    <div id="factor-product"></div>
    <div class="factor-maps">
      ${maps.map(([key,title])=>`<div data-map="${key}">
        <b>${title}</b><div><canvas width="28" height="28" aria-hidden="true"></canvas><i></i></div>
        <output></output>
      </div>`).join('')}
    </div>
    <div class="factor-legend"><span>${t('负','Negative')}</span><i></i>0<i></i><span>${t('正','Positive')}</span></div>
    <p class="mnist-note" id="factor-scale"></p>
    <p class="mnist-note">${t('点任一格或调整行列。框内格子的权重写在图下。第四幅来自另一次训练。','Tap any cell or change the row and column. Each value below a map gives the outlined weight. The Full model was trained separately.')}</p>
    <div class="factor-trace" aria-live="polite">
      <strong id="factor-title"></strong>
      <ol><li></li><li></li><li></li></ol>
    </div>
    <table>
      <thead><tr><th scope="col">${t('项','Term')}</th><th scope="col">${t('本次加分','Points added')}</th><th scope="col">${t('累计分数','Score so far')}</th></tr></thead>
      <tbody></tbody>
    </table>
    <p class="mnist-note" id="factor-count"></p>
  </section>`
}

export function mnist(t) {
  const text = readFileSync(`site/mnist.${t('zh','en')}.md`, 'utf8')
  const links = [
    ['try',t('试写','Try it')], ['pixels',t('像素','Pixels')], ['rank',t('模板秩','Rank')], ['mnist-factors',t('拆解模板','Inspect terms')],
    ['convolution',t('卷积','Convolution')], ['training',t('训练','Training')], ['results',t('测试结果','Results')]
  ]
  return `<div class="mnist">
    <div class="page-top">
      <div class="eyebrow">${t('机器学习实验','Machine learning')} / MNIST</div>
      <h1>${t('一张手写图，十个分数','One digit, ten scores')}</h1>
      <p>${t('一张 MNIST 图片有 28 行、28 列，共 784 个像素。线性分类器和卷积神经网络怎样利用像素亮度识别出 7？先比较五个模型的预测，再从第一个有笔迹的像素开始手算。','Each MNIST image has 28 rows and 28 columns. How do linear classifiers and convolutional networks recognize a 7 from those 784 intensities? Try five models, then follow the arithmetic from the first pixel of ink.')}</p>
      <div class="mnist-links">${links.map(([id,title])=>`<a href="#${id}">${title}</a>`).join('')}</div>
    </div>
    <div id="try">${workbench(t)}</div>
    <article>
      <p>${t('前十张图是测试集里每个数字第一次出现的样子。试试 #33 和 #62。这两张图都让完整模板和卷积网络给出了不同的答案。先猜谁会错，再对照原标签。','The ten thumbnails show the first test example of each digit. Try #33 and #62. Full templates and the convolutional network disagree on both. Predict who will miss each one and check the labels.')}</p>
      ${renderMarkdown(t,text).replace('<!-- factors -->', factorInspector(t))}
    </article>
  </div>`
}
