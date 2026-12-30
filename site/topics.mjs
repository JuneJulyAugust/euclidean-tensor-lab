import {icon, num} from './layout.mjs'

export const topics = [
  ['classical-riemann','经典黎曼猜想','The Riemann hypothesis','给素数和素数幂计分，为什么 8 会加分，6 却不加分？计分误差与哪条竖线有关？','Why does 8 earn points while 6 earns none? What connects the error in the score to a vertical line?', '素数与零点','Primes and zeros'],
  ['riemann','戴德金 ζ 函数的扩展黎曼猜想','The extended Riemann hypothesis for Dedekind zeta functions','把 5 写成两个高斯整数的乘积。分别除以这两个因子，会得到哪些余数？','Factor 5 into two Gaussian integers. What remainders does each factor leave?', '数域','Number fields'],
  ['arithmetic','算术张量几何','Arithmetic tensor geometry','目标是 1，为什么表里可以写 9.25？允许这种误差后，三处共享一比特要付多少代价？','Why write 9.25 when the target is 1? What does that freedom change about the cost of sharing a bit?', '共同工具','A shared tool'],
  ['abc','abc 猜想','The abc conjecture','两道加法题只用到同样三个素因子，和能有多大？','Two sums use the same three prime factors. How large can the answers get?', '整数','Integers'],
  ['vojta','Vojta 猜想与强 Bombieri–Lang 猜想','Vojta’s conjecture and strong Bombieri–Lang','3 和 128 除以哪个质数余数相同？这件事怎样联系到 abc 猜想？','Which prime gives 3 and 128 the same remainder? How does that lead to the abc conjecture?', '有理点','Rational points'],
  ['schanuel','Schanuel 猜想','Schanuel’s conjecture','为什么 2 和 3 的整数次幂不能随意抵消？这和它们的对数有什么关系？','Why can’t powers of 2 and 3 cancel freely? What follows about their logarithms?', '超越性','Transcendence'],
  ['odd-zeta','奇数点 ζ 函数值的代数独立性','Algebraic independence of odd zeta values','加到第 16 项就能排除一个猜想。怎样把乘积改写成求和？','Sixteen terms rule out one proposed value. How can we turn products into sums?', '代数关系','Relations'],
  ['mumford-tate','阿贝尔簇的 Mumford–Tate 猜想','The Mumford–Tate conjecture for abelian varieties','正方形有几种对称性？从有向面积看怎样用张量区别两组变换。','How many symmetries does a square have? See how a signed-area tensor separates two groups of transformations.', '对称性','Symmetry']
]

export function topicIndex(t) {
  return `<div class="page-top"><div class="eyebrow">${t('数学前沿 · 八篇数学导读','Mathematical frontiers · Eight guided examples')}</div>
  <h1>${t('从一道小题走近一个猜想','From a small calculation to a conjecture')}</h1>
  <p>${t('为什么只算十六项，就能排除一个关于无穷和的猜测？为什么算完一百万个素数，也无法用同样的办法证明黎曼猜想？每篇都从一道手算题开始，带你分清哪些结论已经能自己证明，哪些步骤还需要引用研究手稿。','Why can sixteen terms settle one question about an infinite sum, while checking a million primes cannot settle the Riemann hypothesis? Each guide starts with a calculation you can do by hand. See what it proves and where the argument needs a result from a research manuscript.')}</p>
  <div class="buttons"><a class="primary" href="classical-riemann.html">${t('从黎曼猜想开始','Start with Riemann')} ${icon('arrow')}</a><a class="secondary" href="arithmetic.html">${t('从张量几何开始','Start with tensors')}</a></div></div>
  <div class="readings">${topics.map(([slug,cn,en,qcn,qen,groupCN,groupEN],i)=>`<a href="${slug}.html"><span class="tag">${num(i)} / ${t(groupCN,groupEN)}</span><div><h3>${t(cn,en)}</h3><p>${t(qcn,qen)}</p></div>${icon('arrow')}</a>`).join('')}</div>
  <div class="study"><h2>${t('怎样核对一份证明？','What has been checked?')}</h2>
  <p>${t('这里有三种不同的证据。手稿写下作者要证明的结论和理由。形式化证明把一个精确定义的命题和推导写进 Lean，让软件逐步检查。独立复核则由其他人对指定版本重新运行检查。要判断通过检查的命题是否完整表达了原问题，还需要对照双方的定义。','Look for three kinds of evidence. A manuscript presents a claim and an argument. A formal proof encodes a precise statement and its derivation in Lean, which checks the steps. An independent reviewer can repeat those checks on a specified revision. Comparing the encoded definitions with the original question is another essential step.')}</p>
  <p>${t('OpenAI 将这些手稿作为研究资料公开。下方的数字是各组文档的编号。第 382 组列出 Schanuel 猜想和奇数点 ζ 值，暂未把一般张量界和阿贝尔簇的 Mumford–Tate 猜想列入比对目标。第 383 组包括 abc、Vojta 和强 Bombieri–Lang 猜想。第 384 组包括经典和扩展黎曼猜想。','OpenAI released the manuscripts as research material. The numbers below identify groups of documents. Family 382 lists Schanuel and odd zeta values. Its comparison targets exclude general tensor bounds and the Mumford–Tate conjecture for abelian varieties. Family 383 covers abc, Vojta and strong Bombieri–Lang. Family 384 covers the classical and extended Riemann hypotheses.')}</p>
  <div class="downloads"><a href="https://github.com/openai/math">${t('手稿与核验说明','Manuscripts and checks')} ↗</a>${[382,383,384].map(n=>`<a href="https://github.com/openai/math/blob/main/lean/docs/${n}.md#scope">${t('形式化范围','Formal scope')} · ${n} ↗</a>`).join('')}<a href="https://math.mit.edu/~drew/erh/">${t('黎曼猜想复核记录','Riemann verification log')} ↗</a></div></div>`
}
