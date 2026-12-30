import {readFileSync} from 'node:fs'
import {comparison as compareRuns} from './compare.mjs'
import {axisPanel} from './probe-axes.mjs'
import {withOutline} from './lessons.mjs'
import {reviewPanel} from './attention-audit.mjs'
import {pathPanel} from './attention-path.mjs'
import {attention} from './attention.mjs'
import {distancePanel} from './attention-distance.mjs'
import {hidden, runs} from './hidden.mjs'

export const studies = [
  ['network','64 个神经元怎样认出 7？','How do 64 neurons recognize a 7?','hidden'],
  ['bounds','网络看不见的两张图','Two images a network cannot distinguish','probes'],
  ['repair','只加一次测量，应该读哪里？','What should one more measurement read?','probes'],
  ['probe-axes','行和列各帮了多少忙？','How much do rows and columns help?','probe-axes'],
  ['crossing','用欧氏距离约束匹配层','A geometric bound for a matching layer','probes'],
  ['attention','Transformer 怎样读一张 7？','How does a Transformer read a 7?','attention'],
  ['attention-bound','一个注意力头至少要多宽？','How wide must one attention head be?'],
  ['attention-distance','更接近的注意力，认得更准吗？','Does closer attention improve recognition?','attention-distance'],
  ['attention-audit','压缩前后预测不同的图片，如何优先筛选？','Which 1,000 digits should we check?','attention-audit'],
  ['attention-midpoint',"压缩 Transformer 的注意力后，哪些图片的预测会变？","Which digits will a Transformer classify differently after compression?",'compare'],
  ['probe-half',"降低行间权重后，为什么有些数字反而识别对了？","Why does reducing the weight on row relationships fix some errors?",'compare'],
  ['attention-secant',"只用两组分类分数，能预判哪些图片会受压缩影响吗？","Can two sets of scores tell us which predictions will change?",'compare'],
  ['probe-pixel',"每个像素最多变一个灰度级，手写的 7 还会被识别成 7 吗？","Can a one-level change per pixel turn a 7 into a 0?",'compare'],
  ['attention-late',"压缩注意力后，怎样筛出预测发生变化的图片？","Which images change predictions when attention is compressed?",'compare']
]

export function studyNav(t, current) {
  const links = [
    ['mnist','分解模板','Templates'],['network','隐藏层','Hidden layer'],['bounds','信息下界','Lower bound'],
    ['repair','补一次测量','One more reading'],['probe-axes','行和列','Rows and columns'],
    ['crossing','匹配层','Matching'],
    ['attention','Transformer','Transformer'],['attention-bound','注意力宽度','Head width'],
    ['attention-distance','改写注意力','Replace attention'],['attention-audit','检查预测变化','Review'],
    ['attention-midpoint',"只查 200 张","Check 200 images"],
    ['probe-half',"行间联系减半","Half the weight"],
    ['attention-secant',"两次计算分类分数","Two score readings"],
    ['probe-pixel',"一个灰度级的影响","One gray level"],
    ['attention-late',"比较两个采样位置","When to measure"],
    ['research','训练后压缩','Compression']
  ]
  return `<nav class="study-nav" aria-label="${t('手写数字学习路径','MNIST study path')}">${links.map(([slug,cn,en],i)=>
    `<a href="${slug}.html" ${current===slug?'aria-current="page"':''}>${i+1} · ${t(cn,en)}</a>`).join('')}</nav>`
}

function numberOptions(values, selected) {
  return values.map(value=>`<option${value===selected?' selected':''}>${value}</option>`).join('')
}

function boundPanel(t) {
  const record = JSON.parse(readFileSync('data/probe_pair.json','utf8'))
  return `<section class="probe-card" id="minimax">
    <div class="probe-options">
      <label>${t('每次秩上限','Rank cap')} r <select id="probe-rank">${numberOptions([1,2,4,8,14,28],4)}</select></label>
      <label>${t('测量次数','Readings')} m <output id="probe-count"></output>
      <input id="probe-m" type="range" min="1" max="28" value="2"></label>
    </div>
    <div class="spectrum" aria-hidden="true">${record.singular_values.map(v=>`<i style="height:${100*v/record.singular_values[0]}%"></i>`).join('')}</div>
    <p>${t('从左到右是 28 个奇异值，首项约 5.532。蓝色是能保留的项，橙色是最优方案也要丢掉的项。','The 28 singular values start at about 5.532. The best design keeps the blue terms and loses the orange ones.')}</p>
    <strong aria-live="polite" id="probe-limit"></strong>
    <script type="application/json" id="spectrum-data">${JSON.stringify(record.singular_values)}</script>
  </section>`
}

