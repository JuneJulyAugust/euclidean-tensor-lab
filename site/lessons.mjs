import {checkpoint, courseFigure} from './lesson-activities.mjs'
import { topics } from './topics.mjs'
import MarkdownIt from 'markdown-it'
import { katex } from '@mdit/plugin-katex'
import { readFileSync } from 'node:fs'
import { icon, contents, num, triangle } from './layout.mjs'
import { network } from './diagrams.mjs'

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

function lessonMarkdown(t) {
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
  return md
}

export function renderMarkdown(t, source) {
  return lessonMarkdown(t).render(source)
}

export function render(t,path) {
  const source = readFileSync(`chapters/${path}.${t('zh','en')}.md`, 'utf8')
  const md = lessonMarkdown(t)
  const html = withOutline(t, source, md)
  if (path !== 'prelude' && !/^\d\d$/.test(path)) return html
  return html + checkpoint(t, md, path === 'prelude' ? 0 : Number(path))
}

export function withOutline(t, source, md = lessonMarkdown(t)) {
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
  return html.replace('</p>', '</p>'+outline)
}

export function topic(t, i) {
  const [slug,cn,en] = topics[i]
  const next = topics[i+1]
  return `<div class="essay"><article><a class="eyebrow" href="frontier.html">${t('数学前沿','Mathematical frontiers')} / ${num(i)}</a><h1>${t(cn,en)}</h1>${render(t,slug)}
  <div class="pager"><a href="frontier.html">← ${t('专题目录','All guides')}</a><a class="primary" href="${next?next[0]:'research'}.html">${next?t('下一篇','Next guide'):t('研究笔记','Research')} ${icon('arrow')}</a></div></article></div>`
}

export function chapter(t, i) {
  const prelude = i < 0
  const body = render(t,prelude?'prelude':num(i))
  const next = i+1 < contents.length
  return `<div class="reader">
    <aside><a class="tag" href="index.html#course">${t('课程目录','Course chapters')}</a>
    <a class="lesson" ${prelude?'aria-current="page"':''} href="prelude.html"><span>00</span> ${t('四个角的谜题','A four-corner puzzle')}</a>
    ${contents.map(([cn,en],j)=>`<a class="lesson" ${j===i?'aria-current="page"':''} href="chapter-${num(j)}.html"><span>${num(j)}</span> ${t(cn,en)}</a>`).join('')}
    <a class="aside-link" href="#outline">↑ ${t('本章步骤','Lesson outline')}</a>
    </aside>
    <article>
      <div class="eyebrow">${prelude?t('预备课','Primer'):t('第 '+num(i)+' 章','Chapter '+num(i))+' / 06'}</div>
      <h1>${prelude?t('四个角的谜题','A four-corner puzzle'):t(...contents[i])}</h1>
      ${body}
      <div class="pager">
      <a href="${prelude?'index.html#course':i?'chapter-'+num(i-1)+'.html':'prelude.html'}">← ${prelude?t('目录','Course'):t('上一章','Previous')}</a>
      <a class="primary" href="${next?'chapter-'+num(i+1)+'.html':'mnist.html'}">${next?t('下一章','Next chapter'):t('手写实验','MNIST lab')} ${icon('arrow')}</a>
      </div>
    </article></div>`
}

