import {checkpoint, courseFigure} from './lesson-activities.mjs'
import { topics } from './topics.mjs'
import MarkdownIt from 'markdown-it'
import { katex } from '@mdit/plugin-katex'
import { readFileSync } from 'node:fs'
import { icon, contents, num, triangle } from './layout.mjs'
import { exponent } from './assets/math.js'

function mathMarkdown() {
  return new MarkdownIt({html:true}).use(katex, {throwOnError:true,logger:()=> 'error'})
}

export function guide(lang) {
  const md = mathMarkdown()
  const source = readFileSync(`site/guide.${lang}.md`, 'utf8')
  return source.trim().split(/^## /m).filter(Boolean).map(section => {
    const [title, ...text] = section.trim().split('\n')
    return `<details><summary>${md.utils.escapeHtml(title)}</summary>${md.render(text.join('\n'))}</details>`
  }).join('')
}

export function render(t,path) {
  const md = mathMarkdown()
  const standardFence = md.renderer.rules.fence
  md.renderer.rules.fence = (tokens, idx, ...args) => {
    if(tokens[idx].info.trim() !== 'python') return standardFence(tokens,idx,...args)
    const code = tokens[idx].content.trimEnd()
    return `<section class="cell">
      <div class="toolbar"><span>Python 3</span><button data-reset>${icon('reset')} ${t('恢复','Reset')}</button><button data-run>${icon('play')}<span>${t('运行','Run')}</span></button></div>
      <textarea aria-label="${t('可编辑的 Python 代码','Editable Python code')}" spellcheck="false" rows="${code.split('\n').length}" wrap="off">${md.utils.escapeHtml(code)}</textarea>
      <pre class="output" hidden aria-live="polite"></pre>
      <small>${t('Ctrl / ⌘ + Enter 运行。编辑会停止当前运行并清除输出。首次加载约 12 MB。','Ctrl / ⌘ + Enter to run. Editing stops a run and clears its output. First use loads about 12 MB.')}</small>
    </section>`
  }
  const source = readFileSync(`chapters/${path}.${t('zh','en')}.md`, 'utf8')
  if (path !== 'prelude' && !/^\d\d$/.test(path)) return md.render(source)

  // Source links also work on GitHub. Serve the same lesson links from a local build.
  const courseURL = 'https://junejulyaugust.github.io/euclidean-tensor-lab/' + t('', 'en/')
  const tokens = md.parse(source.replaceAll(']('+courseURL, ']('), {})
  const sections = []
  for (const [index, token] of tokens.entries()) {
    if (token.type === 'heading_open' && token.tag === 'h2') {
      const id = 'step-' + (sections.length + 1)
      token.attrSet('id',id)
      const title = md.utils.escapeHtml(tokens[index + 1].content)
      sections.push(`<a href="#${id}">${title}</a>`)
    }
    if (token.type === 'html_block') {
      const example = token.content.match(/^<!-- example: (\w+) -->/)
      if (example) token.content = courseFigure(t, md, example[1])
    }
  }
  const outline = `<details class="outline" id="outline">
    <summary>${t('本章的 '+sections.length+' 个步骤', 'In this lesson · '+sections.length+' steps')}</summary>
    <div>${sections.join('')}</div>
  </details>`
  const html = md.renderer.render(tokens, md.options, {})
  const number = path === 'prelude' ? 0 : Number(path)
  return html.replace('</p>', '</p>'+outline) + checkpoint(t, md, number)
}

export function topic(t, i) {
  const [slug,cn,en] = topics[i]
  const next = topics[i+1]
  return `<div class="essay"><article><a class="eyebrow" href="frontier.html">${t('数学前沿','Mathematical frontiers')} / ${num(i)}</a><h1>${t(cn,en)}</h1>${render(t,slug)}
  <div class="pager"><a href="frontier.html">← ${t('专题目录','All guides')}</a><a class="primary" href="${next?next[0]:'research'}.html">${next?t('下一篇','Next guide'):t('研究笔记','Research')} ${icon('arrow')}</a></div></article></div>`
}

// Follow the lesson with a concrete question to check on the site.
const practice = [
  ['chapter-01.html#step-4', '回到存档表，找出被拦下的两个位置。', 'Find the two blocked cells in the archive table.'],
  ['lab.html#triangle', '把三点拖到一条直线上，半周长变成了哪一段？', 'Line the sites up. What length equals the half-perimeter?'],
  ['lab.html#matrix', '把内维指数调到 1，哪条曲线落在 2.25？', 'Set the inner exponent to 1. Which curve reaches 2.25?'],
  ['compare.html#crossed', '交换两个字段，哪种配对还可以找到答案？', 'Swap the fields. Which pairings still find the answer?'],
  ['lab.html#memory', '把查询移到角落，第一名的权重会怎样变？', 'Move a query to the corner. Does the winning weight rise?'],
  ['joint.html', '换成三维表，四个分差的符号都对了吗？', 'Did the triple table get all four signs right?']
]

