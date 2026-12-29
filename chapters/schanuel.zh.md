把 2 的整数次幂和 3 的整数次幂相乘，能恰好得到 1 吗？允许负指数。指数取 $(0,0)$ 当然可以。还能找到另一对整数吗？如果再允许一个底数 6，马上就有 $2^1 3^1 6^{-1}=1$。

## 1. 用分数精确搜索

Python 对整数取负整数次幂时会得到浮点数。用 `Fraction` 存储分数，才能在这个例子中精确判断相等。先运行搜索，再看证明。

```python
from fractions import Fraction
from itertools import product

def relations(bases, limit):
    powers = range(-limit, limit + 1)
    for exponents in product(powers, repeat=len(bases)):
        value = Fraction(1)
        for base, exponent in zip(bases, exponents):
            value *= Fraction(base) ** exponent
        if any(exponents) and value == 1:
            yield exponents

for bases in ((2, 3), (2, 3, 6)):
    print(bases, list(relations(bases, 2)))
```

第一张列表为空，第二张有四组三元组。无论把搜索范围扩大到多大，仍然会有没搜过的指数。换一种办法，把所有负指数对应的因子移到等式另一边，两边就都是正整数了。根据素因数分解的唯一性，两边的因数 2 和因数 3 必须分别一样多。约去相同因子后，原题只剩指数都为零的解。

## 2. 把乘法变成加法

自然对数 $\log x$ 就是满足 $e^t=x$ 的那个数 $t$。两边取对数，最初的问题就变成了

$$
a\log 2+b\log 3=0.
$$

即便允许有理数系数，通分后也能得到整数关系。因此 $\log 2$ 和 $\log 3$ **在有理数上线性无关**。加入 $\log 6$ 就出现了线性关系，因为 $\log 6=\log 2+\log 3$。

现在允许未知数之间相乘、取幂。比如令 $x=\log 2$ 和 $y=\log 3$，会不会恰好满足 $x^2+3xy-2y=0$？如果两个数在有理数上**代数无关**，所有系数为有理数的非零多项式都无法在这里取零值，即使有一百万项也不行。这个要求强得多。比如 $1,\sqrt2$ 在有理数上线性无关，但第二个数满足 $y^2-2=0$。

## 3. 为什么还要把输入算进去

取 $m$ 个在有理数上线性无关的复数 $z_1,\ldots,z_m$。[Schanuel 猜想](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/build/main.tex#L134-L163)说，在下面这组数中，至少能挑出 $m$ 个在有理数上代数无关的数。

$$
z_1,\ldots,z_m,\quad e^{z_1},\ldots,e^{z_m}
$$

在开头的题目中，这组数是 $\log 2,\log 3,2,3$。后两项分别满足 $x-2=0$ 和 $x-3=0$。所以能组成所需数对的只有前面两个对数。

再试试 $1,i\pi$，其中 $i^2=-1$。一个是非零实数，一个是非零纯虚数，因此它们线性无关。把指数运算的结果也列出来，就有 $1,i\pi,e,-1$。首尾两项都是有理数，中间两项必须代数无关。乘以非零代数常数 $i$ 不改变代数无关性，所以 $e$ 和 $\pi$ 也代数无关。

## 4. 张量几何从哪里进入证明

沿着路径 $u(t)=e^{tz}$ 从 $1$ 走到 $e^z$。路径上每一点的变化率除以当前值，结果都等于 $z$。把这些相对变化沿途累加，就能还原输入。

$$
\int_0^1\frac{u'(t)}{u(t)}\,dt=z.
$$

路径很重要。当 $z=2\pi i$ 时，路径绕原点一圈后回到 1。当 $z=0$ 时，它始终停在原地。论文考察这类路径积分，这些积分在这里称为周期。通过估计路径变化时积分的性质，可以约束它们之间可能存在的多项式关系。[研究周期的配套论文](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026)在这个环节引入了算术张量几何。上面的积分计算解释了进入这条论证的第一步。

**截至 2026 年 12 月 29 日的证明状态。** [OpenAI 的 Lean 目录](https://github.com/openai/math/blob/main/lean/docs/382.md#scope)列出了复数情形的 Schanuel 猜想以及 $e$ 和 $\pi$ 代数无关的形式化证明。[形式化命题](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Schanuel.lean#L32-L42)用“超越次数”表示最多能挑出多少个代数无关的量。目录区分了这些核验目标和更一般的周期估计。

## 练习 · Softmax 还保留什么

分类器给出两个分数 $\log 2$ 和 $\log 3$。Softmax 先对每个分数做指数运算，再分别除以两者的和。现在给两个分数都加上 $\log 5$。算一算前后两组概率。代数无关能保证从概率还原原始分数吗？

<details><summary>跟踪公共因子</summary>

权重从 $(2,3)$ 变成 $(10,15)$。归一化后都是 $(2/5,3/5)$。任何公共偏移都会被抵消。常数之间的多项式关系既不能判定归一化后的表示是否可逆，也不能判定两个随机特征在统计上是否独立。

</details>
