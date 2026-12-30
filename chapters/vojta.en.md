On the number line $1/2=500/1000$ and $499/1000$ differ by just $1/1000$. In lowest terms their denominators are 2 and 1000, a factor of 500 apart.

That distinction motivates **height**, a measure of the size of the integers needed to describe a point exactly. Vojta’s conjecture connects it to a different question. When do the numerator and denominator leave the same remainder on division by a prime?

## 1. Three marks on a line

Write a fraction $0<x<1$ in lowest terms as $x=a/c$. Its logarithmic height is $h(x)=\log\max(a,c)=\log c$. Throughout this chapter the logarithm is natural. Thus $h(1/2)\approx0.69$ and $h(499/1000)\approx6.91$.

Mark $0$, $1$ and one extra point called $\infty$. To include that last point, write $x$ as a pair $[a:c]$ and treat proportional pairs as equal. Thus $[3:128]=[6:256]$, and $[1:0]$ names the point at infinity. This enlarged number line is the **projective line**.

Start with $x=3/128$. The entries of $[3:128]$ have no common factor above 1. Double both and then take remainders modulo 2. You would get the meaningless $[0:0]$. The two pairs describe the same point, but reducing to lowest terms matters before taking remainders.

To test a prime $p$, start with the reduced pair. Replace both entries by their remainders modulo $p$. They cannot both vanish. Here is the complete list of primes that send $[3:128]$ to a mark.

| $p$ | Pair | Mark | Why |
| --- | --- | --- | --- |
| $3$ | $[0:2]$ | $0$ | $a$ gives 0. |
| $5$ | $[3:3]$ | $1$ | Both give 3. |
| $2$ | $[1:0]$ | $\infty$ | $c$ gives 0. |

Work through the middle row. Since $128=25\times5+3$ and $3=0\times5+3$, we get $[3:3]$. Equal nonzero entries represent 1. How do we know the list is complete?

- Reaching 0 requires a prime dividing 3. Only 3 works.
- Reaching 1 requires a prime dividing $128-3=125=5\times5\times5$. Only 5 works.
- Reaching $\infty$ requires a prime dividing $128=2^7$. Only 2 works.

Each time a point reaches a mark, we say it makes **contact** there. Since $128-3=125=5^3$, the entries even agree modulo $125$. The **truncated count** credits that contact only once, with weight $\log 5$. The total is $N(x)=\log 3+\log 5+\log 2=\log 30$.

## 2. Recover the abc inequality

Let $b=c-a$. The three tests above detect precisely the prime divisors of $a,b,c$. Counting each once gives $N(x)=\log\mathrm{rad}(abc)$, where the radical is the product of the distinct prime divisors. On this line the [Vojta manuscript](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L302-L333) gives the following inequality after absorbing finitely many exceptional points into a constant $C$.

$$
(1-\delta)h(x)\le N(x)+C,\qquad 0<\delta<1.
$$

Think of $C$ as the unknown. The left side measures the height we need to control. The right counts each relevant prime once and allows a fixed amount $C$ of slack. Set $\delta=1/6$ and $R=\mathrm{rad}(abc)$. Substitute the logarithms for the height and count, then remove the factor on the left.

$$
\begin{aligned}
(1-1/6)\log c&\le\log R+C,\cr
(5/6)\log c&\le\log R+C,\cr
\log c&\le (6/5)\log R+6C/5.
\end{aligned}
$$

The last step multiplies both sides by positive $6/5$. Since $e^t$ increases with $t$, exponentiating preserves the inequality. The left side becomes $e^{\log c}=c$. On the right, addition in the exponent gives two factors, one of which is $e^{(6/5)\log R}=(e^{\log R})^{6/5}=R^{6/5}$. Thus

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

Why does the program give a lower bound on the constant? Subtract $N(x)$ from both sides to obtain $C\ge(5/6)h(x)-N(x)$. Substituting the point in our table gives

$$
\begin{aligned}
h(x)&=\ln128\approx4.85203,\cr
N(x)&=\ln30\approx3.40120,\cr
(5/6)h(x)-N(x)&\approx4.04336-3.40120\cr
&=0.64216.
\end{aligned}
$$

This point forces the constant to be at least this large. To absorb finitely many exceptions take the maximum of the original constant and the individual gaps.

Other exponents work too. Given $\varepsilon>0$, take $\delta=\varepsilon/(1+\varepsilon)$. Then $1-\delta=1/(1+\varepsilon)$. Multiplying both sides by $1+\varepsilon$ gives the desired exponent. This algebra works for every positive $\varepsilon$. The difficult part is establishing a single suitable $C$ in the first place.

## Exercise · Move a point without changing the count

Replace $3/128$ by $125/128$. Predict which primes move to another mark. Will the printed gap change?

<details><summary>Follow the two numerators</summary>

