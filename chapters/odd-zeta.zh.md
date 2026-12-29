把 $1+1/8+1/27+1/64+\cdots$ 加起来。算到第 15 项时，计算器显示约 $1.199978$。如果一直加下去，结果会不会恰好是 $1.2$？再算一项就能回答。

## 1. 用精确计算排除一个猜测

取整数 $s\ge2$，把所有正整数的 $s$ 次幂的倒数加起来，记为 $\zeta(s)$。符号 $\zeta$ 是希腊字母 zeta。这里要计算函数在 $s=3$ 处的值。研究这个函数的零点时，问的是另外一些输入的性质。

$$
S_N=\sum_{n=1}^N\frac{1}{n^3},\qquad \zeta(3)=\lim_{N\to\infty}S_N.
$$

代码让每一项都保持分数形式，只有输出小数时才舍入。

```python
from fractions import Fraction

candidate = Fraction(6, 5)
total = Fraction(0)
diagonal = Fraction(0)
triangle = Fraction(0)
for n in range(1, 17):
    term = Fraction(1, n**3)
    triangle += total * term
    diagonal += term * term
    total += term
    if n in (15, 16):
        print(n, round(float(total), 6), total > candidate)

assert total * total == 2 * triangle + diagonal
print("gap =", total - candidate)
```

加上第 16 项后，结果约为 $1.200222$。用分数精确比较，确实已经超过 $1.2$。后续每一项都为正，所以原先猜测的等式不可能成立。有限步计算可以证明一个关于无穷和的结论，但这里只排除了一个候选值。

## 2. 为什么会想到圆周率

欧拉公式给出 $\zeta(2)=\pi^2/6$。因此把 $(\pi,\zeta(2))$ 代入多项式 $6y-x^2$，结果恰好是零。更一般地，每个正偶数处的 ζ 函数值，都是 $\pi$ 相应次幂的有理数倍。

[研究奇数处 ζ 函数值的论文](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L98-L114)对下面这组数给出了不同的结论。

$$
\pi,\quad\zeta(3),\quad\zeta(5),\quad\zeta(7),\quad\ldots
$$

这些数**在代数数域上联合代数无关**。从中任取有限个不同的数，代入任何系数都是代数数的非零多项式，结果都不可能为零。这里的代数数指某个非零整系数多项式的根，例如 $\sqrt2$ 或 $3/5$。

例如，不存在代数数 $c$ 使得 $\zeta(3)=c\pi^3$。这个结论仍然允许使用其他种类的函数或额外常数构成的关系。它也没有给出近似公式的数值误差下界。

## 3. 为什么代码要把和平方

画一张方表，把第 $m$ 项和第 $n$ 项的乘积填入格子 $(m,n)$。对角线上有 $m=n$，因此这些格子放的是六次幂的倒数。对角线两侧各有一个三角形区域，两个区域内的元素之和相等。循环在加上第 $n$ 项之前，`total` 中恰好包含所有满足 $m<n$ 的项。更新 `triangle` 时，就把上三角区域的一列加了进去。

取极限后，得到一个[多重 ζ 值恒等式](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L115-L151)。

$$
\zeta(3)^2=2\zeta(3,3)+\zeta(6),\qquad
\zeta(3,3)=\sum_{1\le m<n}\frac{1}{m^3 n^3}.
$$

这与第二节并不矛盾。嵌套求和得到的 $\zeta(3,3)$ 不在那张列表里。把下标的不同排列顺序分开，乘积就能改写成和，研究多项式关系的问题也能转化为研究线性关系的问题。

## 4. 张量几何从哪里进入证明

[论文的证明提纲](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L226-L264)把这些嵌套求和写成沿同一条路径反复积分的结果。路径保持不变，改变的是每一步的积分规则。先给指数之和设一个上限，作者就能把一整族这样的积分放在一起比较。

关键问题是，有没有一个等式恰巧只在积分给出的那组具体数值上成立？借助[研究张量关系的配套论文](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026)得到的周期算术估计，可以把一个等式推广到一整族变换后的点上。证明还要进一步确定这族点的范围。

**截至 2026 年 12 月 29 日的证明状态。** [OpenAI 目录](https://github.com/openai/math/blob/main/lean/docs/382.md#scope)列出了联合代数无关和多重 ζ 值基定理的 Lean 证明。[形式化命题](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/HoffmanBasis.lean#L47-L62)包含 $\pi$ 和从 3 开始的所有正奇数处的 ζ 函数值。运行有限求和代码只能检查初等的求和分解。

## 练习 · 避免重复计算同一个特征

一个线性回归模型有三个特征，依次为 $S_N^2$、上三角区域总和和对角线总和。能为每个特征学到唯一的系数吗？找出两组权重，使它们对每个 $N$ 都给出相同的预测。

<details><summary>在取极限之前应用恒等式</summary>

按照题目的特征顺序，$(1,0,0)$ 和 $(0,2,1)$ 给出的预测完全相同。在任意一组学到的系数上加上这两个向量的差，输出都不变。拟合算法可以用正则化选出一个解，但无论收集多少满足这个恒等式的数据，都无法根据预测结果区分这两组系数。

</details>
