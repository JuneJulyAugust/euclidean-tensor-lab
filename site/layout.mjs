export const repo = 'https://github.com/JuneJulyAugust/euclidean-tensor-lab'

const release = {tag:'v0.1.0', date:'2026-12-29'}

export const contents = [
  ['怎样把 7 存对地方','Where should the 7 go?','跟着一次错存的记录，逐格读懂外积和张量收缩。','Trace a filing mistake through outer products and tensor contraction.'],
  ['三处共享一个编号','One label at three sites','画一个 3、4、5 三角形。从投影推导半周长。','Project a 3–4–5 triangle to derive the half-perimeter.'],
  ['一次乘法能用几次','Reusing a product','算两分钟的报告，从矩阵乘法认识张量秩。','Build two reports and connect matrix multiplication to tensor rank.'],
  ['怎样找回那条记录','Finding the right record','交换分钟和摄像头编号，找出一次乘法能修正的两行。','Swap the minute and the camera. Repair two rows with one product.'],
  ['为什么读到 5.26','Why does 7 become 5.26?','第一名找对了，输出却变了。手算每条记录的权重。','The right record wins. Compute the weight of every reading.'],
  ['多训练就能学会吗','Will more training help?','算一次参数更新，用四道题检验模型能学会什么。','Update a weight, then use four questions to test what a model can learn.']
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
  const nav = [['index.html#course',t('课程','Course')],['lab.html',t('交互实验','Playground')],['experiments.html',t('机器学习','Benchmarks')],['research.html',t('研究笔记','Research')],['frontier.html',t('数学前沿','Frontiers')],['sources.html',t('参考文献','Reading')]]
  const chapter = page.startsWith('chapter') || page==='prelude'
  const benchmark = page==='compare' || scripts.includes('study')
  const topic = !chapter && !benchmark && !nav.some(([path])=>path.startsWith(page))
  return `<!doctype html>
<html lang="${t('zh-CN','en')}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Tensor Lab</title>
<meta name="description" content="${t('在浏览器中学习张量的欧氏几何。运行 Python 练习，探索机器学习与 Transformer 对照实验。','Learn Euclidean tensor geometry with diagrams, runnable Python exercises and controlled Transformer experiments.')}">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="alternate" hreflang="${t('en','zh-CN')}" href="${t('en/','../')}${page}.html">
<link rel="stylesheet" href="assets/katex.min.css">
<script type="module" src="assets/guide-${t('zh','en')}.js"></script>
<link rel="stylesheet" href="assets/style.css">
${scripts.map(s=>`<script type="module" src="assets/${s}.js"></script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">${t('跳到正文','Skip to content')}</a>
<header><div class="wrap head">
<a href="index.html" class="brand"><img src="assets/mark.svg" alt="" width="34" height="34">Tensor Lab</a>
<nav>${nav.map(([url, label],i)=>`<a href="${url}" ${(i===0 && chapter) || (i===4 && topic) || (i===2 && benchmark) || url.startsWith(page)?'aria-current="page"':''}><span>${label}</span><span>${t(['课程','实验','模型','研究','前沿','文献'],['Course','Labs','Models','Study','Math','Refs'])[i]}</span></a>`).join('')}</nav>
<div class="actions"><a id="language" lang="${zh?'en':'zh'}" href="${t('en/','../')}${page}.html">${icon('globe')} ${t('English','中文')}</a>
<a class="git" href="${repo}" aria-label="GitHub">${icon('github')}</a></div>
</div></header>
<div class="reference-bar"><div class="wrap">
  <a href="${repo}/releases/tag/${release.tag}">${t('最新发布','Latest release')} <b>${release.tag}</b> · <time datetime="${release.date}">${release.date}</time></a>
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
  const art=[
    `<g transform="translate(27 23) skewY(-16)">${seq(4,i=>`<g transform="translate(${i*9} ${i*7})"><rect width="42" height="42" fill="var(--pale)"/><path d="M0 14h42M0 28h42M14 0v42M28 0v42" opacity=".48"/><rect x="${i%3*14}" y="${i%3*14}" width="14" height="14" fill="currentColor" opacity=".8"/></g>`)}</g>`,
    `${seq(10,i=>`<path opacity="${(i+1)/11}" d="M20 69L${20+i*5} ${69-i*6} 109 63Z"/>`)}${dot(20,69)}${dot(65,15)}${dot(109,63)}`,
    `<g transform="translate(18 14)">${seq(4,i=>`<rect x="${i*10}" y="9" width="7" height="40" fill="currentColor" fill-opacity=".16"/>${seq(5,j=>`<path d="M${i*10+7} ${j*10+9} 65 ${j*10+9}" opacity=".26"/>`)}`)}${seq(4,i=>`<rect x="61" y="${i*10+9}" width="32" height="7" fill="currentColor" fill-opacity=".3"/>`)}</g>`,
    `${seq(6,i=>`<path d="M25 ${14+i*12} C65 ${14+i*12} 65 ${74-i*12} 105 ${74-i*12}" opacity=".75"/>${dot(25,14+i*12)}${dot(105,14+i*12)}`)}`,
    `${seq(8,i=>`<ellipse cx="65" cy="44" rx="${6+i*6}" ry="${4+i*4}" transform="rotate(-24 65 44)" opacity="${1-i/10}"/>`)}${dot(65,44)}`,
    `${seq(5,i=>seq(3,j=>`<path d="M22 ${23+21*j} 65 ${11+17*i} 108 ${23+21*j}" opacity=".37"/>`))}${seq(3,j=>dot(22,23+21*j)+dot(108,23+21*j))}${seq(5,j=>dot(65,11+17*j))}`
  ]
  return `<svg class="chapter-art" viewBox="0 0 130 90" aria-hidden="true" stroke="currentColor" stroke-width="1.25" fill="none">${art[index]}</svg>`
}

