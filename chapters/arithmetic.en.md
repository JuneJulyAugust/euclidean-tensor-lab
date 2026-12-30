If the target is 1, why might a table contain 9.25? Keeping the remainder on division by 8 gives $9.25-8=1.25$. The readout misses the target by just 0.25.

Now suppose several sites must share one label. Could rounding and removing whole multiples let us use much shorter wires? To understand the bound in the manuscript, first separate the error that can be large from the one that must stay small.

## 1. Read a number from five bits

Try storing 9.21 in five bits. Use an unsigned register with two fractional bits. We read an integer code by dividing it by 4, so neighboring grid points are $1/4$ apart. There are $2^5=32$ codes, numbered 0 through 31. The largest representable value is $31/4=7.75$.

Work through three steps. Moving the binary point two positions to the right means multiplying by $2^2=4$. The product $9.21\times4=36.84$ is $37-36.84=0.16$ from 37 and 0.84 from 36, so pick 37. Write 37 as $1\times32+5$. Keep the remainder 5 and divide by 4 to get $5/4=1.25$.

First round to the nearest point on an unbounded grid, then keep only the low five bits of the integer code. Moving forward 32 codes brings us back to the same stored code. This is **wraparound**. Python's `Fraction` keeps the calculations exact so that floating-point rounding cannot introduce an extra discrepancy.

```python
from fractions import Fraction

x = Fraction(921, 100)
scale = 2**2
code = round(x * scale)
z = Fraction(code, scale)
stored = Fraction(code % 32, scale)
g = stored - z
residual = 1 - stored
print(code, z, stored)
print(z - x, g, residual)
assert z + g + residual == 1
```

The first line prints `37 37/4 5/4`. The three numbers on the next line answer three different questions.

| Difference | Value | What it measures |
| --- | ---: | --- |
| Grid value minus input | $9.25-9.21=0.04$ | Change from rounding |
| Stored value minus grid value | $1.25-9.25=-8$ | Change from wraparound |
| Target minus stored value | $1-1.25=-0.25$ | Remaining distance to the target, with sign |

The last row gives the residual we will control. It depends on the original input, how we round it and how we decode it.

## 2. From one number to a table

Call the target table $Y$. At every entry, add the grid value $Z$, a correction $G$ by a whole multiple of the modulus and a residual $L$. In our example this reads

$$
Y=Z+G+L,\quad 1=9.25-8-0.25.
$$

Take integers $b\ge 0$ and $q\ge 1$. Allow $b$ fractional bits and $q$ integer bits. Each entry of $Z$ is an integer multiple of $2^{-b}$. One wrap spans $2^{b+q}$ grid steps, so each entry of $G$ is a multiple of $2^{b+q}2^{-b}=2^q$. The paper allows any such correction, however large. The residuals follow a different accounting rule.

$$
\varepsilon=\frac{\lVert L\rVert_F}{\lVert Y\rVert_F},\qquad
\lVert L\rVert_F=\sqrt{\sum_s L_s^2}.
$$

Here $s$ runs over all entries. Square the residuals, add them up, take the square root and divide by the size of the target computed in the same way. Squaring keeps errors of opposite signs from canceling.

Take a two-cell target $(1,1)$ and readout $(1.25,0.75)$. The residuals are $1-1.25=-1/4$ and $1-0.75=1/4$. They add to zero even though both entries are wrong.

$$
\begin{aligned}
\lVert L\rVert_F^2&=1/16+1/16=2/16,\cr
\lVert Y\rVert_F^2&=1+1=2,\cr
\varepsilon&=\frac{\sqrt{2}/4}{\sqrt2}=1/4.
\end{aligned}
$$

Both entries are off by one quarter, and the error is a quarter of the target size. What happens if the table grows a hundredfold but just one entry is wrong?

## 3. Does the cost of copying a bit disappear?

A bit is either 0 or 1. Put one bit at each vertex of an equilateral triangle of side 1. To test whether the three bits agree, make a table with three indices. Among eight entries, only $000$ and $111$ contain 1. The other six contain 0.

