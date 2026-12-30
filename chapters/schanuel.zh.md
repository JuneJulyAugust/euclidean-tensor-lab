把 2 的整数次幂和 3 的整数次幂相乘，能恰好得到 1 吗？指数都是 0 时当然可以。允许负指数，例如 $3^{-1}=1/3$，还有别的答案吗？如果再允许一个底数 6，马上就有 $2^1 3^1 6^{-1}=1$。

这道题能用质因数分解彻底解决。Schanuel 猜想追问的是，把这些数变成对数以后，连平方、乘积都允许出现，还能排除哪些等式？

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

把这一步拆开看。若有 $2^a3^b6^c=1$，把 6 换成 $2\times3$，再把相同的底数合并，就得到

$$
\begin{aligned}
2^a3^b(2^c3^c)&=1,\cr
2^{a+c}3^{b+c}&=1,\cr
a+c&=0,\quad b+c=0,\cr
a&=-c,\quad b=-c.
\end{aligned}
$$

第三行用到上面说的唯一分解。举例说，若 $a+c=3$ 且 $b+c=-2$，就要求 $2^3=3^2$。左边只有质因子 2，右边只有 3，无法相等。在代码的范围内，$c$ 可取 $-2,-1,1,2$，其余两个指数随之确定。$c=0$ 会给出全零解，已被 `any(exponents)` 排除。

## 2. 把乘法变成加法

自然对数 $\log x$ 就是满足 $e^t=x$ 的那个数 $t$。两边取对数，最初的问题就变成了

$$
a\log 2+b\log 3=0.
$$

为什么对数能把乘法换成加法？令 $x=\log2,y=\log3$，就有 $e^x=2,e^y=3$。若 $2^a3^b=1$，代入后得到 $e^{ax}e^{by}=e^{ax+by}=1$。对于实数，只有 0 的指数值是 1，所以 $ax+by=0$。

即使用有理数作系数，也可以先通分再消去分母。例如 $\tfrac12 x-\tfrac13 y=0$ 两边同乘 6，就变成 $3x-2y=0$。因此在 $x=\log2$、$y=\log3$ 时，只有两个系数都为零，等式才可能成立。这叫作**在有理数上线性无关**。加入 $\log6$ 就不同了，$\log6=\log2+\log3$。

现在允许未知数之间相乘、取幂。比如令 $x=\log 2$ 和 $y=\log 3$，会不会恰好满足 $x^2+3xy-2y=0$？如果两个数在有理数上**代数无关**，所有系数为有理数的非零多项式都无法在这里取零值，即使有一百万项也不行。这个要求强得多。比如 $1,\sqrt2$ 在有理数上线性无关，但第二个数满足 $y^2-2=0$。

<details><summary>为什么 1 和根号 2 线性无关？</summary>

若有有理数 $a,b$ 使 $a+b\sqrt2=0$，且 $b\ne0$，就得到 $\sqrt2=-a/b$。把这个分数约成最简的 $u/v$，两边平方得 $u^2=2v^2$。$u^2$ 为偶数，所以 $u$ 也为偶数。写 $u=2k$ 得 $4k^2=2v^2$，因此 $v^2=2k^2$，$v$ 也为偶数。两者都能被 2 整除，与最简分数矛盾。只剩 $b=0$，于是 $a=0$。

</details>

## 3. 为什么还要把输入算进去

