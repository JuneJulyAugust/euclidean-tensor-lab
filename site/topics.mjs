import {icon, num} from './layout.mjs'

export const topics = [
  ['arithmetic','算术张量几何','Arithmetic tensor geometry','舍入与取余会抹掉相同的信息吗？','Do rounding and taking remainders lose the same information?'],
  ['schanuel','Schanuel 猜想','Schanuel’s conjecture','指数运算能告诉我们哪些数彼此独立？','What can exponentials tell us about independence?'],
  ['mumford-tate','阿贝尔簇的 Mumford–Tate 猜想','The Mumford–Tate conjecture for abelian varieties','两种方法能找到同样的对称性吗？','Do two methods find the same symmetries?'],
  ['odd-zeta','奇数点 ζ 函数值的代数独立性','Algebraic independence of odd zeta values','把所有正整数的立方倒数相加，结果与圆周率有什么关系？','How is the sum of reciprocal cubes related to π?'],
  ['abc','abc 猜想','The abc conjecture','把重复出现的素因子只算一次，会丢掉多少信息？','What disappears when we count each prime factor only once?'],
  ['vojta','Vojta 猜想与强 Bombieri–Lang 猜想','Vojta’s conjecture and strong Bombieri–Lang','方程的解有多大？为什么要先找出例外？','How large can solutions be, and why account for exceptions?'],
  ['riemann','Dedekind ζ 函数的扩展黎曼猜想','The extended Riemann hypothesis for Dedekind zeta functions','从模 3 后相同的两行，走到素数分布与零点。','Follow two rows equal modulo three to prime counts and zeros.']
]
export function topicIndex(t) {
  return `<div class="page-top"><div class="eyebrow">${t('数学前沿 · 七篇导读','Mathematical frontiers · Seven guides')}</div>
  <h1>${t('从算术张量几何出发','Where tensor geometry leads')}</h1>
  <p>${t('从一条 Python 输出开始，再问它离证明还差多远。第一篇介绍共同工具，后面的专题可以按兴趣阅读。每篇都标出了数学结论、核验范围和实验能回答的问题。','Start with a Python observation. How far is it from a proof? Read the first guide for the common tool, then choose a question. Each guide separates mathematical claims, verification scope and the reach of experiments.')}</p></div>
  <div class="readings">${topics.map(([slug,cn,en,qcn,qen],i)=>`<a href="${slug}.html"><span class="tag">${num(i)} / ${[t('共同工具','Foundation'),t('超越性','Transcendence'),t('对称性','Symmetry'),t('代数关系','Relations'),t('整数','Integers'),t('有理点','Rational points'),t('零点','Zeros')][i]}</span><div><h3>${t(cn,en)}</h3><p>${t(qcn,qen)}</p></div>${icon('arrow')}</a>`).join('')}</div>
  <div class="study"><h2>${t('怎样读这些突破？','How to read the claims')}</h2>
  <p>${t('阅读 2026 年 12 月的手稿时，要把论文陈述、形式化命题和独立复核分开。比如第 382 组列出了 Schanuel 猜想和奇数点 ζ 值的形式化结论，但比对清单没有覆盖阿贝尔簇的 Mumford–Tate 猜想。','Distinguish the December 2026 manuscripts from the formal statements and independent checks. Family 382 includes Schanuel and odd zeta values in its formal scope. Its comparison targets omit the Mumford–Tate conjecture for abelian varieties.')}</p>
  <div class="downloads">${[382,383,384].map(n=>`<a href="https://github.com/openai/math/blob/main/lean/docs/${n}.md">${t('形式化范围','Lean scope')} · ${n} ↗</a>`).join('')}</div>
  <p>${t('回到机器学习，可以借用的思路是先指定允许的变换，再找出变换无法改变的量。要检验一种结构是否有用，需要为它构造会失败的对照。','For machine learning, first specify allowed operations, then find quantities that those operations preserve. Test a proposed structure against a control that should fail.')}</p><a href="research.html">${t('动手检验组合泛化','Test compositional generalization')} →</a></div>`
}
