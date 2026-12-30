Counting primes up to 10 gives four answers, 2, 3, 5 and 7. Another way to count gives a score of 7.832. What does that number measure? Start by asking why 8 earns points and 6 earns none. The Riemann hypothesis connects the error in this score to a vertical line in the complex plane.

## 1. Count primes together with prime powers

A prime is an integer greater than 1 with just two positive divisors, 1 and itself. Try a different count. Give a prime $p$ a score of $\ln p$. Its square, cube and each higher power get that same score. The natural logarithm $\ln p$ asks which power of $e\approx2.71828$ equals $p$.

Since $8=2^3$ uses the same prime three times, it earns $\ln 2$ points. The product $6=2\times3$ mixes two primes and earns zero. Count each prime itself as its first power.

| Prime | Powers up to 10 | Score |
|---|---|---|
| 2 | $2,4,8$ | $3\ln2$ |
| 3 | $3,9$ | $2\ln3$ |
| 5 | $5$ | $\ln5$ |
| 7 | $7$ | $\ln7$ |

Let $\psi(x)$ be the total up to $x$. Why use logarithms? The rule $\ln a+\ln b=\ln(ab)$ lets us combine the scores. Raise $e$ to each side and both give $ab$. Thus

$$
\begin{aligned}
\psi(10)&=\ln(2^3\cdot3^2\cdot5\cdot7)\cr
&=\ln(8\cdot9\cdot35)\cr
&=\ln2520\approx7.832.
\end{aligned}
$$

The **least common multiple** of 1 through 10 is the smallest positive integer divisible by every one of them. Divisibility by 8 requires three factors of 2. Divisibility by 9 requires two factors of 3. We also need a 5 and a 7. These already cover all the other numbers. For instance, 6 needs just one 2 and one 3. This explains why multiplying the highest powers in the table gives exactly 2520.

```python
from math import lcm, log

multiple = 1
for n in range(1, 101):
    previous = multiple
    multiple = lcm(previous, n)
    factor = multiple // previous
    if n <= 10 or n == 100:
        print(n, factor, round(log(multiple), 3))
assert multiple == lcm(*range(1, 101))
```

The columns give the cutoff, the factor by which the least common multiple grew and the total score. At 6 the previous multiple 60 is divisible by 6, so the factor is 1. At 8 the previous multiple 420 contains only two factors of 2. It needs one more, giving 840 and increasing the score by $\ln2$.

## 2. How an infinite sum encodes primes

Our first count took the highest power of each prime below a fixed cutoff. Can we put **all** powers of **all** primes into a single formula? Adding the powers directly would make the total grow without bound. Try taking reciprocal squares. The first series uses powers of 2 and the second uses powers of 3.

$$
\begin{aligned}
A&=1+1/4+1/16+\cdots,\cr
B&=1+1/9+1/81+\cdots.
\end{aligned}
$$

Pick $1/16$ from $A$ and $1/9$ from $B$. Their product $1/144=1/12^2$ corresponds to $12=2^2\cdot3$. No other choice gives this 12 because prime factorization is unique. To see 5, multiply by another series $1+1/25+1/625+\cdots$.

