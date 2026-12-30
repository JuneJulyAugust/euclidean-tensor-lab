import {highlightStrip} from './highlights.mjs'
import {puzzle} from './diagrams.mjs'

export const repo = 'https://github.com/JuneJulyAugust/euclidean-tensor-lab'

export const release = {tag:'v0.10.0', date:'2026-12-30'}

export const contents = [
  ['一条线要几个乘积？','How many products for a wire?','从四个格子证明一个下界。认识外积、矩阵秩和收缩。','Use four cells to prove a lower bound. Meet outer products, matrix rank and contraction.'],
  ['两条交叉线怎样转置矩阵？','Two wires transpose a matrix','一种分组需要四项，换成两种分组相加，为什么两项就够？','One grouping takes four terms. How can two groupings together use just two?'],
  ['给张量定价','Pricing a tensor','区分下标的值和位置。推导局部变换、独立使用与求和的规则。','Separate positions from labels. Price local operations, independent wires and alternatives.'],
  ['共享的几何形状','The geometry of sharing','从影子推出半周长。再用三角形的三条边算一次矩阵乘法。','Project a triangle to get half its perimeter. Use its three edges to multiply matrices.'],
  ['一张图排除整类算法','A geometric lower bound','移动两个辅助点，算出一个预算矛盾。再推导增长指数的下界。','Move two sites to expose an impossible budget. Derive a lower bound on the growth exponent.'],
  ['保住分数，还是第一名？','Scores or just the winner?','同一组分类决定可以有不同的模板秩。用反例确定定理能回答什么。','The same decisions can come from different ranks. Find out what the theorem can tell us.']
]
export const num = i => String(i+1).padStart(2,'0')
const symbols = {
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  up:'<path d="M6 18 18 6M7 6h11v11"/>',
  reset:'<path d="M4 4v6h6M4 10a8.2 8.2 0 1 1 .5 6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  drag:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  chart:'<path d="M3 3v17h18M7 15l5-6 3 3 6-8"/>',
  play:'<path fill="currentColor" stroke="none" d="M6 3 21 12 6 21Z"/>',
  github:'<path stroke="none" fill="currentColor" d="M12 .7A11.6 11.6 0 0 0 8.3 23.3c.6.1.8-.25.8-.57v-2.2c-3.3.71-4-1.39-4-1.39-.54-1.37-1.31-1.74-1.31-1.74-1.08-.74.08-.72.08-.72 1.19.08 1.82 1.23 1.82 1.23 1.06 1.81 2.78 1.29 3.46.98.11-.76.42-1.28.76-1.57-2.64-.3-5.4-1.31-5.4-5.87 0-1.3.46-2.36 1.22-3.19-.12-.3-.53-1.51.12-3.14 0 0 1-.32 3.27 1.22a11.4 11.4 0 0 1 5.96 0c2.27-1.54 3.26-1.22 3.26-1.22.65 1.63.24 2.84.12 3.14a4.6 4.6 0 0 1 1.23 3.19c0 4.57-2.78 5.57-5.43 5.87.43.37.81 1.09.81 2.2v3.22c0 .32.21.69.82.56A11.6 11.6 0 0 0 12 .7Z"/>'
}
export function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`
}

export function layout(t, page, title, main, scripts=[]) {
  const zh = t(true,false)
  const nav = [['index.html#course',t('课程','Course')],['lab.html',t('几何实验','Geometry')],['mnist.html',t('手写识别','MNIST')],['highlights.html',t('研究亮点','Research')],['frontier.html',t('数学证明','Proofs')],['sources.html',t('参考文献','Reading')]]
  const chapter = page.startsWith('chapter') || page==='prelude'
  const studyStyle = scripts.find(name=>['hidden','probes','probe-axes','compare','attention','attention-distance','attention-audit'].includes(name))
  const neural = studyStyle || page==='attention-bound'
  const topic = !neural && !chapter && page!=='research' && !nav.some(([path])=>path.startsWith(page))
  return `<!doctype html>
