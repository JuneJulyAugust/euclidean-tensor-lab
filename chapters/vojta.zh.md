在数轴上标出 $1/2$ 和 $499/1000$。稍微缩小画面，两个点几乎重合。但把它们写成最简分数，后一个分母是前一个的 500 倍。**高度**衡量的是精确写出一个点需要多大的整数。Vojta 猜想把这种大小同取余数后能观察到的现象联系起来。

## 1. 在直线上标出三个点

将 $0<x<1$ 的分数写成最简形式 $x=a/c$。它的对数高度为 $h(x)=\log\max(a,c)=\log c$。本章用自然对数。因此 $h(1/2)\approx0.69$，而 $h(499/1000)\approx6.91$。

标出 $0$、$1$，再加一个称为 $\infty$ 的点。为了容纳最后这个点，把 $x$ 写成一对数 $[a:c]$，将成比例的数对视为同一点。这样 $[3:128]=[6:256]$，而 $[1:0]$ 表示无穷远点。扩充后的直线叫作**射影直线**。

检验一个质数 $p$ 时，从互质的数对开始，将两个数分别替换成除以 $p$ 的余数。两个余数不可能同时为零。下表列出了能让 $[3:128]$ 落在三个标记点上的全部质数。

| 质数 | 余数组成的数对 | 到达的标记点 | 原因 |
| --- | --- | --- | --- |
| $3$ | $[0:2]$ | $0$ | 分子变成零。 |
| $5$ | $[3:3]$ | $1$ | 两个数相同。 |
| $2$ | $[1:0]$ | $\infty$ | 分母变成零。 |

每次落在标记点上，我们就说发生了一次**接触**。由于 $128-3=125=5^3$，两个数甚至在除以 $125$ 后余数也相同。**截断计数**只给质数 5 记一次，权重为 $\log 5$。总计为 $N(x)=\log 3+\log 5+\log 2=\log 30$。

## 2. 从直线上的点推回 abc 不等式

令 $b=c-a$。前面三项检验恰好能找出 $a,b,c$ 的所有质因数。每个只算一次，得到 $N(x)=\log\mathrm{rad}(abc)$，其中根基是所有不同质因数的乘积。对这条直线，[Vojta 猜想手稿](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L302-L333)把有限个例外点的影响吸收到常数 $C$ 中，得到下面的不等式。

$$
(1-\delta)h(x)\le N(x)+C,\qquad 0<\delta<1.
$$

取 $\delta=1/6$。两边同乘 $6/5$，再以两边分别作为自然指数函数的输入。由于 $h(x)=\log c$，就得到

$$
c\le e^{6C/5}\,\mathrm{rad}(abc)^{6/5}.
$$

这正是指数等于 $1+1/5$ 时的 abc 不等式。程序会输出每个点要求的常数至少是多少。若差值为正，它就给出了 $C$ 的一个正下界。

```python
from fractions import Fraction
from math import log, prod

def prime_set(n):
    factors = set()
    p = 2
    while p * p <= n:
        while n % p == 0:
            factors.add(p)
            n //= p
        p += 1
    if n > 1:
        factors.add(n)
    return factors

def inspect_point(x):
    assert 0 < x < 1
    a, c = x.numerator, x.denominator
    contacts = {0: prime_set(a), 1: prime_set(c-a),
                "inf": prime_set(c)}
    primes = set().union(*contacts.values())
    height = log(c)
    count = log(prod(primes))
    gap = (5/6) * height - count
    print(x, contacts)
    print("h, N, gap:", *(round(v, 4) for v in (height, count, gap)))

for point in (Fraction(1, 81), Fraction(3, 128), Fraction(1, 128)):
    inspect_point(point)
```

对 $3/128$，差值约为 $0.6422$。换成 $1/128$ 后，高度保持不变，但 $128-1=127$ 是质数。截断计数上升到 $\log 254$，差值降到约 $-1.4940$。

## 练习 · 移动点，保持计数不变

