Among ordinary integers, 5 has only two positive divisors, 1 and 5. Allow a number $i$ with $i^2=-1$, and $(2+i)(2-i)=4-i^2=5$. How does this affect the way we count primes? Start by asking how many distinct remainders each factor leaves.

## 1. Two different objects of size 5

In the ordinary integers, write $(5)$ for the set of multiples of 5. Two integers have the same remainder when their difference belongs to that set. There are five remainders, 0 through 4.

Now allow numbers $a+bi$ with ordinary integers $a,b$ and $i^2=-1$. These are Gaussian integers. Let $I$ contain all multiples of $2+i$. Subtract two members and the result stays inside. Multiply any member by any Gaussian integer and it also stays inside. A nonempty set with these properties is called an **ideal**.

1. Modulo $I$, the numbers $2+i$ and 0 agree. We can replace $i$ by $-2$, so $a+bi$ reduces to $a-2b$. Their difference is exactly $b(2+i)$.
2. The product $(2+i)(2-i)=4-i^2=5$ also belongs to $I$. Taking the remainder of $a-2b$ modulo 5 leaves at most five possibilities.
3. Could two possibilities still coincide? If the integer $d=(2+i)(u+vi)$, expansion gives $(2u-v)+(u+2v)i$. The imaginary part vanishes, so $u=-2v$ and $d=-5v$. Two distinct remainders from 0 through 4 can never differ by a member of $I$.

Repeat the argument for $J=(2-i)$ by replacing $i$ with 2. Now $2+i$ has remainder 0 modulo $I$ but $2+2=4$ modulo $J$, so the ideals differ. The **norm** of an ideal counts its remainder classes. Here $N(I)=N(J)=5$.

Try both rules on $1+2i$. The first gives $1-2\times2=-3$, which has remainder 2 modulo 5. The second gives $1+2\times2=5$, which has remainder 0. Both rules allow five answers, yet they disagree on this input.

## 2. Recover the classical case

Starting from the rational numbers, adjoin finitely many algebraic numbers and close under field operations to form a **number field** $K$. An algebraic number solves a nonzero integer polynomial. For instance $i$ solves $i^2+1=0$. The elements solving integer polynomials with leading coefficient 1 form the field’s ring of integers. Above we used the ring of integers of $\mathbb Q(i)$.

