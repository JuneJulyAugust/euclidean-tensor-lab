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

Split this reasoning into steps. In $2^a3^b6^c=1$ replace 6 by $2\times3$ and combine factors with equal bases. We obtain

$$
\begin{aligned}
2^a3^b(2^c3^c)&=1,\cr
2^{a+c}3^{b+c}&=1,\cr
a+c&=0,\quad b+c=0,\cr
a&=-c,\quad b=-c.
\end{aligned}
$$

The third line uses unique factorization. For example, $a+c=3$ and $b+c=-2$ would require $2^3=3^2$. The only prime on the left is 2 and the only prime on the right is 3. In our search $c$ can take $-2,-1,1,2$, fixing both other exponents. The value $c=0$ gives all zeros and `any(exponents)` excludes it.

## 2. Turn multiplication into addition

The natural logarithm $\log x$ is the number $t$ for which $e^t=x$. Taking logs converts our first puzzle into

$$
a\log 2+b\log 3=0.
$$

Why does a logarithm turn multiplication into addition? Set $x=\log2,y=\log3$, so $e^x=2,e^y=3$. If $2^a3^b=1$, substitution gives $e^{ax}e^{by}=e^{ax+by}=1$. The only real exponent giving 1 is zero, so $ax+by=0$.

Rational coefficients would give an integer relation after clearing denominators. Therefore $\log 2$ and $\log 3$ are **linearly independent over the rationals**. Adding $\log 6$ creates a dependence because $\log 6=\log 2+\log 3$.

Now permit products and powers of the unknowns. For instance, could $x=\log 2$ and $y=\log 3$ solve $x^2+3xy-2y=0$? **Algebraic independence** over the rationals rules out every nonzero polynomial with rational coefficients, even one with a million terms. This is substantially stronger. The numbers $1,\sqrt2$ are rationally linearly independent, yet the second solves $y^2-2=0$.

<details><summary>Why are 1 and the square root of 2 linearly independent?</summary>

Suppose rational $a,b$ satisfy $a+b\sqrt2=0$ with $b\ne0$. Then $\sqrt2=-a/b$. Reduce this fraction to $u/v$ and square to obtain $u^2=2v^2$. Since $u^2$ is even, $u$ must be even. Substituting $u=2k$ gives $4k^2=2v^2$, so $v^2=2k^2$ and $v$ is even too. Both being divisible by 2 contradicts lowest terms. That leaves $b=0$, hence $a=0$.

</details>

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

### From one path to all polynomials

Divide the path into $N$ pieces. At each step the new value is the old value times $e^{z/N}$. Subtract the old value and divide by it to get $e^{z/N}-1$ per step. Adding gives $N(e^{z/N}-1)$. As steps shrink, the expansion $e^h=1+h+h^2/2+\cdots$ near zero makes the sum tend to $z$. The integral names this limit.

Here is a way to test a polynomial. If $P(t)=a+bt+ct^2$ vanishes at $0,1,2$, then

$$
\begin{aligned}
P(0)=0&\Rightarrow a=0,\cr
P(1)=0&\Rightarrow b+c=0,\cr
P(2)=0&\Rightarrow 2b+4c=0.
\end{aligned}
$$

Subtract twice the second equation from the third to get $2c=0$, hence $c=0$ and $b=0$. With just the first equation even $P(t)=t$ would pass. The issue is obtaining enough independent tests.

The [algebraic endpoint argument](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/build/main.tex#L159-L203) applies to our endpoints 2 and 3. It bounds the polynomial degree, then varies path data by arithmetic symmetries fixing rational numbers. A period comparison theorem constrains how a relation behaves under these changes. The authors show that the resulting tests distinguish polynomials up to the chosen degree. That degree can be arbitrarily large. Transcendental endpoints require varying the endpoints under algebraic constraints and comparing how many orders of a polynomial vanish locally. The three-line elimination illustrates only why independent tests help.

**Proof status, 29 December 2026.** [OpenAI's Lean catalogue](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) reports formal proofs of the complex conjecture and independence of $e$ and $\pi$. The [formal statement](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Schanuel.lean#L32-L42) counts the maximum number of algebraically independent quantities using the term *transcendence degree*. The catalogue separates these targets from the general period estimates.

## Exercise · Change a base

Replace `(2, 3)` with `(2, 4)` and keep the search limit at 2. Which nonzero exponent pairs pass? Can the theorem still give independence of both logarithms?

<details><summary>Write 4 as the square of 2</summary>

The equation $2^a4^b=2^{a+2b}=1$ forces $a=-2b$. In range we have $(-2,1)$ and $(2,-1)$. Since $\log4-2\log2=0$, the independence hypothesis fails. That equation is itself a nonzero polynomial relation of degree one.

</details>