export function triangle(t, compact) {
  return `<div class="geometry ${compact?'hero-figure':''}">
  <div class="plot">
  <div class="figure-id">FIG. 01 &nbsp; / &nbsp; Δ₃(${compact?'2':'q'})</div>
  <button data-home aria-label="${t('重置顶点','Reset points')}" title="${t('重置','Reset')}">${icon('reset')}</button>
  <svg class="drawing" viewBox="0 0 560 388" aria-label="${t('拖动三角形顶点，或聚焦后用方向键移动','Drag the vertices or focus them and use the arrow keys')}">
    ${compact?'<g class="threads" stroke="currentColor" stroke-width=".9" fill="none"></g>':'<g class="shadow"></g>'}
    <polygon class="face" fill="#4873ff" fill-opacity=".12" stroke="currentColor" stroke-width="1.8"/>
    ${['A','B','C'].map(x=>`<g class="handle" tabindex="0" role="group"><circle r="22" fill="transparent"/><circle r="13" opacity=".14" fill="currentColor"/><circle r="7" fill="currentColor" stroke="white" stroke-width="2.5"/><text fill="#102562" text-anchor="middle">${x}</text></g>`).join('')}
  </svg>
  <div class="fig-label"><span>${icon('drag')} ${t('拖动顶点','Drag a vertex')}</span><strong>${compact?t('半周长','Half-perimeter'):t('共享代价','Price')} H = <output data-price="shared"></output></strong></div>
  </div>
  ${compact?'':`<div class="controls">
    <p class="tag" style="text-transform:none">Δ₃(q)</p><h2>${t('一个标签，三个位置','One label, three sites')}</h2>
    <label>${t('标签取值数','Label count')} q <select name="q">${[2,4,8,16,32,64].map(v=>`<option>${v}</option>`).join('')}</select></label>
    <div class="numbers">${['ab','bc','ca'].map(s=>`<div><small>${s.toUpperCase()}</small><output data-price="${s}"></output></div>`).join('')}</div>
    <p>${t('共享一个标签的代价等于周长的一半乘以 log₂ q。三条边各自共享独立标签，代价为','A single shared label costs half the perimeter times log₂ q. With independent labels on all three edges, the price is')} <b data-price="independent"></b>${t('。','.')}</p>
    <label for="angle">${t('投影方向','Projection angle')} <output id="degrees"></output></label>
    <input id="angle" type="range" min="0" max="180" value="0">
    <p>${t('橙色线段是这个方向上的影子，长度为','The orange segment shows the shadow in this direction. Length')} <b id="width"></b>${t('。试试 0° 和 90°，哪两个点决定宽度？','. Try 0° and 90°. Which two points set the width?')}</p>
    <button id="right-triangle">${t('试用 3–4–5 三角形','Try a 3–4–5 triangle')}</button>
    <p>${t('试着把三个顶点排成一条直线。此时半周长等于哪一段的长度？','Make the three points collinear. Which distance equals the half-perimeter?')}</p>
  </div>`}</div>`
}