For $s$ of real part above 1, include each nonzero ideal of the ring of integers once, using the [ideal norm](https://math.berkeley.edu/~apaulin/NumberTheoryNotes.pdf).

$$
\zeta_K(s)=\sum_{I\ne0}\frac1{N(I)^s}.
$$

At $s=2$ the two ideals above contribute $1/25+1/25=2/25$. For ordinary integers each nonzero ideal consists of all multiples of one positive integer $n$. Why? Choose its smallest positive member $n$. The remainder on dividing any member by $n$ must still belong to the ideal. It is nonnegative and smaller than $n$, so it must be zero. The norm is $n$, and the series recovers the familiar $\sum_{n\ge1}n^{-s}$.

Write $s=a+bi$ and plot $a$ horizontally and $b$ vertically. The sum above converges when $a>1$. Extending the function it defines is called analytic continuation. The [classical example](https://junejulyaugust.github.io/euclidean-tensor-lab/en/classical-riemann.html#step-3) explains why we cannot just sum the same series everywhere.

The **extended Riemann hypothesis** asks that for every number field $K$, each zero of the continued $\zeta_K$ in $0<a<1$ have $a=1/2$. Taking $K=\mathbb Q$ recovers the classical question. Our example with 5 shows how changing fields can change even the number of terms of a given size. We now isolate one tool the manuscript uses to compare primes.

## 3. A matrix with a hidden multiple of three

Look at the rows of $U$. No entry is divisible by three. Yet both rows become $(1,1)$ modulo three, since $4=1+3$. Subtract the first row from the second and then the first column from the second.

$$
U=\begin{pmatrix}1&1\cr1&4\end{pmatrix}
\to\begin{pmatrix}1&1\cr0&3\end{pmatrix}
\to\begin{pmatrix}1&0\cr0&3\end{pmatrix}.
$$

Step one replaces row two by $(1-1,4-1)=(0,3)$. Step two replaces column two by $(1-1,3-0)=(0,3)$. The two rows now have nonzero entries in different positions. Neither is a multiple of the other. But modulo 3 the second row becomes $(0,0)$.

The **rank** counts how many rows we can keep so that none is a weighted sum of the others. Over the rationals we can keep both rows, giving rank 2. Taking remainders modulo 3 gives two identical rows, hence rank 1. The determinant of the original table is the difference between its two diagonal products, $1\times4-1\times1=3$. This reveals the factor of 3 that we missed in the individual entries.

Put the two indices one unit apart. The geometric price $H$ for this matrix is the logarithm of its rank. We use base two throughout. For a prime $p$, the local size of a nonzero integer $x$ is $|x|_p=p^{-v_p(x)}$, where $v_p(x)$ counts how many times $p$ divides $x$. In particular, $|3|_3=1/3$ and $|9|_3=1/9$.

The reversible integer operations above preserve the local price. Once the matrix is diagonal, the direct-sum rule adds the local sizes before taking the logarithm. For the normalization in [the proof, Section 2.5](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912), this gives

$$
\begin{aligned}
H(U)&=1,\cr
B_3(U)&=\log_2(1+1/3)\approx 0.415.
\end{aligned}
$$

The gap is about $0.585$. Changing the lower-right entry from $4$ to $10$ leaves both ranks unchanged. The exposed diagonal entry becomes $9$, so the local price falls and the gap grows.

In base two, $\log_2 2=1$ means $2^1=2$. The second gap is $1-\log_2(1+1/9)\approx0.848$. The same rank drop can hide one factor of 3 or two. The program takes this one step further.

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

## 4. One comparison for all primes

Factor a positive integer into primes. For instance, $12=2^2\cdot3$ gives $2\log_2 2+\log_2 3=\log_2 12$. The left side looks separately at 2 and 3. The right side sees just the original number 12.

The manuscript asks a similar question about a multidimensional table. Can the size of one table $U$ bound the sum of all its prime-by-prime gaps? Let $H$ be a common scoring rule allowed by the theorem. For each prime $p$, let $B_p$ be the least upper bound of the compatible local scores. For a nonzero integer tensor the manuscript gives

$$
0\leq\sum_p\big(H(U)-B_p(U)\big)\leq\log_2\lVert U\rVert_F.
$$

The norm on the right is the square root of the sum of squared entries. Each gap is nonnegative. The choice of basis may change from prime to prime, but every term must use the **same tensor and the same geometric price**. That is what makes the comparison useful.

Evaluate both sides for our matrix. For $p\ne3$, neither 1 nor 3 is divisible by $p$, so both have local size 1. The local cost is $\log_2(1+1)=1$ and the gap vanishes. Only the gap at 3 remains.

$$
\begin{aligned}
\sum_p(H-B_p)&=1-\log_2(4/3)\cr
&=\log_2(3/2)\approx0.585,\cr
\lVert U\rVert_F&=\sqrt{1+1+1+16}=\sqrt{19},\cr
\log_2\lVert U\rVert_F&=\tfrac12\log_2 19\approx2.124.
\end{aligned}
$$

The numerical check gives $0\le0.585\le2.124$. If we picked a different table at each prime, the right side would change too. This bound could no longer control the combined sum.

## 5. From local comparisons back to zeros

Our matrix illustrates one rational case of the [comparison across primes](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L874-L912). The next three steps use substantial theorems in the manuscript.

1. **Detect excess in the count.** A rational prime can split into several prime ideals, as 5 does above. The paper [separates contributions according to splitting behavior](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L1564-L1583). Assuming a zero off the critical line, it selects intervals and a class of primes with excess weight across a required range of scales.
2. **Turn the excess into an upper bound.** Encode many divisibility tests in a single tensor. The [weighted comparison for number fields](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L2168-L2196) combines the local gaps, also weighting the right side over the different embeddings of the field. Together with the prime excess this limits the average geometric cost added by recording extra exact digits.
3. **Get an opposing constraint from geometry.** For the same intervals construct tensors that let one recover many independent labels from the extra digits. Whenever recovery uses permitted local maps, the recovered sharing cost gives a lower bound on the original cost. The construction forces the bounded quantity to grow without limit. As in the classical case both estimates must concern [the same increment](https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/build/main.tex#L920-L963).

[Family 384](https://github.com/openai/math/blob/main/lean/docs/384.md#scope) covers all number fields. [Andrew Sutherland’s verification record](https://math.mit.edu/~drew/erh/) concerns the statements encoded in Lean. Our calculations check the norms of two ideals and local gaps for one matrix.

<details><summary>Self-check · Replace 4 in the bottom-right corner by 7. Does just one prime contribute?</summary>

Elimination leaves $7-1=6=2\cdot3$. Both 2 and 3 contribute. Their gaps are $\log_2(2/(1+1/2))=\log_2(4/3)$ and $\log_2(3/2)$. Adding gives $\log_2((4/3)(3/2))=\log_2 2=1$.

</details>