By the [planar rule for shared labels](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-04.html#step-5), the geometric cost of this shared bit is half the perimeter, $(1+1+1)/2=3/2$. This quantity gives a lower bound. Whether one can actually build the table for that cost is a separate question.

Repeat the construction independently $n$ times, written $Y^{\otimes n}$. Each vertex now has an $n$-bit string. The table contains a 1 whenever all three strings agree, giving exactly $2^n$ ones. Its size under our rule is $\sqrt{2^n}$.

List the case $n=2$. Each vertex can take $00,01,10,11$. This makes $4\times4\times4=64$ cells. Exactly four hold a 1, at $(00,00,00)$, $(01,01,01)$, $(10,10,10)$ and $(11,11,11)$. The norm is $\sqrt{1+1+1+1}=2$. A single error of size $1/4$ gives relative error $(1/4)/2=1/8$.

Change just one of these ones. Take $b_n=2$, $q_n=n+2$ and replace that entry with the grid value $1+2^{q_n}+1/4$. After subtracting $2^{q_n}$, the residual stays at $-1/4$. Predict what happens to the relative error. We can check without allocating the table.

```python
from math import sqrt

for n in (1, 4, 8, 16, 32):
    q = n + 2
    relative_error = 0.25 / sqrt(2**n)
    print(n, 2**q, round(2 / q, 5), relative_error)
```

The first two columns give the copy count and the magnitude of the modular correction. The last two give $b_n/q_n$ and the relative error. At $n=16$ the correction has reached 262,144 while the relative error is only $0.0009765625$. The discrepancy at one entry stayed fixed. The denominator grew.

## 4. Which assumptions does the bound need?

[Theorem 1.1 and Corollary 1.2 in OpenAI's Arithmetic tensor geometry](https://mathcommunity.github.io/oai-math-revised/papers/Arithmetic-tensor-geometry-December-11-2026/paper.pdf#page=3) concern shared labels at a fixed set of points in a plane. Here is the equilateral triangle case. Write

$$
Y^{\otimes n}=Z_n+G_n+L_n.
$$

Keep the grid and divisibility conditions above. Require both $b_n/q_n$ and the relative error to tend to zero. We must also specify how to construct $Z_n$. For each term, place independent wires between pairs of points, then let each point apply a linear map to its own data. Add the resulting terms. If there are $m_n$ terms, require $\log_2(m_n)/n$ to tend to zero. For example, $n^2$ terms qualify, while $2^n$ do not.

Each wire costs its length times $\log_2 d$ for $d$ possible labels. For example, a wire of length 2 carrying one of 8 labels needs 3 bits and costs $2\times3=6$. Add the wire costs within each term. If three terms cost 6, 8 and 5, take their maximum 8 and call it $C_n$. The corollary in the manuscript gives this lower bound on the maximum

$$
C_n\geq \frac{3n}{2}-o(n).
$$

Here $o(n)$ is a quantity that tends to zero after division by $n$. Suppose we could keep every term at 1.4 per copy. That would save 0.1 per copy. Over $n$ copies the saving would reach $0.1n$. Dividing $0.1n$ by $n$ leaves 0.1, so the bound rules out this sustained saving. The code shows a few finite cases. The formula shows why the error vanishes. The cost bound comes from the preprint. The [formalization notes](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) place the general tensor bounds outside the Lean comparison targets for this family.

### Why does the number of summands matter?

There is a cheap way to write the table. At $n=2$, give each site a four-entry vector $(0,1,0,0)$ selecting just $01$. Multiply the entries at the three sites. Only $(01,01,01)$ yields 1. We fixed the label in advance at all sites, so this term needs no wire. Add three more terms for the other labels and we recover the exact target.

In general this construction uses $m_n=2^n$ summands, so $\log_2(m_n)/n=n/n=1$, violating the condition. With unrestricted sums we can assemble even the exact answer from terms using zero wires.

### The step from individual terms to their sum

The [argument for the corollary](https://github.com/openai/math/blob/main/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex#L261-L288) assigns each term a separate block of addresses. The quantity before taking logarithms adds across these blocks. With largest value $M$ and $m$ terms, the sum is at most $mM$. Sending the blocks to common output addresses uses local linear maps, so this step cannot raise the cost.

Taking logs gives $\log_2(mM)=\log_2 M+\log_2 m$. The cost includes a fixed scale factor determined by the placement. Thus the extra cost per copy from summing is at most this factor times $\log_2(m_n)/n$, which tends to zero by hypothesis.

A harder step remains. Why must the entire sum still pay roughly $3/2$ per copy under both errors? The [proof outline](https://github.com/openai/math/blob/main/preprints/Arithmetic-tensor-geometry-December-11-2026/build/main.tex#L365-L379) places many copies on a grid, multiplies and sums along internal wires, then recovers shared labels from the boundary. Picture a square of side $k$ with $k^2$ cells and $4k$ outside unit edges. The ratio $4/k$ tends to zero. This count explains the distinction between interior and boundary. Controlling both errors and recovering labels requires the paper’s comparison theorem.

## Exercise · Find the missing hypothesis

Keep $b_n=2$. If every 1 carries a residual of $-1/4$ and every other entry is exact, does the relative error still vanish? What if we change just one 1 but keep $q_n=3$ forever?

<details><summary>Check the two ratios separately</summary>

In the first case the residual has size $\sqrt{2^n}/4$, so dividing by the size of the target always gives $1/4$. In the second case the relative error vanishes, but $b_n/q_n=2/3$. Each example misses one hypothesis. The corollary leaves these cases open. A missing hypothesis does not establish that a cheaper construction exists.

</details>

## 5. What if we change a rule?

Replace `code % 32` by `min(code, 31)` to clip values to the maximum. The readout is $31/4=7.75$, a change of $7.75-9.25=-1.5$. Dividing gives $-1.5/8=-0.1875$, which fails the integer test. Before applying the bound to a new problem, write the permitted errors as an equation and check every term.