export function chapter(t, i) {
  const prelude = i < 0
  const body = render(t,prelude?'prelude':num(i))
  const next = i+1 < contents.length
  return `<div class="reader">
    <aside><a class="tag" href="index.html#course">${t('课程目录','Course chapters')}</a>
    <a class="lesson" ${prelude?'aria-current="page"':''} href="prelude.html"><span>00</span> ${t('把公式读成循环','Read formulas as loops')}</a>
    ${contents.map(([cn,en],j)=>`<a class="lesson" ${j===i?'aria-current="page"':''} href="chapter-${num(j)}.html"><span>${num(j)}</span> ${t(cn,en)}</a>`).join('')}
    <a class="aside-link" href="#outline">↑ ${t('本章步骤','Lesson outline')}</a>
    </aside>
    <article>
      <div class="eyebrow">${prelude?t('预备课','Primer'):t('第 '+num(i)+' 章','Chapter '+num(i))+' / 06'}</div>
      <h1>${prelude?t('把公式读成循环','Read formulas as loops'):t(...contents[i])}</h1>
      ${body}
${prelude?'':`      <div class="practice"><span class="tag">${t('动手验证','Test your prediction')}</span>
      <a href="${practice[i][0]}">${t(practice[i][1],practice[i][2])} ${icon('arrow')}</a></div>`}
      <div class="pager">
      <a href="${prelude?'index.html#course':i?'chapter-'+num(i-1)+'.html':'prelude.html'}">← ${prelude?t('目录','Course'):t('上一章','Previous')}</a>
      <a class="primary" href="${next?'chapter-'+num(i+1)+'.html':'compare.html'}">${next?t('下一章','Next chapter'):t('模型对比','Compare models')} ${icon('arrow')}</a>
      </div>
    </article></div>`
}

function powerPlot(t) {
  return `<svg viewBox="0 0 495 290" class="exponents" role="img" aria-label="${t('朴素乘法与最优算术指数随内维增长的变化','Arithmetic exponents as the inner dimension grows')}">
  ${[0,.25,.5,.75,1].map(a=>`<path d="M60 ${235-a*200}h400M${60+400*a} 35v200" stroke="#d6e0ec"/><text x="46" text-anchor="end" y="${240-a*200}">${2+a}</text><text x="${60+400*a}" y="257" text-anchor="middle">${a}</text>`).join('')}
  <text x="260" y="284" text-anchor="middle">${t('内维指数','Inner exponent')} α</text>
  <text x="60" y="19">${t('算术指数','Arithmetic exponent')}</text>
  <path stroke="#d06821" d="M60 235 460 35" stroke-width="2.5" stroke-dasharray="6 4"/>
  <polyline points="${Array.from({length:101},(_,i)=>[60+4*i,235-(exponent(i/100)-2)*200]).join(' ')}" stroke="#214ee8" stroke-width="3.2" fill="none"/>
  <g id="marker"><path d="M0 35v200" stroke="#112650"/><circle id="naive" r="6" fill="#d06821"/><circle id="fast" r="6" fill="#214ee8"/></g></svg>`
}

