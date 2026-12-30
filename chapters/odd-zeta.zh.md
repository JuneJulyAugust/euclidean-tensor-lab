计算器把 $1+1/8+1/27+1/64+\cdots$ 的前 15 项加起来，显示约 $1.199978$。一直加下去，会不会恰好等于 $1.2$？再加一项就能排除这个猜测。

还有一个难得多的问题。如果允许把这个和、圆周率以及其他类似的和相乘、相加，能否凑出一个精确的等式？先从计算器能回答的问题开始。

## 1. 用精确计算排除一个猜测

取整数 $s\ge2$，把所有正整数的 $s$ 次幂的倒数加起来，记为 $\zeta(s)$。符号 $\zeta$ 是希腊字母 zeta。这里要计算函数在 $s=3$ 处的值。研究这个函数的零点时，问的是另外一些输入的性质。

$$
S_N=\sum_{n=1}^N\frac{1}{n^3},\qquad \zeta(3)=\lim_{N\to\infty}S_N.
$$

例如 $N=2$ 时，第一项是 $1/1^3=1$，第二项是 $1/2^3=1/8$。通分后 $S_2=8/8+1/8=9/8$。下一步加 $1/27$，把分母都变成 $8\times27=216$，得到 $S_3=(243+8)/216=251/216$。

无穷多项加起来为什么有限？对 $n\ge2$，$n^3>n(n-1)$。取倒数，不等号反向。

$$
\begin{aligned}
1/n^3&<1/(n(n-1))\cr
&=1/(n-1)-1/n.
\end{aligned}
$$

从 $n=2$ 加到 $N$，右边变成 $(1-1/2)+(1/2-1/3)+\cdots+(1/(N-1)-1/N)=1-1/N$。加上最初的 1，总和小于 2。部分和一直增加又有上限，所以趋近一个有限的数。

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

