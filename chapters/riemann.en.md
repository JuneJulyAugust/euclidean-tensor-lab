Two distinct rows of a matrix can become identical when we keep only their remainders. The December 2026 proof of the extended Riemann hypothesis uses a geometric measure of the information lost in comparisons of this kind. The unexpected step is that one can add the effects at many primes and bound the total using a single tensor.

**Verification status on 29 December 2026.** OpenAI's [family 384](https://github.com/openai/math/blob/main/lean/docs/384.md) includes Lean proofs for Dedekind zeta functions of all number fields and for the classical Riemann hypothesis. [Andrew Sutherland at MIT](https://math.mit.edu/~drew/erh/) reports that all 16 checks in the 24 December rerun passed for the formal targets at commit `0a7d702ba75d`. The checks concern the statements encoded in Lean. The [family 382 scope](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) explicitly leaves the general tensor bounds outside its comparison targets. The arguments below are a reading guide to the manuscripts.

## 1. A matrix with a hidden multiple of three

Look at the rows of $U$. No entry is divisible by three. Yet both rows become $(1,1)$ modulo three, since $4=1+3$. Subtract the first row from the second and then the first column from the second.

$$
U=\begin{pmatrix}1&1\cr1&4\end{pmatrix}
\to\begin{pmatrix}1&1\cr0&3\end{pmatrix}
\to\begin{pmatrix}1&0\cr0&3\end{pmatrix}.
$$

Over the rational numbers the rank is two. Modulo three it is one. The determinant, $3$, records a divisibility property invisible to an entry-by-entry search for a common factor.

Put the two indices one unit apart. As in Chapter 2, the geometric price $H$ for this matrix is the logarithm of its rank. We use base two throughout. For a prime $p$, the local size of a nonzero integer $x$ is $|x|_p=p^{-v_p(x)}$, where $v_p(x)$ counts how many times $p$ divides $x$. In particular, $|3|_3=1/3$ and $|9|_3=1/9$.

The reversible integer operations above preserve the local price. Once the matrix is diagonal, the direct-sum rule adds the local sizes before taking the logarithm. For the normalization in [the proof, Section 2.5](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912), this gives

$$
H(U)=1,\qquad B_3(U)=\log_2(1+1/3)\approx 0.415.
$$

The gap is about $0.585$. Changing the lower-right entry from $4$ to $10$ leaves both ranks unchanged. The exposed diagonal entry becomes $9$, so the local price falls and the gap grows.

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

## Exercise · What does rank miss?

Predict the last column for exponent 4. Add it to the loop. Can the gap reach one for a finite exponent?

<details><summary>Check the limiting case</summary>

The last column is $1-\log_2(1+3^{-4})\approx0.982298$. The logarithm stays positive for every finite exponent. The gap approaches one while the rank modulo three remains one throughout. The shortcut `1 / diagonal` works because this particular diagonal entry is a pure power of $p$.

</details>

## 2. One comparison for all primes

For a positive integer, the sum of prime multiplicities weighted by $\log_2 p$ equals its logarithm. For example, $12=2^2\cdot3$ gives $2\log_2 2+\log_2 3=\log_2 12$. The tensor version in the proof is an inequality. With the prescribed common geometric functional $H$ and the best allowed local prices $B_p$, a nonzero integral tensor $U$ satisfies

$$
0\leq\sum_p\big(H(U)-B_p(U)\big)\leq\log_2\lVert U\rVert_F.
$$

The norm on the right is the square root of the sum of squared entries. Each gap is nonnegative. The choice of basis may change from prime to prime, but every term must use the **same tensor and the same geometric price**. That is what makes the comparison useful.

A related [two-error theorem, Corollary 1.2](https://mathcommunity.github.io/oai-math-revised/papers/Arithmetic-tensor-geometry-December-11-2026/paper.pdf#page=3) explains why some costs survive approximation. For $n$ copies of a shared-label target $Y$, write

$$
Y^{\otimes n}=Z_n+G_n+L_n.
$$

The approximation $Z_n$ lies on a grid of spacing $2^{-b_n}$. Every entry of $G_n$ is divisible by $2^{q_n}$ and may be large. The relative norm of $L_n$ tends to zero. If $b_n/q_n\to0$ and $Z_n$ is a sum of $2^{o(n)}$ locally transformed wire products, some product still costs at least $3n/2-o(n)$ for the common bit on a unit equilateral triangle. Here $o(n)$ means a quantity whose ratio to $n$ tends to zero. This example illustrates stability. The zeta proof needs a stronger comparison across primes.

## 3. Where the zeros enter

For $\mathrm{Re}(s)>1$, the Riemann zeta function is $\zeta(s)=\sum_{n\ge1}n^{-s}$. The question concerns its analytic continuation. In the strip $0<\mathrm{Re}(s)<1$, are all zeros on the line $\mathrm{Re}(s)=1/2$? The [extended statement](https://github.com/openai/math/tree/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026) replaces the rationals by any number field and uses its Dedekind zeta function.

Follow the rational case. An [explicit formula relating zeros and prime powers](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L614-L658) turns a hypothetical zero off that line into an excess in a weighted prime count. The authors select intervals where the excess persists across a range of rescalings. An isolated numerical fluctuation would be insufficient.

The proof then [bounds the same quantity twice](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L920-L964). It measures how much extra geometric price per output comes from recording exact values after accounting for auxiliary remainders.

| Argument | Consequence for that extra price |
|---|---|
| The hypothetical prime excess and the arithmetic comparison | Every admissible family has limiting upper bound at most zero. |
| A geometric construction using $A$ extra independent digits | One admissible family gains at least $cA-o(A)$ for a fixed $c>0$. |

As $A$ grows these conclusions conflict. Geometry supplies the second family. The analytic argument supplies the prime excess needed for the first bound. Neither step follows from measuring the triangle alone.

## 4. Another use of the comparison

The [abc manuscript](https://github.com/openai/math/blob/main/preprints/The-abc-conjecture-December-11-2026/build/main.tex#L3205-L3271) also compares geometric and local prices. Here the question is how large $c$ can be when coprime positive integers satisfy $a+b=c$. Write $\mathrm{rad}(abc)$ for the product of the distinct primes dividing $abc$. For $1+8=9$ this is $2\cdot3=6$. [Family 383](https://github.com/openai/math/blob/main/lean/docs/383.md#scope) reports a formalized bound $c\le K_\varepsilon\mathrm{rad}(abc)^{1+\varepsilon}$ for every $\varepsilon>0$, with the constant depending only on $\varepsilon$. This application has its own proof.

## 5. What can a model designer borrow?

The useful question is which distinctions a representation preserves after a specified operation. Fixed-point wraparound can produce an exact multiple of a modulus. Clipping and floating-point rounding have different error rules. A theorem about the first operation cannot certify a model using the other two.

Try one change in Chapter 5. Keep the 4,096 addresses, query $(40,40)$ and scores fixed. Subtract the maximum before storing scores in binary16 instead of after storage. Predict that five tied winners become one. If ties remain, inspect where the first rounding occurs. This tests a numerical mechanism. It makes no claim about language-model accuracy.
