经典黎曼猜想从普通整数出发。戴德金把计数范围换成更大的数系后，同一个大小可能对应好几个不同对象。先用 $5=(2+i)(2-i)$ 看一次这样的分裂。再看证明中为什么要把许多素数的信息放到同一张表上。

## 1. 两个大小都是 5 的对象

普通整数里，所有 5 的倍数组成的集合记为 $(5)$。两个整数的差落在这个集合里，就说它们有同一个余数。余数有 0、1、2、3、4 五种。

现在允许把整数写成 $a+bi$，其中 $a,b$ 为普通整数，$i^2=-1$。这叫高斯整数。所有 $2+i$ 的倍数也组成一个集合 $I$。两个元素相减仍在集合里，任一元素乘任一高斯整数也仍在集合里。具有这两条性质的非空集合叫**理想**。

1. 在 $I$ 下，$2+i$ 和 0 的余数相同。换句话说，$i$ 可以换成 $-2$，于是 $a+bi$ 可以换成 $a-2b$。两者之差恰好是 $b(2+i)$。
2. $(2+i)(2-i)=4-i^2=5$ 也在 $I$ 里。因此把 $a-2b$ 再除以 5 取余，只剩五种可能。
3. 这五种会不会还有重合？若整数 $d=(2+i)(u+vi)$，展开右侧得 $(2u-v)+(u+2v)i$。虚部为零，故 $u=-2v$，代回得 $d=-5v$。所以两个不同的余数 0 到 4 的差不可能属于 $I$。

对 $J=(2-i)$ 重复推理，只要把 $i$ 换成 2。现在 $2+i$ 在 $I$ 下余 0，在 $J$ 下余 $2+2=4$，所以 $I$ 和 $J$ 不同。每个理想的**范数**指余数的种数。这里 $N(I)=N(J)=5$。

## 2. 经典情形怎样包含在里面

向有理数添加有限个代数数、再允许四则运算得到一个**数域** $K$。代数数是某个非零整系数多项式的根。比如 $i$ 满足 $i^2+1=0$。每个数域中满足首项系数为 1 的整系数多项式的数构成它的整数环。上面用的是 $\mathbb Q(i)$ 的整数环。

