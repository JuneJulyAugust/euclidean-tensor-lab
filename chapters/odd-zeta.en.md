Add $1+1/8+1/27+1/64+\cdots$. After 15 terms a calculator shows approximately $1.199978$. Could the infinite sum be exactly $1.2$? You can settle this question with just one more term.

## 1. Reject a formula with exact arithmetic

Choose an integer $s\ge2$. Raise each positive integer to the power $s$, take its reciprocal and add up the results. Call this sum $\zeta(s)$. The symbol is the Greek letter zeta. We are evaluating the function at $s=3$. Questions about the locations of its zeros concern other inputs.

$$
S_N=\sum_{n=1}^N\frac{1}{n^3},\qquad \zeta(3)=\lim_{N\to\infty}S_N.
$$

At $N=2$ the first term is $1/1^3=1$ and the second $1/2^3=1/8$. With the same denominator we get $S_2=8/8+1/8=9/8$. To add $1/27$, use denominator $8\times27=216$, giving $S_3=(243+8)/216=251/216$.

Why is the infinite sum finite? For $n\ge2$ we have $n^3>n(n-1)$. Taking reciprocals reverses the inequality.

$$
\begin{aligned}
1/n^3&<1/(n(n-1))\cr
&=1/(n-1)-1/n.
\end{aligned}
$$

Sum from $n=2$ through $N$. The right side becomes $(1-1/2)+(1/2-1/3)+\cdots+(1/(N-1)-1/N)=1-1/N$. Add the initial 1 and the total stays below 2. An increasing sequence of partial sums bounded above tends to a finite limit.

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

Check $S_2^2$ first. In $(1+1/8)$ times itself, each of two terms on the left meets each of two on the right, making four products.

| Factor | $1$ | $1/8$ |
|---|---|---|
| $1$ | $1$ | $1/8$ |
| $1/8$ | $1/8$ | $1/64$ |

The diagonal contributes $1+1/64=65/64$. Each other cell gives $1/8$. The total $65/64+2/8=(65+16)/64=81/64$ matches $(9/8)^2$. In the program `diagonal` accumulates the diagonal and `triangle` stores just one of the two equal contributions of $1/8$.

Imagine putting the product of term $m$ and term $n$ in cell $(m,n)$ of a square. The cells with $m=n$ contribute reciprocal sixth powers. The two triangles on either side have identical totals. Just before the loop adds term $n$, `total` contains exactly the terms with $m<n$. The update to `triangle` adds one column of the upper triangle.

Taking the limit gives a [multiple zeta value identity](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L115-L151).

$$
\begin{aligned}
\zeta(3)^2&=2\zeta(3,3)+\zeta(6),\cr
\zeta(3,3)&=\sum_{1\le m<n}\frac{1}{m^3 n^3}.
\end{aligned}
$$

There is no contradiction. The nested sum $\zeta(3,3)$ lies outside the list in Section 2. Separating the orderings of indices converts products into sums, turning a polynomial question into a linear one.

## 4. Where tensor geometry enters

The [proof outline](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L226-L264) represents these nested sums as repeated integrals along a common path. The integration rules vary while the path stays fixed. At a fixed bound on the total exponent, the authors compare a whole family of such integrals at once.

We can check why three integrations produce reciprocal cubes. Use one calculus rule for powers. For positive integer $n$, the area under $t^{n-1}$ from 0 to $x$ equals $x^n/n$. The integral sign $\int$ denotes this area. For $n=2$ the height is $t$, making a triangle with base and height $x$ and area $x^2/2$.

For $0\le t<1$, expand $1/(1-t)=1+t+t^2+\cdots$. Follow the single term $t^{n-1}$. After each integration, divide the resulting function by its variable before integrating again.

$$
\begin{aligned}
\int_0^x t^{n-1}\,dt &=x^n/n,\cr
\int_0^y \frac{x^n/n}{x}\,dx &=y^n/n^2,\cr
\int_0^1 \frac{y^n/n^2}{y}\,dy &=1/n^3.
\end{aligned}
$$

Each division lowers the power from $n$ back to $n-1$, so integration introduces another factor $1/n$. At $n=2$ the results are $x^2/2$, $y^2/4$ and $1/8$. Adding the contributions gives $\zeta(3)$. Here we use the theorem permitting termwise integration of nonnegative terms.

A key question is whether an equation could hold accidentally at the particular numerical values produced by integration. An arithmetic estimate on periods, obtained through [the companion work on tensor relations](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026), propagates an equation to a whole family of transformed points. Identifying that family is a further step in the proof.

[Why determine the extent of the family?](https://github.com/openai/math/blob/main/preprints/Algebraic-independence-of-odd-zeta-values-December-11-2026/build/main.tex#L246-L281) Consider $P(x,y)=y-x^2$. It vanishes at $(1,1)$ and at every $(t,t^2)$. Infinitely many tests may still cover only a curve. If it had to vanish on the whole plane, $(0,1)$ would give $1-0=1$ and refute the equation. The manuscript propagates numerical relations to points generated by arithmetic transformations, proves that this family is large enough, then uses the algebraic structure of the integrals to exclude extra relations. The plane example illustrates the need for the middle step.

**Proof status, 29 December 2026.** [OpenAI's catalogue](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) reports Lean proofs of joint independence and a basis theorem for multiple zeta values. The [precise formal target](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/HoffmanBasis.lean#L47-L62) includes $\pi$ and every positive odd argument starting at three. Running the finite sum checks the elementary decomposition only.

## Exercise · What if we add a value?

Add $\zeta(2)$ to the list in section 2. Write down a polynomial in two entries that defeats independence. Next try adding $\zeta(3,3)$ instead.

<details><summary>Check with known identities</summary>

For the first use $6\zeta(2)-\pi^2=0$. For the second use section 3, substitute the [known even value](https://dlmf.nist.gov/25.6#i) $\zeta(6)=\pi^6/945$ and multiply by 945. This gives $945\zeta(3)^2-1890\zeta(3,3)-\pi^6=0$. The extra entry permits a relation unavailable in the original list.

</details>