把 $3/128$ 换成 $125/128$。先预测哪些质数会转到别的标记点。程序打印的差值会变化吗？

<details><summary>跟着分子算一遍</summary>

把 $x$ 换成 $1-x$，原来的分子和分母减分子的差就互换了。现在质数 5 对应零，质数 3 对应一。质数 2 仍然对应无穷远点。程序先取集合的并集，再求乘积，所以计数和差值都保持不变。汇总后已经看不出每个质数对应哪个标记点。

</details>

## 3. 高维情形增加了哪些条件？

多个变量组成的一个方程可以描述曲线或曲面。再增加一些方程，可以在上面划出边界。若要求坐标都是有理数，就在寻找有理点。在有理数基础上加入有限个代数数所生成的域称为**数域**。换到这样的数域后，坐标可以有更多选择。

[定理 A](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L239-L272)研究数域上光滑、固有且整的代数簇，边界在局部看起来像相交的坐标超平面。先限制写出一个点所需的域扩张次数。去掉一个不覆盖整体的闭例外集后，定理为由几何和边界决定的高度给出上界。上界中，允许计入的每个接触素位只算一次。另有一项用根判别式的对数衡量数域的复杂程度，系数为一。最后还允许加上参考高度的一个小比例和一个常数。

[证明用到张量的步骤](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L1982-L1992)先将辅助数据编码成张量。如果所求上界失效，综合许多质数处的比较，加入目标块时几何成本只能增加一点。另一边，[检验目标块的位置](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L2107-L2117)会让多个位置共享同一个编号，迫使成本增量超过这个上限。上面的小程序只计算直线情形中不等式的输入量，未实现这套证明。

## 4. 强 Bombieri–Lang 猜想与一整条例外直线

考虑三维射影空间中由下式给出的曲面。

$$
X^5+Y^5=Z^5+W^5.
$$

每取一个有理数 $t$，点 $[t:1:t:1]$ 都满足方程。这些点落在曲面中的一条直线上。若有人断言整个曲面只有有限个有理点，仅这条直线就能推翻断言。

这里需要引用一个几何事实。这个曲面是光滑的，因为四个偏导数只有在四个坐标全为零时才同时消失，而全零坐标不能表示射影空间中的点。对三维射影空间中的光滑曲面，[次数大于四就属于一般型](https://arxiv.org/pdf/1209.5616#page=22)。上面那条直线本身不属于一般型。

[定理 C 中的强 Bombieri–Lang 猜想](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L403-L430)允许这样的例外。对几何整的一般型射影簇，把其中所有维数大于零、又不属于一般型的子簇并起来，得到一个不覆盖整体的闭集。固定一个特征为零的有限生成域，例如有理数域，在这个闭集之外只剩有限个坐标属于该域的点。这条直线包含在例外集中。我们还没有找出整个例外集。

**形式化范围。** [OpenAI 第 383 组说明](https://github.com/openai/math/blob/main/lean/docs/383.md#scope)列出了扩张次数有上限时的截断不等式和强 Bombieri–Lang 的 Lean 形式化结果。给定规定格式的有限输入，可以计算满足不等式要求的某个例外集和常数。这份证明没有给出列出全部几何例外或其余全部有理点的算法。

## 练习 · 先查几何例外，再检验学习模型

交换五次方等式一侧的两个坐标，找出另一条直线。训练集和测试集如果随机划分，为什么可能看不出类似的结构差异？

<details><summary>核对直线与实验设计</summary>

点 $[t:1:1:t]$ 都满足方程。无限多个样本可能都来自同一条简单规则。若在第一条直线上训练，又用同一直线上的其他点测试，模型可能只学会了复制坐标。要检验这个假设，可以固定坐标范围，把一整条直线留给测试，单独记录错误。两条直线在 $t=1$ 处相交，应排除这个重合点。这是数据集设计上的建议。有限性定理没有给模型的测试误差设定上界。

</details>
