Can you multiply powers of 2 and 3 to get exactly 1? Negative exponents are allowed. The pair $(0,0)$ works. Can you find another pair of integers? Now allow a third base, 6. Suddenly $2^1 3^1 6^{-1}=1$.

## 1. Search with exact fractions

Python turns a negative power of an integer into a floating-point number. Use `Fraction` so the equality test stays exact. Try the search before reading the proof.

```python
from fractions import Fraction
from itertools import product

def relations(bases, limit):
    powers = range(-limit, limit + 1)
    for exponents in product(powers, repeat=len(bases)):
        value = Fraction(1)
        for base, exponent in zip(bases, exponents):
            value *= Fraction(base) ** exponent
        if any(exponents) and value == 1:
            yield exponents

for bases in ((2, 3), (2, 3, 6)):
    print(bases, list(relations(bases, 2)))
```

The first list is empty. The second contains four triples. Searching further could never settle the first question. Instead, move all negative powers to the other side of the equation. Both sides are then positive integers. Unique prime factorization forces equal counts of 2 and of 3 on the two sides. After cancellation only the zero exponents survive.

## 2. Turn multiplication into addition

The natural logarithm $\log x$ is the number $t$ for which $e^t=x$. Taking logs converts our first puzzle into

$$
a\log 2+b\log 3=0.
$$

Rational coefficients would give an integer relation after clearing denominators. Therefore $\log 2$ and $\log 3$ are **linearly independent over the rationals**. Adding $\log 6$ creates a dependence because $\log 6=\log 2+\log 3$.

Now permit products and powers of the unknowns. For instance, could $x=\log 2$ and $y=\log 3$ solve $x^2+3xy-2y=0$? **Algebraic independence** over the rationals rules out every nonzero polynomial with rational coefficients, even one with a million terms. This is substantially stronger. The numbers $1,\sqrt2$ are rationally linearly independent, yet the second solves $y^2-2=0$.

## 3. Why count the inputs as well?

Take $m$ complex numbers $z_1,\ldots,z_m$ that are linearly independent over the rationals. [Schanuel's conjecture](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/build/main.tex#L134-L163) says that among

$$
z_1,\ldots,z_m,\quad e^{z_1},\ldots,e^{z_m}
$$

at least $m$ numbers are algebraically independent over the rationals. In our puzzle the list is $\log 2,\log 3,2,3$. The final two entries satisfy $x-2=0$ and $x-3=0$ respectively. Only the two logarithms can form the required pair.

Another choice is $1,i\pi$, where $i^2=-1$. These inputs are independent because one is real and the other purely imaginary. The list is $1,i\pi,e,-1$. The first and last entries are rational. The remaining pair must be independent. Multiplying by the algebraic constant $i$ does not change algebraic independence, so $e$ and $\pi$ are independent too.

## 4. How tensor geometry enters

Follow the path $u(t)=e^{tz}$ from $1$ to $e^z$. Its rate of change divided by its value is always $z$. Adding those relative changes along the path recovers the input.

$$
\int_0^1\frac{u'(t)}{u(t)}\,dt=z.
$$

The path matters. For $z=2\pi i$ it circles the origin once and returns to 1. For $z=0$ it stays still. The manuscript uses estimates on such path integrals, called periods in this setting, to constrain polynomial relations as the paths vary. [The companion work on periods](https://github.com/openai/math/tree/main/preprints/Monodromy-and-algebraic-relations-among-periods-December-11-2026) brings in arithmetic tensor geometry. The integral calculation explains the entry point into that argument.

**Proof status, 29 December 2026.** [OpenAI's Lean catalogue](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) reports formal proofs of the complex conjecture and independence of $e$ and $\pi$. The [formal statement](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Schanuel.lean#L32-L42) counts the maximum number of algebraically independent quantities using the term *transcendence degree*. The catalogue separates these targets from the general period estimates.

## Exercise · What survives softmax?

A classifier assigns scores $\log 2$ and $\log 3$. Softmax exponentiates each score and divides by their sum. Add $\log 5$ to both scores. Calculate both probability vectors. Does algebraic independence guarantee that the original scores can be recovered?

<details><summary>Trace the common factor</summary>

The positive weights change from $(2,3)$ to $(10,15)$. Both normalize to $(2/5,3/5)$. Every common shift cancels. Polynomial independence among constants tells us neither whether a representation is recoverable after normalization nor whether two random features are statistically independent.

</details>
