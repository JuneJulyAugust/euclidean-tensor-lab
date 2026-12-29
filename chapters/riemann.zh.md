矩阵里原本不同的两行，取余之后可能完全相同。2026 年 12 月公布的扩展黎曼猜想证明，用几何量来衡量这类比较中丢失的信息。出人意料的是，在许多不同素数下观察到的差异可以相加，而且只用一个张量就能限制总量。

**截至 2026 年 12 月 29 日的核验状态。** OpenAI [第 384 组成果](https://github.com/openai/math/blob/main/lean/docs/384.md)包含关于所有数域的戴德金 ζ 函数和经典黎曼猜想的 Lean 证明。[麻省理工学院的 Andrew Sutherland](https://math.mit.edu/~drew/erh/) 记录了 12 月 24 日的复核，在提交 `0a7d702ba75d` 上，针对形式化命题的 16 项检查全部通过。核验对象是用 Lean 写下的命题。[第 382 组的范围说明](https://github.com/openai/math/blob/main/lean/docs/382.md#scope)明确指出，其比对目标未覆盖一般张量界。下文是一份帮助阅读论文的推导指南。

## 1. 矩阵里藏着一个 3 的倍数

看矩阵 $U$ 的两行。没有一个元素能被 3 整除。但是 $4=1+3$，所以两行模 3 后都变成 $(1,1)$。先从第二行减去第一行，再从第二列减去第一列。

$$
U=\begin{pmatrix}1&1\cr1&4\end{pmatrix}
\to\begin{pmatrix}1&1\cr0&3\end{pmatrix}
\to\begin{pmatrix}1&0\cr0&3\end{pmatrix}.
$$

在有理数上，这个矩阵的秩为 2。模 3 后，秩降到 1。行列式等于 $3$，它揭示了只检查所有元素的公因数会遗漏的整除关系。

把两个下标放在相距一个单位的两点上。沿用第二章的定义，矩阵的几何代价 $H$ 等于秩的对数。这里统一使用以 2 为底的对数。给定素数 $p$，非零整数 $x$ 在 $p$ 处的大小定义为 $|x|_p=p^{-v_p(x)}$，其中 $v_p(x)$ 表示 $x$ 可以连续被 $p$ 整除几次。例如 $|3|_3=1/3$，$|9|_3=1/9$。

上面两步可逆的整数行列变换保持局部代价不变。矩阵化为对角形以后，按直和规则，先把各个对角元素在 $p$ 处的大小相加，再取对数。采用[论文第 2.5 节](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912)的归一化方式，得到

$$
H(U)=1,\qquad B_3(U)=\log_2(1+1/3)\approx 0.415.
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

## 2. 对所有素数使用同一个比较对象

把一个正整数的各个素因子的重数乘以 $\log_2 p$ 再相加，就得到该整数的对数。例如，$12=2^2\cdot3$ 对应 $2\log_2 2+\log_2 3=\log_2 12$。论文中的张量版本是一个不等式。选定定理规定的公共几何泛函 $H$，用 $B_p$ 表示允许的局部代价的上确界。对于非零整数张量 $U$，有

$$
0\leq\sum_p\big(H(U)-B_p(U)\big)\leq\log_2\lVert U\rVert_F.
$$

右侧的范数等于所有元素的平方和开根号。左侧求和的每一项都非负。可以针对不同素数分别换基，但每一项都必须使用**同一个张量和同一个几何代价**。这正是能将各处的估计合并起来的原因。

相关的[双误差定理，推论 1.2](https://mathcommunity.github.io/oai-math-revised/papers/Arithmetic-tensor-geometry-December-11-2026/paper.pdf#page=3)解释了为什么有些代价在允许近似后仍然存在。把共享标签的目标张量 $Y$ 取 $n$ 份张量积，写成

$$
Y^{\otimes n}=Z_n+G_n+L_n.
$$

近似张量 $Z_n$ 的每个元素都落在间距为 $2^{-b_n}$ 的网格上。误差 $G_n$ 的每个元素都是 $2^{q_n}$ 的整数倍，数值可以很大。另一项误差 $L_n$ 相对于目标的范数趋近于零。假设 $b_n/q_n\to0$，并且 $Z_n$ 是 $2^{o(n)}$ 个连线张量积各自经过局部线性映射后相加的结果。对于单位等边三角形上共享一个比特的目标，其中至少有一项的连线代价仍然不低于 $3n/2-o(n)$。这里 $o(n)$ 表示除以 $n$ 后趋近于零的量。这个例子说明下界在什么条件下保持稳定。ζ 函数的证明还需要更强的跨素数比较。

## 3. 零点从哪里进入证明

当 $\mathrm{Re}(s)>1$ 时，黎曼 ζ 函数可以写成 $\zeta(s)=\sum_{n\ge1}n^{-s}$。问题涉及它的解析延拓。在带状区域 $0<\mathrm{Re}(s)<1$ 内，所有零点是否都落在直线 $\mathrm{Re}(s)=1/2$ 上？[扩展命题](https://github.com/openai/math/tree/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026)把有理数域换成任意数域，并考察相应的戴德金 ζ 函数。

先看有理数域的情形。假设存在一个偏离临界线的零点。借助[联系零点和素数幂的显式公式](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L614-L658)，可以找到一组区间，让其中素数的加权和超过主项。关键是当区间在一定范围内整体缩放时，这个超额仍然存在。只观察到一次数值波动还不够。

接下来，论文[从两个方向估计同一个量](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L920-L964)。先扣除记录辅助余数所允许的代价，再衡量记录精确值给每个输出增加了多少几何代价。

| 论证 | 对额外代价的约束 |
|---|---|
| 假设零点带来的素数超额，加上算术比较 | 对每个满足条件的张量族，额外代价的上极限至多为零。 |
| 用 $A$ 个额外的独立数位构造张量 | 存在一个满足条件的张量族，额外代价至少为 $cA-o(A)$，其中 $c>0$ 是常数。 |

随着 $A$ 增大，这两个结论互相矛盾。几何构造给出了第二行所需的张量族。解析论证为第一行提供了素数超额的条件。只量三角形的边长无法推出其中任何一步。

## 4. 同一个比较方法的另一个用途

[关于 abc 猜想的论文](https://github.com/openai/math/blob/main/preprints/The-abc-conjecture-December-11-2026/build/main.tex#L3205-L3271)也比较了几何代价与局部代价。这里的问题是，当互素的正整数满足 $a+b=c$ 时，$c$ 能有多大？用 $\mathrm{rad}(abc)$ 表示 $abc$ 的所有不同素因子的乘积。比如 $1+8=9$ 时，它等于 $2\cdot3=6$。[第 383 组的说明](https://github.com/openai/math/blob/main/lean/docs/383.md#scope)列出了已形式化的界。对每个 $\varepsilon>0$，都有 $c\le K_\varepsilon\mathrm{rad}(abc)^{1+\varepsilon}$，其中常数只依赖于 $\varepsilon$。这项应用有独立的证明。

## 5. 模型设计可以借鉴什么

值得借鉴的问题是，经过一种指定运算之后，表示还能保留哪些差异？定点数溢出回绕可以产生模数的整数倍误差。截断到上下限和浮点舍入遵循各自的误差规则。关于第一种操作的定理不能给后两种操作提供保证。

回到第五章，只改变一个步骤。保持 4,096 个地址、查询 $(40,40)$ 和打分公式不变，把减去最高分这一步从存入 binary16 之后移到存入之前。预测五个并列第一会变成唯一的第一名。若仍然出现并列，先检查第一次舍入发生在哪里。这个实验只检验数值机制，无法预测语言模型的准确率。