export function labs(t) {
  return `<div class="page-top"><div class="eyebrow">Tensor Lab / 01</div>
  <h1>${t('交互实验','Playground')}</h1></div>
  <div class="tabbar"><a href="#triangle">${t('共享代价','Shared labels')}</a><a href="#matrix">${t('矩阵乘法','Matrix products')}</a><a href="#memory">${t('记忆检索','Memory retrieval')}</a></div>
  <div class="workbench">
    <section data-lab="triangle">${triangle(t,false)}</section>
    <section data-lab="matrix" hidden><div class="duo">
      ${powerPlot(t)}
      <div class="controls"><div class="tag">N × Nᵅ · Nᵅ × N</div><h2>${t('内维有多重要？','How much does shape matter?')}</h2>
      <label for="power">α <output id="alpha"></output></label><input id="power" type="range" min="0" max="1" step=".01" value=".75">
      <div class="numbers"><div><small class="orange">${t('朴素指数','Classical')}</small><output id="basic"></output></div><div><small class="blue">${t('最优指数','Optimal')}</small><output id="optimal"></output></div></div>
      <p>${t('每个点代表一族随 N 增长的矩阵。内维是 N 的 α 次方。朴素算法的指数为 2 + α。最优指数在 α ≤ 1/2 时为 2，随后为 1 + α + 1/(4α)。','Each point describes matrices growing with N. The inner dimension grows as N to the power α. The classical exponent is 2 + α. The optimum is 2 up to α = 1/2, then 1 + α + 1/(4α).')}</p>
      <p>${t('当 α = 1 时，最优指数为 2.25。这是精确算术的渐近结论，不能预测显卡耗时。','At α = 1 the optimal exponent is 2.25. This asymptotic statement about exact arithmetic does not predict GPU time.')} <a href="sources.html#rect">${t('公式来源','Derivation')}</a></p></div>
    </div></section>
    <section data-lab="memory" hidden><div class="duo"><div class="matrix"></div>
    <div class="controls"><div class="tag">Softmax / 8 × 8</div><h2>${t('找到第一名之后','Beyond the best match')}</h2>
    <label for="beta">β <output id="temp"></output></label><input id="beta" type="range" min=".1" max="10" step=".1" value="1">
    <div class="numbers"><div><small>${t('查询','Query')}</small><output id="query"></output></div><div><small>${t('最高权重','Peak weight')}</small><output id="mass"></output></div></div>
    <p>${t('点击方格改变查询。每格的得分是到查询的负平方距离，乘 β 后用 Softmax 归一化。颜色深浅按相对最高权重的平方根映射。','Choose a cell as the query. Multiply negative squared distances by β and normalize with softmax. Color intensity tracks the square root of the weight relative to the peak.')}</p>
    <p>${t('固定 β = 1，把查询从 (2, 3) 移到角落。边界上少了哪些邻居？这是手工构造的打分函数。','Keep β at 1 and move from (2, 3) to a corner. Which neighbors disappear at the boundary? These scores are hand-crafted.')} <a href="chapter-05.html">${t('查看代码','See the code')}</a></p></div>
    </div></section>
  </div>`
}

export function sources(t) {
  const papers = [
    ['geom','OpenAI · 2026','Euclidean geometry in the asymptotic spectrum of tensors','https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026',t('从图 1 和定理 1.1 开始，推论 6.2 给出双路径的宽度指数。','Start with Figure 1 and Theorem 1.1. Corollary 6.2 gives the two-route width exponent.')],
    ['mm','OpenAI · 2026','The matrix multiplication exponent is nine fourths','https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026',t('定理 1.1 和推论 1.2 区分渐近指数、秩与算术电路。','Theorem 1.1 and Corollary 1.2 distinguish exponents, ranks and arithmetic circuits.')],
    ['rect','Virginia Vassilevska Williams · 2026','The exponents for rectangular matrix multiplication are also tight','https://people.csail.mit.edu/virgi/rectangularmultopt.pdf',t('推论 2 给出交互实验中的分段公式。','Corollary 2 gives the piecewise formula used in the playground.')],
    ['lean','OpenAI · Lean','Euclidean tensor geometry and its applications to complexity and combinatorics','https://github.com/openai/math/blob/main/lean/docs/379.md',t('对照论文结论与形式化范围，注意未形式化的部分。','Check which statements were formalized and which remain outside the formalization.')],
    ['feng','Pengbin Feng · 2026','Arithmetic Tensor Geometry and the Cost of Sharing Information','https://arxiv.org/pdf/2612.21913#page=93',t('第 14 节讨论两种检索路径和有限精度下的误差。','Section 14 discusses two retrieval routes and error at finite precision.')],
    ['attention','Vaswani et al. · 2017','Attention Is All You Need','https://arxiv.org/abs/1706.03762',t('第 3 节介绍多头注意力与前馈子层。对照实验只用一个编码层。','Section 3 introduces multi-head attention and feed-forward layers. Our reference model uses one encoder layer.')],
    ['recall','Arora et al. · 2023','Zoology: Measuring and Improving Recall in Efficient Language Models','https://arxiv.org/abs/2312.04927',t('对照合成检索和语言建模，理解两者之间的差距。','Compare synthetic recall tasks with recall during language modeling.')]
  ]
  return `<div class="page-top"><div class="eyebrow">Tensor Lab / 03</div><h1>${t('参考文献','Reading list')}</h1><p>${t('先读图和定理的条件，再检查自己的代码是否满足这些条件。近期研究包含预印本。','Start with the figures and theorem hypotheses. Check which hypotheses your code satisfies. Recent work includes preprints.')}</p></div>
  <div class="readings">${papers.map(([id,author,name,link,tip])=>`<a href="${link}" id="${id}"><span class="tag">${author}</span><div><h3>${name}</h3><p>${tip}</p></div>${icon('up')}</a>`).join('')}</div>`
}