对实部大于 1 的 $s$，把整数环的所有非零理想各数一次。这里采用[理想范数的定义](https://math.berkeley.edu/~apaulin/NumberTheoryNotes.pdf)。

$$
\zeta_K(s)=\sum_{I\ne0}\frac1{N(I)^s}.
$$

例如 $s=2$，刚才两项贡献 $1/25+1/25=2/25$。在普通整数中，每个非零理想都由一个正整数 $n$ 的全部倍数组成。为什么？取理想中最小的正整数 $n$，任一成员除以 $n$ 后的余数仍在理想里。余数非负又小于 $n$，只能是 0。此时范数是 $n$，上面的和就还原成普通的 $\sum_{n\ge1}n^{-s}$。

扩展黎曼猜想要求对每个数域都成立，延拓后的 $\zeta_K$ 在 $0<\mathrm{Re}(s)<1$ 内若取到零，就必须有 $\mathrm{Re}(s)=1/2$。现在问题变成，怎样在同一个计算里处理不同素数处的整除关系？

## 3. 矩阵里藏着一个 3 的倍数

看矩阵 $U$ 的两行。没有一个元素能被 3 整除。但是 $4=1+3$，所以两行模 3 后都变成 $(1,1)$。先从第二行减去第一行，再从第二列减去第一列。

$$
U=\begin{pmatrix}1&1\cr1&4\end{pmatrix}
\to\begin{pmatrix}1&1\cr0&3\end{pmatrix}
\to\begin{pmatrix}1&0\cr0&3\end{pmatrix}.
$$

第一步把第二行改成 $(1-1,4-1)=(0,3)$。第二步把第二列改成 $(1-1,3-0)=(0,3)$。这时两行分别只在一个位置非零，任意一行都无法用另一行乘一个数得到。模 3 后第二行却变成了 $(0,0)$。

在有理数上，这个矩阵的秩为 2。模 3 后，秩降到 1。行列式等于 $3$，它揭示了只检查所有元素的公因数会遗漏的整除关系。

把两个下标放在相距一个单位的两点上。按两点间距为 1 时的定义，矩阵的几何代价 $H$ 等于秩的对数。这里统一使用以 2 为底的对数。给定素数 $p$，非零整数 $x$ 在 $p$ 处的大小定义为 $|x|_p=p^{-v_p(x)}$，其中 $v_p(x)$ 表示 $x$ 可以连续被 $p$ 整除几次。例如 $|3|_3=1/3$，$|9|_3=1/9$。

上面两步可逆的整数行列变换保持局部代价不变。矩阵化为对角形以后，按直和规则，先把各个对角元素在 $p$ 处的大小相加，再取对数。采用[论文第 2.5 节](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912)的归一化方式，得到

$$
\begin{aligned}
H(U)&=1,\cr
B_3(U)&=\log_2(1+1/3)\approx 0.415.
\end{aligned}
$$

两个代价相差约 $0.585$。把原矩阵右下角的 $4$ 改成 $10$，两种秩都没变。消元后露出的对角元素变成了 $9$，局部代价进一步下降，差值随之增大。

```python
from math import log2

p = 3
for exponent in (1, 2, 3):
    upper = (1, 1)
    lower = (1, 1 + p**exponent)
    assert tuple(x % p for x in lower) == upper
    diagonal = lower[1] - upper[1]
    local = log2(1 + 1 / diagonal)
    print(lower, round(local, 6), round(1 - local, 6))
```

## 练习 · 秩遗漏了什么

预测指数为 4 时最后一列的值，再把 4 加到循环中。有限的指数能让这个差值达到 1 吗？

<details><summary>检查极限</summary>

最后一列是 $1-\log_2(1+3^{-4})\approx0.982298$。对于任何有限的指数，对数都为正。差值越来越接近 1，模 3 的秩却始终为 1。代码能用 `1 / diagonal` 直接计算局部大小，是因为这里的对角元素恰好是 $p$ 的整数次幂。

</details>

## 4. 对所有素数使用同一个比较对象

把一个正整数的各个素因子的重数乘以 $\log_2 p$ 再相加，就得到该整数的对数。例如，$12=2^2\cdot3$ 对应 $2\log_2 2+\log_2 3=\log_2 12$。论文中的张量版本是一个不等式。选定定理规定的公共几何泛函 $H$，用 $B_p$ 表示允许的局部代价的上确界。对于非零整数张量 $U$，有

$$
0\leq\sum_p\big(H(U)-B_p(U)\big)\leq\log_2\lVert U\rVert_F.
$$

右侧的范数等于所有元素的平方和开根号。左侧求和的每一项都非负。可以针对不同素数分别换基，但每一项都必须使用**同一个张量和同一个几何代价**。这正是能将各处的估计合并起来的原因。

用这张表把两边都算完。若 $p\ne3$，则 1 和 3 都不能被这个素数整除，两者在 $p$ 处的大小都是 1。因此局部代价是 $\log_2(1+1)=1$，差为零。只剩 $p=3$ 的差。

$$
\begin{aligned}
\sum_p(H-B_p)&=1-\log_2(4/3)\cr
&=\log_2(3/2)\approx0.585,\cr
\lVert U\rVert_F&=\sqrt{1+1+1+16}=\sqrt{19},\cr
\log_2\lVert U\rVert_F&=\tfrac12\log_2 19\approx2.124.
\end{aligned}
$$

所以这里的检查是 $0\le0.585\le2.124$。若为每个素数都另选一张表，右边也跟着换了，无法用这条界控制整笔和。

## 5. 从许多局部比较回到零点

刚才的矩阵演示了[跨素数不等式](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912)在有理数上的一次计算。下面三步是论文使用深层定理的地方。

1. **找出计数异常。** 在大数域中，同一个有理素数可能分裂成几个素理想，像开头的 5。论文要[按分裂行为区分贡献](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L1564-L1583)。假定有偏离临界线的零点，就选出一组区间和一类素数，使加权计数在要求的多种缩放下都出现超额。
2. **把异常转成上界。** 把许多整除检验写进同一个张量。数域上的[加权比较定理](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L2168-L2196)把各处代价差加起来，右边也要按数域的不同嵌入加权。结合超额估计，限制了多记录精确数位能增加的平均几何代价。
3. **用几何给出反向约束。** 对同样的区间，构造能从新增数位中恢复大量独立编号的张量。若每次恢复都是允许的局部映射，恢复后的共享代价就是恢复前必须支付的下界。构造迫使上一步受限的量无限增长。与经典情形一样，关键在于两边估计的是[同一个增量](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L920-L963)。

[第 384 组形式化说明](https://github.com/openai/math/blob/main/lean/docs/384.md#scope)列出所有数域的结论。[Andrew Sutherland 的复核记录](https://math.mit.edu/~drew/erh/)涵盖写入 Lean 的命题。这一页中的计算只验证了两个理想的范数和一个矩阵的局部差。

<details><summary>自测 · 把矩阵右下角的 4 换成 7，还只有一个素数有贡献吗？</summary>

消元后右下角变成 $7-1=6=2\cdot3$。2 和 3 各贡献一项。前者的差是 $\log_2(2/(1+1/2))=\log_2(4/3)$，后者是 $\log_2(3/2)$。合起来得到 $\log_2((4/3)(3/2))=\log_2 2=1$。

</details>
