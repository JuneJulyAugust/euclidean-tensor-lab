A table contains 9.25 where we wanted 1. The difference is 8.25. If a memory keeps only the remainder after division by 8, it returns 1.25, just 0.25 above the target. One question in arithmetic tensor geometry is how much of the geometric cost of sharing information survives when both kinds of error are allowed.

## 1. Read a number from five bits

Try storing 9.21 in five bits. Use an unsigned register with two fractional bits. We read an integer code by dividing it by 4, so neighboring grid points are $1/4$ apart. There are $2^5=32$ codes, numbered 0 through 31. The largest representable value is $31/4=7.75$.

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
Y=Z+G+L,\qquad 1=9.25-8-0.25.
$$

Allow $b$ fractional bits and $q$ integer bits. Each entry of $Z$ is an integer multiple of $2^{-b}$. One wrap spans $2^{b+q}$ grid steps, so each entry of $G$ is a multiple of $2^{b+q}2^{-b}=2^q$. The paper allows any such correction, however large. The residuals follow a different accounting rule.

$$
\varepsilon=\frac{\lVert L\rVert_F}{\lVert Y\rVert_F},\qquad
\lVert L\rVert_F=\sqrt{\sum_s L_s^2}.
$$

Here $s$ runs over all entries. Square the residuals, add them up, take the square root and divide by the size of the target computed in the same way. Squaring keeps errors of opposite signs from canceling.

## 3. Does the cost of copying a bit disappear?

Put a bit at each vertex of an equilateral triangle of side 1. Require all three bits to agree. In the target table only entries $000$ and $111$ are 1. All others are 0. Sharing this bit among the three vertices costs half the perimeter, or $3/2$.

Repeat the construction independently $n$ times, written $Y^{\otimes n}$. Each vertex now has an $n$-bit string. The table contains a 1 whenever all three strings agree, giving exactly $2^n$ ones. Its size under our rule is $\sqrt{2^n}$.

Change just one of these ones. Take $b_n=2$, $q_n=n+2$ and replace that entry with the grid value $1+2^{q_n}+1/4$. After subtracting $2^{q_n}$, the residual stays at $-1/4$. Predict what happens to the relative error. We can check without allocating the table.

```python
from math import sqrt

for n in (1, 4, 8, 16, 32):
    q = n + 2
    relative_error = 0.25 / sqrt(2**n)
    print(n, 2**q, round(2 / q, 5), relative_error)
```

The first two columns give the copy count and the magnitude of the modular correction. The last two give $b_n/q_n$ and the relative error. At $n=16$ the correction has reached 262,144 while the relative error is only $0.0009765625$. The discrepancy at one entry stayed fixed. The denominator grew.

## 4. What the paper establishes

[Theorem 1.1 and Corollary 1.2 in OpenAI's Arithmetic tensor geometry](https://mathcommunity.github.io/oai-math-revised/papers/Arithmetic-tensor-geometry-December-11-2026/paper.pdf#page=3) concern shared labels at a fixed set of points in a plane. Here is the equilateral triangle case. Write

$$
Y^{\otimes n}=Z_n+G_n+L_n.
$$

Keep the grid and divisibility conditions above. Require both $b_n/q_n$ and the relative error to tend to zero. We must also specify how to construct $Z_n$. For each term, place independent wires between pairs of points, then let each point apply a linear map to its own data. Add the resulting terms. If there are $m_n$ terms, require $\log_2(m_n)/n$ to tend to zero. For example, $n^2$ terms qualify, while $2^n$ do not.

Each wire costs its length times the base-two logarithm of the number of possible labels. Add the wire costs within each term, then call the largest of these sums $C_n$. The corollary gives

$$
C_n\geq \frac{3n}{2}-o(n).
$$

Here $o(n)$ is a quantity that tends to zero after division by $n$. Suppose we could keep every term at 1.4 per copy. That would save 0.1 per copy. Over $n$ copies the saving would reach $0.1n$. Dividing $0.1n$ by $n$ leaves 0.1, so the bound rules out this sustained saving. The code checks the error conditions. The cost bound comes from the proof in the paper. The [formalization notes](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) place the general tensor bounds outside the Lean comparison targets for this family.

## Exercise · Find the missing hypothesis

Keep $b_n=2$. If every 1 carries a residual of $-1/4$ and every other entry is exact, does the relative error still vanish? What if we change just one 1 but keep $q_n=3$ forever?

<details><summary>Check the two ratios separately</summary>

In the first case the residual has size $\sqrt{2^n}/4$, so dividing by the size of the target always gives $1/4$. In the second case the relative error vanishes, but $b_n/q_n=2/3$. Each example misses one hypothesis. The corollary leaves these cases open. A missing hypothesis does not establish that a cheaper construction exists.

</details>

## 5. Check how the model stores its numbers

Replace `code % 32` with `min(code, 31)` in the first program to clip excess values at the upper limit. Now the stored value is 7.75. The change is $-1.5$, which fails the multiple-of-eight condition. Floating-point spacing also varies with magnitude. To explain the floating-point ties in Chapter 5, check where the computation actually rounds. A bit count alone cannot justify this wraparound model.
