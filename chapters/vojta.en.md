Plot $1/2$ and $499/1000$ on a number line. Zoom out and the dots almost coincide. As reduced fractions, however, one needs a denominator 500 times as large as the other. **Height** measures how large the integers in an exact description have to be. Vojta's conjecture relates this size to what we can see after taking remainders.

## 1. Three marks on a line

Write a fraction $0<x<1$ in lowest terms as $x=a/c$. Its logarithmic height is $h(x)=\log\max(a,c)=\log c$. Throughout this chapter the logarithm is natural. Thus $h(1/2)\approx0.69$ and $h(499/1000)\approx6.91$.

Mark $0$, $1$ and one extra point called $\infty$. To include that last point, write $x$ as a pair $[a:c]$ and treat proportional pairs as equal. Thus $[3:128]=[6:256]$, and $[1:0]$ names the point at infinity. This enlarged number line is the **projective line**.

To test a prime $p$, start with the reduced pair. Replace both entries by their remainders modulo $p$. They cannot both vanish. Here is the complete list of primes that send $[3:128]$ to a mark.

| Prime | Pair of remainders | Mark reached | Reason |
| --- | --- | --- | --- |
| $3$ | $[0:2]$ | $0$ | The numerator vanishes. |
| $5$ | $[3:3]$ | $1$ | The two entries agree. |
| $2$ | $[1:0]$ | $\infty$ | The denominator vanishes. |

Each time a point reaches a mark, we say it makes **contact** there. Since $128-3=125=5^3$, the entries even agree modulo $125$. The **truncated count** credits that contact only once, with weight $\log 5$. The total is $N(x)=\log 3+\log 5+\log 2=\log 30$.

## 2. Recover the abc inequality

Let $b=c-a$. The three tests above detect precisely the prime divisors of $a,b,c$. Counting each once gives $N(x)=\log\mathrm{rad}(abc)$, where the radical is the product of the distinct prime divisors. On this line the [Vojta manuscript](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L302-L333) gives the following inequality after absorbing finitely many exceptional points into a constant $C$.

$$
(1-\delta)h(x)\le N(x)+C,\qquad 0<\delta<1.
$$

Take $\delta=1/6$. Multiply by $6/5$ and exponentiate both sides. Because $h(x)=\log c$, the result is

$$
c\le e^{6C/5}\,\mathrm{rad}(abc)^{6/5}.
$$

This is abc with exponent $1+1/5$. The program prints how much of the constant each test point demands. A positive gap gives a lower bound on $C$.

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

For $3/128$ the gap is about $0.6422$. At $1/128$ the height stays fixed, but $128-1=127$ is prime. The truncated count increases to $\log 254$, so the gap drops to about $-1.4940$.

## Exercise · Move a point without changing the count

Replace $3/128$ by $125/128$. Predict which primes move to another mark. Will the printed gap change?

<details><summary>Follow the two numerators</summary>

Replacing $x$ by $1-x$ exchanges the numerator and its difference from the denominator. Now 5 reaches zero and 3 reaches one. The prime 2 still reaches infinity. The program takes a union before forming the product, so the count and the gap stay fixed. The count has lost the assignment of primes to marks.

</details>

## 3. What changes in higher dimensions?

A single equation in several variables can describe a curve or a surface. Additional equations can cut out a boundary on it. Over the rationals a point is a solution with rational coordinates. Over a **number field**, obtained by adjoining finitely many algebraic numbers to the rationals, more coordinates become possible.

[Theorem A](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L239-L272) uses smooth, proper, integral varieties over a number field, with a boundary that locally looks like coordinate hyperplanes meeting. It fixes a bound on the degree of the field needed for a point. Away from a proper closed exceptional set, it controls a height determined by the geometry and the boundary. The right side counts contact at each allowed prime once, adds a field-complexity term called the logarithmic root discriminant with coefficient one, and allows a small multiple of a reference height plus a constant.

In the [tensor step](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L1982-L1992), auxiliary data form a tensor. If the proposed bound fails, comparisons at many primes force a small increase in geometric cost when a target block is added. A [test for the position of that block](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L2107-L2117) forces an incompatible increase by sharing its position among several sites. The little program computes the inputs to the line inequality. It does not implement this proof.

## 4. Strong Bombieri–Lang and a line full of exceptions

Consider the surface in projective three-dimensional space given by

$$
X^5+Y^5=Z^5+W^5.
$$

For every rational number $t$, the point $[t:1:t:1]$ works. These points form part of a line on the surface. If a theorem predicted only finitely many rational points on the whole surface, this one line would refute it.

Here is the geometric fact we need. This surface is smooth because its four partial derivatives can all vanish only at the all-zero tuple, which gives no projective point. For a smooth surface in projective three-space, [degree greater than four puts it in the class called general type](https://arxiv.org/pdf/1209.5616#page=22). The line itself falls outside that class.

[Strong Bombieri–Lang, Theorem C](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L403-L430) allows precisely this kind of exception. For a geometrically integral projective variety of general type, the union of its positive-dimensional subvarieties that fail to be of general type is a proper closed subset. Outside that geometric subset, only finitely many points remain over each fixed finitely generated field of characteristic zero, including the rationals. Our line lies in that subset. We have not identified the entire subset.

**Scope.** [OpenAI's family 383](https://github.com/openai/math/blob/main/lean/docs/383.md#scope) reports Lean formalizations of the bounded-degree truncated inequality and strong Bombieri–Lang. For specified finite input data one can compute an exceptional set and constant for the inequality. The proof does not supply an algorithm listing the canonical geometric exceptions or all the remaining rational points.

## Exercise · Test the exception, then test the model

Find another line by changing the order of the coordinates on one side of the fifth-power equation. Why might a random train/test split miss a similar distinction in a learning experiment?

<details><summary>Check the line and the comparison</summary>

The points $[t:1:1:t]$ all satisfy the equation. An infinite family of examples can come from one simple rule. A model tested on more points from that line might only have learned to copy coordinates. To test that hypothesis, keep the coordinate range fixed, hold out one entire line and report its errors separately. The lines meet at $t=1$, so omit that overlap. This is a design suggestion for a dataset. The finiteness theorem places no bound on a model's test error.

</details>