Replacing $x$ by $1-x$ exchanges the numerator and its difference from the denominator. Now 5 reaches zero and 3 reaches one. The prime 2 still reaches infinity. The program takes a union before forming the product, so the count and the gap stay fixed. The count has lost the assignment of primes to marks.

</details>

## 3. What changes in higher dimensions?

A single equation in several variables can describe a curve or a surface. Additional equations can cut out a boundary on it. Over the rationals a point is a solution with rational coordinates. Over a **number field**, obtained by adjoining finitely many algebraic numbers to the rationals, more coordinates become possible.

Two terms are easier to picture in the plane. The coordinate axes meeting at the origin give a simple model of how boundary pieces can cross. A **closed exceptional set** is a special part cut out by additional polynomial equations. Even one exceptional line can change the answer to a finiteness question, as the next example shows.

[Theorem A](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L239-L272) uses smooth, proper, integral varieties over a number field, with a boundary that locally looks like coordinate hyperplanes meeting. It fixes a bound on the degree of the field needed for a point. Away from a proper closed exceptional set, it controls a height determined by the geometry and the boundary. The right side counts contact at each allowed prime once, adds a field-complexity term called the logarithmic root discriminant with coefficient one, and allows a small multiple of a reference height plus a constant.

In the [tensor step](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L1982-L1992), auxiliary data form a tensor. If the proposed bound fails, comparisons at many primes force a small increase in geometric cost when a target block is added. A [test for the position of that block](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L2107-L2117) forces an incompatible increase by sharing its position among several sites. The little program computes the inputs to the line inequality. It does not implement this proof.

## 4. Strong Bombieri–Lang and a line full of exceptions

Consider the surface in projective three-dimensional space given by

$$
X^5+Y^5=Z^5+W^5.
$$

Set $X=Z$ and $Y=W$. The two sides now agree term by term. These two conditions cut out a line on the surface. Fix $Y=W=1$ and let $X=Z=t$ range over the rationals to obtain $[t:1:t:1]$. For $t=2$ both sides equal $2^5+1^5=33$. The second coordinate is fixed at 1, so no rescaling can identify points for different $t$. The line alone gives infinitely many rational points.

Here is the geometric fact we need. This surface is smooth because its four partial derivatives can all vanish only at the all-zero tuple, which gives no projective point. For a smooth surface in projective three-space, [degree greater than four puts it in the class called general type](https://arxiv.org/pdf/1209.5616#page=22). The line itself falls outside that class.

[Strong Bombieri–Lang, Theorem C](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L403-L430) allows precisely this kind of exception. For a geometrically integral projective variety of general type, the union of its positive-dimensional subvarieties that fail to be of general type is a proper closed subset. Outside that geometric subset, only finitely many points remain over each fixed finitely generated field of characteristic zero, including the rationals. Our line lies in that subset. We have not identified the entire subset.

**Scope.** [OpenAI's family 383](https://github.com/openai/math/blob/main/lean/docs/383.md#scope) reports Lean formalizations of the bounded-degree truncated inequality and strong Bombieri–Lang. For specified finite input data one can compute an exceptional set and constant for the inequality. The proof does not supply an algorithm listing the canonical geometric exceptions or all the remaining rational points.

[Andrew Sutherland’s verification log](https://math.mit.edu/~drew/vojta/) reports successful checks of the encoded statements at a particular revision. The calculation on the line, the program’s three fractions and the checks on the formal proof each cover a different range of claims.

### How a height bound gives finiteness

Return to reduced fractions $0<a/c<1$. Suppose each height is at most $\ln4$. Then $\ln c\le\ln4$, so the denominator can only be 1, 2, 3 or 4.

| $c$ | Possible $a$ | New fractions |
|---|---|---|
| 1 | None | None |
| 2 | 1 | $1/2$ |
| 3 | 1, 2 | $1/3,2/3$ |
| 4 | 1, 2, 3 | $1/4,3/4$ |

Denominator 4 loses $2/4$ because $2/4=1/2$ already appeared. There are $0+1+2+2=5$ points. For any finite bound $H$, the denominator is at most $e^H$ and each denominator gives finitely many numerators. The count stays finite.

[For number fields the manuscript](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L395-L416) uses Northcott’s finiteness theorem at this step. Both height and algebraic degree must be bounded. A deeper problem is finding a common geometric exceptional set and proving the required height bound away from it. Counting fractions illustrates the final deduction.

<details><summary>Self-check · Swap the two right-hand coordinates. Where do the two lines meet?</summary>

The second line contains $[t:1:1:t]$. Equality with $[u:1:u:1]$ from the first requires proportional coordinates. Both second coordinates are 1, so the ratio must be 1. The third and fourth coordinates then force $u=1$ and $t=1$. They meet at $[1:1:1:1]$. Each line supplies infinitely many solutions. Check also the points with second coordinate zero. On the first line we get $[1:0:1:0]$ and on the second $[1:0:0:1]$. They differ, so no other intersection was missed.

</details>