取 $m$ 个在有理数上线性无关的复数 $z_1,\ldots,z_m$。[Schanuel 猜想](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/build/main.tex#L134-L163)说，在下面这组数中，至少能挑出 $m$ 个在有理数上代数无关的数。

$$
z_1,\ldots,z_m,\quad e^{z_1},\ldots,e^{z_m}
$$

令 $m=2$，输入 $\log 2,\log 3$，它们的指数值就是 2 和 3。现在要从这四个数里找一对代数无关的数。包含 2 的任何一对都会被 $x-2=0$ 这个方程排除，只需把 2 所在位置记为 $x$。同理，3 也不能选。若使用上面的结论，唯一的选择就是两个对数。

再试 $1,i\pi$，其中 $i^2=-1$。前者是非零实数，后者是非零纯虚数。要使有理数倍的和为零，实部和虚部都得为零，所以这两个数线性无关。由 $e^{it}=\cos t+i\sin t$，取 $t=\pi$ 得 $e^{i\pi}=-1$。于是列表为 $1,i\pi,e,-1$。按同一推理，只有 $i\pi$ 和 $e$ 能构成所需的一对。

如何去掉 $i$？假设有非零有理系数多项式 $P$ 使 $P(\pi,e)=0$。把 $P(-ix,y)$ 和 $P(ix,y)$ 相乘。两个因子的系数互为复共轭，乘积的系数都是有理数，整个多项式也不为零。代入 $x=i\pi,y=e$，第一个因子是 $P(\pi,e)=0$，这与刚才的代数无关性冲突。

## 4. 张量几何从哪里进入证明

沿着路径 $u(t)=e^{tz}$ 从 $1$ 走到 $e^z$。路径上每一点的变化率除以当前值，结果都等于 $z$。把这些相对变化沿途累加，就能还原输入。

$$
\int_0^1\frac{u'(t)}{u(t)}\,dt=z.
$$

路径很重要。当 $z=2\pi i$ 时，路径绕原点一圈后回到 1。当 $z=0$ 时，它始终停在原地。论文考察这类路径积分，这些积分在这里称为周期。通过估计路径变化时积分的性质，可以约束它们之间可能存在的多项式关系。[研究周期的配套论文](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026)在这个环节引入了算术张量几何。上面的积分计算解释了进入这条论证的第一步。

### 从一条路径到所有多项式

把上面的路径分成 $N$ 段。每走一步，新的值是旧值乘 $e^{z/N}$。用新值减旧值，再除以旧值，每步得到 $e^{z/N}-1$。全程相加得到 $N(e^{z/N}-1)$。随着步长缩小，指数函数在零附近的公式 $e^h=1+h+h^2/2+\cdots$ 让这个和趋于 $z$。积分就是这个极限的记法。

现在看一个检验多项式的办法。若 $P(t)=a+bt+ct^2$ 在 $0,1,2$ 三处都为零，就有

$$
\begin{aligned}
P(0)=0&\Rightarrow a=0,\cr
P(1)=0&\Rightarrow b+c=0,\cr
P(2)=0&\Rightarrow 2b+4c=0.
\end{aligned}
$$

第三行减第二行的两倍，得 $2c=0$，所以 $c=0$，再得 $b=0$。若只有第一行，$P(t)=t$ 也能通过。关键是要有足够多的独立检验。

[原文对代数终点的论证](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/build/main.tex#L159-L203)适用于开头的 2 和 3。它固定多项式次数上限，用保持有理数的算术对称变换来改变积分路径的数据。周期比较定理约束一个关系在这些变换下的行为。作者证明得到的检验足以区分这一次数范围内的多项式。次数上限可以任意大。若终点本身是超越数，论文还要让终点沿代数方程允许的范围变化，比较多项式在附近消失到多少阶。刚才三行消元只解释独立检验为什么有用。

**核验范围。** [OpenAI 第 382 组说明](https://github.com/openai/math/blob/main/lean/docs/382.md#scope)列出了复数情形的 Schanuel 猜想以及 $e$ 和 $\pi$ 代数无关的形式化证明。[具体命题](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Schanuel.lean#L32-L42)用“超越次数”表示最多能挑出多少个代数无关的量。

[Andrew Sutherland 的复核日志](https://math.mit.edu/~drew/schanuel/)记录了这些指定命题通过检查的结果。日志也记录了一次额外的整库复核因内存不足而中止，另一种检查程序完成了该项复核。开头的 Python 搜索只检验了一小段范围内的整数指数，无法替代这些检查。

## 练习 · 换掉一个底数

把 `(2, 3)` 改为 `(2, 4)`，保留搜索上限 2。哪些非零指数对会通过？还能从定理推出两个对数代数无关吗？

<details><summary>把 4 写成 2 的平方</summary>

$2^a4^b=2^{a+2b}=1$ 要求 $a=-2b$。范围内有 $(-2,1)$ 和 $(2,-1)$ 两组。两个对数已满足 $\log4-2\log2=0$，线性无关的前提不成立。这条关系本身就是一个非零的一次多项式关系。

</details>