Include a series for each prime. Every reciprocal square appears once. Replace 2 by a variable $s$ to get the [Riemann zeta function and Euler product](https://dlmf.nist.gov/25.2#iv). Start with real $s>1$ so the sum converges.

$$
\begin{aligned}
\zeta(s)&=\sum_{n=1}^{\infty}\frac1{n^s}\cr
&=\prod_{p\ \mathrm{prime}}\frac1{1-p^{-s}}.
\end{aligned}
$$

The symbol $\prod$ means multiply the factors. Why does each series become a fraction? Put $r=1/p^s$ and $S=1+r+r^2+\cdots$. Then $rS=r+r^2+\cdots$. Subtraction gives $(1-r)S=1$, hence $S=1/(1-r)$. Since $0<r<1$, the powers at the end tend to zero.

## 3. Locate the vertical line

Write the input as $s=a+bi$ where $i^2=-1$. Plot it with horizontal coordinate $a$ and vertical coordinate $b$. We call $a$ the real part, written $\mathrm{Re}(s)$. The series still works for $a>1$. The points we want lie to the left of that region.

A smaller example illustrates **analytic continuation**. At $r=2$ the sum $1+r+r^2+\cdots$ grows without bound. Yet the fraction above has value $1/(1-2)=-1$ there. It extends the function we obtained from the series. Adding positive terms directly would never produce this value.

The zeta function also has a [unique analytic continuation](https://dlmf.nist.gov/25.2#i) away from its pole at $s=1$. We use this result from complex analysis. A **zero** is an input where the continued value is zero. The negative even integers $-2,-4,\ldots$ are called trivial zeros. All other zeros lie in $0<a<1$.

**The classical Riemann hypothesis** says each of these other zeros has $a=1/2$. For example, $0.6+10i$ lies inside the strip but to the right of the line. The hypothesis rules it out as a zero. We chose 10 only to illustrate the coordinates.

Why extend the function? Even at the real point $s=1/2$ on the line, term $n$ of the original series is $1/\sqrt n$. Each of the first $N$ terms is at least $1/\sqrt N$, so their sum is at least $\sqrt N$ and grows without bound. A question about zeros here needs the continued function.


## 4. How the real part affects the counting error

Return to $\psi(10)$. Using 10 as an estimate gives an error of about $7.832-10=-2.168$. What about general $x$? An [explicit formula from analytic number theory](https://dlmf.nist.gov/25.16#i) connects the error to zeros. For a zero $\rho=a+bi$, look at its term $-x^\rho/\rho$.

Compute the length of the numerator. Here $x>0$ and $e^{it}=\cos t+i\sin t$ is a point of length 1 on the unit circle.

$$
\begin{aligned}
x^\rho&=e^{(a+bi)\ln x}\cr
&=x^a e^{i b\ln x},\cr
|x^\rho|&=x^a\cdot1=x^a.
\end{aligned}
$$

Take $x=10{,}000=10^4$. At $a=1/2$ the numerator has length $10^{4/2}=100$. At $a=3/4$ it would have length $10^{4\cdot3/4}=1000$. This explains the importance of the horizontal coordinate. Computing the error also requires division by the length of each zero, summing terms in a prescribed order and accounting for remaining terms. Contributions can cancel.

A [precise equivalent statement](https://dlmf.nist.gov/25.16.E4) says that for every fixed $\varepsilon>0$ there is a constant $C$ such that for all sufficiently large $x$,

$$
|\psi(x)-x|\le C x^{1/2+\varepsilon}.
$$

Choose $\varepsilon$ first, then $C$. For example, at $\varepsilon=0.01$ the same $C$ must work for every $x$ beyond some threshold. Testing up to 100 cannot decide this.

To read the bound, suppose for illustration that $C=2$, $\varepsilon=0.01$ and $x=10{,}000$ is in range. The allowed error is $2\times10^{2.04}\approx219.3$ points. The statement supplies neither this particular constant nor a promise that this example is in range.

## 5. Why the two bounds in the contradiction collide

Follow the [manuscript’s argument for the classical case](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L598-L648). We mark three substantial imported results. We can check the logical deductions from them here.

**Step 1. Suppose there is a nontrivial zero off the line.** By [symmetry of the zeros](https://dlmf.nist.gov/25.10#i), a zero with coordinate $a$ has a partner with coordinate $1-a$. If we found $a=0.4$, the other side would have $1-0.4=0.6$. We may therefore start with a zero to the right.

**Step 2. Import a prime estimate.** Change the score. Give each prime $p$ in the intervals weight $(p-1)\ln p/p^2$. For example 3 contributes $2\ln3/9$. The manuscript smooths the contributions of the zeros and selects intervals with a score exceeding the expected main term. Crucially, the excess persists as we rescale all the intervals over a range. Different parts of the same tensor will need different scale factors.

**Step 3. Import an arithmetic upper bound.** Store combinations of values in a multidimensional table called a tensor. Add indices for auxiliary remainders and exact values of some outputs. Take the increase in geometric cost, subtract an allowance for the remainders and divide by the number of outputs. Call the result $E$. An increase of 15, allowance of 9 and three outputs give $E=(15-9)/3=2$. These numbers are illustrative.

The [upper bound](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L920-L963) says that under the excess from step 2, every family satisfying the manuscript’s size, placement and divisibility tests eventually has $E<1$. We chose 1 for convenience. Any fixed positive number would work.

**Step 4. Import a geometric construction.** Using the placement, lengths and gaps of the intervals, the authors build a family satisfying those same requirements. Give the outputs $A$ extra independent digits. The geometric estimate gives $E\ge cA-r(A)$, with constant $c>0$ and $r(A)/A$ tending to 0. Here $A$ grows without bound with the scale.

**Step 5. Combine the bounds by hand.** Since $r(A)/A$ tends to 0, eventually it is below $c/2$. Multiply by the positive $A$ to get $r(A)<cA/2$. Thus

$$
E\ge cA-r(A)>cA-cA/2=cA/2.
$$

For $A>2/c$ the right side exceeds 1. The “every family” of step 3 includes the family from step 4. The **same excess** would have to be both below 1 and above 1. The assumption leading to the contradiction was a zero off the line.

Back to 8 and 6. We can now compute the score one integer at a time. The link from score error to zeros uses the equivalence cited in section 4. The contradiction also depends on the prime estimate, arithmetic bound and geometric construction in the manuscript. Comparing the bounds establishes the last step of that argument.

## 6. Verification scope and exercise

[Family 384](https://github.com/openai/math/blob/main/lean/docs/384.md#scope) lists a Lean proof of the classical Riemann hypothesis. Lean checks proof steps against formal definitions. [Andrew Sutherland’s verification log](https://math.mit.edu/~drew/erh/) reports that all 16 checks passed in the December 24, 2026 rerun on commit `0a7d702ba75d`. The checks concern the encoded statements. This page explains the manuscript’s reasoning and does not rerun those checks.

<details><summary>Predict the score changes at 11 and 12. Why is checking symmetry alone insufficient?</summary>

The new prime 11 adds $\ln11$. Since $12=2^2\cdot3$ and both powers have appeared, 12 adds zero. Two points with coordinates 0.4 and 0.6 at the same height are symmetric about the center line while neither lies on it. The contradiction has to rule out precisely that possibility.

</details>