export function labs(t) {
  return `<div class="page-top"><div class="eyebrow">Tensor Lab / ${t('几何实验','Geometry lab')}</div>
    <h1>${t('同一个张量，为什么换一种画法就能证明下界？','Change the drawing, change the bound')}</h1></div>
    <div class="tabbar"><a href="#crossing">${t('正方形与下界','Square and bound')}</a><a href="#triangle">${t('三角形与投影','Triangle and projection')}</a></div>
    <div class="workbench">
      <section data-lab="crossing">
        <p>${t('四个角各有一个 n 比特编号，也就是一串由 n 个 0 或 1 组成的数字。对角线两端的编号必须分别相同。每项可以把上、下两边的查表结果相乘，也可以把左、右两边的结果相乘。每种分组最多能用 2ⁿ 个乘积。这个数量够用吗？保持 n = 32，先把中线拉到 1，再缩到 0.5。','Each corner holds an n-bit label. Test for equality along each diagonal. A term multiplies two lookups, either top and bottom or left and right. Can we do it with 2ⁿ terms of each kind? Keep n = 32. Stretch the central wire to 1, then shorten it to 0.5.')}</p>
        <p>${t('这里的“价格”是数学上定义的量。每条线的价格等于线段长度乘以所带的比特数。目标按两条对角线计价。方案按四条蓝线和一条橙线计价，合并两种分组时再加 2。指数是每组项数以 2 为底的对数除以 n。若指数下界超过 1，这个预算就一定不够。','Each wire costs its length times the bits it carries. Price the two diagonals for the target. For a split count four blue wires and one orange wire, then add 2 for combining splits. The exponent is the base-two logarithm of the term limit per split divided by n. A lower bound above 1 rules out this budget.')}</p>
        ${network(t)}
        <p>${t('中线长 0.5 时，两条对角线的总价约 90.510。两种分组相加最多花 89.554。任何正确方案都必须通过每一种画法的检验，一次矛盾就够了。','At length 0.5 the diagonals cost about 90.510. The two alternatives together cost at most 89.554. A correct construction must pass every drawing, so one contradiction suffices.')} <a class="tag" href="chapter-05.html#step-3">${t('第五章 · 完整推导','Chapter 5 · Derivation')} →</a></p>
      </section>
      <section data-lab="triangle" hidden>${triangle(t)}
        <a class="tag" href="chapter-04.html#step-4">${t('第四章 · 从影子推到半周长','Chapter 4 · From shadows to half-perimeter')} →</a></section>
    </div>`
}

export function sources(t) {
  const papers = [
    ['geom','OpenAI · 2026','Euclidean geometry in the asymptotic spectrum of tensors','https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026',t('从图 1 和定理 1.1 开始，推论 6.2 给出两种分组所需的项数怎样增长。','Start with Figure 1 and Theorem 1.1. Corollary 6.2 gives the growth rate of the term count.')],
    ['crossing','OpenAI · 2026','The crossing decomposition and its sharp exponent','https://mathcommunity.github.io/oai-math-revised/papers/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf#page=30',t('推论 6.2 是第五章的依据。读证明时注意先固定辅助点，再增大编号的位数。','Chapter 5 follows Corollary 6.2. The auxiliary sites stay fixed as the bit count grows.')],
    ['digits','Keras · MNIST','MNIST digits classification dataset','https://keras.io/api/datasets/mnist/',t('核对像素范围、图像形状和训练与测试的划分。','Check the pixel range, image shape and split.')],
    ['rh','OpenAI · Lean','The Riemann hypothesis and the extended Riemann hypothesis','https://github.com/openai/math/blob/main/lean/docs/384.md',t('查看两个不同命题的形式化范围。','Check the formal statements of both results.')],
    ['independent','Andrew Sutherland · MIT','Independent verification of the formal proofs','https://math.mit.edu/~drew/erh/',t('从核验记录中分清证明检查与命题比对。','Distinguish proof checking from statement review.')]
  ]
  return `<div class="page-top"><div class="eyebrow">Tensor Lab / 03</div><h1>${t('参考文献','Reading list')}</h1><p>${t('先读图和定理的条件，再检查自己的代码是否满足这些条件。这里区分预印本中的论证、用 Lean 写成的形式化命题，以及第三方对指定版本的核验记录。','Start with the figures and theorem hypotheses. Check which hypotheses your code satisfies. Recent work includes preprints.')}</p></div>
  <div class="readings">${papers.map(([id,author,name,link,tip])=>`<a href="${link}" id="${id}"><span class="tag">${author}</span><div><h3>${name}</h3><p>${tip}</p></div>${icon('up')}</a>`).join('')}</div>`
}