function pairPanel(t) {
  return `<section class="probe-card" id="blind-pair">
    <div class="probe-images">${[['minus','减去扰动','Subtract'],['diff','变化方向','Direction'],['plus','加上扰动','Add']].map(([key,cn,en])=>
    `<div><canvas id="probe-${key}" width="28" height="28" aria-label="${t(cn,en)}"></canvas><b>${t(cn,en)}</b><output id="margin-${key}"></output></div>`).join('')}</div>
    <label>${t('扰动长度','Step length')} <output id="probe-radius"></output>
      <input type="range" id="probe-step" min="0" max="50" value="50"></label>
    <p>${t('左右按真实亮度显示。中图把方向单独放大，橙色变暗，蓝色变亮。下方数字是 7 的分数减 0 的分数。','Left and right show actual intensities. The middle magnifies the direction, orange for darker and blue for brighter. Numbers show the score of 7 minus that of 0.')}</p>
    <strong id="probe-change" aria-live="polite">${t('正在读取权重…','Loading weights…')}</strong>
  </section>`
}

function comparison(t) {
  return `<section class="probe-card" id="pair-results">
    <div class="probe-options">
      <label>${t('数据','Split')} <select id="probe-split"><option value="runs">${t('测试','Test')}</option><option value="validation">${t('留出验证','Holdout')}</option></select></label>
      <label>${t('种子','Seed')} <select id="probe-seed">${numberOptions([0,1,2],0)}</select></label>
      <label>${t('数字对','Pair')} <select id="probe-digits"></select></label>
    </div>
    <strong id="pair-total" aria-live="polite"></strong>
    <table class="probe-table"><thead><tr>${[t('方法','Method'),t('分差误差','Gap error'),t('一致','Agree'),t('答对','Right')].map(name=>`<th>${name}</th>`).join('')}</tr></thead>
    <tbody>${[['base','原 64 项','64 only'],['leading','首项','Leading'],['projected','交替','Alternating'],['weighted_base','加权 64 项','Weighted 64'],['weighted_leading','加权首项','Weighted lead'],['weighted_projected','加权交替','Weighted fit'],['diagonal','只留对角线','Diagonal']].map(([key,cn,en])=>
      `<tr data-variant="${key}"><th scope="row">${t(cn,en)}</th><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
    <p>${t('误差越小，估计的分差越接近参照分类器的分差。“一致”表示两个分类器选了同一个数字。“答对”表示预测与图片标签相符。','Smaller gap error is better. Agreement counts matches to the reference linear classifier’s prediction. Right counts matches to the label.')}</p>
  </section>`
}

function jointPanel(t) {
  return `<section class="probe-card" id="joint">
    <div class="probe-options">
      <label>${t('图像对数','Image pairs')} m <select id="joint-pairs">${numberOptions([1,2,3,4,5],1)}</select></label>
      <label>${t('中线长度','Middle length')} h <output id="joint-length"></output>
        <input type="range" id="joint-gap" min="0.1" max="1" step="0.05" value="0.75"></label>
    </div>
    <dl class="joint-values">${[['size','切片下界 d','Slice bound d'],['triangle','三指标下界','Three-index bound'],['geometry','欧氏下界','Euclidean bound']].map(([key,cn,en])=>
      `<div><dt>${t(cn,en)}</dt><dd id="joint-${key}"></dd></div>`).join('')}</dl>
    <strong id="joint-decision" aria-live="polite"></strong>
  </section>`
}

export function neuralStudy(t, index) {
  const [slug,cn,en] = studies[index]
  const source = readFileSync(`site/${slug}.${t('zh','en')}.md`,'utf8')
    .replace('<!-- forward -->',()=> '```python\n'+readFileSync('experiments/attention_forward.py','utf8')+'```')
  const figures = {compareRuns:()=>compareRuns(t,slug), hidden, runs, axisPanel, attention, reviewPanel, pathPanel, distancePanel, minimax:boundPanel, pair:pairPanel, comparison, joint:jointPanel}
  const body = withOutline(t, source).replace(/<!-- (\w+) -->/g, (_,name)=>figures[name](t))
  const next = studies[index+1]
  return `<div class="essay">${studyNav(t,slug)}<article>
    <a class="eyebrow" href="mnist.html">MNIST / ${t('从识别到下界','From digits to lower bounds')}</a>
    <h1>${t(cn,en)}</h1>
    ${body}
    <div class="pager"><a href="mnist.html">← MNIST</a><a class="primary" href="${next?next[0]:'research'}.html">${next?t('下一节','Continue'):t('训练后压缩','Compression')} →</a></div>
  </article></div>`
}