这里引用[欧拉关于偶数点的公式](https://dlmf.nist.gov/25.6#i)。它给出 $\zeta(2)=\pi^2/6$。两边乘 6，再把 $\pi^2$ 移到左边，就有 $6\zeta(2)-\pi^2=0$。也就是说，把 $x=\pi$、$y=\zeta(2)$ 代入多项式 $6y-x^2$，结果恰好是零。每个正偶数处的 ζ 函数值都是 $\pi$ 的相应次幂的有理数倍。

把 2 换成 3，是否还有类似的公式？[关于奇数点 ζ 值的预印本](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L98-L114)提出的证明涉及下面整个列表。

$$
\pi,\quad\zeta(3),\quad\zeta(5),\quad\zeta(7),\quad\ldots
$$

手稿的结论称为**在代数数上联合代数无关**。代数数就是非零整系数多项式的根。例如 $\sqrt2$ 满足 $x^2-2=0$，而 $3/5$ 满足 $5x-3=0$。现在从列表里任取有限个不同的数，每个数对应一个变量。手稿断言，任何系数为代数数、化简后还剩至少一项的多项式，代入这些数后都不会等于零。

例如，若 $\zeta(3)=c\pi^3$，则多项式 $y-cx^3$ 在 $x=\pi$、$y=\zeta(3)$ 时就等于零。因此这个结论排除了所有代数数 $c$。它没有说明一个近似公式的误差至少有多大。

## 3. 为什么代码要把和平方

先检查 $S_2^2$。把 $(1+1/8)$ 乘自己，左边两个数各遇到右边两个数，共有四项。

| 乘数 | $1$ | $1/8$ |
|---|---|---|
| $1$ | $1$ | $1/8$ |
| $1/8$ | $1/8$ | $1/64$ |

对角线两格之和为 $1+1/64=65/64$，另外两项各为 $1/8$。四项总和是 $65/64+2/8=(65+16)/64=81/64$，确实等于 $(9/8)^2$。程序中 `diagonal` 是对角线的和，`triangle` 只记其中一侧的 $1/8$。

画一张方表，把第 $m$ 项和第 $n$ 项的乘积填入格子 $(m,n)$。对角线上有 $m=n$，因此这些格子放的是六次幂的倒数。对角线两侧各有一个三角形区域，两个区域内的元素之和相等。循环在加上第 $n$ 项之前，`total` 中恰好包含所有满足 $m<n$ 的项。更新 `triangle` 时，就把上三角区域的一列加了进去。

取极限后，得到一个[多重 ζ 值恒等式](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L115-L151)。

$$
\begin{aligned}
\zeta(3)^2&=2\zeta(3,3)+\zeta(6),\cr
\zeta(3,3)&=\sum_{1\le m<n}\frac{1}{m^3 n^3}.
\end{aligned}
$$

这与第二节并不矛盾。嵌套求和得到的 $\zeta(3,3)$ 不在那张列表里。把下标的不同排列顺序分开，乘积就能改写成和，研究多项式关系的问题也能转化为研究线性关系的问题。

## 4. 张量几何从哪里进入证明

[论文的证明提纲](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L226-L264)把这些嵌套求和写成沿同一条路径反复积分的结果。路径保持不变，改变的是每一步的积分规则。先给指数之和设一个上限，作者就能把一整族这样的积分放在一起比较。

这里可以亲手检查，为什么立方倒数会出现三个积分。先用一个只含乘方的面积公式。对正整数 $n$，曲线 $t^{n-1}$ 从 0 到 $x$ 下方的面积为 $x^n/n$。积分符号 $\int$ 表示求面积。取 $n=2$ 时，高度就是 $t$，得到底和高都是 $x$ 的三角形，面积为 $x^2/2$。

在 $0\le t<1$ 时，$1/(1-t)=1+t+t^2+\cdots$，其中第 $n$ 项就是 $t^{n-1}$。只追踪这一项。每一轮先按下面的被积函数求面积，下一轮把得到的结果除以变量再求面积。

$$
\begin{aligned}
\int_0^x t^{n-1}\,dt &=x^n/n,\cr
\int_0^y \frac{x^n/n}{x}\,dx &=y^n/n^2,\cr
\int_0^1 \frac{y^n/n^2}{y}\,dy &=1/n^3.
\end{aligned}
$$

每次除以变量都把次数从 $n$ 降回 $n-1$，于是再积分又除以一个 $n$。取 $n=2$，三次的结果是 $x^2/2$、$y^2/4$、$1/8$。把各项加起来就得到 $\zeta(3)$。这里用到非负项可以逐项积分的定理。

关键问题是，有没有一个等式恰巧只在积分给出的那组具体数值上成立？借助[研究张量关系的配套论文](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026)得到的周期算术估计，可以把一个等式推广到一整族变换后的点上。证明还要进一步确定这族点的范围。

[为什么还要确定整族点的范围？](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L246-L281) 看 $P(x,y)=y-x^2$。点 $(1,1)$ 使它为零，所有 $(t,t^2)$ 也都使它为零。即使知道无穷多个点都满足等式，仍可能只看到一条曲线。若证明要求这个等式对整个平面成立，取 $(0,1)$ 就得到 $1-0=1$，等式立即失败。原文先把数值关系推到算术变换产生的全部点上，再证明这一族点足够大，最后用这些积分的代数结构排除额外关系。这个平面例子说明了第二步的必要性。

**怎样核对这一结论？** [OpenAI 第 382 组说明](https://github.com/openai/math/blob/main/lean/docs/382.md#scope)将联合代数无关列入 Lean 形式化结果。[具体命题](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/HoffmanBasis.lean#L47-L62)包含 $\pi$ 和从 3 开始的所有正奇数处的 ζ 值。Lean 按形式化定义检查推导。本页程序只核对了有限和的分解以及它超过 $6/5$ 的那一步，没有运行这份形式化证明。

## 练习 · 再加一个数会怎样

把 $\zeta(2)$ 也放进第二节那张列表。只用两个位置，写出一个使独立性失效的多项式。再问 $\zeta(3,3)$ 能不能放进去。

<details><summary>用已知等式核对</summary>

前者直接用 $6\zeta(2)-\pi^2=0$。后者用第三节的式子，把[已知的偶数值](https://dlmf.nist.gov/25.6#i) $\zeta(6)=\pi^6/945$ 代入并乘以 945，得到 $945\zeta(3)^2-1890\zeta(3,3)-\pi^6=0$。增加一个新数后，可以写下原列表里写不出的关系。

</details>
