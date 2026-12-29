Add $1+1/8+1/27+1/64+\cdots$. After 15 terms a calculator shows approximately $1.199978$. Could the infinite sum be exactly $1.2$? You can settle this question with just one more term.

## 1. Reject a formula with exact arithmetic

Choose an integer $s\ge2$. Raise each positive integer to the power $s$, take its reciprocal and add up the results. Call this sum $\zeta(s)$. The symbol is the Greek letter zeta. We are evaluating the function at $s=3$. Questions about the locations of its zeros concern other inputs.

$$
S_N=\sum_{n=1}^N\frac{1}{n^3},\qquad \zeta(3)=\lim_{N\to\infty}S_N.
$$

The code keeps every term as a fraction. Only the printed decimal is rounded.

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

Term 16 takes the sum to about $1.200222$. The exact comparison is true. All later terms are positive, so the proposed equality is impossible. This proves a statement about an infinite sum with finite work. It excludes just one candidate.

## 2. Why ask about π?

Euler's formula gives $\zeta(2)=\pi^2/6$. Consequently the polynomial $6y-x^2$ vanishes at $(\pi,\zeta(2))$. More generally, each positive even zeta value is a rational multiple of the corresponding power of $\pi$.

The [odd-zeta manuscript](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L98-L114) proves a different statement for

$$
\pi,\quad\zeta(3),\quad\zeta(5),\quad\zeta(7),\quad\ldots
$$

These numbers are **jointly algebraically independent over the algebraic numbers**. Pick any finite set of distinct entries. No nonzero polynomial in those entries with algebraic coefficients evaluates to zero. An algebraic coefficient is itself a root of a nonzero polynomial with integer coefficients, such as $\sqrt2$ or $3/5$.

For example, $\zeta(3)$ cannot equal $c\pi^3$ for any algebraic $c$. The statement permits relations involving other kinds of functions or additional constants. It gives no numerical error threshold for an approximate formula.

## 3. Why the code squares a sum

Imagine putting the product of term $m$ and term $n$ in cell $(m,n)$ of a square. The cells with $m=n$ contribute reciprocal sixth powers. The two triangles on either side have identical totals. Just before the loop adds term $n$, `total` contains exactly the terms with $m<n$. The update to `triangle` adds one column of the upper triangle.

Taking the limit gives a [multiple zeta value identity](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L115-L151).

$$
\zeta(3)^2=2\zeta(3,3)+\zeta(6),\qquad
\zeta(3,3)=\sum_{1\le m<n}\frac{1}{m^3 n^3}.
$$

There is no contradiction. The nested sum $\zeta(3,3)$ lies outside the list in Section 2. Separating the orderings of indices converts products into sums, turning a polynomial question into a linear one.

## 4. Where tensor geometry enters

The [proof outline](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L226-L264) represents these nested sums as repeated integrals along a common path. The integration rules vary while the path stays fixed. At a fixed bound on the total exponent, the authors compare a whole family of such integrals at once.

A key question is whether an equation could hold accidentally at the particular numerical values produced by integration. An arithmetic estimate on periods, obtained through [the companion work on tensor relations](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026), propagates an equation to a whole family of transformed points. Identifying that family is a further step in the proof.

**Proof status, 29 December 2026.** [OpenAI's catalogue](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) reports Lean proofs of joint independence and a basis theorem for multiple zeta values. The [precise formal target](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/HoffmanBasis.lean#L47-L62) includes $\pi$ and every positive odd argument starting at three. Running the finite sum checks the elementary decomposition only.

## Exercise · Avoid counting the same feature twice

A regression model has features $S_N^2$, the upper triangle total and the diagonal total. Can it learn a unique coefficient for each? Find two weight vectors with identical predictions for all $N$.

<details><summary>Use the identity before taking the limit</summary>

In that feature order, $(1,0,0)$ and $(0,2,1)$ make identical predictions. Their difference can be added to any learned coefficient vector without changing the output. A fitting algorithm may choose one solution through regularization, but no amount of data satisfying this identity can distinguish those coefficients.

</details>