export function home(t) {
  return `<section class="hero">
    <div class="intro"><div class="eyebrow">${t('交互式数学课程','Interactive mathematics')}</div>
    <h1>${t('张量的欧氏几何','Euclidean Geometry<br><em>of Tensors</em>')}</h1>
    ${t('<div class="subtitle">Euclidean Geometry of Tensors</div>','')}
    <p>${t('从高中数学出发，用 Python 读懂张量几何。改变网络的连接方式，看看模型能否学会新的组合。','Start with high school algebra and a Python loop. Explore tensor geometry, then test what a network can learn when you change its wiring.')}</p>
    <div class="buttons"><a class="primary" href="prelude.html">${t('开始学习','Start learning')} ${icon('arrow')}</a><a class="secondary" href="experiments.html">${icon('chart')} ${t('机器学习实验','Compare models')}</a></div>
    </div>${triangle(t,true)}
  </section>
  <section id="course"><div class="section-head"><h2>${t('课程目录','Course chapters')}</h2><span>${t('预备课 + 6 章 · Python 练习','Primer + 6 chapters · Python exercises')}</span></div>
  <a class="primer" href="prelude.html"><span class="tag">${t('预备课','Primer')}</span><b>${t('把公式读成循环','Read formulas as loops')}</b><span>${t('两台摄像头，怎样只读出第二个数？','Two cameras. How do we read just the second number?')}</span>${icon('arrow')}</a>
  <div class="chapters">${contents.map(([cn,en,brief,desc],i)=>`<a class="card" href="chapter-${num(i)}.html">
    <div class="card-top"><span class="tag">${t(`第 ${num(i)} 章`,`Chapter ${num(i)}`)}</span>${illustration(i)}</div>
    <h3>${t(cn,en)} ${icon('arrow')}</h3><p>${t(brief,desc)}</p></a>`).join('')}</div></section>
  <section class="next-grid"><a href="research.html"><span class="tag">${t('研究笔记 · 01','Research note · 01')}</span><h2>${t('模型能推算没见过的组合吗？','Can a model recover unseen pairs?')} ${icon('arrow')}</h2><p>${t('用圆周上的加法检验一种归纳偏置，逐项移除模型中的先验知识。','Test an inductive bias by adding angles on a circle, then remove parts of that prior.')}</p></a>
  <a href="frontier.html"><span class="tag">${t('数学前沿 · 02','Frontier · 02')}</span><h2>${t('七个专题，从求余数到黎曼猜想','Seven guides to recent conjectures')} ${icon('arrow')}</h2><p>${t('从整数与多项式开始，探索算术张量几何、超越数与对称性。','Use integers and polynomials to explore arithmetic tensor geometry, transcendence and symmetry.')}</p></a></section>`
}