<html lang="${t('zh-CN','en')}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Tensor Lab</title>
<meta name="description" content="${t('在浏览器中学习张量的欧氏几何。从交叉连线的下界到 MNIST 手写数字实验。','Learn Euclidean tensor geometry with diagrams, runnable Python exercises and a hands-on MNIST study.')}">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="alternate" hreflang="${t('en','zh-CN')}" href="${t('en/','../')}${page}.html">
<link rel="stylesheet" href="assets/katex.min.css">
<script type="module" src="assets/guide-${t('zh','en')}.js"></script>
<link rel="stylesheet" href="assets/style.css">
${page==='index'||page==='highlights'?'<link rel="stylesheet" href="assets/highlights.css">':''}
${page==='mnist'?'<link rel="stylesheet" href="assets/mnist.css">':''}
${studyStyle?'<link rel="stylesheet" href="assets/'+studyStyle+'.css">':''}
${scripts.map(s=>`<script type="module" src="assets/${s}.js"></script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">${t('跳到正文','Skip to content')}</a>
<header><div class="wrap head">
<a href="index.html" class="brand"><img src="assets/mark.svg" alt="" width="34" height="34">Tensor Lab</a>
<nav>${nav.map(([url, label],i)=>`<a href="${url}" ${(i===0 && chapter) || (i===2 && neural) || (i===3 && page==='research') || (i===4 && topic) || url.startsWith(page)?'aria-current="page"':''}><span>${label}</span><span>${t(['课程','实验','手写','研究','证明','文献'],['Course','Labs','MNIST','Study','Math','Refs'])[i]}</span></a>`).join('')}</nav>
<div class="actions"><a id="language" lang="${zh?'en':'zh'}" href="${t('en/','../')}${page}.html">${icon('globe')} ${t('English','中文')}</a>
<a class="git" href="${repo}" aria-label="GitHub">${icon('github')}</a></div>
</div></header>
<div class="reference-bar"><div class="wrap">
  <a href="${repo}/releases/tag/${release.tag}">${t('最新发布','Release')} <b>${release.tag}</b> · <time datetime="${release.date}">${release.date}</time></a>
  <button id="open-guide" aria-controls="math-guide" aria-haspopup="dialog">${t('数学速查','Math help')}</button>
</div></div>
<main id="main" class="wrap">${main}</main>
<footer class="wrap"><span>Tensor Lab <span class="muted">/</span> ${t('开放学习与研究项目','An open study and research project')}</span>
<a href="${repo}">${t('代码与数据','Code and data')} ${icon('up')}</a></footer>
<dialog id="math-guide" aria-labelledby="guide-title">
  <form method="dialog"><h2 id="guide-title">${t('数学速查','Math help')}</h2>
    <button>${t('关闭','Close')}</button>
  </form>
  <label for="guide-query">${t('按中文、英文或符号查找例子','Find an example by name or symbol')}</label>
  <input id="guide-query" type="search" autofocus placeholder="${t('外积、梯度、∑','Outer product, gradient, ∑')}">
  <span role="status" id="guide-count"></span>
  <div class="guide-results"></div>
</dialog>
<script>document.getElementById('language').addEventListener('click', function(){this.hash=location.hash})</script>
</body></html>`
}

// Each chapter illustration depicts the object introduced in that lesson.
function illustration(index) {
  const seq=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor"/>`
  const square = '<rect x="35" y="15" width="60" height="60" stroke-dasharray="3 3" opacity=".5"/>'+dot(35,15)+dot(95,15)+dot(95,75)+dot(35,75)
  const art=[
    `<path d="M25 45H105" stroke-width="2"/>${dot(25,45)}${dot(105,45)}`,
    square+'<path d="M35 15L95 75M95 15L35 75" stroke-width="2"/>',
    `<path d="M25 70V20H105Z"/>${dot(25,70)}${dot(25,20)}${dot(105,20)}${seq(7,i=>`<path d="M${35+i*10} 16v8"/>`)}`,
    `<path d="M23 51L63 13L109 55Z M23 51V75H109V55"/>${dot(23,51)}${dot(63,13)}${dot(109,55)}<path d="M23 75H109" stroke-width="4"/>`,
    square+`<path d="M35 15L65 30L95 15M65 30V60M35 75L65 60L95 75" stroke-width="2"/>${dot(65,30)}${dot(65,60)}`,
    seq(7,i=>seq(5,j=>`<rect x="${40+j*10}" y="${10+i*10}" width="8" height="8" fill="currentColor" opacity="${!i || j===4-Math.floor(i/2)?1:.1}"/>`))
  ]
  return `<svg class="chapter-art" viewBox="0 0 130 90" aria-hidden="true" stroke="currentColor" stroke-width="1.25" fill="none">${art[index]}</svg>`
}

export function triangle(t) {
  return `<div class="geometry ">
  <div class="plot">
  <div class="figure-id">FIG. 01 &nbsp; / &nbsp; Δ₃(q)</div>
  <button data-home aria-label="${t('重置顶点','Reset points')}" title="${t('重置','Reset')}">${icon('reset')}</button>
  <svg class="drawing" viewBox="0 0 560 388" aria-label="${t('拖动三角形顶点，或聚焦后用方向键移动','Drag the vertices or focus them and use the arrow keys')}">
    <g class="shadow"></g>
    <polygon class="face" fill="#4873ff" fill-opacity=".12" stroke="currentColor" stroke-width="1.8"/>
    ${['A','B','C'].map(x=>`<g class="handle" tabindex="0" role="group"><circle r="22" fill="transparent"/><circle r="13" opacity=".14" fill="currentColor"/><circle r="7" fill="currentColor" stroke="white" stroke-width="2.5"/><text fill="#102562" text-anchor="middle">${x}</text></g>`).join('')}
  </svg>
  <div class="fig-label"><span>${icon('drag')} ${t('拖动顶点','Drag a vertex')}</span><strong>${t('共享代价','Price')} H = <output data-price="shared"></output></strong></div>
  </div>
  <div class="controls">
    <p class="tag" style="text-transform:none">Δ₃(q)</p><h2>${t('一个标签，三个位置','One label, three sites')}</h2>
    <label>${t('标签取值数','Label count')} q <select name="q">${[2,4,8,16,32,64].map(v=>`<option>${v}</option>`).join('')}</select></label>
    <div class="numbers">${['ab','bc','ca'].map(s=>`<div><small>${s.toUpperCase()}</small><output data-price="${s}"></output></div>`).join('')}</div>
    <p>${t('共享一个标签的代价等于周长的一半乘以 log₂ q。三条边各自共享独立标签，代价为','A single shared label costs half the perimeter times log₂ q. With independent labels on all three edges, the price is')} <b data-price="independent"></b>${t('。','.')}</p>
    <label for="angle">${t('投影方向','Projection angle')} <output id="degrees"></output></label>
    <input id="angle" type="range" min="0" max="180" value="0">
    <p>${t('橙色线段是这个方向上的影子，长度为','The orange segment shows the shadow in this direction. Length')} <b id="width"></b>${t('。试试 0° 和 90°，哪两个点决定宽度？','. Try 0° and 90°. Which two points set the width?')}</p>
    <button id="right-triangle">${t('试用 3–4–5 三角形','Try a 3–4–5 triangle')}</button>
    <p>${t('试着把三个顶点排成一条直线。此时半周长等于哪一段的长度？','Make the three points collinear. Which distance equals the half-perimeter?')}</p>
  </div></div>`
}

export function home(t) {
  return `<section class="hero">
    <div class="intro"><div class="eyebrow">${t('一个问题 · 六章推导','One problem in six chapters')}</div>
    <h1>${t('张量的欧氏几何','Euclidean Geometry<br><em>of Tensors</em>')}</h1>
    ${t('<div class="subtitle">Euclidean Geometry of Tensors</div>','')}
    <p>${t('点一下右下角，让每条对角线两端的数字相同。现在只允许查看相邻的两个角，需要把多少个乘积相加，才能判断两条对角线是否都满足规则？这个问题可以用几何距离给出下界。','Click the lower right corner so that both diagonals match. If a lookup can see only two adjacent corners, how many products must we add to check both diagonals? Geometric distances give a lower bound.')}</p>
    <div class="buttons"><a class="primary" href="prelude.html">${t('开始学习','Start learning')} ${icon('arrow')}</a><a class="secondary" href="mnist.html">${icon('chart')} ${t('手写数字实验','Explore MNIST')}</a></div>
    </div>${puzzle(t)}
  </section>
  ${highlightStrip(t)}
  <section id="course"><div class="section-head"><h2>${t('课程目录','Course chapters')}</h2><span>${t('预备课 + 6 章 · Python 练习','Primer + 6 chapters · Python exercises')}</span></div>
  <p class="course-point"><strong>${t('几何在这里做什么？','What does geometry buy us?')}</strong> ${t('先把张量看作一张需要多个下标才能查到一个数的表。给每个下标画一个点，在这套几何规则中，两点共享一个比特的代价就是两点间的距离。这个代价用来比较计算方案，不能直接换算成运行时间。只在各点分别做固定的加权求和，代价不会增加。如果目标比方案能提供的代价还高，就证明了这类方案做不到。','Start with a tensor as a table indexed by several labels. Draw one point per index. The geometric cost of sharing one bit is the distance between two points. This cost compares constructions and does not measure runtime. Taking fixed weighted sums locally at each point cannot increase this cost. A target priced above a whole family of constructions rules them all out.')}</p>
  <a class="primer" href="prelude.html"><span class="tag">${t('预备课','Primer')}</span><b>${t('四个角的谜题','A four-corner puzzle')}</b><span>${t('四个角有几种填法？把一重和两重循环写成公式。','Count the patterns. Turn a loop and a nested loop into formulas.')}</span>${icon('arrow')}</a>
  <div class="chapters">${contents.map(([cn,en,brief,desc],i)=>`<a class="card" href="chapter-${num(i)}.html">
    <div class="card-top"><span class="tag">${t(`第 ${num(i)} 章`,`Chapter ${num(i)}`)}</span>${illustration(i)}</div>
    <h3>${t(cn,en)} ${icon('arrow')}</h3><p>${t(brief,desc)}</p></a>`).join('')}</div></section>
  <section class="pathway">
    <div class="section-head"><h2>${t('从像素到神经网络','From pixels to networks')}</h2><span>MNIST · ${release.tag}</span></div>
    <p class="course-point">${t('跟着一张 7 走两次。先看 64 个神经元如何读取整张图，再看 Transformer 怎样让 16 个图块交换信息。把图块顺序倒过来，它还能认出 7 吗？','Follow a 7 through 64 neurons that read the whole image. Then see how a Transformer exchanges information between 16 patches. Will it still recognize the 7 if we reverse their order?')}</p>
    <div class="paths">${[
      ['mnist.html#mnist-factors','拆开秩 1、4、8','Unpack ranks 1, 4 and 8'],
      ['network.html','跟踪 64 个神经元','Trace 64 neurons'],
      ['bounds.html','找出看不见的变化','Find an invisible change'],
      ['repair.html','再增加一个读数','Add one more reading'],
      ['probe-axes.html','拆开行和列的作用','Test rows and columns'],
      ['crossing.html','证明匹配层下界','Bound a matching layer'],
      ['attention.html','拆开 Transformer','Inside a Transformer'],
      ['attention-bound.html','推导注意力宽度','Bound attention width'],
      ['attention-distance.html','改写注意力表','Replace attention scores'],
      ['attention-audit.html','检查压缩前后的预测','Which images to check?'],
      ['attention-midpoint.html',"只查 200 张","Check 200 images"],
      ['probe-half.html',"行间联系减半","Half the weight"],
      ['attention-secant.html',"两次计算分类分数","Two score readings"],
      ['probe-pixel.html',"一个灰度级的影响","One gray level"],
      ['attention-late.html',"比较两个采样位置","When to measure"]
    ].map(([url,cn,en],j)=>`<a href="${url}"><span class="tag">${num(j)}</span> ${t(cn,en)} ${icon('arrow')}</a>`).join('')}</div>
  </section>
  <section class="next-grid">
  <a href="research.html"><span class="tag">${t('研究 · MNIST','Research · MNIST')}</span><h2>${t('先减掉共同模板，再压缩','Subtract a common template before compression')} ${icon('arrow')}</h2><p>${t('固定训练好的权重，比较同一万张图上的正确数、改错数与可以保证不变的预测。','Freeze the weights. Track corrections, new errors and guarantees across the same 10,000 images.')}</p></a>
  <a href="classical-riemann.html"><span class="tag">${t('数学证明 · 01','Proof guide · 01')}</span><h2>${t('经典黎曼猜想','The Riemann hypothesis')} ${icon('arrow')}</h2><p>${t('从 1 到 10 的最小公倍数算起，看看素数和 ζ 函数的零点有什么联系。','Start with the least common multiple of 1 through 10. How are primes related to zeros of the zeta function?')}</p></a></section>`
}
