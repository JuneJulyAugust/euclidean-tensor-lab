import {icon, num} from './layout.mjs'

export const topics = [
  ['classical-riemann','经典黎曼猜想','The Riemann hypothesis','从 1 到 10 的最小公倍数是 2520。这个整数怎样把素数分布和一条竖线连起来？','The least common multiple of 1 through 10 is 2520. How does it connect primes to a vertical line?', '素数与零点','Primes and zeros'],
  ['riemann','戴德金 ζ 函数的扩展黎曼猜想','The extended Riemann hypothesis for Dedekind zeta functions','把 5 分成两个复数因子，看看数域扩大以后究竟在数什么。','Factor 5 into two complex numbers. What does the count measure in a larger number field?', '数域','Number fields'],
  ['arithmetic','算术张量几何','Arithmetic tensor geometry','允许舍入和回绕两种误差，共享一个比特的下界还能保住多少？','How much of the cost of a shared bit survives rounding and wraparound?', '共同工具','A shared tool'],
  ['abc','abc 猜想','The abc conjecture','两道加法题只用到同样三个素因子，和能有多大？','Two sums use the same three prime factors. How large can the answers get?', '整数','Integers'],
  ['vojta','Vojta 猜想与强 Bombieri–Lang 猜想','Vojta’s conjecture and strong Bombieri–Lang','将分数 3/128 放在直线上。从素数接触推回 abc，再找出一条不能忽略的例外直线。','Place 3/128 on a line. Recover abc from prime contacts and find a line of exceptions.', '有理点','Rational points'],
  ['schanuel','Schanuel 猜想','Schanuel’s conjecture','为什么 2 和 3 的整数次幂不能随意抵消？这和它们的对数有什么关系？','Why can’t powers of 2 and 3 cancel freely? What follows about their logarithms?', '超越性','Transcendence'],
  ['odd-zeta','奇数点 ζ 函数值的代数独立性','Algebraic independence of odd zeta values','加到第 16 项就能排除一个猜想。怎样把乘积改写成求和？','Sixteen terms rule out one proposed value. How can we turn products into sums?', '代数关系','Relations'],
  ['mumford-tate','阿贝尔簇的 Mumford–Tate 猜想','The Mumford–Tate conjecture for abelian varieties','正方形有几种对称性？从有向面积看怎样用张量区别两组变换。','How many symmetries does a square have? See how a signed-area tensor separates two groups of transformations.', '对称性','Symmetry']
]

export function topicIndex(t) {
  return `<div class="page-top"><div class="eyebrow">${t('数学前沿 · 八篇证明导读','Mathematical frontiers · Eight proof guides')}</div>
  <h1>${t('从一个算例读懂证明的思路','From a calculation to a proof strategy')}</h1>
  <p>${t('每篇从一道可以手算的题出发。先跟程序核对数字，再看证明要对哪些对象同时成立。文中标明了需要引用的定理。读者可以检验推理中的一步，完整的研究证明另有原稿。','Start with a calculation you can do by hand. Check it in Python, then ask how many cases the proof must cover. Each guide identifies the theorems it uses and links to the full research arguments.')}</p>
  <div class="buttons"><a class="primary" href="classical-riemann.html">${t('从黎曼猜想开始','Start with Riemann')} ${icon('arrow')}</a><a class="secondary" href="arithmetic.html">${t('从张量几何开始','Start with tensors')}</a></div></div>
  <div class="readings">${topics.map(([slug,cn,en,qcn,qen,groupCN,groupEN],i)=>`<a href="${slug}.html"><span class="tag">${num(i)} / ${t(groupCN,groupEN)}</span><div><h3>${t(cn,en)}</h3><p>${t(qcn,qen)}</p></div>${icon('arrow')}</a>`).join('')}</div>
  <div class="study"><h2>${t('怎样核对一份证明？','What has been checked?')}</h2>
  <p>${t('论文用数学语言陈述命题并给出论证。形式化证明把具体命题写成计算机能逐步检查的语言。独立复核检查指定版本的文件能否通过验证。还有一个问题需要单独判断，形式化命题是否忠实表达了论文要证明的结论。','A manuscript states a mathematical claim and gives an argument. A formal proof encodes a precise statement for a computer to check. An independent rerun checks specific files at a specific revision. Another question remains. Does the formal statement accurately capture the manuscript’s claim?')}</p>
  <p>${t('例如，OpenAI 第 384 组明确列出经典和扩展黎曼猜想。第 382 组列出 Schanuel 猜想和奇数点 ζ 值，但明确说明比对目标未覆盖一般张量界和阿贝尔簇的 Mumford–Tate 猜想。','For example, OpenAI’s family 384 includes both the classical and extended Riemann hypotheses. Family 382 lists Schanuel and odd zeta values. Its comparison targets explicitly omit general tensor bounds and the Mumford–Tate conjecture for abelian varieties.')}</p>
  <div class="downloads">${[382,383,384].map(n=>`<a href="https://github.com/openai/math/blob/main/lean/docs/${n}.md#scope">${t('形式化范围','Formal scope')} · ${n} ↗</a>`).join('')}<a href="https://math.mit.edu/~drew/erh/">${t('黎曼猜想复核记录','Riemann verification log')} ↗</a></div></div>`
}
